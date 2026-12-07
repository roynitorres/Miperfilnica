import { CONFIG, buildImageUrl, formatCordobas } from "./config.js";

const CATEGORY_META = {
  Individual: {
    headerTitle: "Administración de Perfiles Individuales",
    headerSub: "Selecciona un perfil para editar precio, imagen o visibilidad en la tienda.",
    listTitle: "Perfiles Individuales",
    btnTop: "+ Agregar Nuevo Perfil",
    btnBottom: "⊕ Agregar Nuevo Perfil",
    noun: "Perfil",
    thumbTag: "×1",
    placeholderTag: "PERFIL",
  },
  "Dúo": {
    headerTitle: "Administración de Combos ×2",
    headerSub: "Selecciona un combo para editar precio, imagen, plataformas incluidas o visibilidad.",
    listTitle: "Combos ×2",
    btnTop: "+ Agregar Nuevo Combo",
    btnBottom: "⊕ Agregar Nuevo Combo ×2",
    noun: "Combo",
    thumbTag: "×2",
    placeholderTag: "COMBO",
  },
  "Trío": {
    headerTitle: "Administración de Combos ×3",
    headerSub: "Selecciona un combo trío para editar precio, imagen, plataformas incluidas o visibilidad.",
    listTitle: "Combos ×3",
    btnTop: "+ Agregar Nuevo Trío",
    btnBottom: "⊕ Agregar Nuevo Combo ×3",
    noun: "Combo ×3",
    thumbTag: "×3",
    placeholderTag: "TRÍO",
  },
};

const THUMB_COLORS = ["#2635da", "#3c46f3", "#047857", "#1c2453", "#b45309", "#7c3aed"];

const state = {
  productos: [],
  activeCategory: "Individual",
  editingId: null, // null = modo crear nuevo
  plataformas: [],
  currentImagePath: null,
  pendingFile: null,
  pendingObjectUrl: null,
};

// Referencias DOM
const el = {
  adminLayout: document.getElementById("admin-layout"),
  btnSidebarToggle: document.getElementById("btn-sidebar-toggle"),
  btnSidebarClose: document.getElementById("btn-sidebar-close"),
  sidebarBtns: document.querySelectorAll(".sidebar-btn"),
  countIndividual: document.getElementById("count-individual"),
  countDuo: document.getElementById("count-duo"),
  countTrio: document.getElementById("count-trio"),
  btnLogout: document.getElementById("btn-logout"),

  sectionTitle: document.getElementById("section-title"),
  sectionSubtitle: document.getElementById("section-subtitle"),
  btnNewTop: document.getElementById("btn-new-top"),

  listTitle: document.getElementById("list-title"),
  listStats: document.getElementById("list-stats"),
  productList: document.getElementById("product-list"),
  btnNewBottom: document.getElementById("btn-new-bottom"),
  btnNewBottomTitle: document.getElementById("btn-new-bottom-title"),

  editorTitle: document.getElementById("editor-title"),
  editorPill: document.getElementById("editor-pill"),
  editorError: document.getElementById("editor-error"),
  form: document.getElementById("product-form"),
  labelNombre: document.getElementById("label-nombre"),
  fieldNombre: document.getElementById("field-nombre"),
  fieldCategoria: document.getElementById("field-categoria"),
  fieldPrecio: document.getElementById("field-precio"),
  precioDuracionSuffix: document.getElementById("precio-duracion-suffix"),
  fieldDuracion: document.getElementById("field-duracion"),

  platformsSection: document.getElementById("platforms-section"),
  platformsList: document.getElementById("platforms-list"),
  newPlatformInput: document.getElementById("new-platform-input"),
  btnAddPlatform: document.getElementById("btn-add-platform"),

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
// UTILIDADES (TOAST, ERRORES, FETCH AUTENTICADO)
// =========================================================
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
function updateSidebarCounts() {
  const countBy = (cat) => state.productos.filter((p) => p.categoria === cat).length;
  el.countIndividual.textContent = String(countBy("Individual"));
  el.countDuo.textContent = String(countBy("Dúo"));
  el.countTrio.textContent = String(countBy("Trío"));
}

function setActiveCategory(categoria, autoSelectFirst = true) {
  state.activeCategory = categoria;
  const meta = CATEGORY_META[categoria] || CATEGORY_META.Individual;

  el.sidebarBtns.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.category === categoria);
  });

  el.sectionTitle.textContent = meta.headerTitle;
  el.sectionSubtitle.textContent = meta.headerSub;
  el.btnNewTop.textContent = meta.btnTop;
  el.btnNewBottomTitle.textContent = meta.btnBottom;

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

function getCategoryProducts() {
  return state.productos.filter((p) => p.categoria === state.activeCategory);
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

  items.forEach((producto, idx) => {
    const row = document.createElement("div");
    row.className = producto.id === state.editingId ? "product-row selected" : "product-row";

    // Izquierda: miniatura + nombre + subtítulo
    const left = document.createElement("div");
    left.className = "row-left";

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
    left.append(thumb, info);

    // Derecha: precio + switch activo + editar + eliminar
    const controls = document.createElement("div");
    controls.className = "row-controls";

    const price = document.createElement("span");
    price.className = "row-price";
    price.textContent = formatCordobas(producto.precio);

    // Switch rápido Activo/Oculto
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
// 2. EDITOR + PLATAFORMAS DINÁMICAS + VISTA PREVIA EN VIVO
// =========================================================
function updateCategoryFormUI() {
  const cat = el.fieldCategoria.value;
  const meta = CATEGORY_META[cat] || CATEGORY_META.Individual;
  const esCombo = cat === "Dúo" || cat === "Trío";

  el.labelNombre.textContent = `Nombre del ${meta.noun} *`;
  el.platformsSection.classList.toggle("hidden", !esCombo);

  if (state.editingId === null) {
    el.editorTitle.textContent = `➕ Nuevo ${meta.noun}`;
  } else {
    el.editorTitle.textContent = `✏️ Editar ${meta.noun}`;
  }
}

function renderEditablePlatforms() {
  el.platformsList.replaceChildren();

  state.plataformas.forEach((plat, idx) => {
    const chip = document.createElement("div");
    chip.className = "platform-chip";

    const left = document.createElement("div");
    left.className = "platform-chip-left";

    const check = document.createElement("span");
    check.className = "platform-chip-check";
    check.textContent = "✓";

    const label = document.createElement("span");
    label.textContent = plat;

    left.append(check, label);

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "platform-remove";
    removeBtn.setAttribute("aria-label", `Quitar ${plat}`);
    removeBtn.textContent = "✕";
    removeBtn.addEventListener("click", () => {
      state.plataformas.splice(idx, 1);
      renderEditablePlatforms();
      updateLivePreview();
    });

    chip.append(left, removeBtn);
    el.platformsList.appendChild(chip);
  });
}

function addPlatformFromInput() {
  const valor = el.newPlatformInput.value.trim();
  if (!valor) return;
  if (!state.plataformas.includes(valor)) {
    state.plataformas.push(valor);
    renderEditablePlatforms();
    updateLivePreview();
  }
  el.newPlatformInput.value = "";
  el.newPlatformInput.focus();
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

  // Imagen o Placeholder en Vista Previa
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

  // Lista ✓ en Vista Previa solo para Dúo y Trío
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

  el.editorPill.textContent = `Editando: ${producto.nombre}`;
  el.btnSave.textContent = "💾 Guardar Cambios";

  updateCategoryFormUI();
  renderEditablePlatforms();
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
  el.fieldDuracion.value = "30 días";
  el.fieldActivo.checked = true;
  el.fieldMasVendido.checked = false;

  el.editorPill.textContent = "Nuevo registro";
  el.btnSave.textContent = "💾 Crear Producto";

  updateCategoryFormUI();
  renderEditablePlatforms();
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
  updateSidebarCounts();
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
    updateSidebarCounts();

    if (state.editingId === producto.id) {
      state.editingId = null;
      setActiveCategory(state.activeCategory, true);
    } else {
      renderProductList();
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

    // Si el usuario seleccionó una nueva imagen, la subimos enseguida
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
  const setSidebarCollapsed = (collapsed) => {
    el.adminLayout.classList.toggle("sidebar-collapsed", collapsed);
    localStorage.setItem("miperfilnica_sidebar_collapsed", collapsed ? "1" : "0");
  };

  // En móvil inicia oculto; en escritorio recuerda tu última preferencia
  const savedCollapsed = localStorage.getItem("miperfilnica_sidebar_collapsed");
  if (savedCollapsed === "1" || (savedCollapsed === null && window.innerWidth <= 820)) {
    el.adminLayout.classList.add("sidebar-collapsed");
  }

  el.btnSidebarToggle?.addEventListener("click", () => {
    const isCollapsed = el.adminLayout.classList.contains("sidebar-collapsed");
    setSidebarCollapsed(!isCollapsed);
  });

  el.btnSidebarClose?.addEventListener("click", () => {
    setSidebarCollapsed(true);
  });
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

  // Actualización en vivo de la Vista Previa
  [el.fieldNombre, el.fieldPrecio, el.fieldDuracion].forEach((input) => {
    input.addEventListener("input", updateLivePreview);
  });
  [el.fieldActivo, el.fieldMasVendido].forEach((chk) => {
    chk.addEventListener("change", updateLivePreview);
  });
  el.fieldCategoria.addEventListener("change", () => {
    updateCategoryFormUI();
    updateLivePreview();
  });

  // Plataformas dinámicas
  el.btnAddPlatform.addEventListener("click", addPlatformFromInput);
  el.newPlatformInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addPlatformFromInput();
    }
  });

  // Selector de imagen con validación rápida en cliente (2 MB, JPG/PNG/WEBP)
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
  try {
    // 1. Verificar sesión JWT antes de cargar el panel
    await apiFetch("/api/auth/me");
    bindEvents();
    await fetchAllProducts();
    setActiveCategory("Individual", true);
  } catch {
    // apiFetch ya redirigió a login.html en caso de 401
  }
}

document.addEventListener("DOMContentLoaded", init);