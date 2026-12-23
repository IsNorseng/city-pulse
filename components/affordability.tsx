import {ArrowUpRight} from 'lucide-react';
import {cities, cityKeys, money} from '@/lib/pulse-data';
import {observation} from '@/lib/real-data';
import {montrealRent} from '@/lib/montreal';
import {comparableRent, purchasingPower} from '@/lib/budget';
import {IncomeControls, HousingPicker, signedMoney, useScenario, type Scenario} from './budget-controls';

export function Affordability({scenario, onBudget}: {scenario: Scenario; onBudget: () => void}) {
  const {city, draft} = scenario;
  const {result} = useScenario(scenario);
  const russian = cityKeys.filter(key=>cities[key].country==='RU')
    .map(key=>({key, rent:observation(key,'rent'+draft.rooms)}));
  const reference = russian.find(row=>row.key===city)?.rent ?? russian.find(row=>row.rent)?.rent;
  const montreal = montrealRent(draft.bedrooms);
  // Keep the domestic comparability rule. The Canadian row has its own taxonomy, period and source.
  const rows = russian.flatMap(({key,rent}) => rent && comparableRent(reference,rent)
    ? [{key,value:rent.value,category:draft.rooms+'-комн.'}] : []);
  if (montreal) rows.push({key:'mtl',value:montreal.value,category:montreal.label});
  return <section className="comparison" aria-label="Сравнение городов">
    <div className="comparison-title">
      <div><p className="eyebrow">Покупательная способность</p><h2>Сколько останется после аренды?</h2></div>
    </div>
    <div className="comparison-layout">
      <div>
        <IncomeControls scenario={scenario}/>
        <p className="fine">Один доход на руки для всех городов. В России считаем комнаты, в Канаде — отдельные спальни.</p>
        <div className="rent-options">
          <div><span>Россия</span><HousingPicker scenario={scenario} montreal={false}/></div>
          <div><span>Монреаль</span><HousingPicker scenario={scenario} montreal/></div>
        </div>
      </div>
      <div className="comparison-data">
        <table aria-live="polite"><thead><tr><th>Город</th><th>Аренда</th><th>Доля дохода</th><th>Остаток</th></tr></thead>
          <tbody>{rows.map(({key,value,category})=>{
            const power = purchasingPower(result.net, value);
            return <tr key={key} data-active={key===city}>
              <th scope="row">{cities[key].name}<small>{category}</small></th>
              <td>{money(value)} ₽</td>
              <td>{power?money(power.share,1)+'%':'—'}</td>
              <td>{power ? signedMoney(power.afterRent) : '—'}</td>
            </tr>;
          })}</tbody></table>
        <p className="fine">Средние цены в объявлениях. Даты и типы квартир различаются.
          {reference && <> Россия · {reference.period.toLowerCase()} · <a href={reference.url} target="_blank" rel="noreferrer">Циан</a>.</>}
          {montreal && <> Агломерация Монреаля · {montreal.period} · <a href={montreal.url} target="_blank" rel="noreferrer">Statistics Canada</a> · {money(montreal.native)} CAD в пересчёте по ППС.</>}</p>
      </div>
    </div>
    <div className="comparison-action">
      <p>{draft.custom.rent !== undefined && <>В бюджете своя аренда. </>}{result.left !== null && <>{cities[city].name} · После пяти статей расходов <strong>{signedMoney(result.left)}</strong></>}</p>
      <button className="editorial-action" onClick={onBudget}>Мой бюджет <ArrowUpRight size={17}/></button>
    </div>
  </section>;
}
