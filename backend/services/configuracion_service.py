from fastapi import HTTPException
from sqlalchemy.orm import Session

from models.configuracion import ConfiguracionSitio
from schemas.configuracion import ConfiguracionUpdate, SlotImagen
from services import upload_service

SLOT_A_COLUMNA: dict[SlotImagen, tuple[str, int]] = {
    "hero_pc": ("hero_img_pc", 1440),
    "hero_movil": ("hero_img_movil", 800),
    "duo_pc": ("duo_img_pc", 1280),
    "duo_movil": ("duo_img_movil", 800),
    "trio_pc": ("trio_img_pc", 1280),
    "trio_movil": ("trio_img_movil", 800),
}


def obtener_o_crear_configuracion(db: Session) -> ConfiguracionSitio:
    config = db.get(ConfiguracionSitio, 1)
    if config is None:
        config = ConfiguracionSitio(id=1)
        db.add(config)
        db.commit()
        db.refresh(config)
    return config


def actualizar_configuracion(db: Session, datos: ConfiguracionUpdate) -> ConfiguracionSitio:
    config = obtener_o_crear_configuracion(db)
    cambios = datos.model_dump(exclude_unset=True)

    if not cambios:
        raise HTTPException(status_code=400, detail="Debes enviar al menos un campo para actualizar")

    for campo, valor in cambios.items():
        if valor is None:
            raise HTTPException(status_code=400, detail=f"El campo '{campo}' no puede ser nulo")
        setattr(config, campo, valor)

    db.commit()
    db.refresh(config)
    return config


def actualizar_imagen_slot(
    db: Session,
    slot: SlotImagen,
    nueva_ruta: str | None,
) -> ConfiguracionSitio:
    config = obtener_o_crear_configuracion(db)
    columna, _ = SLOT_A_COLUMNA[slot]
    imagen_anterior = getattr(config, columna)

    setattr(config, columna, nueva_ruta)
    db.commit()
    db.refresh(config)

    upload_service.eliminar_imagen(imagen_anterior)
    return config