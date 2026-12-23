import {maxAmount, type Rooms, type AmountKey, type BudgetDraft} from '@/lib/budget';
import {money, type CityKey} from '@/lib/pulse-data';
import {averageObservation} from '@/lib/average-data';
import {observation} from '@/lib/real-data';
import {calculateBudget, purchasingPower} from '@/lib/budget';

export type Scenario = {
  city: CityKey;
  draft: BudgetDraft;
  update: (patch: Partial<BudgetDraft>) => void;
};

export function useScenario({city, draft, update}: Scenario) {
  const {custom, rooms} = draft;
  const offer = observation(city, 'rent' + rooms);
  const basket = averageObservation(city,'foodMinimum');
  const result = calculateBudget(draft, offer?.value);
  const personal = purchasingPower(result.net, result.rent, basket?.value);
  const market = purchasingPower(result.net, offer?.value);
  const changeAmount = (id: AmountKey, value: number | null) =>
    update({custom: {...custom, [id]: value}, ...(id === 'income' && {salarySource: undefined})});
  return {offer, basket, result, personal, market, changeAmount};
}

export function RoomPicker({value, onChange}: {value: Rooms; onChange: (next: Rooms) => void}) {
  return <div className="rooms" role="group" aria-label="Число комнат для аренды">
    {([1,2] as const).map(n => <button key={n} type="button" aria-pressed={n===value}
      onClick={()=>onChange(n)}>{n}-комн.</button>)}
  </div>;
}

export function AmountInput({label, value, onChange, income=false}: {
  label: string; value?: number | null; onChange: (value: number | null) => void; income?: boolean;
}) {
  const error = value != null && (value > maxAmount || value < 0 || (income && value === 0));
  return <label className="amount-field">
    <span>{label}</span>
    <span className="amount-box"><input type="number" inputMode="decimal" aria-label={label}
      min={income ? 0.01 : 0} max={maxAmount} step="0.01" value={value ?? ''} placeholder={income?'Укажите доход':'Сумма или 0'}
      aria-invalid={error}
      onChange={e => onChange(Number.isFinite(e.target.valueAsNumber) ? e.target.valueAsNumber : null)}/>
      <span aria-hidden="true">₽</span></span>
    {error && <small role="alert">Укажите сумму от {income ? '0,01' : '0'} до {money(maxAmount)} ₽.</small>}
  </label>;
}

export function IncomeControls({scenario}: {scenario: Scenario}) {
  const {draft, update} = scenario;
  const {changeAmount, result} = useScenario(scenario);
  return <div className="income-controls">
    <AmountInput label="Доход за месяц" value={draft.custom.income} income onChange={v=>changeAmount('income',v)}/>
    <label className="amount-field">Сумма указана
      <select value={draft.basis} onChange={e=>update({basis:e.target.value==='gross'?'gross':'net',salarySource:undefined})}>
        <option value="net">На руки</option>
        <option value="gross">До НДФЛ</option>
      </select>
    </label>
    {draft.basis === 'gross' && result.net != null && <small>
      {draft.salarySource && <>{draft.salarySource} · </>}На руки ≈ {money(result.net)} ₽ в среднем за месяц. <a href="methodology.html#budget" target="_blank" rel="noreferrer">Расчёт НДФЛ</a>
    </small>}
  </div>;
}

export function signedMoney(value: number) {
  return (value < 0 ? '−' : '') + money(Math.abs(value), 2) + ' ₽';
}
