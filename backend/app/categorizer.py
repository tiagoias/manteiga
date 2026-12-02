from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Rule


def carregar_regras(db: Session, user_id: int) -> list[Rule]:
    """Vai buscar as regras do utilizador, da prioridade mais alta para a mais baixa."""
    stmt = (
        select(Rule)
        .where(Rule.user_id == user_id)
        .order_by(Rule.priority.desc(), Rule.id)
    )
    return list(db.scalars(stmt).all())


def escolher_categoria(regras: list[Rule], descricao: str) -> int | None:
    """Devolve o id da categoria da primeira regra que coincidir, ou None."""
    texto = descricao.lower()
    for regra in regras:
        if regra.text in texto:
            return regra.category_id
    return None