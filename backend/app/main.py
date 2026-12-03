from fastapi import FastAPI
from app.routers import auth, categories, rules, transactions
from app.database import Base, engine
import app.models  # noqa: F401

Base.metadata.create_all(engine)  # só cria o que falta, não apaga nada

app = FastAPI(title="Manteiga")

app.include_router(auth.router , prefix="/api")
app.include_router(categories.router , prefix="/api")
app.include_router(transactions.router, prefix="/api")
app.include_router(rules.router, prefix="/api")

@app.get("/api/health")
def health():
    return {"status": "ok"}

from pathlib import Path
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if DIST.exists():
    app.mount("/assets", StaticFiles(directory=DIST / "assets"), name="assets")

    @app.get("/{caminho:path}")
    def spa(caminho: str):
        ficheiro = DIST / caminho
        if caminho and ficheiro.is_file():
            return FileResponse(ficheiro)
        return FileResponse(DIST / "index.html")