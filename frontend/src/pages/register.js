import { register } from "../core/api.js";

/**
 * @param {HTMLElement} root
 */
export function renderRegister(root) {
  root.innerHTML = `
    <section class="page-section auth-form">
      <h2>Регистрация</h2>
      <form id="register-form">
        <label class="form-field">
          <span>Email</span>
          <input type="email" name="email" required />
        </label>
        <label class="form-field">
          <span>Имя пользователя</span>
          <input type="text" name="username" required minlength="3" />
        </label>
        <label class="form-field">
          <span>Пароль</span>
          <input type="password" name="password" required minlength="8" />
        </label>
        <button type="submit" class="btn">Зарегистрироваться</button>
        <p class="form-error" hidden></p>
      </form>
      <p class="form-link">
        Уже есть аккаунт? <a href="#/login">Войти</a>
      </p>
    </section>
  `;

  const form = /** @type {HTMLFormElement} */ (
    root.querySelector("#register-form")
  );
  const errorElement = /** @type {HTMLElement} */ (
    root.querySelector(".form-error")
  );

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    void handleRegister(form, errorElement);
  });
}

/**
 * @param {HTMLFormElement} form
 * @param {HTMLElement} errorElement
 */
async function handleRegister(form, errorElement) {
  errorElement.hidden = true;

  const formData = new FormData(form);
  const email = String(formData.get("email") ?? "");
  const username = String(formData.get("username") ?? "");
  const password = String(formData.get("password") ?? "");

  try {
    await register(email, username, password);
    window.location.hash = "#/login";
  } catch (error) {
    errorElement.textContent =
      error instanceof Error ? error.message : "Ошибка регистрации";
    errorElement.hidden = false;
  }
}
