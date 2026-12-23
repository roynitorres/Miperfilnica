import { buildImageUrl } from "./config.js";

const SLOT_META = {
  hero_pc: { field: "hero_img_pc", fallback: "../img/hero.jpg" },
  hero_movil: { field: "hero_img_movil", fallback: "../img/hero-mobile.webp" },
  duo_pc: { field: "duo_img_pc", fallback: "../img/banner-duo.jpg" },
  duo_movil: { field: "duo_img_movil", fallback: "../img/banner-duo-mobile.webp" },
  trio_pc: { field: "trio_img_pc", fallback: "../img/banner-trio.jpg" },
  trio_movil: { field: "trio_img_movil", fallback: "../img/banner-trio-mobile.webp" },
};

let apiFetchRef = null;
let showToastRef = null;
let savedConfig = null;
let selectedEffect = "ninguno";
let previewMode = "pc"; // "pc" | "movil"
let initialized = false;

const cfgEl = {};

function cacheElements() {
  cfgEl.errorBox = document.getElementById("config-error");
  cfgEl.whatsapp = document.getElementById("cfg-whatsapp");
  cfgEl.telefono = document.getElementById("cfg-telefono");
  cfgEl.correo = document.getElementById("cfg-correo");

  cfgEl.heroTitulo = document.getElementById("cfg-hero-titulo");
  cfgEl.heroSub = document.getElementById("cfg-hero-subtitulo");
  cfgEl.duoTitulo = document.getElementById("cfg-duo-titulo");
  cfgEl.duoSub = document.getElementById("cfg-duo-subtitulo");
  cfgEl.trioTitulo = document.getElementById("cfg-trio-titulo");
  cfgEl.trioSub = document.getElementById("cfg-trio-subtitulo");

  cfgEl.effectPills = document.querySelectorAll("#cfg-effect-pills .effect-pill");
  cfgEl.previewModeBtns = document.querySelectorAll("#cfg-preview-mode .preview-mode-btn");
  cfgEl.miniBrowser = document.getElementById("cfg-mini-browser");
  cfgEl.previewDeviceTag = document.getElementById("cfg-preview-device-tag");

  cfgEl.prevHeroBg = document.getElementById("cfg-prev-hero-bg");
  cfgEl.prevHeroTitulo = document.getElementById("cfg-prev-hero-titulo");
  cfgEl.prevHeroSub = document.getElementById("cfg-prev-hero-subtitulo");

  cfgEl.prevDuoBg = document.getElementById("cfg-prev-duo-bg");
  cfgEl.prevDuoTitulo = document.getElementById("cfg-prev-duo-titulo");
  cfgEl.prevDuoSub = document.getElementById("cfg-prev-duo-subtitulo");

  cfgEl.prevTrioBg = document.getElementById("cfg-prev-trio-bg");
  cfgEl.prevTrioTitulo = document.getElementById("cfg-prev-trio-titulo");
  cfgEl.prevTrioSub = document.getElementById("cfg-prev-trio-subtitulo");

  cfgEl.prevTelefono = document.getElementById("cfg-prev-telefono");
  cfgEl.prevCorreo = document.getElementById("cfg-prev-correo");

  cfgEl.btnDiscard = document.getElementById("cfg-btn-discard");
  cfgEl.btnSave = document.getElementById("cfg-btn-save");
}

function showConfigError(msg) {
  if (!cfgEl.errorBox) return;
  cfgEl.errorBox.textContent = msg;
  cfgEl.errorBox.classList.remove("hidden");
}

function hideConfigError() {
  if (!cfgEl.errorBox) return;
  cfgEl.errorBox.textContent = "";
  cfgEl.errorBox.classList.add("hidden");
}

function getSlotImageUrl(slot) {
  const meta = SLOT_META[slot];
  if (!meta) return "";
  const customPath = savedConfig ? savedConfig[meta.field] : null;
  return customPath ? buildImageUrl(customPath) : meta.fallback;
}

function renderSlotThumbs() {
  Object.entries(SLOT_META).forEach(([slot, meta]) => {
    const thumb = document.getElementById(`cfg-thumb-${slot}`);
    const resetBtn = document.querySelector(`.cfg-btn-reset[data-slot="${slot}"]`);
    const customPath = savedConfig ? savedConfig[meta.field] : null;
    const url = getSlotImageUrl(slot);

    if (thumb) {
      thumb.replaceChildren();
      const img = document.createElement("img");
      img.src = url;
      img.alt = slot;
      img.addEventListener("error", () => {
        thumb.replaceChildren();
        thumb.textContent = slot.includes("movil") ? "Móvil" : "PC";
      });
      thumb.appendChild(img);
    }

    if (resetBtn) {
      resetBtn.classList.toggle("hidden", !customPath);
    }
  });
}

function updateConfigPreview() {
  if (!cfgEl.miniBrowser) return;

  const isMobile = previewMode === "movil";
  cfgEl.miniBrowser.classList.toggle("mode-movil", isMobile);
  if (cfgEl.previewDeviceTag) {
    cfgEl.previewDeviceTag.textContent = isMobile ? "Móvil" : "PC";
  }

  cfgEl.prevHeroTitulo.textContent = cfgEl.heroTitulo.value.trim() || "Tu entretenimiento favorito al mejor precio";
  cfgEl.prevHeroSub.textContent = cfgEl.heroSub.value.trim() || "Consulta precios en Córdobas en Nicaragua.";
  cfgEl.prevDuoTitulo.textContent = cfgEl.duoTitulo.value.trim() || "Lleva 2 plataformas y ahorra";
  cfgEl.prevDuoSub.textContent = cfgEl.duoSub.value.trim() || "Arma tu Combo ×2 con tus plataformas favoritas.";
  cfgEl.prevTrioTitulo.textContent = cfgEl.trioTitulo.value.trim() || "3 plataformas juntas al mejor precio";
  cfgEl.prevTrioSub.textContent = cfgEl.trioSub.value.trim() || "Cine, series y música con nuestro mayor descuento.";
  cfgEl.prevTelefono.textContent = cfgEl.telefono.value.trim() || "+505 7614-5799";
  cfgEl.prevCorreo.textContent = cfgEl.correo.value.trim() || "contacto@miperfilnica.com";

  const heroUrl = getSlotImageUrl(isMobile ? "hero_movil" : "hero_pc");
  const duoUrl = getSlotImageUrl(isMobile ? "duo_movil" : "duo_pc");
  const trioUrl = getSlotImageUrl(isMobile ? "trio_movil" : "trio_pc");

  cfgEl.prevHeroBg.style.backgroundImage = `url("${heroUrl}")`;
  cfgEl.prevDuoBg.style.backgroundImage = `url("${duoUrl}")`;
  cfgEl.prevTrioBg.style.backgroundImage = `url("${trioUrl}")`;
}

function populateForm(data) {
  savedConfig = data;
  cfgEl.whatsapp.value = data.whatsapp_ventas || "";
  cfgEl.telefono.value = data.telefono_footer || "";
  cfgEl.correo.value = data.correo_footer || "";

  cfgEl.heroTitulo.value = data.hero_titulo || "";
  cfgEl.heroSub.value = data.hero_subtitulo || "";
  cfgEl.duoTitulo.value = data.duo_titulo || "";
  cfgEl.duoSub.value = data.duo_subtitulo || "";
  cfgEl.trioTitulo.value = data.trio_titulo || "";
  cfgEl.trioSub.value = data.trio_subtitulo || "";

  selectedEffect = data.efecto_hero || "ninguno";
  cfgEl.effectPills.forEach((pill) => {
    pill.classList.toggle("active", pill.dataset.effect === selectedEffect);
  });

  renderSlotThumbs();
  updateConfigPreview();
}

async function uploadSlotImage(slot, file, inputEl) {
  hideConfigError();
  const tiposValidos = ["image/jpeg", "image/png", "image/webp"];
  if (!tiposValidos.includes(file.type)) {
    showConfigError("Solo se permiten imágenes JPG, PNG o WEBP.");
    inputEl.value = "";
    return;
  }
  if (file.size > 2 * 1024 * 1024) {
    showConfigError("La imagen supera el máximo permitido de 2 MB.");
    inputEl.value = "";
    return;
  }

  const btn = document.querySelector(`.cfg-btn-upload[data-slot="${slot}"]`);
  const originalHtml = btn ? btn.textContent : "";
  if (btn) {
    btn.disabled = true;
    btn.textContent = "Subiendo...";
  }

  try {
    const formData = new FormData();
    formData.append("archivo", file);

    const res = await apiFetchRef(`/api/configuracion/imagen/${slot}`, {
      method: "POST",
      body: formData,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showConfigError(data.detail || "No se pudo subir la imagen.");
      return;
    }

    savedConfig = data;
    renderSlotThumbs();
    updateConfigPreview();
    showToastRef("Imagen convertida a WebP y actualizada");
  } catch (err) {
    if (err.message !== "Sesión expirada") {
      showConfigError("Error de conexión al subir la imagen.");
    }
  } finally {
    inputEl.value = "";
    if (btn) {
      btn.disabled = false;
      btn.textContent = originalHtml;
    }
  }
}

async function resetSlotImage(slot) {
  if (!window.confirm("¿Volver a la imagen oficial por defecto en este espacio?")) return;
  hideConfigError();

  try {
    const res = await apiFetchRef(`/api/configuracion/imagen/${slot}`, {
      method: "DELETE",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showConfigError(data.detail || "No se pudo restaurar la imagen.");
      return;
    }

    savedConfig = data;
    renderSlotThumbs();
    updateConfigPreview();
    showToastRef("Imagen restaurada a la versión oficial");
  } catch (err) {
    if (err.message !== "Sesión expirada") {
      showConfigError("Error de conexión al restaurar la imagen.");
    }
  }
}

async function saveConfigTexts() {
  hideConfigError();

  const payload = {
    whatsapp_ventas: cfgEl.whatsapp.value.trim(),
    telefono_footer: cfgEl.telefono.value.trim(),
    correo_footer: cfgEl.correo.value.trim(),
    hero_titulo: cfgEl.heroTitulo.value.trim(),
    hero_subtitulo: cfgEl.heroSub.value.trim(),
    duo_titulo: cfgEl.duoTitulo.value.trim(),
    duo_subtitulo: cfgEl.duoSub.value.trim(),
    trio_titulo: cfgEl.trioTitulo.value.trim(),
    trio_subtitulo: cfgEl.trioSub.value.trim(),
    efecto_hero: selectedEffect,
  };

  cfgEl.btnSave.disabled = true;
  const textoOriginal = cfgEl.btnSave.textContent;
  cfgEl.btnSave.textContent = "Guardando...";

  try {
    const res = await apiFetchRef("/api/configuracion", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showConfigError(data.detail || "Revisa los campos de configuración.");
      return;
    }

    populateForm(data);
    showToastRef("Configuración guardada correctamente");
  } catch (err) {
    if (err.message !== "Sesión expirada") {
      showConfigError("Error de conexión al guardar la configuración.");
    }
  } finally {
    cfgEl.btnSave.disabled = false;
    cfgEl.btnSave.textContent = textoOriginal;
  }
}

export function initConfigPanel({ apiFetch, showToast }) {
  if (initialized) return;
  initialized = true;
  apiFetchRef = apiFetch;
  showToastRef = showToast;
  cacheElements();

  const liveInputs = [
    cfgEl.whatsapp,
    cfgEl.telefono,
    cfgEl.correo,
    cfgEl.heroTitulo,
    cfgEl.heroSub,
    cfgEl.duoTitulo,
    cfgEl.duoSub,
    cfgEl.trioTitulo,
    cfgEl.trioSub,
  ];
  liveInputs.forEach((inp) => inp?.addEventListener("input", updateConfigPreview));

  cfgEl.effectPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      selectedEffect = pill.dataset.effect;
      cfgEl.effectPills.forEach((p) => p.classList.toggle("active", p === pill));
    });
  });

  cfgEl.previewModeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      previewMode = btn.dataset.mode;
      cfgEl.previewModeBtns.forEach((b) => b.classList.toggle("active", b === btn));
      updateConfigPreview();
    });
  });

  document.querySelectorAll(".cfg-btn-upload").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = document.querySelector(`.cfg-file-input[data-slot="${btn.dataset.slot}"]`);
      input?.click();
    });
  });

  document.querySelectorAll(".cfg-file-input").forEach((input) => {
    input.addEventListener("change", () => {
      const file = input.files[0];
      if (file) uploadSlotImage(input.dataset.slot, file, input);
    });
  });

  document.querySelectorAll(".cfg-btn-reset").forEach((btn) => {
    btn.addEventListener("click", () => resetSlotImage(btn.dataset.slot));
  });

  cfgEl.btnDiscard?.addEventListener("click", () => {
    hideConfigError();
    if (savedConfig) populateForm(savedConfig);
    showToastRef("Cambios descartados");
  });

  cfgEl.btnSave?.addEventListener("click", saveConfigTexts);
}

export async function loadConfigPanel() {
  hideConfigError();
  try {
    const res = await apiFetchRef("/api/configuracion");
    if (!res.ok) throw new Error();
    const data = await res.json();
    populateForm(data);
  } catch (err) {
    if (err.message !== "Sesión expirada") {
      showConfigError("No se pudo cargar la configuración del sitio.");
    }
  }
}