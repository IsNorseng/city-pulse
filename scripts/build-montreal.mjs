/** Render the Canadian observations separately from the Russian CSV export. */
export function montrealChapters({ppp, pay, context, esc, num, link, cellTable}) {
  const {RUB, CAD} = ppp.factors;
  const {vacancies, occupations} = pay;
  const {rentals, population, pyramid, unemployment} = context;
  if (![RUB, CAD].every(n => Number.isFinite(n) && n > 0)) throw new Error('Invalid PPP factors');
  const factor = RUB / CAD;
  const exact = n => esc(String(n).replace('.', ','));
  const money = (value, unit) => {
    if (!Number.isFinite(value)) throw new Error('Invalid Canadian amount');
    return `<strong>≈ ${num(value * factor, unit === 'ч' ? 2 : 0)} ₽ по ППС/${unit}</strong>
      <span class="secondary">${num(value,2)} CAD/${unit}</span>`;
  };
  const source = item => {
    const file = item.csvUrl ? link(item.csvUrl, 'Скачать CSV') :
      item.csvZipURL ? link(item.csvZipURL, 'Скачать CSV в ZIP') :
      item.xlsxURL ? link(item.xlsxURL, 'Скачать XLSX') : '';
    return `<p>${link(item.url, item.source)}${file ? ' · ' + file : ''}
      <span class="secondary">${esc(item.locator)}</span></p>`;
  };
  const wageRows = [pay, pay.previous].map(({period,weekly,hourly}) =>
    [['Медиана','median'],['Среднее','mean']].map(([label,key]) =>
      `<tr><th scope="row">${label}<span class="secondary">${esc(period)}</span></th>
        <td>${money(weekly[key] * 52 / 12, 'мес')}</td>
        <td>${money(weekly[key], 'нед')}</td><td>${money(hourly[key], 'ч')}</td></tr>`).join('')).join('');
  const jobRows = occupations.map(job =>
    `<tr><th scope="row">${esc(job.name)}<span class="secondary">NOC ${esc(job.noc)} · ${esc(job.originalName)}</span></th>
      <td>${money(job.medianHourly,'ч')}</td><td>${esc(job.source)}
      <span class="secondary">${esc(job.period)}</span></td></tr>`).join('');
  const rentRows = rentals.map(row =>
    `<tr><th scope="row">${esc(row.label)}</th><td>${money(row.value,'мес')}</td>
      <td>${esc(row.vector)}</td></tr>`).join('');
  const ageRows = pyramid.bins.map(row =>
    `<tr><th scope="row">${esc(row.age)}</th><td>${num(row.male)}</td><td>${num(row.female)}</td>
      <td>${num(row.total)}</td></tr>`).join('');
  return `<section id="ppp">
    <h2>Как читать рубли по ППС</h2>
    <p>Паритет покупательной способности (ППС) показывает, сколько денег нужно в двух странах для сопоставимого набора товаров и услуг. Например, <strong>1 000 CAD ≈ ${num(1000 * factor)} ₽ по ППС</strong> при средних ценах ${ppp.year} года.</p>
    <p>${esc(ppp.method)}</p>
    <div class="note"><strong>Сумма в рублях по ППС = сумма в CAD × ${exact(RUB)} ÷ ${exact(CAD)}.</strong>
      <br>Один канадский доллар соответствует примерно ${num(factor,4)} ₽ по ППС.</div>
    <p>${esc(ppp.limitation)} Для статистики аренды и зарплат других лет применяется тот же коэффициент ${ppp.year} года.</p>
    <details><summary>Проверить коэффициенты и год</summary>
      <p>${link(ppp.url, ppp.source)} · ${esc(ppp.indicator)} · ${esc(ppp.license)}. ${esc(ppp.scope)}</p>
      <p>Единицы измерения — национальная валюта за международный доллар. В ответах API смотрите поле <code>value</code> для ${ppp.year} года.</p>
      <ul><li>${link(ppp.urls.RUB,'Россия')} · ${exact(RUB)} ₽</li><li>${link(ppp.urls.CAD,'Канада')} · ${exact(CAD)} CAD</li></ul>
      <p>${link(ppp.csv.url,'Проверить по выгрузке CSV')} · ${esc(ppp.csv.locator)}</p>
      <p>Данные обновлены ${esc(ppp.lastUpdated)}. Проверено ${esc(ppp.checkedAt)}. <a href="ppp.json" download>Скачать использованные значения (JSON)</a>.</p>
    </details>
  </section>
  <section id="montreal">
    <h2>Монреаль</h2>
    <p>Население указано в границах города. Зарплаты относятся к административному региону. Аренду и месячный уровень безработицы измеряют по агломерации (CMA), которая включает пригороды. У каждого показателя свой период.</p>
    <h3>Зарплата до удержаний</h3>
    <p>${esc(pay.geo)}. ${esc(pay.scope)}</p>
    ${cellTable(['Показатель','Оценка за месяц','За неделю','За час'],wageRows)}
    <p>${esc(pay.monthlyRule)} ${link(pay.notesUrl, 'Методика обследования')}</p>
    ${source(pay)}
    <details><summary>Медианные ставки по профессиям</summary>
      <p>${esc(pay.occupationsScope)} В российской таблице ОКВЭД группирует работодателей по видам деятельности. Сопоставлять эти группы напрямую нельзя.</p>
      <p>${link(pay.occupationsUrl,pay.occupationsSource)}<span class="secondary">${esc(pay.occupationsLocator)} Обновлено ${esc(pay.occupationsUpdatedAt)}.</span></p>
      ${cellTable(['Профессия','Оплата за час','Метод и период'],jobRows)}
    </details>
    <details><summary>Вакансии и безработица</summary>
      <p>${esc(vacancies.geo)} · ${esc(vacancies.period)}. Вакансий — ${num(vacancies.count)}, доля вакантных мест — ${num(vacancies.rate,1)} %. На одну вакансию приходилось ${num(vacancies.unemployedPerVacancy,1)} безработных. Уровень безработицы в регионе — ${num(vacancies.unemploymentRate,1)} %.</p>
      <p>Средняя предлагаемая оплата ${money(vacancies.meanHourly,'ч')}</p>
      <p>${esc(vacancies.scope)}</p>${source(vacancies)}
      <p>${esc(unemployment.geo)} · ${esc(unemployment.period)}. Безработица — ${num(unemployment.value,1)} %. ${esc(unemployment.scope)}</p>${source(unemployment)}
    </details>
    <details><summary>Аренда по числу спален</summary>
      <p>${esc(rentals[0].geo)} · ${esc(rentals[0].period)}. ${esc(rentals[0].scope)}</p>
      ${cellTable(['Квартира','Средняя цена в месяц','Код ряда в CSV'],rentRows)}
      <p>${link(rentals[0].url, rentals[0].source + ' · ' + rentals[0].table)} · ${link(rentals[0].methodURL,'Методика')} · ${link(rentals[0].csvZipURL,'Скачать CSV в ZIP')}</p>
    </details>
    <details><summary>Население и возрастная структура</summary>
      <p>${esc(population.geo)}. ${esc(population.period)} — ${num(population.value)} человек. ${esc(population.previousPeriod)} — ${num(population.previous)}. Изменение за год — ${population.change > 0 ? '+' : ''}${num(population.change)} человек. ${esc(population.scope)}</p>
      ${source(population)}
      <p>${esc(pyramid.period)}. ${esc(pyramid.scope)}</p>
      ${cellTable(['Возраст','Мужчины+','Женщины+','Всего'],ageRows)}
      ${source(pyramid)}
    </details>
    <p><a href="mtl-pay.json" download>Скачать данные о работе (JSON)</a> · <a href="mtl-context.json" download>Аренда, население и безработица (JSON)</a></p>
    <p class="secondary">Данные о работе проверены ${esc(pay.checkedAt)}. Жильё и население проверены ${esc(context.checkedAt)}. <a href="#ppp">Как получены суммы в рублях</a>.</p>
  </section>`;
}
