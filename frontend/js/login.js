import { CONFIG } from "./config.js";

const form = document.getElementById("login-form");
const usuarioInput = document.getElementById("usuario");
const passwordInput = document.getElementById("password");
const errorBox = document.getElementById("login-error");
const btnLogin = document.getElementById("btn-login");

function showError(mensaje) {
  errorBox.textContent = mensaje;
  errorBox.classList.remove("hidden");
}

function hideError() {
  errorBox.textContent = "";
  errorBox.classList.add("hidden");
}

// Si ya hay una sesión válida en la cookie, ir directo al Dashboard
async function checkExistingSession() {
  try {
    const res = await fetch(`${CONFIG.API_BASE_URL}/api/auth/me`, {
      credentials: "include",
    });
    if (res.ok) {
      window.location.href = "./index.html";
    }
  } catch {
    // Sin sesión o backend apagado: quedarse en login
  }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  hideError();

  const usuario = usuarioInput.value.trim();
  const password = passwordInput.value;

  if (!usuario || !password) {
    showError("Ingresa tu usuario y contraseña.");
    return;
  }

  btnLogin.disabled = true;
  btnLogin.textContent = "Verificando...";

  try {
    const res = await fetch(`${CONFIG.API_BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ usuario, password }),
    });

    const data = await res.json().catch(() => ({}));

    if (res.status === 429) {
      showError("Demasiados intentos. Espera 1 minuto antes de volver a intentar.");
      return;
    }

    if (!res.ok) {
      showError(data.detail || "Usuario o contraseña incorrectos.");
      return;
    }

    window.location.href = "./index.html";
  } catch {
    showError("No se pudo conectar con el servidor. Verifica que FastAPI esté corriendo.");
  } finally {
    btnLogin.disabled = false;
    btnLogin.textContent = "Iniciar sesión";
  }
});

checkExistingSession();