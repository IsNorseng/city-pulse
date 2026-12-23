import {emptyDraft, validAmount} from '@/lib/budget';
import {rubToCad} from '@/lib/ppp';
import {money} from '@/lib/pulse-data';
import {AmountInput, IncomeControls, HousingPicker, signedMoney, type Scenario, useScenario} from './budget-controls';

export function Budget({scenario}: {scenario: Scenario}) {
  const {draft, update} = scenario;
  const {offer, basket, result, personal, changeAmount, canadian, cad} = useScenario(scenario);
  const {net, fields, costs, left} = result;
  const ready = left !== null && net !== null && costs !== null;
  const missing = fields.filter(f=>!validAmount(f.value)).map(f=>f.name);
  const scale = Math.max(net??0, ...fields.map(f=>f.value??0), 1);
  return <>
    <div className="budget-layout">
      <section className={'budget-outcome '+(!ready?'budget-pending':left<0?'budget-deficit':'')} aria-live="polite">
        <p className="eyebrow">{ready ? left < 0 ? 'Не хватает в месяц' : 'Остаётся в месяц' : personal ? 'После аренды' : 'За месяц'}</p>
        <p className="budget-hero-value">{ready ? signedMoney(Math.abs(left)) : personal ? signedMoney(personal.afterRent) : 'Укажите доход и аренду'}</p>
        {canadian && (ready || personal) && <p className="budget-foreign">По ППС · {money(rubToCad(ready ? Math.abs(left) : personal!.afterRent),2)} CAD</p>}
        <p className="budget-outcome-caption">{ready ? 'Учтены все пять статей расходов.' :
          'Для полного расчёта заполните поля или укажите 0.'}</p>
        {!ready && missing.length>0 && <p className="fine">Осталось заполнить — {missing.join(', ')}.</p>}
        <div className="budget-totals">
          <div><span>Доход на руки</span><strong>{net != null ? signedMoney(net) : '—'}</strong></div>
          <div><span>Все расходы</span><strong>{costs != null ? signedMoney(costs) : '—'}</strong></div>
        </div>
        {personal && <p className="budget-share">Аренда занимает <strong>{money(personal.share,1)}%</strong> дохода на руки.</p>}
        <i className="sketch still-life" aria-hidden="true"/>
        <p className="budget-privacy">Каждый город имеет свой черновик. При перезагрузке введённые суммы исчезнут.</p>
      </section>
      <section className="panel budget-editor-panel">
        <div className="section-heading"><h2>Мои суммы</h2><button className="text-button" onClick={()=>update(emptyDraft())}>Сбросить</button></div>
        <IncomeControls scenario={scenario}/>
        <div className="budget-rent">
          <HousingPicker scenario={scenario}/>
          {offer && <p className="fine">{offer.period} · <a href={offer.url} target="_blank" rel="noreferrer">{'native' in offer ? offer.source : 'Циан'}</a></p>}
        </div>
        <div className="scenario-editor">
          {fields.map(field=><AmountInput key={field.id} cad={cad} label={field.name} value={field.value} onChange={v=>changeAmount(field.id,v)}/>)}
        </div>
        {offer && (draft.custom.rent === undefined
          ? <p className="fine">Взята средняя аренда в объявлениях · {'native' in offer ? offer.label+' · агломерация Монреаля' : draft.rooms+'-комн. квартира'}. Сумму можно изменить.</p>
          : <button className="text-button" onClick={()=>update({custom:{...draft.custom,rent:undefined}})}>Вместо своей суммы взять среднюю · {money(offer.value)} ₽</button>)}
        {basket && <div className="basket-reference">
          <h3>Минимальный набор продуктов</h3>
          <p>{money(basket.value,2)} ₽ в месяц · {basket.period.toLowerCase()} · <a href={basket.url} target="_blank" rel="noreferrer">{basket.source}</a></p>
          {personal?.baskets != null && <p>После аренды этой суммы хватило бы на <strong>{money(personal.baskets,1)}</strong> таких наборов до остальных расходов.</p>}
          <p className="fine">Условный ориентир в ценах указанного месяца. Цены на продукты и жильё относятся к разным периодам. В расходы входит только введённая вами сумма.</p>
        </div>}
        {ready && <p className="mobile-result" aria-live="polite">{left < 0 ? 'Не хватает' : 'Остаётся'} <strong>{signedMoney(Math.abs(left))}</strong> в месяц</p>}
        <details className="budget-assumptions"><summary>Как считается остаток</summary>
          <p>Из дохода на руки вычитаются аренда, ЖКХ, продукты, транспорт и связь. {canadian ? 'Введённые CAD переводятся в рубли по ППС. Канадские налоги вычитаются до ввода дохода.' : 'Если указан доход до налога, берём одинаковую зарплату каждый месяц, без вычетов, и усредняем годовой НДФЛ.'}</p>
          <a href={canadian?'methodology.html#ppp':'methodology.html#budget'} target="_blank" rel="noreferrer">Методика расчёта</a>
        </details>
      </section>
    </div>
    {ready && <section className="panel"><h2>Куда уходят деньги</h2>
      <div className="spending-chart">{[...fields].sort((a,b)=>b.value!-a.value!).map(({id,name,value})=><div key={id}>
        <div className="spending-label"><span>{name}</span><strong>{signedMoney(value!)} <small>· {money(value!/net*100,1)}%</small></strong></div>
        <div className="spending-track"><span style={{width:(100*value!/scale)+'%'}}/></div></div>)}</div>
      <p className="fine">Доли от дохода на руки. Все полосы в одной шкале от 0 до {money(scale,2)} ₽.</p>
    </section>}
  </>;
}
