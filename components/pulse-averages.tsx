"use client";

import type {ReactNode} from 'react';
import {ArrowRight, ArrowUpRight} from 'lucide-react';
import snapshot from '@/data/hh-areas.json';
import {hhCity} from '@/lib/labor-data';
import {averageObservation} from '@/lib/average-data';
import {findExtendedFact, formatExtendedDate} from '@/lib/extended-data';
import {money, type CityKey} from '@/lib/pulse-data';
import {sectorWagesForCity} from '@/lib/sector-wages';

export type SalaryProps = {
  city: CityKey;
  onUseSalary: (value: number, label: string) => void;
};

type SalaryRecord = {
  value: number | null;
  basis: string;
  geo: string;
  period: string;
  source: string;
  url: string;
  scope: string;
  dateChecked: string;
  locator: string;
};

function SalaryFact({label, row, note, children}: {
  label: string;
  row: SalaryRecord;
  note: string;
  children?: ReactNode;
}) {
  if (row.value === null) return null;
  return <article className="labor-fact">
    <h2>{label}</h2>
    <strong>{money(row.value)} ₽<small> / мес.</small></strong>
    <p>{row.geo} · {row.period}</p>
    <p className="labor-muted">{row.basis === 'gross' ? 'До НДФЛ' : row.basis === 'net' ? 'На руки' : 'До или после налога — не указано'}. {note}</p>
    <div className="labor-fact-actions">
      <details className="labor-source">
        <summary>Источник и охват</summary>
        <a href={row.url} target="_blank" rel="noreferrer">{row.source} <ArrowUpRight size={13} aria-hidden="true" className="inline align-middle"/></a>
        <p>{row.scope}</p>
        <p>{row.locator} Проверено {formatExtendedDate(row.dateChecked)}.</p>
      </details>
      {children}
    </div>
  </article>;
}

/** Annual official totals take precedence over interim reports kept in the archive. */
export function AverageSection({city, onUseSalary}: SalaryProps) {
  const sectorData = sectorWagesForCity(city);
  const official = averageObservation(city, 'salary');
  const annual = sectorData?.frequency === 'annual' ? {
    ...sectorData.overall,
    geo: sectorData.geo,
    period: sectorData.period,
    source: sectorData.source.name,
    url: sectorData.source.url,
    basis: sectorData.basis,
    scope: sectorData.scope,
    dateChecked: sectorData.checkedAt,
  } : official && /^\d{4} год$/.test(official.period) ? official : undefined;
  const median = findExtendedFact(city, 'actualMedian');
  const hh = hhCity(city);
  const offer = hh && {
    value: hh.offeredMedian,
    basis: snapshot.basis,
    geo: hh.geo,
    period: snapshot.period,
    source: snapshot.source,
    url: hh.url,
    scope: 'Предложения работодателей в вакансиях hh.ru по всем профессиональным областям.',
    dateChecked: snapshot.checkedAt,
    locator: snapshot.salaryLocator,
  };
  if (!annual && !median && !offer) return null;

  return <section aria-label="Заработок и предложения">
    <div className="labor-facts">
      {median && <SalaryFact
        label={median.geoLevel === 'region' ? 'Медиана по региону' : 'Медиана начислений'}
        row={median}
        note="Половине работников начислили не больше этой суммы. Без малого бизнеса."
      />}
      {annual && <SalaryFact label="Средняя зарплата" row={annual}
        note={sectorData ? 'Работники организаций всех отраслей.' : annual.scope}>
        {annual.basis === 'gross' && <button type="button" className="text-button"
            onClick={() => onUseSalary(annual.value, `Средняя зарплата · ${annual.geo} · ${annual.period} · ${annual.source}`)}>
          В бюджет <ArrowRight size={15} aria-hidden="true"/>
        </button>}
      </SalaryFact>}
      {offer && <SalaryFact label="Медиана предложений hh.ru" row={offer}
        note={`В резюме ожидают ${money(hh.expectedMedian)} ₽ (медиана).`}/>}
    </div>
    <p className="labor-note">Суммы указаны в ценах своего периода. Охват и даты различаются. Данные hh.ru относятся к вакансиям и резюме.</p>
  </section>;
}
