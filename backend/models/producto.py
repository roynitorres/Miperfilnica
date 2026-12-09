import enum
from datetime import datetime
from decimal import Decimal

from sqlalchemy import Boolean, DateTime, Enum as SQLEnum, Integer, JSON, Numeric, String, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from database.connection import Base


class CategoriaProducto(str, enum.Enum):
    INDIVIDUAL = "Individual"
    DUO = "Dúo"
    TRIO = "Trío"


class Producto(Base):
    __tablename__ = "productos"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    nombre: Mapped[str] = mapped_column(String(120), nullable=False)
    categoria: Mapped[CategoriaProducto] = mapped_column(
        SQLEnum(
            CategoriaProducto,
            values_callable=lambda enum_cls: [item.value for item in enum_cls],
            native_enum=False,
            length=20,
        ),
        nullable=False,
        index=True,
    )
    precio: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    duracion: Mapped[str] = mapped_column(String(50), nullable=False, default="30 días")
    imagen: Mapped[str | None] = mapped_column(String(255), nullable=True)

    # En SQLite usa JSON; en PostgreSQL (DigitalOcean) usa JSONB automáticamente
    plataformas_incluidas: Mapped[list[str] | None] = mapped_column(
        JSON().with_variant(JSONB(), "postgresql"),
        nullable=True,
    )

    es_mas_vendido: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    activo: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, index=True)
    orden: Mapped[int] = mapped_column(Integer, nullable=False, default=0, index=True)

    creado_en: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    actualizado_en: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )



   