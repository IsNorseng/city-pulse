import {ArrowUpRight} from 'lucide-react';
import {cities, cityKeys, money} from '@/lib/pulse-data';
import {observation} from '@/lib/real-data';
import {comparableRent, purchasingPower} from '@/lib/budget';
import {IncomeControls, RoomPicker, signedMoney, useScenario, type Scenario} from './budget-controls';

export function Affordability({scenario, onBudget}: {scenario: Scenario; onBudget: () => void}) {
  const {city, draft, update} = scenario;
  const {offer, result} = useScenario(scenario);
  const comparison = cityKeys.flatMap(key => {
    const rent = observation(key, 'rent' + draft.rooms);
    if (!rent || !comparableRent(offer, rent)) return [];
    return [{key, rent, power:purchasingPower(result.net, rent.value)}];
  });
  return <section className="comparison" aria-label="Сравнение городов">
    <div className="comparison-title">
      <div><p className="eyebrow">Покупательная способность</p><h2>Сколько останется после аренды?</h2></div>
      <RoomPicker value={draft.rooms} onChange={rooms=>update({rooms})}/>
    </div>
    <div className="comparison-layout">
      <div>
        <IncomeControls scenario={scenario}/>
        <p className="fine">В обоих городах считаем с одним доходом. Черновик сохраняется для выбранного города.</p>
      </div>
      <div className="comparison-data">
        {!comparison.length ? <p>Нет сопоставимых цен аренды для выбранного жилья.</p> :
          <table aria-live="polite"><thead><tr><th>Город</th><th>Аренда</th><th>Доля дохода</th><th>Остаток</th></tr></thead>
            <tbody>{comparison.map(({key,rent,power})=>
              <tr key={key} data-active={key===city}>
                <th scope="row">{cities[key].name}</th>
                <td>{money(rent.value)} ₽</td>
                <td>{power?money(power.share,1)+'%':'—'}</td>
                <td>{power ? signedMoney(power.afterRent) : '—'}</td>
              </tr>)}</tbody></table>}
        {offer && <p className="fine">{offer.period} · <a href={offer.url} target="_blank" rel="noreferrer">Циан</a> · Средние цены в объявлениях. До остальных расходов.</p>}
      </div>
    </div>
    <div className="comparison-action">
      <p>{draft.custom.rent !== undefined && <>В бюджете своя аренда. </>}{result.left !== null && <>{cities[city].name} · После пяти статей расходов <strong>{signedMoney(result.left)}</strong></>}</p>
      <button className="editorial-action" onClick={onBudget}>Мой бюджет <ArrowUpRight size={17}/></button>
    </div>
  </section>;
}
