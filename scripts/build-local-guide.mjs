import fs from 'node:fs';
import path from 'node:path';

export function writeLocalGuide(output, observationCount, hasRealWages) {
  const {year} = JSON.parse(fs.readFileSync(path.join(output, 'ppp.json'), 'utf8'));
  const html = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Начните здесь — Житие</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#faf7f2;color:#26313c;font:16px/1.75 Arial,Helvetica,sans-serif}
main{max-width:850px;margin:auto;padding:45px 24px 60px}h1,h2{font-family:Georgia,'Times New Roman',serif;font-weight:400;line-height:1.2}
h1{font-size:56px;letter-spacing:-1.5px;margin:15px 0 20px}h2{font-size:29px;margin:0 0 18px}p{margin:14px 0}
.eyebrow{font-size:11px;letter-spacing:1.3px;color:#853f50}.lead{font-size:20px;line-height:1.6}.button{display:inline-block;background:#a55468;color:white;padding:13px 22px;border-radius:5px;text-decoration:none;margin:12px 0}
section{padding:27px;background:#fffdfa;border:1px solid #ded7d0;border-radius:6px;margin:28px 0}li{padding:6px 0}ol,ul{padding-left:22px}
a{color:#853f50;text-underline-offset:4px}a:focus-visible{outline:3px solid #a55468;outline-offset:4px}.note,footer{color:#59606c;font-size:14px}.note{border-left:3px solid #a55468;padding-left:17px}
@media(max-width:600px){main{padding:25px 18px 40px}h1{font-size:45px}.lead{font-size:18px}section{padding:22px 18px}h2{font-size:26px}.button{width:100%;text-align:center}}
</style></head><body><main>
<p class="eyebrow">ЛОКАЛЬНЫЙ ВЫПУСК · БЕЗ АВТООБНОВЛЕНИЯ</p>
<h1>Житие</h1><p class="lead">Работа, жильё и личный бюджет в Петербурге, Краснодаре, Москве, Калининграде и Монреале.</p>
<a class="button" href="Житие.html">Открыть дашборд →</a>
<p class="note">Дашборд открывается в браузере. Установка программ, регистрация и запуск сервера не требуются. Для перехода к внешним первоисточникам нужен интернет.</p>
<section><h2>Три простых шага</h2><ol>
<li>Распакуйте весь архив в одну папку. Сохраняйте файлы рядом друг с другом.</li>
<li>Откройте «Житие.html» двойным щелчком. Выберите город. В разделе «Обзор» можно посмотреть основные показатели и раскрыть демографические данные.</li>
<li>В разделе «Работа» изучите оплату труда и конкуренцию. В разделе «Жильё» выберите квартиру. В разделе «Бюджет» укажите доход и месячные расходы, включая нулевые. Введённые суммы сохраняются до перезагрузки страницы.</li>
</ol></section>
<p><a href="overview.html">Зарплаты и аренда в пяти городах без JavaScript</a></p>
<section><h2>Монреаль и рубли по ППС</h2>
<p>Для Монреаля зарплаты и аренда переведены в рубли по паритету покупательной способности (ППС). Коэффициенты Всемирного банка отражают средние цены в Канаде и России за ${year} год. Рядом с расчётом сохранены суммы в канадских долларах (CAD).</p>
<p>В канадской статистике квартиру описывают по числу спален. В российской — по числу жилых комнат. При расчёте бюджета в Монреале указывайте доход на руки и расходы в одной валюте. Российский НДФЛ к ним не применяется.</p>
<p><a href="methodology.html#ppp">Как работает пересчёт по ППС</a> · <a href="methodology.html#montreal">Источники по Монреалю</a></p></section>
<section><h2>Как читать числа</h2><p>Период, территория и источник подписаны у каждого значения.</p>
<p>Начисленная зарплата, предложения работодателей и ожидания соискателей — разные показатели. Уточняйте, относится ли показатель к городу или региону. Личный бюджет рассчитывается на ваших суммах.</p>
<p>Разделы ОКВЭД описывают деятельность работодателей. Профессиональные области hh.ru отражают классификацию вакансий и резюме. Индекс показывает число активных резюме на одну активную вакансию на платформе. Ссылки на источники также есть внизу дашборда.</p>
<a href="methodology.html">Открыть методику и первоисточники →</a><p><a href="additional-context.html">Дополнительные источники об условиях жизни →</a></p><p><a href="media-credits.html">Иллюстрации, архив фотографий и шрифты →</a></p></section>
<section><h2>Для проверки и повторного использования</h2><ul>
<li><a href="verified-data.csv">Показатели российских городов и их источники (CSV)</a> — ${observationCount} основных наблюдений.</li>
<li><a href="ppp.json">Коэффициенты ППС и метод пересчёта (JSON)</a></li>
<li><a href="mtl-pay.json">Монреаль · оплата труда и вакансии (JSON)</a></li>
<li><a href="mtl-context.json">Монреаль · жильё, население и безработица (JSON)</a></li>
<li><a href="sector-wages.json">Отраслевые зарплаты (JSON)</a> — значения, определения и места в исходном документе.</li>
<li><a href="city-supplements.json">Москва и Калининград</a> · <a href="msk-sector-wages.json">Отрасли Москвы</a> · <a href="kgd-sector-wages.json">Отрасли Калининграда</a></li>
<li><a href="hh-areas.json">Конкуренция в профобластях и городские показатели hh.ru (JSON)</a> — дополнительный срез с отдельным периодом.</li>
${hasRealWages ? '<li><a href="real-wages.json">Реальные зарплаты (JSON)</a> — опубликованные данные с учётом изменения цен.</li>' : ''}
<li>«Контрольные суммы SHA256.txt» — проверка целостности файлов этого архива.</li>
</ul></section>
<footer>Житие · сохранённый аналитический выпуск. Решения о работе, переезде и расходах остаются за вами.</footer>
</main></body></html>`;
  fs.writeFileSync(path.join(output, 'Начните здесь.html'), html);
  fs.writeFileSync(path.join(output, 'Прочитайте меня.txt'), [
    'ЖИТИЕ — ЛОКАЛЬНЫЙ ВЫПУСК', '',
    '1. Распакуйте весь архив в одну папку.',
    '2. Откройте «Начните здесь.html» или «Житие.html» двойным щелчком.',
    '3. Для чтения внешних первоисточников требуется интернет.', '',
    'У каждого показателя свой период. Автообновления нет.',
    'Даты и территории указаны у показателей.',
    `Монреаль. Суммы в рублях рассчитаны по ППС потребления за ${year} год.`,
    'Для бюджета укажите чистый доход и расходы в одной валюте.',
    'Формула пересчёта и источники приведены в methodology.html.',
    'Введённый бюджет хранится в памяти страницы и исчезнет при перезагрузке.',
  ].join('\r\n') + '\r\n');
}
