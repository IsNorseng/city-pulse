import {calculateBudget, maxAmount, purchasingPower, type Rooms, type AmountKey, type BudgetDraft} from '@/lib/budget';
import {cities, money, type CityKey} from '@/lib/pulse-data';
import {averageObservation} from '@/lib/average-data';
import {observation} from '@/lib/real-data';
import {montrealRent} from '@/lib/montreal';
import {cadToRub, rubToCad} from '@/lib/ppp';
import context from '@/data/mtl-context.json';

export type Scenario = {
  city: CityKey;
  draft: BudgetDraft;
  update: (patch: Partial<BudgetDraft>) => void;
};

export function useScenario({city, draft, update}: Scenario) {
  const {custom, rooms} = draft;
  const canadian = cities[city].currency === 'CAD';
  const cad = canadian && draft.inputCurrency === 'CAD';
  const offer = city === 'mtl' ? montrealRent(draft.bedrooms) : observation(city, 'rent' + rooms);
  const basket = averageObservation(city,'foodMinimum');
  // Canadian statistics describe gross wages. Our Russian tax bands must never be applied to them.
  const result = calculateBudget(canadian ? {...draft,basis:'net'} : draft, offer?.value);
  const personal = purchasingPower(result.net, result.rent, basket?.value);
  const market = purchasingPower(result.net, offer?.value);
  const changeAmount = (id: AmountKey, value: number | null) =>
    update({custom: {...custom, [id]: cad && value !== null ? cadToRub(value) : value},
      ...(id === 'income' && {salarySource: undefined})});
  return {offer, basket, result, personal, market, changeAmount, canadian, cad};
}

export function RoomPicker({value, onChange}: {value: Rooms; onChange: (next: Rooms) => void}) {
  return <div className="rooms" role="group" aria-label="Число комнат для аренды">
    {([1,2] as const).map(n => <button key={n} type="button" aria-pressed={n===value}
      onClick={()=>onChange(n)}>{n}-комн.</button>)}
  </div>;
}

export function HousingPicker({scenario, montreal = scenario.city === 'mtl'}: {scenario:Scenario; montreal?:boolean}) {
  const {draft, update} = scenario;
  if (!montreal) return <RoomPicker value={draft.rooms} onChange={rooms=>update({rooms})}/>;
  return <div className="rooms bedrooms" role="group" aria-label="Число спален в Монреале">
    {context.rentals.map(({bedrooms:n,label})=><button key={n} type="button"
      aria-pressed={n===draft.bedrooms} onClick={()=>update({bedrooms:n as BudgetDraft['bedrooms']})}>{label}</button>)}
  </div>;
}

export function AmountInput({label, value, onChange, income=false, cad=false}: {
  label: string; value?: number | null; onChange: (value: number | null) => void; income?: boolean; cad?:boolean;
}) {
  const error = value != null && (value > maxAmount || value < 0 || (income && value === 0));
  const unit = cad ? 'CAD' : '₽';
  const limit = cad ? Math.floor(rubToCad(maxAmount)*100)/100 : maxAmount;
  const display = value == null ? '' : Number((cad ? rubToCad(value) : value).toFixed(2));
  return <label className="amount-field">
    <span>{label}</span>
    <span className="amount-box" data-cad={cad}><input type="number" inputMode="decimal" aria-label={label}
      min={income ? 0.01 : 0} max={limit} step="0.01" value={display} placeholder={income?'Укажите доход':'Сумма или 0'}
      aria-invalid={error}
      onChange={e => onChange(Number.isFinite(e.target.valueAsNumber) ? e.target.valueAsNumber : null)}/>
      <span aria-hidden="true">{unit}</span></span>
    {error && <small role="alert">Укажите сумму от {income ? '0,01' : '0'} до {money(limit,2)} {unit}.</small>}
  </label>;
}

export function IncomeControls({scenario}: {scenario: Scenario}) {
  const {draft, update} = scenario;
  const {changeAmount, result, canadian, cad} = useScenario(scenario);
  return <div className="income-controls">
    <AmountInput label={canadian?'На руки за месяц':'Доход за месяц'} value={draft.custom.income} income cad={cad} onChange={v=>changeAmount('income',v)}/>
    {canadian ? <label className="amount-field">Валюта ввода
      <select value={draft.inputCurrency} onChange={e=>update({inputCurrency:e.target.value==='CAD'?'CAD':'RUB'})}>
        <option value="RUB">₽ по ППС</option><option value="CAD">CAD</option>
      </select>
    </label> : <label className="amount-field">Сумма указана
      <select value={draft.basis} onChange={e=>update({basis:e.target.value==='gross'?'gross':'net',salarySource:undefined})}>
        <option value="net">На руки</option>
        <option value="gross">До НДФЛ</option>
      </select>
    </label>}
    {canadian ? <small>Введите сумму после канадских налогов. Итоги в <a href="methodology.html#ppp" target="_blank" rel="noreferrer">рублях по ППС</a>.</small>
      : draft.basis === 'gross' && result.net != null && <small>
      {draft.salarySource && <>{draft.salarySource} · </>}На руки ≈ {money(result.net)} ₽ в среднем за месяц. <a href="methodology.html#budget" target="_blank" rel="noreferrer">Расчёт НДФЛ</a>
    </small>}
  </div>;
}

export function signedMoney(value: number) {
  return (value < 0 ? '−' : '') + money(Math.abs(value), 2) + ' ₽';
}
