from fastapi import APIRouter, Depends, File, UploadFile
from sqlalchemy.orm import Session

from dependencies.auth import get_current_admin
from dependencies.db import get_db
from models.administrador import Administrador
from schemas.configuracion import ConfiguracionResponse, ConfiguracionUpdate, SlotImagen
from services import configuracion_service, upload_service

router = APIRouter(prefix="/api/configuracion", tags=["Configuración"])


@router.get("", response_model=ConfiguracionResponse)
def obtener_configuracion(db: Session = Depends(get_db)):
    return configuracion_service.obtener_o_crear_configuracion(db)


@router.patch("", response_model=ConfiguracionResponse)
def actualizar_configuracion(
    datos: ConfiguracionUpdate,
    db: Session = Depends(get_db),
    _admin: Administrador = Depends(get_current_admin),
):
    return configuracion_service.actualizar_configuracion(db, datos)


@router.post("/imagen/{slot}", response_model=ConfiguracionResponse)
async def subir_imagen_configuracion(
    slot: SlotImagen,
    archivo: UploadFile = File(...),
    db: Session = Depends(get_db),
    _admin: Administrador = Depends(get_current_admin),
):
    _, max_width = configuracion_service.SLOT_A_COLUMNA[slot]
    nueva_ruta = await upload_service.guardar_imagen_webp(archivo, max_width=max_width)
    try:
        return configuracion_service.actualizar_imagen_slot(db, slot, nueva_ruta)
    except Exception:
        upload_service.eliminar_imagen(nueva_ruta)
        raise


@router.delete("/imagen/{slot}", response_model=ConfiguracionResponse)
def restaurar_imagen_oficial(
    slot: SlotImagen,
    db: Session = Depends(get_db),
    _admin: Administrador = Depends(get_current_admin),
):
    return configuracion_service.actualizar_imagen_slot(db, slot, None)