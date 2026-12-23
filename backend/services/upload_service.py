from io import BytesIO
from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException, UploadFile
from PIL import Image, UnidentifiedImageError

from core.config import settings

FORMATOS_PERMITIDOS = {
    "JPEG": ".jpg",
    "PNG": ".png",
    "WEBP": ".webp",
}


async def guardar_imagen(archivo: UploadFile) -> str:
    # Leemos como máximo 2 MB + 1 byte para evitar saturar la RAM con archivos enormes
    contenido = await archivo.read(settings.max_image_size_bytes + 1)

    if not contenido:
        raise HTTPException(status_code=400, detail="El archivo está vacío")

    if len(contenido) > settings.max_image_size_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"La imagen supera el máximo permitido de {settings.MAX_IMAGE_SIZE_MB} MB",
        )

    # Validación real del contenido de la imagen (no confiamos solo en la extensión)
    try:
        with Image.open(BytesIO(contenido)) as img:
            formato = img.format
            img.verify()
    except (UnidentifiedImageError, OSError):
        raise HTTPException(
            status_code=400,
            detail="El archivo no es una imagen válida (solo JPG, PNG o WEBP)",
        )

    if formato not in FORMATOS_PERMITIDOS:
        raise HTTPException(
            status_code=400,
            detail="Formato no permitido. Usa únicamente JPG, PNG o WEBP",
        )

    extension = FORMATOS_PERMITIDOS[formato]
    nombre_unico = f"{uuid4().hex}{extension}"

    settings.upload_path.mkdir(parents=True, exist_ok=True)
    destino = settings.upload_path / nombre_unico
    destino.write_bytes(contenido)

    return f"uploads/{nombre_unico}"


def eliminar_imagen(ruta_relativa: str | None) -> None:
    if not ruta_relativa:
        return

    # Solo tomamos el nombre del archivo para evitar ataques de Path Traversal (../)
    nombre_archivo = Path(ruta_relativa).name
    carpeta_uploads = settings.upload_path.resolve()
    ruta_objetivo = (carpeta_uploads / nombre_archivo).resolve()

    if ruta_objetivo.parent == carpeta_uploads and ruta_objetivo.is_file():
        ruta_objetivo.unlink(missing_ok=True)

async def guardar_imagen_webp(
    archivo: UploadFile,
    max_width: int = 1440,
    quality: int = 84,
) -> str:
    contenido = await archivo.read(settings.max_image_size_bytes + 1)

    if not contenido:
        raise HTTPException(status_code=400, detail="El archivo está vacío")

    if len(contenido) > settings.max_image_size_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"La imagen supera el máximo permitido de {settings.MAX_IMAGE_SIZE_MB} MB",
        )

    try:
        with Image.open(BytesIO(contenido)) as img:
            formato = img.format
            if formato not in FORMATOS_PERMITIDOS:
                raise HTTPException(
                    status_code=400,
                    detail="Formato no permitido. Usa únicamente JPG, PNG o WEBP",
                )

            img_convertida = img.convert("RGBA") if img.mode in ("RGBA", "LA", "P") else img.convert("RGB")
            if img_convertida.width > max_width:
                ratio = max_width / img_convertida.width
                nuevo_alto = max(1, int(img_convertida.height * ratio))
                img_convertida = img_convertida.resize(
                    (max_width, nuevo_alto), Image.Resampling.LANCZOS
                )

            nombre_unico = f"{uuid4().hex}.webp"
            settings.upload_path.mkdir(parents=True, exist_ok=True)
            destino = settings.upload_path / nombre_unico
            img_convertida.save(destino, "WEBP", quality=quality, method=6)
    except HTTPException:
        raise
    except (UnidentifiedImageError, OSError):
        raise HTTPException(
            status_code=400,
            detail="El archivo no es una imagen válida (solo JPG, PNG o WEBP)",
        )

    return f"uploads/{nombre_unico}"