import { initRouter, registerRoute } from "./core/router.js";
import { getState, setState, subscribe } from "./core/store.js";
import { renderDashboard } from "./pages/dashboard.js";
import { renderTransactions } from "./pages/transactions.js";
import { renderImport } from "./pages/import.js";
import { renderAnalytics } from "./pages/analytics.js";
import { renderLogin } from "./pages/login.js";
import { renderRegister } from "./pages/register.js";

const app = document.querySelector("#app") ?? document.body;

const PUBLIC_ROUTES = ["#/login", "#/register"];

function renderShell() {
  const { token, user } = getState();

  const hash = window.location.hash || "#/";

  if (!token && !PUBLIC_ROUTES.includes(hash)) {
    window.location.hash = "#/login";
  }

  if (token && PUBLIC_ROUTES.includes(hash)) {
    window.location.hash = "#/";
  }

  const nav = token
    ? `
      <a class="nav-link" href="#/">Дашборд</a>
      <a class="nav-link" href="#/transactions">Транзакции</a>
      <a class="nav-link" href="#/import">Импорт</a>
      <a class="nav-link" href="#/analytics">Аналитика</a>
      <button class="nav-link logout-btn" id="logout-btn" type="button">
        Выйти${user ? ` (${user.username})` : ""}
      </button>
    `
    : `
      <a class="nav-link" href="#/login">Войти</a>
      <a class="nav-link" href="#/register">Регистрация</a>
    `;

  app.innerHTML = `
    <div class="app-shell">
      <header class="app-header">
        <span class="logo">FinPulse</span>
        <nav class="nav">${nav}</nav>
      </header>
      <main id="page" class="app-main"></main>
    </div>
  `;

  const logoutBtn = document.getElementById("logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      setState({ token: null, user: null });
    });
  }

  const pageRoot = document.getElementById("page");
  if (pageRoot) {
    initRouter(pageRoot);
  }
}

registerRoute("#/", renderDashboard);
registerRoute("#/transactions", renderTransactions);
registerRoute("#/import", renderImport);
registerRoute("#/analytics", renderAnalytics);
registerRoute("#/login", renderLogin);
registerRoute("#/register", renderRegister);

subscribe(() => {
  renderShell();
});

renderShell();
