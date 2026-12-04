from decimal import Decimal

from sqlalchemy import func, select

from database.connection import Base, SessionLocal, engine
from models.producto import CategoriaProducto, Producto

PRODUCTOS_INICIALES = [
    # --- Perfiles individuales ---
    {"nombre": "Netflix 1 Perfil", "categoria": CategoriaProducto.INDIVIDUAL, "precio": Decimal("150"), "es_mas_vendido": True},
    {"nombre": "Prime Video", "categoria": CategoriaProducto.INDIVIDUAL, "precio": Decimal("90"), "es_mas_vendido": False},
    {"nombre": "Spotify Premium", "categoria": CategoriaProducto.INDIVIDUAL, "precio": Decimal("110"), "es_mas_vendido": True},
    {"nombre": "Crunchyroll Mega", "categoria": CategoriaProducto.INDIVIDUAL, "precio": Decimal("90"), "es_mas_vendido": False},
    {"nombre": "Disney+ Estándar", "categoria": CategoriaProducto.INDIVIDUAL, "precio": Decimal("120"), "es_mas_vendido": False},
    {"nombre": "Max (HBO)", "categoria": CategoriaProducto.INDIVIDUAL, "precio": Decimal("110"), "es_mas_vendido": False},
    # --- Combos x2 (Dúo) ---
    {"nombre": "Combo Dúo Estelar", "categoria": CategoriaProducto.DUO, "precio": Decimal("240"), "plataformas_incluidas": ["Netflix", "Disney+"], "es_mas_vendido": True},
    {"nombre": "Combo Cine en Casa", "categoria": CategoriaProducto.DUO, "precio": Decimal("220"), "plataformas_incluidas": ["Netflix", "Amazon Prime"], "es_mas_vendido": True},
    {"nombre": "Combo Relax", "categoria": CategoriaProducto.DUO, "precio": Decimal("180"), "plataformas_incluidas": ["Spotify", "Amazon Prime"], "es_mas_vendido": False},
    {"nombre": "Combo Series Pro", "categoria": CategoriaProducto.DUO, "precio": Decimal("200"), "plataformas_incluidas": ["Disney+", "Max (HBO)"], "es_mas_vendido": False},
    {"nombre": "Combo Otaku", "categoria": CategoriaProducto.DUO, "precio": Decimal("220"), "plataformas_incluidas": ["Netflix", "Crunchyroll"], "es_mas_vendido": False},
    # --- Combos x3 (Trío) ---
    {"nombre": "Trío Entretenimiento", "categoria": CategoriaProducto.TRIO, "precio": Decimal("320"), "plataformas_incluidas": ["Netflix", "Amazon Prime", "Spotify"], "es_mas_vendido": True},
    {"nombre": "Trío Familiar Full", "categoria": CategoriaProducto.TRIO, "precio": Decimal("350"), "plataformas_incluidas": ["Netflix", "Disney+", "Max (HBO)"], "es_mas_vendido": True},
    {"nombre": "Trío Cine + Música", "categoria": CategoriaProducto.TRIO, "precio": Decimal("290"), "plataformas_incluidas": ["Amazon Prime", "Disney+", "Spotify"], "es_mas_vendido": False},
    {"nombre": "Trío Anime + Series", "categoria": CategoriaProducto.TRIO, "precio": Decimal("300"), "plataformas_incluidas": ["Netflix", "Crunchyroll", "Amazon Prime"], "es_mas_vendido": False},
    {"nombre": "Trío Premium 4K", "categoria": CategoriaProducto.TRIO, "precio": Decimal("380"), "plataformas_incluidas": ["Netflix", "Max (HBO)", "Spotify"], "es_mas_vendido": False},
]


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        total = db.scalar(select(func.count()).select_from(Producto))
        if total and total > 0:
            print(f"La tabla productos ya tiene {total} registros. No se duplicaron datos.")
            return

        for item in PRODUCTOS_INICIALES:
            db.add(Producto(**item))
        db.commit()
        print(f"Se insertaron {len(PRODUCTOS_INICIALES)} productos iniciales de MiperfilNica.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()