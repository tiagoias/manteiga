from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.default_categories import criar_categorias_base
from app.database import get_db
from app.models import User
from app.deps import get_current_user
from app.schemas import LoginIn, RegisterIn, TokenOut, UserOut
from app.security import create_access_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(data: RegisterIn, db: Session = Depends(get_db)):
    email = data.email.strip().lower()

    existente = db.scalar(select(User).where(User.email == email))
    if existente:
        raise HTTPException(status.HTTP_409_CONFLICT, "Já existe uma conta com este email.")

    user = User(
        email=email,
        name=data.name.strip(),
        password_hash=hash_password(data.password),
    )

    db.add(user)
    db.flush()                          # grava "a meias" para o user receber o id
    criar_categorias_base(db, user.id)  # agora já podemos usar user.id
    db.commit()                         # só aqui fica tudo gravado de vez
    db.refresh(user)
    return user

@router.post("/login", response_model=TokenOut)
def login(data: LoginIn, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == data.email.strip().lower()))
    password_ok = verify_password(data.password, user.password_hash if user else None)
    if not user or not password_ok:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Email ou palavra-passe incorretos.")
    return TokenOut(access_token=create_access_token(user.id))


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user
