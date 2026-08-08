/**
 * @typedef {(root: HTMLElement) => void | Promise<void>} PageRenderer
 */

/** @type {Map<string, PageRenderer>} */
const routes = new Map();

/** @type {HTMLElement | null} */
let pageRoot = null;

let started = false;

/**
 * @param {string} hash
 * @param {PageRenderer} renderPage
 */
export function registerRoute(hash, renderPage) {
  routes.set(hash, renderPage);
}

/**
 * @param {HTMLElement} root
 */
export function initRouter(root) {
  pageRoot = root;

  if (!started) {
    started = true;
    window.addEventListener("hashchange", () => {
      void renderCurrentPage();
    });
  }

  void renderCurrentPage();
}

async function renderCurrentPage() {
  if (!pageRoot) {
    return;
  }

  const hash = window.location.hash || "#/";
  const renderPage = routes.get(hash) ?? routes.get("#/");

  if (!renderPage) {
    return;
  }

  try {
    await renderPage(pageRoot);
  } catch {
    pageRoot.innerHTML =
      '<p class="import-status import-status--error">Ошибка страницы</p>';
  }
}
