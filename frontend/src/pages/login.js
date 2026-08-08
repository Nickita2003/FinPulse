import { getMe, login } from "../core/api.js";
import { setState } from "../core/store.js";

/**
 * @param {HTMLElement} root
 */
export function renderLogin(root) {
  root.innerHTML = `
    <section class="page-section auth-form">
      <h2>Вход</h2>
      <form id="login-form">
        <label class="form-field">
          <span>Email</span>
          <input type="email" name="email" required />
        </label>
        <label class="form-field">
          <span>Пароль</span>
          <input type="password" name="password" required />
        </label>
        <button type="submit" class="btn">Войти</button>
        <p class="form-error" hidden></p>
      </form>
      <p class="form-link">
        Нет аккаунта? <a href="#/register">Зарегистрироваться</a>
      </p>
    </section>
  `;

  const form = /** @type {HTMLFormElement} */ (
    root.querySelector("#login-form")
  );
  const errorElement = /** @type {HTMLElement} */ (
    root.querySelector(".form-error")
  );

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    void handleLogin(form, errorElement);
  });
}

/**
 * @param {HTMLFormElement} form
 * @param {HTMLElement} errorElement
 */
async function handleLogin(form, errorElement) {
  errorElement.hidden = true;

  const formData = new FormData(form);
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  try {
    const tokenData = await login(email, password);
    const user = await getMe(tokenData.access_token);

    setState({ token: tokenData.access_token, user });
    window.location.hash = "#/";
  } catch (error) {
    errorElement.textContent =
      error instanceof Error ? error.message : "Ошибка входа";
    errorElement.hidden = false;
  }
}
