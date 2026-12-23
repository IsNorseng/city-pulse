"use client";

import {useState} from 'react';
import {ArrowUpRight} from 'lucide-react';
import snapshot from '@/data/hh-areas.json';
import {formatExtendedDate, formatExtendedNumber} from '@/lib/extended-data';
import {cityKeys, type CityKey} from '@/lib/pulse-data';
import {competitionLevel, hhCity} from '@/lib/labor-data';
import './labor.css';

const display = (value: number) => formatExtendedNumber(value, 1);

/** hh professional areas are publisher categories, independent of the employer's OKVED code. */
export function CompetitionSection({city}: {city: CityKey}) {
  const [area, setArea] = useState('');
  const local = hhCity(city);
  if (!local) return null;

  const selected = local.areas.find(row => row.name === area);
  const options = [...local.areas].sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  // Match by name, never by rank, which differs across cities.
  const rows = cityKeys.flatMap(key => {
    const record = hhCity(key);
    if (!record) return [];
    const value = selected ? record.areas.find(row => row.name === selected.name)?.value : record.overall;
    return value === undefined ? [] : [{key, record, value}];
  });
  const max = Math.max(1, ...rows.flatMap(row => [row.value, row.record.overall]));

  return <section className="panel labor-competition" aria-label="Конкуренция на hh.ru">
    <div className="labor-header">
      <div>
        <p className="eyebrow">hh.индекс · {snapshot.period}</p>
        <h2>Сколько резюме на вакансию</h2>
      </div>
      <label className="labor-select">
        Профессиональная область hh.ru
        <select value={selected?.name ?? ''} onChange={event => setArea(event.target.value)}>
          <option value="">Все профобласти</option>
          {options.map(row => <option key={row.name} value={row.name}>{row.name}</option>)}
        </select>
      </label>
    </div>
    <div className="labor-index" aria-live="polite" aria-atomic="true">
      {selected && <p className="labor-area">{selected.name}</p>}
      {rows.map(({key, record, value}) =>
        <div key={key} className={key === city ? 'labor-index-row is-current' : 'labor-index-row'}>
          <div className="labor-index-label">
            <a href={record.url} target="_blank" rel="noreferrer">{record.geo} <ArrowUpRight size={13} aria-hidden="true" className="inline align-middle"/></a>
            <small>{competitionLevel(value)}</small>
          </div>
          <span className="labor-track" aria-hidden="true">
            <span style={{width: `${value / max * 100}%`}}/>
            {selected && <i style={{left: `${record.overall / max * 100}%`}}/>}
          </span>
          <div className="labor-index-value">
            <strong>{display(value)}</strong>
            {selected && <small>По городу {display(record.overall)}</small>}
          </div>
        </div>
      )}
    </div>
    <p className="labor-note">{selected && 'Черта показывает индекс по городу. '}Чем выше показатель, тем больше активных резюме приходится на одну открытую вакансию. Индекс характеризует конкуренцию на hh.ru. Срок поиска работы по нему определить нельзя.</p>
    <details className="labor-source">
      <summary>Как проверить hh.индекс</summary>
      <p>{snapshot.description}</p>
      <p>{snapshot.locator} {selected && <>{local.geo} · строка {selected.position}. </>}Проверено {formatExtendedDate(snapshot.checkedAt)}.</p>
      <p>{snapshot.verification}</p>
      <p>Шкала hh.ru с нижней границей каждой категории</p>
      <ul>{snapshot.thresholds.map(step => <li key={step.min}>{display(step.min)} · {step.label}</li>)}</ul>
      <p><a href="methodology.html#hh-areas" target="_blank" rel="noreferrer">Показатели по всем профобластям <ArrowUpRight size={13} aria-hidden="true" className="inline align-middle"/></a></p>
      <a href="hh-areas.json" target="_blank" rel="noreferrer">Все значения и ссылки на hh.ru · JSON <ArrowUpRight size={13} aria-hidden="true" className="inline align-middle"/></a>
    </details>
  </section>;
}
