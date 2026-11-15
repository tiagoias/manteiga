from sqlalchemy.orm import Session

from app.models import Category

# (nome, tipo, ícone)
CATEGORIAS_BASE = [
    ("Salário", "income", "💼"),
    ("Outras entradas", "income", "💶"),
    ("Habitação", "expense", "🏠"),
    ("Contas e serviços", "expense", "💡"),
    ("Supermercado", "expense", "🛒"),
    ("Restaurantes e cafés", "expense", "🍽️"),
    ("Transportes", "expense", "🚌"),
    ("Combustível", "expense", "⛽"),
    ("Saúde", "expense", "🩺"),
    ("Compras", "expense", "🛍️"),
    ("Educação", "expense", "📚"),
    ("Lazer", "expense", "🎮"),
    ("Viagens", "expense", "✈️"),
    ("Subscrições", "expense", "🔁"),
    ("Outros", "expense", "📦"),
    ("Transferências", "transfer", "↔️"),
]


def criar_categorias_base(db: Session, user_id: int) -> None:
    for nome, tipo, icone in CATEGORIAS_BASE:
        db.add(Category(user_id=user_id, name=nome, kind=tipo, icon=icone))
