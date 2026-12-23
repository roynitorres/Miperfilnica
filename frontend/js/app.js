import {
  CONFIG,
  buildImageUrl,
  buildWhatsAppUrl,
  formatCordobas,
} from "./config.js";

// =========================================================
// 1. BOTONES GLOBALES DE WHATSAPP Y MENÚ MÓVIL
// =========================================================
function trackEvent(eventName, params = {}) {
  if (typeof window.gtag === "function") {
    window.gtag("event", eventName, params);
  }
}

function initWhatsAppButtons() {
  const buttons = document.querySelectorAll("[data-whatsapp]");
  buttons.forEach((btn) => {
    const mensaje = btn.getAttribute("data-whatsapp") || "Hola, quiero información de MiperfilNica.";
    btn.setAttribute("href", buildWhatsAppUrl(mensaje));
    btn.addEventListener("click", () => {
      const ubicacion = btn.classList.contains("whatsapp-float")
        ? "boton_flotante"
        : btn.closest(".mobile-drawer")
          ? "menu_movil"
          : btn.closest(".navbar")
            ? "navbar"
            : btn.closest(".hero")
              ? "hero"
              : btn.closest(".promo-banner")
                ? "banner_combo"
                : "cta_final";
      trackEvent("clic_whatsapp_general", { ubicacion });
    });
  });
}

function initMobileMenu() {
  const toggle = document.getElementById("menu-toggle");
  const drawer = document.getElementById("mobile-drawer");
  const overlay = document.getElementById("drawer-overlay");
  const closeBtn = document.getElementById("drawer-close");
  if (!toggle || !drawer || !overlay) return;

  const setOpen = (open) => {
    drawer.classList.toggle("open", open);
    overlay.classList.toggle("open", open);
    document.body.classList.toggle("no-scroll", open);
    toggle.setAttribute("aria-expanded", String(open));
    drawer.setAttribute("aria-hidden", String(!open));
    overlay.setAttribute("aria-hidden", String(!open));
  };

  toggle.addEventListener("click", () => {
    const isOpen = drawer.classList.contains("open");
    setOpen(!isOpen);
  });

  closeBtn?.addEventListener("click", () => setOpen(false));
  overlay.addEventListener("click", () => setOpen(false));

  drawer.querySelectorAll(".drawer-link").forEach((link) => {
    link.addEventListener("click", () => {
      drawer.querySelectorAll(".drawer-link").forEach((l) => l.classList.remove("active"));
      link.classList.add("active");
      setOpen(false);
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drawer.classList.contains("open")) {
      setOpen(false);
    }
  });
}

// =========================================================
// 2. CONSTRUCCIÓN SEGURA DE CARDS (ANTI-XSS CON textContent)
// =========================================================
function getCardStyleClass(categoria) {
  if (categoria === "Dúo") return "card-duo";
  if (categoria === "Trío") return "card-trio";
  return "card-individual";
}

function getPlaceholderLabel(producto) {
  if (producto.categoria === "Dúo") return "COMBO";
  if (producto.categoria === "Trío") return "TRÍO";
  return producto.nombre.split(" ")[0] || "PERFIL";
}

function createPlaceholderElement(producto) {
  const box = document.createElement("div");
  box.className = "card-placeholder";

  const title = document.createElement("p");
  title.className = "card-placeholder-title";
  title.textContent = getPlaceholderLabel(producto);

  const sub = document.createElement("p");
  sub.className = "card-placeholder-sub";
  sub.textContent = "(Imagen / Logo aquí)";

  box.append(title, sub);
  return box;
}

function createProductCard(producto) {
  const card = document.createElement("article");
  card.className = `product-card ${getCardStyleClass(producto.categoria)}`;

  // Si es destacado: agrega borde/esquinas 30px y la cabecera superior "El Más Vendido"
  if (producto.es_mas_vendido) {
    card.classList.add("card-featured");

    const header = document.createElement("div");
    header.className = "card-featured-header";
    header.textContent = "El Más Vendido";
    card.appendChild(header);
  }

  // Cuerpo del card (misma altura en normales y destacados para alinearlos por la base)
  const body = document.createElement("div");
  body.className = "card-body";

  // Imagen real subida en uploads/ o placeholder limpio si aún no tiene foto
  const imageUrl = buildImageUrl(producto.imagen);
  if (imageUrl) {
    const img = document.createElement("img");
    img.className = "card-bg-img";
    img.src = imageUrl;
    img.alt = producto.nombre;
    img.loading = "lazy";
    img.addEventListener("error", () => {
      img.replaceWith(createPlaceholderElement(producto));
    });
    body.appendChild(img);
  } else {
    body.appendChild(createPlaceholderElement(producto));
  }

  // Degradado inferior Navy
  const gradient = document.createElement("div");
  gradient.className = "card-gradient";
  gradient.setAttribute("aria-hidden", "true");
  body.appendChild(gradient);

  // Capa de contenido (alineada al fondo)
  const content = document.createElement("div");
  content.className = "card-content";

  const bottom = document.createElement("div");
  bottom.className = "card-bottom";

  const title = document.createElement("h3");
  title.className = "card-title";
  title.textContent = producto.nombre;
  bottom.appendChild(title);

  // Precio en Córdobas + duración
  const priceRow = document.createElement("div");
  priceRow.className = "card-price-row";

  const price = document.createElement("span");
  price.className = "card-price";
  price.textContent = formatCordobas(producto.precio);

  const duration = document.createElement("span");
  duration.className = "card-duration";
  duration.textContent = `/ ${producto.duracion}`;

  priceRow.append(price, duration);
  bottom.appendChild(priceRow);

  // Lista con ✓ de plataformas_incluidas SOLO en Dúo y Trío
  const esCombo = producto.categoria === "Dúo" || producto.categoria === "Trío";
  if (esCombo && Array.isArray(producto.plataformas_incluidas) && producto.plataformas_incluidas.length > 0) {
    const ul = document.createElement("ul");
    ul.className = "card-platforms";

    producto.plataformas_incluidas.forEach((plataforma) => {
      const li = document.createElement("li");
      li.className = "card-platform-item";

      const check = document.createElement("span");
      check.className = "card-check";
      check.textContent = "✓";

      const name = document.createElement("span");
      name.textContent = plataforma;

      li.append(check, name);
      ul.appendChild(li);
    });

    bottom.appendChild(ul);
  }

  // Botón Comprar ahora (WhatsApp con mensaje prellenado)
  // Botón Comprar ahora (WhatsApp con mensaje prellenado)
  const precioTexto = formatCordobas(producto.precio);
  let mensajeWa = `Hola, quiero comprar *"${producto.nombre}"* (${precioTexto} / ${producto.duracion}) en ${CONFIG.BRAND_NAME}.`;

  if (esCombo && Array.isArray(producto.plataformas_incluidas) && producto.plataformas_incluidas.length > 0) {
    const listaPlataformas = producto.plataformas_incluidas.map((p) => `• ${p}`).join("\n");
    mensajeWa += `\n\nIncluye:\n${listaPlataformas}`;
  }

  const buyBtn = document.createElement("a");
  buyBtn.className = "btn btn-wa card-btn";
  buyBtn.href = buildWhatsAppUrl(mensajeWa);
  buyBtn.target = "_blank";
  buyBtn.rel = "noopener noreferrer";
  buyBtn.textContent = "Comprar ahora";
  buyBtn.addEventListener("click", () => {
    trackEvent("comprar_producto", {
      producto_nombre: producto.nombre,
      producto_categoria: producto.categoria,
      value: Number(producto.precio) || 0,
      currency: "NIO",
    });
  });
  bottom.appendChild(buyBtn);

  content.appendChild(bottom);
  body.appendChild(content);
  card.appendChild(body);

  return card;
}

// =========================================================
// 3. CARRUSELES (FLECHAS EN PC + PEEK EN MÓVIL + DOTS PÍLDORA)
// =========================================================
function setupCarousel(trackId, totalItems) {
  const track = document.getElementById(trackId);
  const wrapper = document.querySelector(`.carousel-wrapper[data-target="${trackId}"]`);
  if (!track || !wrapper) return;

  if (track._cleanupCarousel) {
    track._cleanupCarousel();
  }

  const prevBtn = wrapper.querySelector(".prev");
  const nextBtn = wrapper.querySelector(".next");

  let dotsContainer = wrapper.nextElementSibling;
  if (!dotsContainer || !dotsContainer.classList.contains("carousel-dots")) {
    dotsContainer = document.createElement("div");
    dotsContainer.className = "carousel-dots";
    dotsContainer.setAttribute("role", "tablist");
    dotsContainer.setAttribute("aria-label", "Indicadores del carrusel");
    wrapper.after(dotsContainer);
  }
  dotsContainer.replaceChildren();

  if (totalItems <= 1) {
    if (prevBtn) prevBtn.style.display = "none";
    if (nextBtn) nextBtn.style.display = "none";
    dotsContainer.style.display = "none";
    return;
  }

  if (prevBtn) prevBtn.style.display = "";
  if (nextBtn) nextBtn.style.display = "";

  const getGap = () => (window.innerWidth <= 768 ? 14 : 20);

  const getStep = () => {
    const firstCard = track.querySelector(".product-card");
    return firstCard ? firstCard.offsetWidth + getGap() : 300;
  };

  let currentDotCount = 0;

  const getLayoutMetrics = () => {
    const isMobile = window.innerWidth <= 768;
    const step = getStep();
    const visibleCount = isMobile ? 1 : Math.max(1, Math.round(track.clientWidth / step));
    const totalPages = isMobile ? totalItems : Math.max(1, Math.ceil(totalItems / visibleCount));
    return { isMobile, step, visibleCount, totalPages };
  };

  const buildDots = () => {
    const { isMobile, step, visibleCount, totalPages } = getLayoutMetrics();
    if (totalPages === currentDotCount) return;

    currentDotCount = totalPages;
    dotsContainer.replaceChildren();

    if (totalPages <= 1) {
      dotsContainer.style.display = "none";
      return;
    }

    dotsContainer.style.display = "flex";

    for (let i = 0; i < totalPages; i += 1) {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = i === 0 ? "carousel-dot active" : "carousel-dot";
      dot.setAttribute("aria-label", `Ir a la sección ${i + 1}`);
      dot.addEventListener("click", () => {
        const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
        const targetLeft = isMobile
          ? i * step
          : Math.min(maxScroll, i * visibleCount * step);
        track.scrollTo({ left: targetLeft, behavior: "smooth" });
      });
      dotsContainer.appendChild(dot);
    }
  };

  const updateControls = () => {
    buildDots();

    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    if (prevBtn) prevBtn.disabled = track.scrollLeft <= 2;
    if (nextBtn) nextBtn.disabled = maxScroll <= 2 || track.scrollLeft >= maxScroll - 2;

    const dots = dotsContainer.querySelectorAll(".carousel-dot");
    if (dots.length <= 1) return;

    const ratio = maxScroll > 0 ? track.scrollLeft / maxScroll : 0;
    const activeIndex = Math.min(dots.length - 1, Math.round(ratio * (dots.length - 1)));
    dots.forEach((dot, idx) => {
      dot.classList.toggle("active", idx === activeIndex);
    });
  };

  prevBtn.onclick = () => {
    const { step, visibleCount } = getLayoutMetrics();
    track.scrollBy({ left: -(step * visibleCount), behavior: "smooth" });
  };

  nextBtn.onclick = () => {
    const { step, visibleCount } = getLayoutMetrics();
    track.scrollBy({ left: step * visibleCount, behavior: "smooth" });
  };

  track.addEventListener("scroll", updateControls, { passive: true });
  window.addEventListener("resize", updateControls);
  track._cleanupCarousel = () => {
    track.removeEventListener("scroll", updateControls);
    window.removeEventListener("resize", updateControls);
  };

  requestAnimationFrame(updateControls);
}

// =========================================================
// 4. CARGA DEL CATÁLOGO DESDE FASTAPI
// =========================================================
function renderCategory(trackId, productos) {
  const track = document.getElementById(trackId);
  if (!track) return;

  track.replaceChildren();

  if (productos.length === 0) {
    const msg = document.createElement("p");
    msg.className = "empty-msg";
    msg.textContent = "Próximamente más opciones disponibles en esta categoría.";
    track.appendChild(msg);
    setupCarousel(trackId, 0);
    return;
  }

  productos.forEach((producto) => {
    track.appendChild(createProductCard(producto));
  });

  setupCarousel(trackId, productos.length);
}

async function loadCatalog() {
  try {
    const response = await fetch(`${CONFIG.API_BASE_URL}/api/productos`);
    if (!response.ok) {
      throw new Error(`Error HTTP ${response.status}`);
    }

    const productos = await response.json();

    const individuales = productos.filter((p) => p.categoria === "Individual");
    const duos = productos.filter((p) => p.categoria === "Dúo");
    const trios = productos.filter((p) => p.categoria === "Trío");

    renderCategory("carousel-individual", individuales);
    renderCategory("carousel-duo", duos);
    renderCategory("carousel-trio", trios);
  } catch (error) {
    console.error("Error cargando catálogo:", error);
    ["carousel-individual", "carousel-duo", "carousel-trio"].forEach((id) => {
      const track = document.getElementById(id);
      if (!track) return;
      track.replaceChildren();
      const msg = document.createElement("p");
      msg.className = "error-msg";
      msg.textContent = "No se pudo conectar con el servidor. Verifica que FastAPI esté corriendo.";
      track.appendChild(msg);
    });
  }
}

// =========================================================
// 5. CARGA DE CONFIGURACIÓN DINÁMICA DE LA TIENDA
// =========================================================
async function loadSiteConfig() {
  try {
    const res = await fetch(`${CONFIG.API_BASE_URL}/api/configuracion`);
    if (!res.ok) return;
    const cfg = await res.json();

    // 1. WhatsApp de ventas global (afecta todos los botones y cards)
    if (cfg.whatsapp_ventas) {
      CONFIG.WHATSAPP_NUMBER = cfg.whatsapp_ventas;
    }

    // 2. Textos principales (Hero y Banners ×2 / ×3)
    const setText = (selector, value) => {
      const node = document.querySelector(selector);
      if (node && value) node.textContent = value;
    };

    setText(".hero-content h1", cfg.hero_titulo);
    setText(".hero-subtitle", cfg.hero_subtitulo);
    setText(".banner-duo .banner-content h2", cfg.duo_titulo);
    setText(".banner-duo .banner-content p", cfg.duo_subtitulo);
    setText(".banner-trio .banner-content h2", cfg.trio_titulo);
    setText(".banner-trio .banner-content p", cfg.trio_subtitulo);

    // 3. Teléfono y correo en Footer y Drawer móvil
    if (cfg.telefono_footer) {
      const telClean = cfg.telefono_footer.replace(/[^+\d]/g, "");
      document.querySelectorAll('a[href^="tel:"]').forEach((link) => {
        link.setAttribute("href", `tel:${telClean}`);
        const span = link.querySelector("span");
        if (span) span.textContent = cfg.telefono_footer;
      });
      const drawerMeta = document.querySelector(".drawer-meta");
      if (drawerMeta) {
        drawerMeta.replaceChildren();
        const icon = document.createElement("i");
        icon.className = "bi bi-telephone";
        icon.setAttribute("aria-hidden", "true");
        drawerMeta.append(icon, document.createTextNode(` ${cfg.telefono_footer} · Entrega en 15 min`));
      }
    }

    if (cfg.correo_footer) {
      document.querySelectorAll('a[href^="mailto:"]').forEach((link) => {
        link.setAttribute("href", `mailto:${cfg.correo_footer}`);
        const span = link.querySelector("span");
        if (span) span.textContent = cfg.correo_footer;
      });
    }

    // 4. Imágenes personalizadas PC y Móvil (si existen en BD, sobreescriben las oficiales)
    const rootStyle = document.documentElement.style;
    const setBgVar = (varName, path) => {
      const url = buildImageUrl(path);
      if (url) rootStyle.setProperty(varName, `url("${url}")`);
    };

    setBgVar("--hero-img-pc", cfg.hero_img_pc);
    setBgVar("--hero-img-movil", cfg.hero_img_movil);
    setBgVar("--duo-img-pc", cfg.duo_img_pc);
    setBgVar("--duo-img-movil", cfg.duo_img_movil);
    setBgVar("--trio-img-pc", cfg.trio_img_pc);
    setBgVar("--trio-img-movil", cfg.trio_img_movil);

    // 5. Efecto sutil opcional en Hero
    const heroEl = document.querySelector(".hero");
    if (heroEl) {
      heroEl.classList.remove("effect-nieve", "effect-destellos");
      if (cfg.efecto_hero === "nieve") heroEl.classList.add("effect-nieve");
      if (cfg.efecto_hero === "destellos") heroEl.classList.add("effect-destellos");
    }
  } catch (err) {
    console.warn("Usando configuración por defecto:", err);
  }
}

// Inicialización
document.addEventListener("DOMContentLoaded", async () => {
  initMobileMenu();
  await loadSiteConfig();
  initWhatsAppButtons();
  loadCatalog();
});