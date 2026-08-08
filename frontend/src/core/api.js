const API_BASE_URL = "http://127.0.0.1:8000";

/**
 * @typedef {Object} ValidationIssue
 * @property {string} [msg]
 */

/**
 * @typedef {Object} ApiErrorBody
 * @property {string | ValidationIssue[]} [detail]
 */

/**
 * @typedef {Object} TransactionDto
 * @property {number} id
 * @property {string} date
 * @property {string} amount
 * @property {string} description
 * @property {string} category
 */

/**
 * @typedef {Object} AnalyticsSummaryDto
 * @property {string} balance
 * @property {string} income_total
 * @property {string} expense_total
 * @property {Record<string, string>} by_category
 */

/**
 * @param {Response} response
 * @returns {Promise<string>}
 */
async function extractError(response) {
  try {
    const data = /** @type {ApiErrorBody} */ (await response.json());

    if (Array.isArray(data.detail)) {
      return data.detail
        .map((issue) => String(issue.msg ?? "Ошибка валидации"))
        .join("; ");
    }

    if (typeof data.detail === "string") {
      return data.detail;
    }
  } catch {
    // ответ без JSON — игнорируем
  }

  return `Ошибка сервера: ${response.status}`;
}

export async function getHealth() {
  const response = await fetch(`${API_BASE_URL}/api/health`);

  if (!response.ok) {
    throw new Error(`API error: ${response.status}`);
  }

  return response.json();
}

/**
 * @param {string} email
 * @param {string} username
 * @param {string} password
 */
export async function register(email, username, password) {
  const response = await fetch(`${API_BASE_URL}/api/v1/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, username, password }),
  });

  if (!response.ok) {
    throw new Error(await extractError(response));
  }

  return response.json();
}

/**
 * @param {string} email
 * @param {string} password
 */
export async function login(email, password) {
  const response = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    throw new Error(await extractError(response));
  }

  return response.json();
}

/**
 * @param {string} token
 */
export async function getMe(token) {
  const response = await fetch(`${API_BASE_URL}/api/v1/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw new Error("Не авторизован");
  }

  return response.json();
}

/**
 * @param {string} token
 * @param {File} file
 */
export async function uploadStatement(token, file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}/api/v1/imports/upload`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });

  if (!response.ok) {
    throw new Error(await extractError(response));
  }

  return response.json();
}

/**
 * @param {string} token
 * @returns {Promise<TransactionDto[]>}
 */
export async function getTransactions(token) {
  const response = await fetch(`${API_BASE_URL}/api/v1/transactions`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw new Error("Не удалось загрузить транзакции");
  }

  return /** @type {Promise<TransactionDto[]>} */ (response.json());
}

/**
 * @param {string} token
 * @returns {Promise<AnalyticsSummaryDto>}
 */
export async function getAnalyticsSummary(token) {
  const response = await fetch(`${API_BASE_URL}/api/v1/analytics/summary`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw new Error("Не удалось загрузить аналитику");
  }

  return /** @type {Promise<AnalyticsSummaryDto>} */ (response.json());
}
