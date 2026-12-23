"use client";

import {useState} from 'react';
import pay from '@/data/mtl-pay.json';
import {cadToRub, pppYear, weeklyToMonthly} from '@/lib/ppp';
import {money} from '@/lib/pulse-data';
import './labor.css';
import './montreal-work.css';

const occupations = [...pay.occupations].sort((a, b) => a.name.localeCompare(b.name, 'ru'));
const ranked = [...occupations].sort((a, b) => b.medianHourly - a.medianHourly);

function Wage({cad}: {cad: number}) {
  return <strong className="mtl-wage">
    {money(cadToRub(cad))} ₽ <small>по ППС</small>
    <small className="mtl-cad">{money(cad, 2)} CAD</small>
  </strong>;
}

function Occupations() {
  const [noc, setNoc] = useState(occupations[0].noc);
  const selected = occupations.find(row => row.noc === noc) ?? occupations[0];
  return <section className="panel" aria-label="Зарплаты по профессиям">
    <div className="labor-header">
      <div>
        <p className="eyebrow">Монреаль · Job Bank · {selected.period}</p>
        <h2>Медианная ставка в час</h2>
      </div>
      <label className="labor-select">
        Профессия
        <select value={selected.noc} onChange={e => setNoc(e.target.value)}>
          {occupations.map(row => <option key={row.noc} value={row.noc}>{row.name}</option>)}
        </select>
      </label>
    </div>
    <div className="labor-choice" aria-live="polite" aria-atomic="true">
      <div>
        <p>{selected.name}</p>
        <p className="labor-muted">NOC {selected.noc} · <span lang="en">{selected.originalName}</span></p>
        <p className="labor-muted">{selected.source === 'Small Area Estimation'
          ? 'Модельная оценка Statistics Canada' : 'Обследование рабочей силы Statistics Canada'}</p>
      </div>
      <Wage cad={selected.medianHourly}/>
    </div>
    <p className="labor-note"><a href={pay.occupationsUrl} target="_blank" rel="noreferrer">Job Bank</a> объединяет работников одной профессии из разных отраслей. Часы работы в таблице не указаны, поэтому здесь показана только почасовая оплата.</p>
    <details className="labor-chart">
      <summary>Сравнить все профессии ({ranked.length})</summary>
      <ol className="mtl-occupations">
        {ranked.map(row => <li key={row.noc}>
          <button type="button" aria-pressed={row.noc === selected.noc} onClick={() => setNoc(row.noc)}>
            <span>{row.name}<small>NOC {row.noc}</small></span>
            <span className="labor-track" aria-hidden="true">
              <span style={{width: `${row.medianHourly / ranked[0].medianHourly * 100}%`}}/>
            </span>
            <Wage cad={row.medianHourly}/>
          </button>
        </li>)}
      </ol>
    </details>
  </section>;
}

export function MontrealWork() {
  const {weekly, hourly, vacancies} = pay;
  return <div className="labor-section mtl-work">
    <section aria-label="Зарплаты до налогов">
      <p className="eyebrow">{pay.geo} · {pay.period} · До налогов</p>
      <div className="labor-facts">
        <article className="labor-fact">
          <h2>Медиана в месяц</h2>
          <Wage cad={weeklyToMonthly(weekly.median)}/>
        </article>
        <article className="labor-fact">
          <h2>Средняя в месяц</h2>
          <Wage cad={weeklyToMonthly(weekly.mean)}/>
        </article>
        <article className="labor-fact">
          <h2>Медиана в час</h2>
          <Wage cad={hourly.median}/>
        </article>
      </div>
      <p className="labor-note">Для оценки за месяц недельную зарплату умножили на 52 и разделили на 12. Учтены полная и неполная занятость. ППС отражает средние цены Канады и России за {pppYear} год. Цены в самом Монреале могут отличаться.</p>
      <details className="labor-source">
        <summary>Кого учитывает статистика и как проверить расчёт</summary>
        <p>{pay.scope}</p>
        <p>{pay.locator}</p>
        <a href={pay.url} target="_blank" rel="noreferrer">Институт статистики Квебека</a>
        {' · '}<a href="methodology.html#montreal" target="_blank" rel="noreferrer">Источники и методика пересчёта</a>
      </details>
    </section>

    {occupations.length > 0 && <Occupations/>}

    <section className="panel" aria-label="Рынок труда">
      <div className="labor-header">
        <div>
          <p className="eyebrow">{vacancies.geo} · {vacancies.period}</p>
          <h2>Вакансии и безработица</h2>
        </div>
      </div>
      <dl className="mtl-market">
        <div><dt>Вакансий в среднем</dt><dd><strong>{money(vacancies.count)}</strong></dd></div>
        <div><dt>Безработных на вакансию</dt><dd><strong>{money(vacancies.unemployedPerVacancy, 1)}</strong></dd></div>
        <div><dt>Уровень безработицы</dt><dd><strong>{money(vacancies.unemploymentRate, 1)}%</strong></dd></div>
        <div><dt>Предлагают в среднем за час</dt><dd><Wage cad={vacancies.meanHourly}/></dd></div>
      </dl>
      <p className="labor-note">Здесь учтены безработные в возрасте 15–64 лет. Сравнивать этот показатель с hh.индексом напрямую нельзя, потому что hh.ru считает активные резюме на вакансию.</p>
      <p className="labor-muted"><a href={vacancies.url} target="_blank" rel="noreferrer">Институт статистики Квебека · Рынок труда</a>
        {' · '}<a href="methodology.html#montreal" target="_blank" rel="noreferrer">Источники и методика</a></p>
    </section>
  </div>;
}
