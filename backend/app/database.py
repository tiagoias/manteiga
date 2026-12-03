from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker
import os

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./manteiga.db")

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
)

from sqlalchemy import create_engine, event

@event.listens_for(engine, "connect")
def ativar_chaves_estrangeiras(conn, _):
    cursor = conn.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()

SessionLocal = sessionmaker(bind=engine)


class Base(DeclarativeBase):
    pass

def get_db():
    with SessionLocal() as db:
        yield db
