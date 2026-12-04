from fastapi import Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from core.security import decode_access_token
from dependencies.db import get_db
from models.administrador import Administrador

COOKIE_NAME = "access_token"


def get_current_admin(
    request: Request,
    db: Session = Depends(get_db),
) -> Administrador:
    token = request.cookies.get(COOKIE_NAME)

    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header.removeprefix("Bearer ").strip()

    if not token:
        raise HTTPException(status_code=401, detail="No autenticado")

    usuario = decode_access_token(token)
    if not usuario:
        raise HTTPException(status_code=401, detail="Sesión inválida o expirada")

    admin = db.scalar(select(Administrador).where(Administrador.usuario == usuario))
    if not admin:
        raise HTTPException(status_code=401, detail="Administrador no encontrado")

    return admin