import rules from '../data/evidence/ndfl-rules.json' with {type: 'json'};

export type Bedrooms = 0 | 1 | 2;
export type Rooms = 1 | 2;
export type Basis = 'net' | 'gross';
export const expenseNames = {
  rent: 'Аренда', utilities: 'ЖКХ', food: 'Продукты', transport: 'Транспорт', connection: 'Связь и интернет',
};
export const expenseKeys = Object.keys(expenseNames) as (keyof typeof expenseNames)[];
export const amountKeys = ['income', ...expenseKeys] as const;
export type AmountKey = typeof amountKeys[number];
export type Amounts = Partial<Record<AmountKey, number | null>>;
export type BudgetDraft = {
  custom: Amounts;
  basis: Basis;
  rooms: Rooms;
  bedrooms: Bedrooms;
  // Values in custom always stay in rubles. Changing the editor must not round them.
  inputCurrency: 'RUB' | 'CAD';
  salarySource?: string;
};
export const emptyDraft = (): BudgetDraft => ({custom: {}, basis: 'net', rooms: 1, bedrooms: 1, inputCurrency: 'RUB', salarySource: undefined});
export const maxAmount = 10_000_000;

export function validAmount(value: unknown, positive = false): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 &&
    value <= maxAmount && (!positive || value > 0);
}

const roundMoney = (value: number) => Math.round(value * 100) / 100;

export function netSalary(monthly: number) {
  const annual = monthly * 12;
  let previous = 0, tax = 0;
  for (const band of rules.annualBands) {
    const cap = band.upToRUB ?? Infinity;
    tax += Math.max(0, Math.min(annual, cap) - previous) * band.rate;
    previous = cap;
  }
  return roundMoney(monthly - tax / 12);
}

/** A missing expense must never silently turn into zero. An explicitly cleared rent stays blank. */
export function calculateBudget({custom, basis}: BudgetDraft, publishedRent?: number) {
  const net = validAmount(custom.income, true)
    ? basis === 'gross' ? netSalary(custom.income) : custom.income
    : null;
  const amounts = {...custom, rent: custom.rent === undefined ? publishedRent : custom.rent};
  const fields = expenseKeys.map(id => ({id, name: expenseNames[id], value: amounts[id]}));
  const costs = fields.every(field => validAmount(field.value))
    ? roundMoney(fields.reduce((sum, field) => sum + field.value!, 0)) : null;
  const left = net !== null && costs !== null ? roundMoney(net - costs) : null;
  return {net, costs, left, fields, rent: amounts.rent};
}

export function purchasingPower(net: number | null, rent: number | null | undefined, basket?: number) {
  if (!validAmount(net, true) || !validAmount(rent)) return null;
  const afterRent = roundMoney(net - rent);
  return {
    afterRent,
    share: rent / net * 100,
    baskets: afterRent >= 0 && validAmount(basket, true) ? afterRent / basket : null,
  };
}

type Offer = {rooms:number|null; segment:string; value: number; periodKey: string; geoLevel: string; aggregation: string;
  priceBasis: string; unit: string; source: string; url: string};
export function comparableRent(a?: Offer, b?: Offer) {
  return !!a && !!b && a.periodKey === b.periodKey && a.unit === b.unit &&
    a.rooms === b.rooms && (a.rooms === 1 || a.rooms === 2) && a.segment === b.segment &&
    a.aggregation === 'mean' && b.aggregation === a.aggregation && a.geoLevel === 'city' &&
    b.geoLevel === 'city' && a.priceBasis === 'offer' && b.priceBasis === 'offer' &&
    a.source === b.source && a.url === b.url && a.value > 0 && b.value > 0;
}

// The final balance stays unknown until all fields have a value. The preview
// subtracts only the amounts entered so far, and the UI lists missing items.
export function partialBalance(result: ReturnType<typeof calculateBudget>) {
  if (result.left !== null) return result.left;
  if (result.net === null || !validAmount(result.rent)) return null;
  let total = 0;
  for (const field of result.fields) {
    if (field.value == null) continue;
    if (!validAmount(field.value)) return null;
    total += field.value;
  }
  return roundMoney(result.net - roundMoney(total));
}

export function relocationIncome(net: number | null, rent: number | null | undefined, target: number) {
  if (!validAmount(net, true) || !validAmount(rent) || !validAmount(target)) return null;
  return roundMoney(net - rent + target);
}
