from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from models.producto import CategoriaProducto


class ProductoCreate(BaseModel):
    nombre: str = Field(min_length=2, max_length=120, examples=["Netflix 1 Perfil"])
    categoria: CategoriaProducto
    precio: Decimal = Field(gt=0, max_digits=10, decimal_places=2, examples=[150])
    duracion: str = Field(default="30 días", min_length=2, max_length=50, examples=["30 días"])
    plataformas_incluidas: list[str] | None = Field(
        default=None,
        examples=[["Netflix", "Disney+"]],
    )
    es_mas_vendido: bool = False
    activo: bool = True

    @field_validator("plataformas_incluidas")
    @classmethod
    def limpiar_plataformas(cls, value: list[str] | None) -> list[str] | None:
        if value is None:
            return None
        limpias = [item.strip() for item in value if item and item.strip()]
        return limpias or None


class ProductoUpdate(BaseModel):
    nombre: str | None = Field(default=None, min_length=2, max_length=120)
    categoria: CategoriaProducto | None = None
    precio: Decimal | None = Field(default=None, gt=0, max_digits=10, decimal_places=2)
    duracion: str | None = Field(default=None, min_length=2, max_length=50)
    plataformas_incluidas: list[str] | None = None
    es_mas_vendido: bool | None = None
    activo: bool | None = None

    @field_validator("plataformas_incluidas")
    @classmethod
    def limpiar_plataformas(cls, value: list[str] | None) -> list[str] | None:
        if value is None:
            return None
        limpias = [item.strip() for item in value if item and item.strip()]
        return limpias or None


class ProductoResponse(BaseModel):
    id: int
    nombre: str
    categoria: CategoriaProducto
    precio: Decimal
    duracion: str
    imagen: str | None = None
    plataformas_incluidas: list[str] | None = None
    es_mas_vendido: bool
    activo: bool
    orden: int = 0
    creado_en: datetime
    actualizado_en: datetime

    # Permite que Pydantic lea directamente los atributos de un objeto SQLAlchemy
    model_config = ConfigDict(from_attributes=True)


class ProductoReordenar(BaseModel):
    ids: list[int] = Field(min_length=1)

    @field_validator("ids")
    @classmethod
    def validar_ids_unicos(cls, value: list[int]) -> list[int]:
        if any(item <= 0 for item in value):
            raise ValueError("Todos los IDs deben ser positivos")
        if len(set(value)) != len(value):
            raise ValueError("No se permiten IDs duplicados")
        return value