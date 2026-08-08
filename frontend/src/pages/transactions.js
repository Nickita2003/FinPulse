import { getTransactions } from "../core/api.js";
import { getState } from "../core/store.js";

/**
 * @typedef {Object} TransactionDto
 * @property {number} id
 * @property {string} date
 * @property {string} amount
 * @property {string} description
 * @property {string} category
 */

/**
 * @param {HTMLElement} root
 */
export async function renderTransactions(root) {
  const state = getState();
  const token = state.token;

  root.innerHTML = `
    <section class="page-section">
      <h2>Транзакции</h2>
      <p class="loading">Загрузка...</p>
    </section>
  `;

  if (!token) {
    return;
  }

  try {
    const transactions = await getTransactions(token);
    const list = transactions.length
      ? `
        <table class="data-table">
          <thead>
            <tr>
              <th>Дата</th>
              <th>Описание</th>
              <th>Категория</th>
              <th class="align-right">Сумма</th>
            </tr>
          </thead>
          <tbody>
            ${transactions
              .map(
                /** @param {TransactionDto} tx */ (tx) => {
                  const amount = Number(tx.amount);
                  const sign = amount >= 0 ? "+" : "";
                  const cls =
                    amount >= 0 ? "amount-positive" : "amount-negative";
                  return `
                  <tr>
                    <td>${tx.date}</td>
                    <td>${tx.description}</td>
                    <td><span class="badge">${tx.category}</span></td>
                    <td class="align-right ${cls}">${sign}${amount.toLocaleString("ru-RU")} ₽</td>
                  </tr>
                `;
                },
              )
              .join("")}
          </tbody>
        </table>
      `
      : `<p class="empty">Пока нет операций. Загрузи выписку на странице "Импорт".</p>`;

    root.innerHTML = `
      <section class="page-section">
        <h2>Транзакции</h2>
        <p>Всего: ${transactions.length}</p>
      </section>
      <section class="page-section">
        ${list}
      </section>
    `;
  } catch (error) {
    root.innerHTML = `
      <section class="page-section">
        <h2>Ошибка</h2>
        <p class="import-status import-status--error">
          ${error instanceof Error ? error.message : "Не удалось загрузить транзакции"}
        </p>
      </section>
    `;
  }
}
