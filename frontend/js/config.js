// Configuración central de MiperfilNica
// En local apunta a FastAPI (puerto 8000); en producción (miperfilnica.com) usa rutas relativas vía Nginx
const IS_LOCAL =
  window.location.hostname === "127.0.0.1" ||
  window.location.hostname === "localhost" ||
  window.location.protocol === "file:";

export const CONFIG = {
  API_BASE_URL: IS_LOCAL ? "http://127.0.0.1:8000" : "",
  WHATSAPP_NUMBER: "50576145799", // Cambia aquí tu número real de WhatsApp (505 + 8 dígitos)
  BRAND_NAME: "MiperfilNica",
};

export function buildImageUrl(rutaImagen) {
  if (!rutaImagen) return null;
  if (rutaImagen.startsWith("http://") || rutaImagen.startsWith("https://")) {
    return rutaImagen;
  }
  const rutaLimpia = rutaImagen.replace(/^\/+/, "");
  return `${CONFIG.API_BASE_URL}/${rutaLimpia}`;
}

export function buildWhatsAppUrl(mensaje) {
  return `https://wa.me/${CONFIG.WHATSAPP_NUMBER}?text=${encodeURIComponent(mensaje)}`;
}

export function formatCordobas(precio) {
  const numero = Number(precio);
  if (Number.isNaN(numero)) return `C$${precio}`;
  return Number.isInteger(numero) ? `C$${numero}` : `C$${numero.toFixed(2)}`;
}