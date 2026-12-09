from fastapi import APIRouter, Depends, File, Query, UploadFile
from sqlalchemy.orm import Session

from dependencies.auth import get_current_admin
from dependencies.db import get_db
from models.administrador import Administrador
from models.producto import CategoriaProducto
from schemas.producto import ProductoCreate, ProductoReordenar, ProductoResponse, ProductoUpdate
from services import producto_service, upload_service

router = APIRouter(prefix="/api/productos", tags=["Productos"])


# --- RUTAS PÚBLICAS (Vista Cliente) ---

@router.get("", response_model=list[ProductoResponse])
def listar_productos_publicos(
    categoria: CategoriaProducto | None = Query(default=None),
    db: Session = Depends(get_db),
):
    return producto_service.listar_productos(
        db=db,
        categoria=categoria,
        solo_activos=True,
    )


# --- RUTAS PRIVADAS (Panel Admin - Requieren Cookie JWT) ---
# Nota: /admin va ANTES de /{producto_id} para que FastAPI no confunda "admin" con un id numérico

@router.get("/admin", response_model=list[ProductoResponse])
def listar_productos_admin(
    categoria: CategoriaProducto | None = Query(default=None),
    db: Session = Depends(get_db),
    _admin: Administrador = Depends(get_current_admin),
):
    return producto_service.listar_productos(
        db=db,
        categoria=categoria,
        solo_activos=False,
    )


@router.get("/{producto_id}", response_model=ProductoResponse)
def obtener_producto(producto_id: int, db: Session = Depends(get_db)):
    return producto_service.obtener_producto_por_id(db, producto_id, solo_activos=True)


@router.post("", response_model=ProductoResponse, status_code=201)
def crear_producto(
    datos: ProductoCreate,
    db: Session = Depends(get_db),
    _admin: Administrador = Depends(get_current_admin),
):
    return producto_service.crear_producto(db, datos)

@router.patch("/reordenar")
def reordenar_productos(
    datos: ProductoReordenar,
    db: Session = Depends(get_db),
    _admin: Administrador = Depends(get_current_admin),
):
    producto_service.reordenar_productos(db, datos.ids)
    return {"mensaje": "Orden actualizado correctamente"}

@router.patch("/{producto_id}", response_model=ProductoResponse)
def actualizar_producto(
    producto_id: int,
    datos: ProductoUpdate,
    db: Session = Depends(get_db),
    _admin: Administrador = Depends(get_current_admin),
):
    return producto_service.actualizar_producto(db, producto_id, datos)


@router.post("/{producto_id}/imagen", response_model=ProductoResponse)
async def subir_imagen_producto(
    producto_id: int,
    archivo: UploadFile = File(...),
    db: Session = Depends(get_db),
    _admin: Administrador = Depends(get_current_admin),
):
    # Primero verificamos que el producto exista antes de guardar el archivo en disco
    producto_service.obtener_producto_por_id(db, producto_id)
    nueva_ruta = await upload_service.guardar_imagen(archivo)
    try:
        return producto_service.actualizar_imagen_producto(db, producto_id, nueva_ruta)
    except Exception:
        upload_service.eliminar_imagen(nueva_ruta)
        raise


@router.delete("/{producto_id}")
def eliminar_producto(
    producto_id: int,
    db: Session = Depends(get_db),
    _admin: Administrador = Depends(get_current_admin),
):
    eliminado = producto_service.eliminar_producto(db, producto_id)
    return {"mensaje": "Producto eliminado", "id": eliminado.id}