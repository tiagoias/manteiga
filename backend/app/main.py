from fastapi import FastAPI
from app.routers import auth, categories, transactions

app = FastAPI(title="Manteiga")

app.include_router(auth.router , prefix="/api")
app.include_router(categories.router , prefix="/api")
app.include_router(transactions.router, prefix="/api")

@app.get("/api/health")
def health():
    return {"status": "ok"}

