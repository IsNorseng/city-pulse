import rows from '@/data/real-wages.json';
import {money, type CityKey} from '@/lib/pulse-data';
import {sectorWagesForCity} from '@/lib/sector-wages';

function change(value: number) {
  return (value > 0 ? '+' : '') + money(value, 1) + '%';
}

export function RealWages({city}: {city: CityKey}) {
  const overall = rows.find(row => row.cityKey === city && !row.section);
  if (!overall) return null;
  const sectors = sectorWagesForCity(city);
  const details = rows.filter(row => row.cityKey === city && row.section && row.geo === overall.geo &&
    row.period === overall.period && row.geoLevel === overall.geoLevel);
  return <section className="real-wages">
    <div className="real-summary">
      <div>
        <p className="eyebrow">{overall.geoLevel === 'region' ? 'Данные региона · ' : ''}{overall.geo} · {overall.period}</p>
        <h2>Зарплата с поправкой на инфляцию</h2>
      </div>
      <strong>{change(overall.value)}</strong>
    </div>
    <p>{overall.scope}</p>
    {sectors && !!details.length && <details>
      <summary>Изменение по отраслям · {details.length}</summary>
      <table>
        <thead><tr><th>Отрасль организации</th><th>Изменение за год</th></tr></thead>
        <tbody>{[...details].sort((a,b)=>b.value-a.value).map(row=>
          <tr key={row.section}>
            <th scope="row">{sectors.sectors.find(s=>s.section===row.section)?.shortName ?? row.section}</th>
            <td>{change(row.value)}</td>
          </tr>)}</tbody>
      </table>
    </details>}
    <details>
      <summary>Как проверено</summary>
      <p>{overall.locator} Дата сверки — {overall.checkedAt}.</p>
      <p><a href={overall.url} target="_blank" rel="noreferrer">{overall.source}</a> · <a href="methodology.html#real-wages" target="_blank" rel="noreferrer">Методика</a></p>
    </details>
  </section>;
}
