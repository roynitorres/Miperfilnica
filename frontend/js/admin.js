import { CONFIG, buildImageUrl, formatCordobas } from "./config.js";
import { initConfigPanel, loadConfigPanel } from "./admin-config.js?v=1";

const CATEGORY_META = {
  Individual: {
    categoryLabel: "Perfil Individual",
    headerTitle: "Administración de Perfiles Individuales",
    headerSub: "Gestiona precios e imágenes de tus perfiles. Estos alimentan el selector de combos.",
    listTitle: "Perfiles Individuales",
    btnTop: " Agregar Nuevo Perfil",
    btnBottom: " Agregar Nuevo Perfil",
    noun: "Perfil",
    thumbTag: "×1",
    placeholderTag: "PERFIL",
    maxPlatforms: 0,
  },
  "Dúo": {
    categoryLabel: "Dúo (Combo ×2)",
    headerTitle: "Administración de Combos ×2",
    headerSub: "Haz scroll en la lista izquierda y arma combos desde tus perfiles individuales con descuento en C$.",
    listTitle: "Combos ×2",
    btnTop: " Agregar Nuevo Combo",
    btnBottom: " Agregar Nuevo Combo ×2",
    noun: "Combo",
    thumbTag: "×2",
    placeholderTag: "COMBO ×2",
    maxPlatforms: 2,
  },
  "Trío": {
    categoryLabel: "Trío (Combo ×3)",
    headerTitle: "Administración de Combos ×3",
    headerSub: "Combina hasta 3 perfiles individuales, aplica descuento en C$ y mira el resultado en vivo.",
    listTitle: "Combos ×3",
    btnTop: " Agregar Nuevo Trío",
    btnBottom: " Agregar Nuevo Combo ×3",
    noun: "Combo ×3",
    thumbTag: "×3",
    placeholderTag: "COMBO ×3",
    maxPlatforms: 3,
  },
};

const THUMB_COLORS = ["#2635da", "#3c46f3", "#047857", "#1c2453", "#b45309", "#7c3aed"];

const state = {
  productos: [],
  activeCategory: "Individual",
  editingId: null, // null = modo crear nuevo
  draggedId: null, // Drag & Drop en PC
  plataformas: [],
  currentImagePath: null,
  pendingFile: null,
  pendingObjectUrl: null,
};

// Referencias DOM
const el = {
  adminLayout: document.getElementById("admin-layout"),
  btnSidebarToggle: document.getElementById("btn-sidebar-toggle"),
  sidebarBtns: document.querySelectorAll(".sidebar-btn"),
  btnLogout: document.getElementById("btn-logout"),
  catalogView: document.getElementById("catalog-view"),
  configView: document.getElementById("config-view"),

  sectionTitle: document.getElementById("section-title"),
  sectionSubtitle: document.getElementById("section-subtitle"),
  btnNewTop: document.getElementById("btn-new-top"),

  listTitle: document.getElementById("list-title"),
  listStats: document.getElementById("list-stats"),
  productList: document.getElementById("product-list"),
  btnNewBottom: document.getElementById("btn-new-bottom"),

  editorTitle: document.getElementById("editor-title"),
  editorPill: document.getElementById("editor-pill"),
  editorError: document.getElementById("editor-error"),
  form: document.getElementById("product-form"),
  labelNombre: document.getElementById("label-nombre"),
  fieldNombre: document.getElementById("field-nombre"),
  fieldCategoriaDisplay: document.getElementById("field-categoria-display"),
  fieldCategoria: document.getElementById("field-categoria"),
  fieldDuracion: document.getElementById("field-duracion"),

  platformsSection: document.getElementById("platforms-section"),
  platformLimitBadge: document.getElementById("platform-limit-badge"),
  platformsList: document.getElementById("platforms-list"),
  selectIndividualProfile: document.getElementById("select-individual-profile"),
  btnAddPlatform: document.getElementById("btn-add-platform"),
  comboSubtotalDisplay: document.getElementById("combo-subtotal-display"),
  fieldDescuento: document.getElementById("field-descuento"),

  fieldPrecio: document.getElementById("field-precio"),
  precioDuracionSuffix: document.getElementById("precio-duracion-suffix"),
  savingsPill: document.getElementById("savings-pill"),

  editorThumb: document.getElementById("editor-thumb"),
  fieldImagen: document.getElementById("field-imagen"),
  btnPickImage: document.getElementById("btn-pick-image"),
  imageFileLabel: document.getElementById("image-file-label"),

  fieldActivo: document.getElementById("field-activo"),
  fieldMasVendido: document.getElementById("field-mas-vendido"),

  previewImg: document.getElementById("preview-img"),
  previewPlaceholder: document.getElementById("preview-placeholder"),
  previewPlaceholderTitle: document.getElementById("preview-placeholder-title"),
  previewCard: document.getElementById("preview-card"),
  previewFeaturedHeader: document.getElementById("preview-featured-header"),
  previewTitle: document.getElementById("preview-title"),
  previewPrice: document.getElementById("preview-price"),
  previewDuration: document.getElementById("preview-duration"),
  previewPlatforms: document.getElementById("preview-platforms"),

  btnCancel: document.getElementById("btn-cancel"),
  btnSave: document.getElementById("btn-save"),
  toast: document.getElementById("toast"),
};

// =========================================================
// UTILIDADES (SIDEBAR TOGGLE, TOAST, ERRORES, FETCH)
// =========================================================
function initSidebarToggle() {
  if (!el.adminLayout || !el.btnSidebarToggle) return;
  const toggleIcon = document.getElementById("sidebar-toggle-icon");

  const applyCollapsed = (collapsed) => {
    el.adminLayout.classList.toggle("sidebar-collapsed", collapsed);
    if (toggleIcon) {
      toggleIcon.className = collapsed
        ? "bi bi-chevron-double-right"
        : "bi bi-chevron-double-left";
    }
    el.btnSidebarToggle.title = collapsed ? "Expandir menú" : "Contraer menú";
    localStorage.setItem("miperfilnica_sidebar_collapsed", collapsed ? "1" : "0");
  };

  const saved = localStorage.getItem("miperfilnica_sidebar_collapsed");
  const initialCollapsed = saved === "1" || (saved === null && window.innerWidth <= 820);
  applyCollapsed(initialCollapsed);

  el.btnSidebarToggle.addEventListener("click", () => {
    const isCollapsed = el.adminLayout.classList.contains("sidebar-collapsed");
    applyCollapsed(!isCollapsed);
  });
}

let toastTimer = null;
function showToast(mensaje, tipo = "success") {
  el.toast.textContent = mensaje;
  el.toast.className = `toast ${tipo}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.toast.classList.add("hidden");
  }, 3200);
}

function showEditorError(mensaje) {
  el.editorError.textContent = mensaje;
  el.editorError.classList.remove("hidden");
}

function hideEditorError() {
  el.editorError.textContent = "";
  el.editorError.classList.add("hidden");
}

async function apiFetch(path, options = {}) {
  const res = await fetch(`${CONFIG.API_BASE_URL}${path}`, {
    ...options,
    credentials: "include",
  });

  if (res.status === 401) {
    window.location.href = "./login.html";
    throw new Error("Sesión expirada");
  }

  return res;
}

function clearPendingImage() {
  if (state.pendingObjectUrl) {
    URL.revokeObjectURL(state.pendingObjectUrl);
    state.pendingObjectUrl = null;
  }
  state.pendingFile = null;
  el.fieldImagen.value = "";
  el.imageFileLabel.textContent = "JPG, PNG o WEBP • Máx. 2 MB";
}

// =========================================================
// 1. SIDEBAR Y LISTA DE PRODUCTOS (CARD 1)
// =========================================================
function getCategoryProducts() {
  return state.productos
    .filter((p) => p.categoria === state.activeCategory)
    .sort((a, b) => (a.orden ?? a.id) - (b.orden ?? b.id) || a.id - b.id);
}

async function saveCategoryOrder(orderedItems) {
  orderedItems.forEach((item, index) => {
    item.orden = index + 1;
  });
  renderProductList();

  try {
    const res = await apiFetch("/api/productos/reordenar", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: orderedItems.map((p) => p.id) }),
    });
    if (!res.ok) throw new Error();
    showToast("Orden actualizado en la tienda");
  } catch (err) {
    if (err.message !== "Sesión expirada") {
      showToast("No se pudo guardar el nuevo orden", "error");
      await fetchAllProducts();
      renderProductList();
    }
  }
}

function handleDropReorder(draggedId, targetId, insertAfter) {
  if (draggedId === targetId) return;
  const items = getCategoryProducts();
  const fromIdx = items.findIndex((p) => p.id === draggedId);
  if (fromIdx < 0) return;

  const [moved] = items.splice(fromIdx, 1);
  let toIdx = items.findIndex((p) => p.id === targetId);
  if (toIdx < 0) return;
  if (insertAfter) toIdx += 1;

  items.splice(toIdx, 0, moved);
  saveCategoryOrder(items);
}

function getIndividualProfiles() {
  return state.productos.filter((p) => p.categoria === "Individual");
}

function findIndividualPrice(nombre) {
  const limpio = String(nombre || "").trim().toLowerCase();
  const found = getIndividualProfiles().find((p) => p.nombre.trim().toLowerCase() === limpio);
  return found ? Number(found.precio) : 0;
}

function getComboSubtotal() {
  return state.plataformas.reduce((sum, name) => sum + findIndividualPrice(name), 0);
}

function getMaxPlatforms(cat = el.fieldCategoria.value) {
  return (CATEGORY_META[cat] || CATEGORY_META.Individual).maxPlatforms;
}

function setActiveCategory(categoria, autoSelectFirst = true) {
  state.activeCategory = categoria;

  el.sidebarBtns.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.category === categoria);
  });

  const esConfig = categoria === "Configuracion";
  el.catalogView?.classList.toggle("hidden", esConfig);
  el.configView?.classList.toggle("hidden", !esConfig);
  el.btnNewTop?.classList.toggle("hidden", esConfig);

  if (esConfig) {
    el.sectionTitle.textContent = "Configuración de la Página";
    el.sectionSubtitle.textContent =
      "Personaliza imágenes (PC y Móvil), títulos, subtítulos, WhatsApp, teléfono y correo de miperfilnica.com.";
    loadConfigPanel();
    return;
  }

  const meta = CATEGORY_META[categoria] || CATEGORY_META.Individual;

  el.sectionTitle.textContent = meta.headerTitle;
  el.sectionSubtitle.textContent = meta.headerSub;
  el.btnNewTop.textContent = meta.btnTop;
  el.btnNewBottom.textContent = meta.btnBottom;

  renderProductList();

  if (autoSelectFirst) {
    const items = getCategoryProducts();
    if (items.length > 0) {
      loadProductIntoEditor(items[0]);
    } else {
      startCreateMode();
    }
  }
}

function renderProductList() {
  const meta = CATEGORY_META[state.activeCategory];
  const items = getCategoryProducts();

  const activos = items.filter((p) => p.activo).length;
  const ocultos = items.length - activos;

  el.listTitle.textContent = `${meta.listTitle} (${items.length})`;
  el.listStats.textContent = `${activos} ${activos === 1 ? "activo" : "activos"} • ${ocultos} ${ocultos === 1 ? "oculto" : "ocultos"}`;

  el.productList.replaceChildren();

  if (items.length === 0) {
    const empty = document.createElement("p");
    empty.className = "row-sub";
    empty.textContent = "Aún no hay productos en esta categoría. Usa el botón inferior para crear uno.";
    el.productList.appendChild(empty);
    return;
  }

    const isDesktop = window.matchMedia("(min-width: 821px)").matches;

  items.forEach((producto, idx) => {
    const row = document.createElement("div");
    row.className = producto.id === state.editingId ? "product-row selected" : "product-row";

    if (isDesktop) {
      row.draggable = true;

      row.addEventListener("dragstart", (e) => {
        state.draggedId = producto.id;
        row.classList.add("dragging");
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", String(producto.id));
      });

      row.addEventListener("dragend", () => {
        state.draggedId = null;
        row.classList.remove("dragging");
        el.productList.querySelectorAll(".product-row").forEach((r) => {
          r.classList.remove("drag-over-top", "drag-over-bottom");
        });
      });

      row.addEventListener("dragover", (e) => {
        e.preventDefault();
        if (state.draggedId === null || state.draggedId === producto.id) return;
        const rect = row.getBoundingClientRect();
        const isBottom = e.clientY > rect.top + rect.height / 2;
        row.classList.toggle("drag-over-bottom", isBottom);
        row.classList.toggle("drag-over-top", !isBottom);
      });

      row.addEventListener("dragleave", () => {
        row.classList.remove("drag-over-top", "drag-over-bottom");
      });

      row.addEventListener("drop", (e) => {
        e.preventDefault();
        const rect = row.getBoundingClientRect();
        const isBottom = e.clientY > rect.top + rect.height / 2;
        row.classList.remove("drag-over-top", "drag-over-bottom");
        if (state.draggedId !== null) {
          handleDropReorder(state.draggedId, producto.id, isBottom);
        }
      });
    }

    const left = document.createElement("div");
    left.className = "row-left";

    const dragHandle = document.createElement("span");
    dragHandle.className = "drag-handle";
    dragHandle.title = "Arrastra para cambiar posición";
    const gripIcon = document.createElement("i");
    gripIcon.className = "bi bi-grip-vertical";
    gripIcon.setAttribute("aria-hidden", "true");
    dragHandle.appendChild(gripIcon);

    const thumb = document.createElement("div");
    thumb.className = "row-thumb";
    thumb.style.backgroundColor = THUMB_COLORS[idx % THUMB_COLORS.length];

    const imgUrl = buildImageUrl(producto.imagen);
    if (imgUrl) {
      const img = document.createElement("img");
      img.src = imgUrl;
      img.alt = producto.nombre;
      img.addEventListener("error", () => {
        thumb.replaceChildren();
        thumb.textContent = meta.thumbTag;
      });
      thumb.appendChild(img);
    } else {
      thumb.textContent = meta.thumbTag;
    }

    const info = document.createElement("div");
    info.className = "row-info";

    const name = document.createElement("span");
    name.className = "row-name";
    name.textContent = producto.nombre;

    const sub = document.createElement("span");
    sub.className = "row-sub";
    let subText = producto.duracion;
    if (Array.isArray(producto.plataformas_incluidas) && producto.plataformas_incluidas.length > 0) {
      subText = producto.plataformas_incluidas.join(" + ");
    }
    if (producto.es_mas_vendido) {
      subText += " • ★";
    }
    sub.textContent = subText;

    info.append(name, sub);
    left.append(dragHandle, thumb, info);

    const controls = document.createElement("div");
    controls.className = "row-controls";

    const price = document.createElement("span");
    price.className = "row-price";
    price.textContent = formatCordobas(producto.precio);

    const switchLabel = document.createElement("label");
    switchLabel.className = "switch";
    switchLabel.title = producto.activo ? "Activo (visible)" : "Oculto";
    switchLabel.addEventListener("click", (e) => e.stopPropagation());

    const switchInput = document.createElement("input");
    switchInput.type = "checkbox";
    switchInput.checked = Boolean(producto.activo);
    switchInput.addEventListener("change", () => toggleProductoActivo(producto, switchInput));

    const slider = document.createElement("span");
    slider.className = "slider";
    switchLabel.append(switchInput, slider);

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "icon-btn";
    editBtn.title = "Editar";
    editBtn.textContent = "✏️";
    editBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      loadProductIntoEditor(producto);
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "icon-btn danger";
    delBtn.title = "Eliminar";
    delBtn.textContent = "🗑️";
    delBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      deleteProducto(producto);
    });

    controls.append(price, switchLabel, editBtn, delBtn);
    row.append(left, controls);

    row.addEventListener("click", () => loadProductIntoEditor(producto));
    el.productList.appendChild(row);
  });
}

// =========================================================
// 2. CONSTRUCTOR DE COMBOS + EDITOR + VISTA PREVIA EN VIVO
// =========================================================
function populateIndividualSelect() {
  const individuals = getIndividualProfiles();
  const maxPlat = getMaxPlatforms();
  const atLimit = maxPlat > 0 && state.plataformas.length >= maxPlat;

  el.selectIndividualProfile.replaceChildren();

  const placeholder = document.createElement("option");
  placeholder.value = "";
  if (individuals.length === 0) {
    placeholder.textContent = "Primero crea perfiles individuales...";
  } else if (atLimit) {
    placeholder.textContent = `Límite alcanzado (${maxPlat}/${maxPlat} plataformas)`;
  } else {
    placeholder.textContent = "Selecciona un perfil individual...";
  }
  el.selectIndividualProfile.appendChild(placeholder);

  individuals.forEach((ind) => {
    const alreadyAdded = state.plataformas.some(
      (p) => p.trim().toLowerCase() === ind.nombre.trim().toLowerCase()
    );
    const opt = document.createElement("option");
    opt.value = ind.nombre;
    opt.textContent = `${ind.nombre} — ${formatCordobas(ind.precio)}${alreadyAdded ? " (ya agregada)" : ""}`;
    opt.disabled = alreadyAdded;
    el.selectIndividualProfile.appendChild(opt);
  });

  el.selectIndividualProfile.disabled = atLimit || individuals.length === 0;
  el.btnAddPlatform.disabled = atLimit || individuals.length === 0;
}

function updateSavingsPill() {
  const cat = el.fieldCategoria.value;
  const subtotal = getComboSubtotal();
  const precioFinal = Number(el.fieldPrecio.value) || 0;
  const ahorro = Math.round((subtotal - precioFinal) * 100) / 100;

  if ((cat === "Dúo" || cat === "Trío") && subtotal > 0 && ahorro > 0) {
    el.savingsPill.textContent = `Ahorro ${formatCordobas(ahorro)}`;
    el.savingsPill.classList.remove("hidden");
  } else {
    el.savingsPill.classList.add("hidden");
  }
}

function recalculateComboPrice() {
  const cat = el.fieldCategoria.value;
  if (cat !== "Dúo" && cat !== "Trío") return;

  const subtotal = getComboSubtotal();
  const descuento = Math.max(0, Number(el.fieldDescuento.value) || 0);

  if (subtotal > 0) {
    const finalPrice = Math.max(1, Math.round((subtotal - descuento) * 100) / 100);
    el.fieldPrecio.value = String(finalPrice);
  }
  updateSavingsPill();
}

function renderEditablePlatforms() {
  const maxPlat = getMaxPlatforms();
  el.platformLimitBadge.textContent = `${state.plataformas.length} / ${maxPlat} seleccionadas`;
  el.platformsList.replaceChildren();

  if (state.plataformas.length === 0) {
    const empty = document.createElement("p");
    empty.className = "platforms-empty";
    empty.textContent = `Selecciona hasta ${maxPlat} perfiles individuales para armar este combo.`;
    el.platformsList.appendChild(empty);
  } else {
    state.plataformas.forEach((plat, idx) => {
      const indPrice = findIndividualPrice(plat);

      const chip = document.createElement("div");
      chip.className = "platform-chip";

      const left = document.createElement("div");
      left.className = "platform-chip-left";

      const check = document.createElement("span");
      check.className = "platform-chip-check";
      check.textContent = "✓";

      const label = document.createElement("span");
      label.className = "platform-chip-name";
      label.textContent = plat;

      left.append(check, label);

      const right = document.createElement("div");
      right.className = "platform-chip-right";

      const priceBadge = document.createElement("span");
      priceBadge.className = "platform-price-badge";
      priceBadge.textContent = indPrice > 0 ? formatCordobas(indPrice) : "Manual";

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "platform-remove";
      removeBtn.setAttribute("aria-label", `Quitar ${plat}`);
      removeBtn.textContent = "✕";
      removeBtn.addEventListener("click", () => {
        state.plataformas.splice(idx, 1);
        renderEditablePlatforms();
        recalculateComboPrice();
        updateLivePreview();
      });

      right.append(priceBadge, removeBtn);
      chip.append(left, right);
      el.platformsList.appendChild(chip);
    });
  }

  el.comboSubtotalDisplay.textContent = formatCordobas(getComboSubtotal());
  populateIndividualSelect();
  updateSavingsPill();
}

function addPlatformFromSelect() {
  const valor = el.selectIndividualProfile.value.trim();
  const maxPlat = getMaxPlatforms();
  if (!valor) return;

  const yaExiste = state.plataformas.some(
    (p) => p.trim().toLowerCase() === valor.toLowerCase()
  );
  if (yaExiste || state.plataformas.length >= maxPlat) return;

  state.plataformas.push(valor);
  renderEditablePlatforms();
  recalculateComboPrice();
  updateLivePreview();
}

function updateCategoryFormUI() {
  const cat = el.fieldCategoria.value;
  const meta = CATEGORY_META[cat] || CATEGORY_META.Individual;
  const esCombo = cat === "Dúo" || cat === "Trío";

  el.labelNombre.textContent = `Nombre del ${meta.noun} *`;
  el.fieldCategoriaDisplay.value = meta.categoryLabel;
  el.platformsSection.classList.toggle("hidden", !esCombo);

  if (state.editingId === null) {
    el.editorTitle.textContent = `➕ Nuevo ${meta.noun}`;
  } else {
    el.editorTitle.textContent = `✏️ Editar ${meta.noun}`;
  }

  if (esCombo) {
    renderEditablePlatforms();
  } else {
    el.savingsPill.classList.add("hidden");
  }
}

function renderEditorThumb() {
  const meta = CATEGORY_META[el.fieldCategoria.value] || CATEGORY_META.Individual;
  const imgSrc = state.pendingObjectUrl || buildImageUrl(state.currentImagePath);

  el.editorThumb.replaceChildren();
  if (imgSrc) {
    const img = document.createElement("img");
    img.src = imgSrc;
    img.alt = "Miniatura actual";
    img.addEventListener("error", () => {
      el.editorThumb.replaceChildren();
      el.editorThumb.textContent = meta.thumbTag;
    });
    el.editorThumb.appendChild(img);
  } else {
    el.editorThumb.textContent = meta.thumbTag;
  }
}

function updateLivePreview() {
  const nombre = el.fieldNombre.value.trim() || "Nombre del Producto";
  const categoria = el.fieldCategoria.value;
  const precio = el.fieldPrecio.value || "0";
  const duracion = el.fieldDuracion.value.trim() || "30 días";
  const esMasVendido = el.fieldMasVendido.checked;
  const esCombo = categoria === "Dúo" || categoria === "Trío";
  const meta = CATEGORY_META[categoria] || CATEGORY_META.Individual;

  el.precioDuracionSuffix.textContent = `/ ${duracion}`;
  el.previewTitle.textContent = nombre;
  el.previewPrice.textContent = formatCordobas(precio);
  el.previewDuration.textContent = `/ ${duracion}`;
  el.previewCard.classList.toggle("preview-featured", esMasVendido);
  el.previewFeaturedHeader.classList.toggle("hidden", !esMasVendido);

  const imgSrc = state.pendingObjectUrl || buildImageUrl(state.currentImagePath);
  if (imgSrc) {
    el.previewImg.src = imgSrc;
    el.previewImg.classList.remove("hidden");
    el.previewPlaceholder.classList.add("hidden");
  } else {
    el.previewImg.classList.add("hidden");
    el.previewPlaceholder.classList.remove("hidden");
    el.previewPlaceholderTitle.textContent =
      categoria === "Individual"
        ? nombre.split(" ")[0] || meta.placeholderTag
        : meta.placeholderTag;
  }

  el.previewPlatforms.replaceChildren();
  if (esCombo && state.plataformas.length > 0) {
    state.plataformas.forEach((plat) => {
      const li = document.createElement("li");
      const check = document.createElement("span");
      check.className = "check";
      check.textContent = "✓";
      const text = document.createElement("span");
      text.textContent = plat;
      li.append(check, text);
      el.previewPlatforms.appendChild(li);
    });
    el.previewPlatforms.classList.remove("hidden");
  } else {
    el.previewPlatforms.classList.add("hidden");
  }

  updateSavingsPill();
  renderEditorThumb();
}

function loadProductIntoEditor(producto) {
  hideEditorError();
  clearPendingImage();

  state.editingId = producto.id;
  state.currentImagePath = producto.imagen || null;
  state.plataformas = Array.isArray(producto.plataformas_incluidas)
    ? [...producto.plataformas_incluidas]
    : [];

  el.fieldNombre.value = producto.nombre;
  el.fieldCategoria.value = producto.categoria;
  el.fieldPrecio.value = Number(producto.precio);
  el.fieldDuracion.value = producto.duracion || "30 días";
  el.fieldActivo.checked = Boolean(producto.activo);
  el.fieldMasVendido.checked = Boolean(producto.es_mas_vendido);

  // Respeta el precio guardado; calcula el descuento implícito solo para mostrarlo
  const subtotal = getComboSubtotal();
  const precioGuardado = Number(producto.precio) || 0;
  const descImplicito = subtotal > precioGuardado
    ? Math.round((subtotal - precioGuardado) * 100) / 100
    : 0;
  el.fieldDescuento.value = String(descImplicito);

  el.editorPill.textContent = `Editando: ${producto.nombre}`;
  el.btnSave.textContent = " Guardar Cambios";

  updateCategoryFormUI();
  updateLivePreview();
  renderProductList();
}

function startCreateMode() {
  hideEditorError();
  clearPendingImage();

  state.editingId = null;
  state.currentImagePath = null;
  state.plataformas = [];

  el.fieldNombre.value = "";
  el.fieldCategoria.value = state.activeCategory;
  el.fieldPrecio.value = "";
  el.fieldDescuento.value = "0";
  el.fieldDuracion.value = "30 días";
  el.fieldActivo.checked = true;
  el.fieldMasVendido.checked = false;

  el.editorPill.textContent = "Nuevo registro";
  el.btnSave.textContent = " Crear Producto";

  updateCategoryFormUI();
  updateLivePreview();
  renderProductList();
  el.fieldNombre.focus();
}

// =========================================================
// 3. OPERACIONES API (CARGAR, GUARDAR, IMAGEN, SWITCH, BORRAR)
// =========================================================
async function fetchAllProducts() {
  const res = await apiFetch("/api/productos/admin");
  if (!res.ok) {
    throw new Error("No se pudieron cargar los productos");
  }
  state.productos = await res.json();
}

async function toggleProductoActivo(producto, checkbox) {
  const nuevoEstado = checkbox.checked;
  try {
    const res = await apiFetch(`/api/productos/${producto.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activo: nuevoEstado }),
    });

    if (!res.ok) throw new Error();
    const actualizado = await res.json();

    const idx = state.productos.findIndex((p) => p.id === producto.id);
    if (idx !== -1) state.productos[idx] = actualizado;

    if (state.editingId === producto.id) {
      el.fieldActivo.checked = actualizado.activo;
    }

    renderProductList();
    showToast(actualizado.activo ? "Producto activado en tienda" : "Producto ocultado de la tienda");
  } catch {
    checkbox.checked = !nuevoEstado;
    showToast("No se pudo cambiar el estado", "error");
  }
}

async function deleteProducto(producto) {
  const confirmar = window.confirm(
    `¿Seguro que deseas eliminar "${producto.nombre}"? Esta acción también borrará su imagen.`
  );
  if (!confirmar) return;

  try {
    const res = await apiFetch(`/api/productos/${producto.id}`, {
      method: "DELETE",
    });
    if (!res.ok) throw new Error();

    state.productos = state.productos.filter((p) => p.id !== producto.id);

    if (state.editingId === producto.id) {
      state.editingId = null;
      setActiveCategory(state.activeCategory, true);
    } else {
      renderProductList();
      if (el.fieldCategoria.value !== "Individual") {
        populateIndividualSelect();
      }
    }

    showToast("Producto eliminado correctamente");
  } catch {
    showToast("No se pudo eliminar el producto", "error");
  }
}

async function handleFormSubmit(e) {
  e.preventDefault();
  hideEditorError();

  const nombre = el.fieldNombre.value.trim();
  const categoria = el.fieldCategoria.value;
  const precio = Number(el.fieldPrecio.value);
  const duracion = el.fieldDuracion.value.trim() || "30 días";
  const activo = el.fieldActivo.checked;
  const es_mas_vendido = el.fieldMasVendido.checked;
  const esCombo = categoria === "Dúo" || categoria === "Trío";

  if (nombre.length < 2) {
    showEditorError("El nombre debe tener al menos 2 caracteres.");
    return;
  }
  if (esCombo && state.plataformas.length === 0) {
    showEditorError("Selecciona al menos una plataforma individual para este combo.");
    return;
  }
  if (!precio || precio <= 0) {
    showEditorError("Ingresa un precio válido mayor a 0.");
    return;
  }

  const payload = {
    nombre,
    categoria,
    precio,
    duracion,
    plataformas_incluidas: esCombo ? state.plataformas : null,
    activo,
    es_mas_vendido,
  };

  el.btnSave.disabled = true;
  const textoOriginal = el.btnSave.textContent;
  el.btnSave.textContent = "Guardando...";

  try {
    const isCreating = state.editingId === null;
    const url = isCreating ? "/api/productos" : `/api/productos/${state.editingId}`;
    const method = isCreating ? "POST" : "PATCH";

    const res = await apiFetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showEditorError(data.detail || "Revisa los campos e intenta de nuevo.");
      return;
    }

    let productoFinal = data;

    if (state.pendingFile) {
      const formData = new FormData();
      formData.append("archivo", state.pendingFile);

      const imgRes = await apiFetch(`/api/productos/${productoFinal.id}/imagen`, {
        method: "POST",
        body: formData,
      });

      const imgData = await imgRes.json().catch(() => ({}));
      if (!imgRes.ok) {
        showEditorError(imgData.detail || "Producto guardado, pero falló la subida de imagen.");
      } else {
        productoFinal = imgData;
      }
    }

    await fetchAllProducts();
    setActiveCategory(productoFinal.categoria, false);

    const fresh = state.productos.find((p) => p.id === productoFinal.id) || productoFinal;
    loadProductIntoEditor(fresh);
    showToast(isCreating ? "Producto creado correctamente" : "Cambios guardados correctamente");
  } catch (err) {
    if (err.message !== "Sesión expirada") {
      showEditorError("Error de conexión con el servidor.");
    }
  } finally {
    el.btnSave.disabled = false;
    el.btnSave.textContent = textoOriginal;
  }
}

// =========================================================
// 4. EVENTOS E INICIALIZACIÓN
// =========================================================
function bindEvents() {
  el.sidebarBtns.forEach((btn) => {
    btn.addEventListener("click", () => setActiveCategory(btn.dataset.category, true));
  });

  el.btnNewTop.addEventListener("click", startCreateMode);
  el.btnNewBottom.addEventListener("click", startCreateMode);

  el.btnCancel.addEventListener("click", () => {
    if (state.editingId !== null) {
      const actual = state.productos.find((p) => p.id === state.editingId);
      if (actual) {
        loadProductIntoEditor(actual);
        return;
      }
    }
    setActiveCategory(state.activeCategory, true);
  });

  el.form.addEventListener("submit", handleFormSubmit);

  [el.fieldNombre, el.fieldPrecio, el.fieldDuracion].forEach((input) => {
    input.addEventListener("input", updateLivePreview);
  });

  [el.fieldActivo, el.fieldMasVendido].forEach((chk) => {
    chk.addEventListener("change", updateLivePreview);
  });

  // Descuento en C$ → recalcula automáticamente el precio del combo
  el.fieldDescuento.addEventListener("input", () => {
    recalculateComboPrice();
    updateLivePreview();
  });

  // Selector de Perfiles Individuales para Combos ×2 y ×3
  el.btnAddPlatform.addEventListener("click", addPlatformFromSelect);

  // Selector de imagen con validación cliente (2 MB, JPG/PNG/WEBP)
  el.btnPickImage.addEventListener("click", () => el.fieldImagen.click());
  el.fieldImagen.addEventListener("change", () => {
    const file = el.fieldImagen.files[0];
    if (!file) return;

    const tiposValidos = ["image/jpeg", "image/png", "image/webp"];
    if (!tiposValidos.includes(file.type)) {
      showEditorError("Solo se permiten imágenes JPG, PNG o WEBP.");
      el.fieldImagen.value = "";
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showEditorError("La imagen supera el máximo de 2 MB.");
      el.fieldImagen.value = "";
      return;
    }

    hideEditorError();
    if (state.pendingObjectUrl) URL.revokeObjectURL(state.pendingObjectUrl);
    state.pendingFile = file;
    state.pendingObjectUrl = URL.createObjectURL(file);
    el.imageFileLabel.textContent = `Seleccionada: ${file.name}`;
    updateLivePreview();
  });

  // Cerrar sesión
  el.btnLogout.addEventListener("click", async () => {
    try {
      await fetch(`${CONFIG.API_BASE_URL}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } finally {
      window.location.href = "./login.html";
    }
  });
}

async function init() {
  // Vinculamos el botón del sidebar de inmediato para que nunca falle
  initSidebarToggle();

    try {
    await apiFetch("/api/auth/me");
    bindEvents();
    initConfigPanel({ apiFetch, showToast });
    await fetchAllProducts();
    setActiveCategory("Individual", true);
  } catch {
    // apiFetch ya redirigió a login.html en caso de 401
  }
}

document.addEventListener("DOMContentLoaded", init);