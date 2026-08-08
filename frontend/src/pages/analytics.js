/**
 * @param {HTMLElement} root
 */
export function renderAnalytics(root) {
  const categories = [
    { name: "Продукты", amount: 18400, percent: 42 },
    { name: "Транспорт", amount: 9200, percent: 21 },
    { name: "Покупки", amount: 7300, percent: 17 },
    { name: "Развлечения", amount: 4800, percent: 11 },
    { name: "Связь", amount: 2100, percent: 5 },
    { name: "Прочее", amount: 1800, percent: 4 },
  ];

  root.innerHTML = `
    <section class="page-section">
      <h2>Аналитика</h2>
      <p>Распределение расходов за август 2026.</p>
    </section>

    <section class="page-section">
      <h2>Расходы по категориям</h2>
      <ul class="category-list">
        ${categories
          .map(
            (item) => `
          <li class="category-row">
            <div class="category-head">
              <span>${item.name}</span>
              <span>${item.amount.toLocaleString("ru-RU")} ₽</span>
            </div>
            <div class="progress">
              <div class="progress-bar" style="width: ${item.percent}%"></div>
            </div>
          </li>
        `,
          )
          .join("")}
      </ul>
    </section>
  `;
}
