from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


SlotImagen = Literal[
    "hero_pc",
    "hero_movil",
    "duo_pc",
    "duo_movil",
    "trio_pc",
    "trio_movil",
]

EfectoHero = Literal["ninguno", "nieve", "destellos"]


class ConfiguracionUpdate(BaseModel):
    whatsapp_ventas: str | None = Field(default=None, min_length=8, max_length=25)
    telefono_footer: str | None = Field(default=None, min_length=6, max_length=30)
    correo_footer: str | None = Field(default=None, min_length=5, max_length=120)

    hero_titulo: str | None = Field(default=None, min_length=3, max_length=160)
    hero_subtitulo: str | None = Field(default=None, min_length=3, max_length=300)

    duo_titulo: str | None = Field(default=None, min_length=3, max_length=160)
    duo_subtitulo: str | None = Field(default=None, min_length=3, max_length=300)

    trio_titulo: str | None = Field(default=None, min_length=3, max_length=160)
    trio_subtitulo: str | None = Field(default=None, min_length=3, max_length=300)

    efecto_hero: EfectoHero | None = None

    @field_validator("whatsapp_ventas")
    @classmethod
    def limpiar_whatsapp(cls, value: str | None) -> str | None:
        if value is None:
            return None
        solo_digitos = "".join(ch for ch in value if ch.isdigit())
        if len(solo_digitos) < 8:
            raise ValueError("El número de WhatsApp debe tener al menos 8 dígitos")
        return solo_digitos


class ConfiguracionResponse(BaseModel):
    id: int
    whatsapp_ventas: str
    telefono_footer: str
    correo_footer: str

    hero_titulo: str
    hero_subtitulo: str
    hero_img_pc: str | None = None
    hero_img_movil: str | None = None

    duo_titulo: str
    duo_subtitulo: str
    duo_img_pc: str | None = None
    duo_img_movil: str | None = None

    trio_titulo: str
    trio_subtitulo: str
    trio_img_pc: str | None = None
    trio_img_movil: str | None = None

    efecto_hero: str
    actualizado_en: datetime

    model_config = ConfigDict(from_attributes=True)