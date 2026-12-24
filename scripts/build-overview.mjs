// A standalone document with no external dependencies, also readable if the Vite entry fails.
export function overview({read,esc,num,link,housing,averages,sectors}) {
  const cities = read('data/cities.json');
  const pay = read('data/mtl-pay.json'), context = read('data/mtl-context.json');
  const {factors,year} = read('data/ppp.json');
  const factor = factors.RUB/factors.CAD;
  const price = cad => num(Math.round(cad*factor))+' ₽';
  const rows = Object.entries(cities).map(([key,city])=>{
    const heading = '<h2>'+esc(city.name)+'</h2>';
    if (key === pay.cityKey) {
      const mean = pay.weekly.mean * 52 / 12;
      const median = pay.weekly.median * 52 / 12;
      return `<article>${heading}<strong>${price(mean)}</strong>
        <p>Средняя · ${num(mean,2)} CAD<br>Медиана · ${price(median)} (${num(median,2)} CAD)</p>
        <p>${esc(pay.geo)}. До налогов, с полной и неполной занятостью. Недельная оплата × 52 / 12. ${link(pay.url,'ISQ')}</p>
        <h3>Аренда · агломерация</h3>
        ${context.rentals.map(r=>`<div>${esc(r.label)} · ${price(r.value)} (${num(r.value)} CAD)</div>`).join('')}
        <p>${esc(context.rentals[0].period)} · ${link(context.rentals[0].url,'Statistics Canada')}</p></article>`;
    }
    const rent = housing.filter(r=>r.cityKey===key && ['rent1','rent2'].includes(r.id));
    const annual = averages.find(a=>a.cityKey===key && a.id==='salary' && a.period===year+' год');
    const sector = sectors.find(s=>s.cityKey===key && s.periodKey===String(year));
    const salary = sector
      ? {value:sector.overall.value,url:sector.source.url,scope:sector.scope}
      : annual && {...annual,scope:annual.scope+(annual.basis==='unspecified'?' Налоговая база не указана.':'')};
    if (!salary && !rent.length) return '';
    return `<article>${heading}
      ${salary ? `<strong>${num(salary.value,Number.isInteger(salary.value)?0:1)} ₽</strong><p>Средняя зарплата</p><p>${esc(salary.scope)} ${link(salary.url,'Источник')}</p>` : ''}
      ${rent.length ? '<h3>Аренда · город</h3>' : ''}
      ${rent.map(r=>`<div>${r.rooms}-комн. · ${num(r.value)} ₽</div>`).join('')}
      ${rent.length ? `<p>${esc(rent[0].period)} · ${link(rent[0].url,'Циан')}</p>` : ''}</article>`;
  }).join('');
  return `<!doctype html><html lang="ru"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Житие · Зарплаты и аренда</title><style>
    body{margin:0;background:#fcf7ef;color:#30262c;font:16px/1.55 system-ui,sans-serif}
    main{max-width:1120px;margin:auto;padding:4vw}nav,footer{display:flex;gap:12px 24px;flex-wrap:wrap}
    a{color:#77465b;text-underline-offset:4px}h1,h2,strong{font:normal 32px/1.3 Georgia,serif}
    h1{font-size:clamp(34px,5vw,65px);margin-bottom:0}h2{font-size:26px}h3{margin:14px 0 8px;font-size:16px}
    section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:24px;margin:32px 0}
    article{border-top:2px solid #bb929f}article p{font-size:14px;color:#5c5056}
    footer{border-top:1px solid #d7c5bf;padding-top:22px}strong{color:#77465b}p{max-width:82ch}
    </style></head><body><main><nav><a href="index.html">житие. · Полная версия</a><a href="methodology.html">Все источники</a></nav>
    <h1>Зарплаты и аренда</h1><p>Зарплаты за ${year} год и цены аренды за 2026 год. Все суммы за месяц. Средние зарплаты охватывают разные группы работников.</p>
    <section>${rows}</section>
    <p>Канадские суммы переведены в рубли по паритету покупательной способности (ППС). 1 CAD ≈ ${num(factor,2)} ₽ по средним ценам России и Канады за ${year} год. Обменный курс и цены конкретного города могут отличаться.</p>
    <p>Аренда рассчитана по объявлениям. В России считают жилые комнаты, в Канаде — отдельные спальни. Периоды и границы территорий различаются.</p>
    <footer><a href="methodology.html#ppp">Формула ППС</a><a href="methodology.html#montreal">Монреаль и профессии</a><a href="methodology.html#sectors">Отрасли Петербурга</a></footer>
    </main></body></html>\n`;
}
