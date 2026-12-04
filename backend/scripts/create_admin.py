import getpass

from sqlalchemy import select

from core.security import hash_password
from database.connection import Base, SessionLocal, engine
from models.administrador import Administrador


def create_admin():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        usuario = input("Usuario administrador: ").strip()
        if len(usuario) < 3:
            print("Error: el usuario debe tener al menos 3 caracteres.")
            return

        existente = db.scalar(
            select(Administrador).where(Administrador.usuario == usuario)
        )
        if existente:
            print(f"Error: el usuario '{usuario}' ya existe.")
            return

        password = getpass.getpass("Contraseña (mín. 8 caracteres): ")
        confirm = getpass.getpass("Confirmar contraseña: ")

        if len(password) < 8:
            print("Error: la contraseña debe tener al menos 8 caracteres.")
            return
        if password != confirm:
            print("Error: las contraseñas no coinciden.")
            return

        nuevo_admin = Administrador(
            usuario=usuario,
            password_hash=hash_password(password),
        )
        db.add(nuevo_admin)
        db.commit()
        print(f"Administrador '{usuario}' creado correctamente.")
    finally:
        db.close()


if __name__ == "__main__":
    create_admin()