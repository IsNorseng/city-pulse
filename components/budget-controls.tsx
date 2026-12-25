import {useState} from 'preact/hooks';
import {calculateBudget, maxAmount, purchasingPower, type Rooms, type AmountKey, type BudgetDraft} from '@/lib/budget';
import {cities, money, type CityKey} from '@/lib/pulse-data';
import {observation,montrealRent,rentals} from '@/lib/reader-data';
import {cadToRub, rubToCad} from '@/lib/ppp';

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
  // Canadian statistics describe gross wages. Our Russian tax bands must never be applied to them.
  const result = calculateBudget(canadian ? {...draft,basis:'net'} : draft, offer?.value);
  const personal = purchasingPower(result.net, result.rent);
  const changeAmount = (id: AmountKey, value: number | null) =>
    update({custom: {...custom, [id]: cad && value !== null ? cadToRub(value) : value},
      ...(id === 'income' && {salarySource: undefined})});
  return {offer, result, personal, changeAmount, canadian, cad};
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
    {rentals.map(({bedrooms:n,label})=><button key={n} type="button"
      aria-pressed={n===draft.bedrooms} onClick={()=>update({bedrooms:n as BudgetDraft['bedrooms']})}>{label}</button>)}
  </div>;
}

export function AmountInput({label, value, onChange, income=false, cad=false}: {
  label: string; value?: number | null; onChange: (value: number | null) => void; income?: boolean; cad?:boolean;
}) {
  // Preserve the text while editing, including a trailing decimal separator.
  const [editing,setEditing]=useState<string|null>(null);
  const error = value != null && (!Number.isFinite(value) || value > maxAmount || value < 0 || (income && value === 0));
  const unit = cad ? 'CAD' : '₽';
  const limit = cad ? Math.floor(rubToCad(maxAmount)*100)/100 : maxAmount;
  const display = value == null || !Number.isFinite(value) ? '' : String(Number((cad ? rubToCad(value) : value).toFixed(2)));
  const input = (raw:string)=>{
    setEditing(raw);
    const text=raw.replace(/\s/g,'').replace(',','.');
    onChange(!text ? null : /^-?\d+(?:\.\d{0,2})?$/.test(text) ? Number(text) : NaN);
  };
  return <label className="amount-field">
    <span>{label}</span>
    <span className="amount-box" data-cad={cad}><input type="text" inputMode="decimal" aria-label={label}
      value={editing??display} placeholder={income?'Укажите доход':'Сумма или 0'}
      aria-invalid={error}
      onInput={e=>input(e.currentTarget.value)} onBlur={()=>{setEditing(null);if(Number.isNaN(value))onChange(null)}}/>
      <span aria-hidden="true">{unit}</span></span>
    {error && <small role="alert">Укажите сумму от {income ? '0,01' : '0'} до {money(limit,2)} {unit} с точностью до сотых.</small>}
  </label>;
}
