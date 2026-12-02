import datetime as dt
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session
from collections import Counter
from app.categorizer import carregar_regras, escolher_categoria
from app.database import get_db
from app.deps import get_current_user
from app.models import Category, Transaction, User
from app.schemas import TransactionCreate, TransactionOut, TransactionUpdate, ImportResult, TransactionImportIn, ApplyRulesResult

router = APIRouter(prefix="/transactions", tags=["transactions"])

def _obter_transacao(db: Session, user_id: int, transaction_id: int) -> Transaction:
    t = db.scalar(
        select(Transaction).where(
            Transaction.id == transaction_id, Transaction.user_id == user_id
        )
    )
    if not t:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Transação não encontrada.")
    return t


def _validar_categoria(db: Session, user_id: int, category_id: int | None) -> None:
    if category_id is None:
        return
    cat = db.scalar(
        select(Category).where(Category.id == category_id, Category.user_id == user_id)
    )
    if not cat:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Categoria inválida.")

@router.post("", response_model=TransactionOut, status_code=status.HTTP_201_CREATED)
def criar(
    data: TransactionCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    _validar_categoria(db, user.id, data.category_id)
    campos = data.model_dump()
    if campos["category_id"] is None:
        regras = carregar_regras(db, user.id)
        campos["category_id"] = escolher_categoria(regras, data.description)
    t = Transaction(user_id=user.id, **campos)
    db.add(t)
    db.commit()
    db.refresh(t)
    return t

@router.post("/import", response_model=ImportResult)
def importar(
    data: TransactionImportIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    itens = data.transactions
    if not itens:
        return ImportResult(imported=0, skipped=0)

    # o que já tens guardado no intervalo de datas do ficheiro
    primeira = min(i.date for i in itens)
    ultima = max(i.date for i in itens)
    linhas = db.execute(
        select(Transaction.date, Transaction.description, Transaction.amount_cents).where(
            Transaction.user_id == user.id,
            Transaction.date >= primeira,
            Transaction.date <= ultima,
        )
    ).all()
    existentes = Counter((d, desc, valor) for d, desc, valor in linhas)

    novas = []
    ignoradas = 0
    regras = carregar_regras(db, user.id)
    for item in itens:
        chave = (item.date, item.description, item.amount_cents)
        if existentes[chave] > 0:
            existentes[chave] -= 1  # já existia: gasta uma "cópia" e salta
            ignoradas += 1
        else:
            categoria = escolher_categoria(regras, item.description)
            novas.append(
                Transaction(user_id=user.id, category_id=categoria, **item.model_dump())
            )

    db.add_all(novas)
    db.commit()
    return ImportResult(imported=len(novas), skipped=ignoradas)

@router.get("", response_model=list[TransactionOut])
def listar(
    q: str | None = None,
    month: str | None = Query(default=None, pattern=r"^\d{4}-(0[1-9]|1[0-2])$"),
    category_id: int | None = None,
    reviewed: bool | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    stmt = select(Transaction).where(Transaction.user_id == user.id)

    if q and q.strip():
        padrao = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(Transaction.description.ilike(padrao), Transaction.notes.ilike(padrao))
        )

    if month:
        ano, mes = int(month[:4]), int(month[5:])
        inicio = dt.date(ano, mes, 1)
        fim = dt.date(ano + 1, 1, 1) if mes == 12 else dt.date(ano, mes + 1, 1)
        stmt = stmt.where(Transaction.date >= inicio, Transaction.date < fim)

    if category_id is not None:
        stmt = stmt.where(Transaction.category_id == category_id)

    if reviewed is not None:
        stmt = stmt.where(Transaction.reviewed == reviewed)

    stmt = stmt.order_by(Transaction.date.desc(), Transaction.id.desc())
    return db.scalars(stmt).all()

@router.patch("/{transaction_id}", response_model=TransactionOut)
def editar(
    transaction_id: int,
    data: TransactionUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    t = _obter_transacao(db, user.id, transaction_id)
    alteracoes = data.model_dump(exclude_unset=True)

    if "category_id" in alteracoes:
        _validar_categoria(db, user.id, alteracoes["category_id"])

    for campo, valor in alteracoes.items():
        setattr(t, campo, valor)

    db.commit()
    db.refresh(t)
    return t

@router.post("/apply-rules", response_model=ApplyRulesResult)
def aplicar_regras(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    regras = carregar_regras(db, user.id)
    if not regras:
        return ApplyRulesResult(categorized=0)

    sem_categoria = db.scalars(
        select(Transaction).where(
            Transaction.user_id == user.id,
            Transaction.category_id.is_(None),
        )
    ).all()

    total = 0
    for t in sem_categoria:
        categoria = escolher_categoria(regras, t.description)
        if categoria is not None:
            t.category_id = categoria
            total += 1

    db.commit()
    return ApplyRulesResult(categorized=total)


@router.delete("/{transaction_id}", status_code=status.HTTP_204_NO_CONTENT)
def apagar(
    transaction_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    t = _obter_transacao(db, user.id, transaction_id)
    db.delete(t)
    db.commit()
