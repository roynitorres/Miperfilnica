from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from models.producto import CategoriaProducto, Producto
from schemas.producto import ProductoCreate, ProductoUpdate
from services import upload_service


def listar_productos(
    db: Session,
    categoria: CategoriaProducto | None = None,
    solo_activos: bool = True,
) -> list[Producto]:
    consulta = select(Producto)

    if solo_activos:
        consulta = consulta.where(Producto.activo.is_(True))

    if categoria is not None:
        consulta = consulta.where(Producto.categoria == categoria)

    consulta = consulta.order_by(Producto.orden.asc(), Producto.id.asc())
    return list(db.scalars(consulta).all())


def obtener_producto_por_id(
    db: Session,
    producto_id: int,
    solo_activos: bool = False,
) -> Producto:
    producto = db.get(Producto, producto_id)
    if not producto or (solo_activos and not producto.activo):
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    return producto


def crear_producto(db: Session, datos: ProductoCreate) -> Producto:
    campos = datos.model_dump()

    if campos["categoria"] == CategoriaProducto.INDIVIDUAL:
        campos["plataformas_incluidas"] = None

    max_orden = db.scalar(
        select(func.coalesce(func.max(Producto.orden), 0)).where(
            Producto.categoria == campos["categoria"]
        )
    )
    campos["orden"] = (max_orden or 0) + 1

    nuevo_producto = Producto(**campos)
    db.add(nuevo_producto)
    db.commit()
    db.refresh(nuevo_producto)
    return nuevo_producto


def actualizar_producto(
    db: Session,
    producto_id: int,
    datos: ProductoUpdate,
) -> Producto:
    producto = obtener_producto_por_id(db, producto_id)
    cambios = datos.model_dump(exclude_unset=True)

    if not cambios:
        raise HTTPException(
            status_code=400,
            detail="Debes enviar al menos un campo para actualizar",
        )

    campos_no_nulos = {"nombre", "categoria", "precio", "duracion", "es_mas_vendido", "activo"}
    for campo in campos_no_nulos:
        if campo in cambios and cambios[campo] is None:
            raise HTTPException(
                status_code=400,
                detail=f"El campo '{campo}' no puede ser nulo",
            )

    for campo, valor in cambios.items():
        setattr(producto, campo, valor)

    if producto.categoria == CategoriaProducto.INDIVIDUAL:
        producto.plataformas_incluidas = None

    db.commit()
    db.refresh(producto)
    return producto


def actualizar_imagen_producto(
    db: Session,
    producto_id: int,
    nueva_ruta: str,
) -> Producto:
    producto = obtener_producto_por_id(db, producto_id)
    imagen_anterior = producto.imagen

    producto.imagen = nueva_ruta
    db.commit()
    db.refresh(producto)

    # Borramos la imagen vieja SOLO después de confirmar el cambio en la BD
    upload_service.eliminar_imagen(imagen_anterior)
    return producto


def eliminar_producto(db: Session, producto_id: int) -> Producto:
    producto = obtener_producto_por_id(db, producto_id)
    imagen_anterior = producto.imagen

    db.delete(producto)
    db.commit()

    upload_service.eliminar_imagen(imagen_anterior)
    return producto


def reordenar_productos(db: Session, ids: list[int]) -> None:
    productos = list(db.scalars(select(Producto).where(Producto.id.in_(ids))).all())
    mapa = {p.id: p for p in productos}

    if len(mapa) != len(ids):
        raise HTTPException(status_code=404, detail="Uno o más productos no existen")

    for posicion, prod_id in enumerate(ids, start=1):
        mapa[prod_id].orden = posicion

    db.commit()