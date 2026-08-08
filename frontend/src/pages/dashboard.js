import { getAnalyticsSummary, getTransactions } from "../core/api.js";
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
export async function renderDashboard(root) {
  const state = getState();
  const token = state.token;

  root.innerHTML = `
    <section class="page-section">
      <h2>Дашборд</h2>
      <p class="loading">Загрузка...</p>
    </section>
  `;

  if (!token) {
    return;
  }

  try {
    const [summary, transactions] = await Promise.all([
      getAnalyticsSummary(token),
      getTransactions(token),
    ]);

    const balance = Number(summary.balance);
    const income = Number(summary.income_total);
    const expense = Number(summary.expense_total);

    const stats = [
      {
        label: "Баланс",
        value: `${balance.toLocaleString("ru-RU")} ₽`,
        accent: true,
      },
      { label: "Доходы", value: `${income.toLocaleString("ru-RU")} ₽` },
      { label: "Расходы", value: `${expense.toLocaleString("ru-RU")} ₽` },
    ];

    const recent = transactions.slice(0, 5);

    root.innerHTML = `
      <section class="page-section">
        <h2>Дашборд</h2>
        <p>Сводка по твоим финансам.</p>
      </section>

      <div class="stats-grid">
        ${stats
          .map(
            (item) => `
              <div class="stat-card ${item.accent ? "stat-card--accent" : ""}">
                <span class="stat-label">${item.label}</span>
                <span class="stat-value">${item.value}</span>
              </div>
            `,
          )
          .join("")}
      </div>

      <section class="page-section">
        <h2>Последние операции</h2>
        ${
          recent.length
            ? `<ul class="recent-list">
                ${recent
                  .map(
                    /** @param {TransactionDto} tx */ (tx) => {
                      const amount = Number(tx.amount);
                      const sign = amount >= 0 ? "+" : "";
                      const cls =
                        amount >= 0 ? "amount-positive" : "amount-negative";
                      return `
                      <li class="recent-item">
                        <span class="recent-date">${tx.date}</span>
                        <span class="recent-main">
                          <span class="recent-description">${tx.description}</span>
                          <span class="recent-category">${tx.category}</span>
                        </span>
                        <span class="recent-amount ${cls}">${sign}${amount.toLocaleString("ru-RU")} ₽</span>
                      </li>
                    `;
                    },
                  )
                  .join("")}
              </ul>`
            : `<p class="empty">Пока нет операций. Загрузи выписку на странице "Импорт".</p>`
        }
      </section>
    `;
  } catch (error) {
    root.innerHTML = `
      <section class="page-section">
        <h2>Ошибка</h2>
        <p class="import-status import-status--error">
          ${error instanceof Error ? error.message : "Не удалось загрузить данные"}
        </p>
      </section>
    `;
  }
}
