from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from core.config import settings
from core.limiter import limiter
from core.security import create_access_token, verify_password
from dependencies.auth import COOKIE_NAME, get_current_admin
from dependencies.db import get_db
from models.administrador import Administrador
from schemas.auth import AdminResponse, LoginRequest

router = APIRouter(prefix="/api/auth", tags=["Autenticación"])


@router.post("/login")
@limiter.limit("5/minute")
def login(
    request: Request,
    response: Response,
    datos: LoginRequest,
    db: Session = Depends(get_db),
):
    admin = db.scalar(
        select(Administrador).where(Administrador.usuario == datos.usuario.strip())
    )

    if not admin or not verify_password(datos.password, admin.password_hash):
        raise HTTPException(status_code=401, detail="Usuario o contraseña incorrectos")

    token = create_access_token(subject=admin.usuario)

    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        httponly=True,
        secure=settings.is_production,
        samesite="lax",
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/",
    )

    return {"mensaje": "Sesión iniciada correctamente", "usuario": admin.usuario}


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie(key=COOKIE_NAME, path="/")
    return {"mensaje": "Sesión cerrada correctamente"}


@router.get("/me", response_model=AdminResponse)
def obtener_sesion_actual(admin: Administrador = Depends(get_current_admin)):
    return admin