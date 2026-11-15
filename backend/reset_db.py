from pathlib import Path

from app.database import Base, engine
import app.models  # noqa: F401  (regista os modelos no Base)


def main():
    if engine.url.get_backend_name() != "sqlite":
        raise SystemExit("Só serve para SQLite. Não vou apagar outra base de dados.")

    engine.dispose()
    Path(engine.url.database).unlink(missing_ok=True)
    Base.metadata.create_all(engine)
    print("Base de dados recriada.")


if __name__ == "__main__":
    main()
