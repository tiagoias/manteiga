from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import Category, User
from app.schemas import CategoryOut

router = APIRouter(prefix="/categories", tags=["categorias"])


@router.get("", response_model=list[CategoryOut])
def listar_categorias(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    consulta = select(Category).where(Category.user_id == user.id).order_by(Category.id)
    return db.scalars(consulta).all()
