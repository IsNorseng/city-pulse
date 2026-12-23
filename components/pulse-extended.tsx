import {sectorWagesForCity} from '@/lib/sector-wages';
import {averageObservation} from '@/lib/average-data';
import type {CityKey} from '@/lib/pulse-data';
import {hhCity} from '@/lib/labor-data';
import {AgeSexPyramid} from '@/components/pulse-demography';
import {SectorWagesSection} from '@/components/pulse-sector-wages';
import {AverageSection, type SalaryProps} from './pulse-averages';
import {CompetitionSection} from './labor-competition';
import {RealWages} from './real-wages';
import {
  factsForSection, formatExtendedDate,
  formatExtendedValue, groupFactsBySection, isAgeGroupFact, type ExtendedFact,
} from '@/lib/extended-data';

function RegionalBadge({fact}: {fact: ExtendedFact}) {
  if (fact.geoLevel !== 'region') return null;
  return <span className="profile-region-badge">Региональный ориентир · {fact.geo}</span>;
}

function BasisNote({fact}: {fact: ExtendedFact}) {
  if (fact.basis === 'not_applicable') return null;
  const text = fact.basis === 'gross' ? 'До удержания налога'
    : fact.basis === 'net' ? 'На руки'
      : 'До или после налога — не уточнено';
  return <p className="profile-basis">{text}</p>;
}

function SourceDetails({fact,compact=false}: {fact: ExtendedFact;compact?:boolean}) {
  return <details className="profile-source-details">
    <summary>Как проверить показатель</summary>
    {compact&&<p className="profile-description">{fact.description}</p>}
    <dl>
      <div><dt>Публикация</dt><dd>{fact.published ? formatExtendedDate(fact.published) : 'Дата публикации не указана'}</dd></div>
      <div><dt>Проверка</dt><dd>{formatExtendedDate(fact.dateChecked)}</dd></div>
      <div><dt>Где искать</dt><dd>{fact.locator}</dd></div>
    </dl>
  </details>;
}

export function ExtendedFactCard({fact,compact=false}: {fact: ExtendedFact;compact?:boolean}) {
  return <article className={`profile-card${compact?' profile-card-compact':''}`}>
    <div className="profile-card-heading">
      <RegionalBadge fact={fact}/>
      <h3>{fact.label}</h3>
      <BasisNote fact={fact}/>
    </div>
    <p className="profile-number">{formatExtendedValue(fact)}<span>{fact.unit}</span></p>
    <div className="profile-card-meta">
      <p className="profile-period">{fact.period}</p>
      <p className="profile-geography">{fact.geo}</p>
    </div>
    {!compact&&<p className="profile-description">{fact.description}</p>}
    {fact.id === 'actualModalInterval' && <p className="profile-method-note">Наибольшая плотность среди групп с известными границами. Открытые группы не сравнивались; точная наиболее частая зарплата по этим данным не определяется.</p>}
    <p className="profile-scope">{fact.scope}</p>
    <div className="profile-card-proof">
      <a className="profile-source-link" href={fact.url} target="_blank" rel="noreferrer">Источник: {fact.source} ↗</a>
      <SourceDetails fact={fact} compact={compact}/>
    </div>
  </article>;
}

export function WorkSection(props: SalaryProps) {
  const {city} = props;
  const groups = groupFactsBySection(city);
  if (!groups.wages.length && !groups.vacancies.length && !groups.unemployment.length && !hhCity(city) && !sectorWagesForCity(city) && !averageObservation(city,'salary')) {
    return <p>Для города пока нет проверенных данных о рынке труда.</p>;
  }
  const archive = [
    {title: 'Распределение зарплат', facts: groups.wages.filter(row => row.id !== 'actualMedian')},
    {title: 'Архив вакансий и резюме hh.ru', facts: groups.vacancies, url: 'methodology.html#hh'},
    {title: 'Безработица и служба занятости', facts: groups.unemployment},
  ];
  return <div className="labor-section">
    <AverageSection {...props}/>
    <RealWages city={city}/>
    <SectorWagesSection key={city} {...props}/>
    <CompetitionSection city={city}/>
    <div className="labor-archive">
      {archive.map(({title, facts, url}) => facts.length > 0 && <details key={title}>
        <summary>{title}</summary>
        {url && <p className="labor-note"><a href={url} target="_blank" rel="noreferrer">Как проверяли данные ↗</a></p>}
        <div className="profile-grid">
          {facts.map(fact => <ExtendedFactCard key={fact.id} fact={fact} compact/>)}
        </div>
      </details>)}
    </div>
  </div>;
}

export function PopulationSection({city}: {city: CityKey}) {
  const rows = factsForSection(city, 'demography');
  const ageGroups = rows.filter(isAgeGroupFact);
  const cards = rows.filter(fact => !isAgeGroupFact(fact));
  return <section className="panel profile-section">
    <AgeSexPyramid city={city}/>
    {!rows.length ? <p className="profile-section-intro">Проверенные показатели населения для этого города пока не включены.</p> : <>
      <div className="section-heading"><h2>Численность и её изменение</h2></div>
      {cards.length > 0 && <div className="profile-grid">{cards.map(fact => <ExtendedFactCard key={fact.id} fact={fact}/>)}</div>}
      {ageGroups.length > 0 && <div className="profile-age-groups">
        <h3>Возрастные группы</h3>
        <div className="profile-table-scroll" tabIndex={0} role="region" aria-label="Возрастные группы: таблица с горизонтальной прокруткой"><table className="profile-table">
          <thead><tr><th scope="col">Группа</th><th scope="col">Значение</th><th scope="col">Период и территория</th><th scope="col">Источник</th></tr></thead>
          <tbody>{ageGroups.map(fact => <tr key={fact.id}>
            <th scope="row">{fact.label}</th>
            <td>{formatExtendedValue(fact)} {fact.unit}</td>
            <td><RegionalBadge fact={fact}/><span>{fact.period}</span><span className="profile-table-secondary">{fact.geo}</span></td>
            <td><a className="profile-source-link" href={fact.url} target="_blank" rel="noreferrer">{fact.source} ↗</a><p className="profile-table-secondary">{fact.scope}</p><SourceDetails fact={fact}/></td>
          </tr>)}</tbody>
        </table></div>
      </div>}
    </>}
  </section>;
}
