from datetime import datetime

from sqlalchemy import DateTime, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from database.connection import Base


class ConfiguracionSitio(Base):
    __tablename__ = "configuracion_sitio"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)

    # Contacto
    whatsapp_ventas: Mapped[str] = mapped_column(String(25), nullable=False, default="50576145799")
    telefono_footer: Mapped[str] = mapped_column(String(30), nullable=False, default="+505 7614-5799")
    correo_footer: Mapped[str] = mapped_column(
        String(120), nullable=False, default="contacto@miperfilnica.com"
    )

    # Hero Section
    hero_titulo: Mapped[str] = mapped_column(
        String(160), nullable=False, default="Tu entretenimiento favorito al mejor precio"
    )
    hero_subtitulo: Mapped[str] = mapped_column(
        String(300),
        nullable=False,
        default="Consulta precios en Córdobas de perfiles individuales y combos en Nicaragua. Atención rápida y garantía todo el mes.",
    )
    hero_img_pc: Mapped[str | None] = mapped_column(String(255), nullable=True)
    hero_img_movil: Mapped[str | None] = mapped_column(String(255), nullable=True)

    # Banner Combos ×2
    duo_titulo: Mapped[str] = mapped_column(
        String(160), nullable=False, default="Lleva 2 plataformas y ahorra hasta 20% cada mes"
    )
    duo_subtitulo: Mapped[str] = mapped_column(
        String(300),
        nullable=False,
        default="Arma tu Combo ×2 con tus plataformas favoritas desde C$230 / 30 días, entrega rápida y garantía completa.",
    )
    duo_img_pc: Mapped[str | None] = mapped_column(String(255), nullable=True)
    duo_img_movil: Mapped[str | None] = mapped_column(String(255), nullable=True)

    # Banner Combos ×3
    trio_titulo: Mapped[str] = mapped_column(
        String(160), nullable=False, default="3 plataformas juntas al mejor precio del mes"
    )
    trio_subtitulo: Mapped[str] = mapped_column(
        String(300),
        nullable=False,
        default="Cine, series y música desde C$300 / 30 días con nuestro mayor descuento en MiperfilNica.",
    )
    trio_img_pc: Mapped[str | None] = mapped_column(String(255), nullable=True)
    trio_img_movil: Mapped[str | None] = mapped_column(String(255), nullable=True)

    # Efecto sutil opcional en Hero ("ninguno", "nieve", "destellos")
    efecto_hero: Mapped[str] = mapped_column(String(20), nullable=False, default="ninguno")

    actualizado_en: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )