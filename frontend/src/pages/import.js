/**
 * @param {HTMLElement} root
 */
export function renderImport(root) {
  root.innerHTML = `
    <section class="page-section">
      <h2>Импорт выписки</h2>
      <p>Загрузи файл банка — мы распарсим его, уберём дубликаты и распределим по категориям.</p>
    </section>

    <section class="page-section">
      <label class="dropzone" for="statement-file">
        <span class="dropzone-icon">⬆</span>
        <span class="dropzone-title">Перетащи файл сюда или нажми, чтобы выбрать</span>
        <span class="dropzone-hint">Поддерживаются форматы .xlsx и .csv</span>
        <input id="statement-file" class="dropzone-input" type="file" accept=".xlsx,.csv" />
      </label>
    </section>

    <section class="page-section">
      <h2>Последний импорт</h2>
      <dl class="report">
        <div class="report-row">
          <dt>Файл</dt>
          <dd>tinkoff_statement_august.xlsx</dd>
        </div>
        <div class="report-row">
          <dt>Найдено строк</dt>
          <dd>142</dd>
        </div>
        <div class="report-row">
          <dt>Импортировано</dt>
          <dd>138</dd>
        </div>
        <div class="report-row">
          <dt>Дубликатов пропущено</dt>
          <dd>4</dd>
        </div>
        <div class="report-row">
          <dt>Статус</dt>
          <dd><span class="badge badge--ok">Успешно</span></dd>
        </div>
      </dl>
    </section>
  `;
}
