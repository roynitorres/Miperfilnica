from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from sqlalchemy import inspect, text
from sqlalchemy.orm import Session

from core.config import settings
from core.limiter import limiter
from database.connection import Base, engine
from dependencies.db import get_db
from models import administrador, configuracion, producto  # noqa: F401
from routers.auth import router as auth_router
from routers.configuracion import router as configuracion_router
from routers.productos import router as productos_router

Base.metadata.create_all(bind=engine)


def asegurar_columna_orden() -> None:
    columnas = {col["name"] for col in inspect(engine).get_columns("productos")}
    if "orden" not in columnas:
        with engine.begin() as conn:
            conn.execute(text("ALTER TABLE productos ADD COLUMN orden INTEGER NOT NULL DEFAULT 0"))
            conn.execute(text("UPDATE productos SET orden = id"))


asegurar_columna_orden()

app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    docs_url=None if settings.is_production else "/docs",
    redoc_url=None if settings.is_production else "/redoc",
    openapi_url=None if settings.is_production else "/openapi.json",
)

# Rate limiting (protección anti fuerza bruta en /api/auth/login)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

settings.upload_path.mkdir(parents=True, exist_ok=True)
if not settings.is_production:
    app.mount("/uploads", StaticFiles(directory=settings.upload_path), name="uploads")

# Routers
app.include_router(auth_router)
app.include_router(productos_router)
app.include_router(auth_router)
app.include_router(productos_router)
app.include_router(configuracion_router)


@app.get("/api/health", tags=["Sistema"])
def health_check(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "environment": settings.ENVIRONMENT,
        "database": "conectada",
    }