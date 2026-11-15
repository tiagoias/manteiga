from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import Category, Rule, User
from app.schemas import RuleCreate, RuleOut, RuleUpdate

router = APIRouter(prefix="/rules", tags=["regras"])


def _obter_regra(db: Session, user_id: int, rule_id: int) -> Rule:
    r = db.scalar(select(Rule).where(Rule.id == rule_id, Rule.user_id == user_id))
    if not r:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Regra não encontrada.")
    return r


def _validar_categoria(db: Session, user_id: int, category_id: int) -> None:
    cat = db.scalar(
        select(Category).where(Category.id == category_id, Category.user_id == user_id)
    )
    if not cat:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Categoria inválida.")


@router.get("", response_model=list[RuleOut])
def listar(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    stmt = (
        select(Rule)
        .where(Rule.user_id == user.id)
        .order_by(Rule.priority.desc(), Rule.id)
    )
    return db.scalars(stmt).all()


@router.post("", response_model=RuleOut, status_code=status.HTTP_201_CREATED)
def criar(
    data: RuleCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    _validar_categoria(db, user.id, data.category_id)
    r = Rule(user_id=user.id, **data.model_dump())
    db.add(r)
    db.commit()
    db.refresh(r)
    return r


@router.patch("/{rule_id}", response_model=RuleOut)
def editar(
    rule_id: int,
    data: RuleUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    r = _obter_regra(db, user.id, rule_id)
    alteracoes = data.model_dump(exclude_none=True)

    if "category_id" in alteracoes:
        _validar_categoria(db, user.id, alteracoes["category_id"])

    for campo, valor in alteracoes.items():
        setattr(r, campo, valor)

    db.commit()
    db.refresh(r)
    return r


@router.delete("/{rule_id}", status_code=status.HTTP_204_NO_CONTENT)
def apagar(
    rule_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    r = _obter_regra(db, user.id, rule_id)
    db.delete(r)
    db.commit()
