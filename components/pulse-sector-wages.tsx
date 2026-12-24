"use client";

import {useId, useState} from 'react';
import type {SalaryProps} from './pulse-averages';
import {ArrowRight, ArrowUpRight} from 'lucide-react';
import realWages from '@/data/real-wages.json';
import {money} from '@/lib/pulse-data';
import {sectorSourceDate, sectorWagesForCity, type SectorWagesDataset} from '@/lib/sector-wages';
import './pulse-sector-wages.css';

function SectorSource({data}: {data: SectorWagesDataset}) {
  return <div className="sector-source">
    <p><a href={data.source.url} target="_blank" rel="noreferrer">{data.source.name} · «{data.source.publication}» <ArrowUpRight size={13} aria-hidden="true" className="inline align-middle"/></a></p>
    {'format' in data.source ? <>
      <p>{data.source.sheet} · {data.overall.locator}. Коды ОКВЭД 2 сопоставлены по полным названиям разделов.</p>
      <p>Сверено по индексированному тексту публикации ({data.source.format}) {sectorSourceDate(data.checkedAt)}. Сохранены выписки по каждой отрасли.</p>
    </> : <><p>Таблица {data.source.sheet}. Методика на листе «{data.source.methodologySheet}», ячейки {data.source.methodologyCells.join(', ')}.</p>
    <p>Файл получен {sectorSourceDate(data.source.retrievedAt)} (МСК), сохранённая копия сверена {sectorSourceDate(data.checkedAt)}. Автоматического обновления нет.</p></>}
    <a href={'format' in data.source ? 'methodology.html#sectors-'+data.cityKey : 'methodology.html#sectors'} target="_blank" rel="noreferrer">Как проверены отраслевые зарплаты <ArrowUpRight size={13} aria-hidden="true" className="inline align-middle"/></a>
  </div>;
}

export function SectorWagesSection({city, onUseSalary}: SalaryProps) {
  const [section, setSection] = useState('');
  const data = sectorWagesForCity(city);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('highest');
  const id = useId();
  if (!data) return <p className="labor-note">Для этого города пока нет проверенной разбивки начислений по отраслям.</p>;
  const choice = data.sectors.find(row => row.section === section);

  const growth = choice && realWages.find(row=>row.cityKey===city && row.section===choice.section &&
    row.geo===data.geo && row.period.startsWith(data.periodKey+' '));
  const search = query.trim().toLocaleLowerCase('ru-RU');
  const selected = data.sectors.filter(row => `Раздел ${row.section} ${row.name} ${row.shortName}`.toLocaleLowerCase('ru-RU').includes(search));
  const rows = [...selected].sort((a, b) => sort === 'code'
    ? a.section.localeCompare(b.section, 'en')
    : sort === 'lowest' ? a.value - b.value : b.value - a.value);
  // The same zero-based scale is retained when the reader filters or sorts rows.
  const ceiling = Math.ceil(Math.max(...data.sectors.map(row => row.value)) / 100_000) * 100_000;
  const ticks = [0, .25, .5, .75, 1];
  const referencePosition = data.overall.value / ceiling * 100;

  return <section id="sector-wages" className="panel sector-panel" aria-labelledby={`${id}-title`}>
    <div className="labor-header">
      <div>
        <p className="eyebrow">{data.geo} · {data.period}</p>
        <h2 id={`${id}-title`}>Зарплаты по отраслям</h2>
      </div>
      <label className="labor-select">
        Отрасль работодателя · {data.classification}
        <select value={section} onChange={event => setSection(event.target.value)}>
          <option value="">Выбрать отрасль</option>
          {data.sectors.map(row => <option key={row.section} value={row.section}>{row.section} · {row.shortName}</option>)}
        </select>
      </label>
    </div>
    {choice && <div className="labor-choice" aria-live="polite">
      <div><p>{choice.shortName}</p>
        <strong>{money(choice.value,1)} ₽ <small>/ мес.</small></strong>
        {growth && <p>С поправкой на инфляцию · {growth.value>0?'+':''}{money(growth.value,1)}% · <a href={growth.url} target="_blank" rel="noreferrer">{growth.period}</a></p>}
        <p className="labor-muted">Средняя по городу · {money(data.overall.value,1)} ₽</p>
      </div>
      {data.basis === 'gross' && <button type="button" className="primary-button"
        onClick={() => onUseSalary(choice.value, `${choice.shortName} · ${data.geo} · ${data.period} · ${data.source.name}`)}>
        В бюджет <ArrowRight size={16} aria-hidden="true"/>
      </button>}
    </div>}
    <p className="labor-note">{data.scope} Отрасль зависит от вида деятельности организации. Например, бухгалтер ресторана относится к общепиту. <a href={data.source.url} target="_blank" rel="noreferrer">{data.source.name} · {choice?.locator ?? data.source.sheet} <ArrowUpRight size={13} aria-hidden="true" className="inline align-middle"/></a></p>
    <details className="labor-chart">
      <summary>Сравнить все отрасли ({data.sectors.length})</summary>
      <div className="sector-controls">
        <label htmlFor={`${id}-filter`}>Найти отрасль
          <input id={`${id}-filter`} type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Например, образование или раздел P"/>
        </label>
        <label htmlFor={`${id}-sort`}>Порядок
          <select id={`${id}-sort`} value={sort} onChange={event => setSort(event.target.value)}>
            <option value="highest">Сначала выше зарплата</option>
            <option value="lowest">Сначала ниже зарплата</option>
            <option value="code">По разделам ОКВЭД 2</option>
          </select>
        </label>
        {query && <button type="button" onClick={() => setQuery('')}>Сбросить поиск</button>}
      </div>

      <p className="sector-count" role="status" aria-live="polite">Показано {rows.length} из {data.sectors.length} отраслей · шкала начинается с нуля и сохраняется при поиске</p>

      {rows.length ? <div className="sector-chart" aria-label={`${data.indicator} · ${data.geo} · ${data.period}`}>
        <div className="sector-axis" aria-hidden="true">{ticks.map(tick => <span key={tick}>{money(ceiling * tick)}</span>)}</div>
        <ul className="sector-bars">
          {rows.map(row => <li key={row.section} className={choice?.section === row.section ? 'labor-highlight' : undefined}>
            <div className="sector-row-label"><span><span className="sector-code">{row.section}</span>{row.shortName}</span><strong>{money(row.value,1)} ₽</strong></div>
            <div className="sector-track" aria-hidden="true">
              <span className="sector-bar" style={{width: `${row.value / ceiling * 100}%`}}/>
              <span className="sector-mean-marker" style={{left: `${referencePosition}%`}}/>
            </div>
          </li>)}
        </ul>
        <p className="sector-chart-key"><span aria-hidden="true"/>Черта на полосах — общая средняя {money(data.overall.value,1)} ₽ из источника. Источник публикует этот итог отдельно.</p>
      </div> : <p className="sector-empty">Такой отрасли в списке не найдено. Измените запрос или сбросьте поиск.</p>}

      <details className="sector-details">
        <summary>Полные названия отраслей и значения для проверки</summary>
        <div className="sector-table-scroll"><table>
          <caption>Разделы {data.classification} · {data.geo} · {data.period} · начислено до НДФЛ, {data.unit}</caption>
          <thead><tr><th scope="col">Раздел</th><th scope="col">Название в источнике</th><th scope="col">Зарплата</th><th scope="col">Место в источнике</th></tr></thead>
          <tbody>{rows.map(row => <tr key={row.section}><th scope="row">{row.section}</th><td>{row.name}</td><td>{money(row.value,1)} ₽</td><td>{row.locator}</td></tr>)}</tbody>
        </table></div>
      </details>

      <SectorSource data={data}/>
    </details>
  </section>;
}
