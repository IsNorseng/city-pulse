import facts from '../data/mtl-context.json';
import pay from '../data/mtl-pay.json';
import {cadToRub, weeklyToMonthly} from './ppp';
import {money} from './pulse-data';
import type {Bedrooms} from './budget';
import type {PortraitStat} from './city-portraits';

export function montrealRent(bedrooms: Bedrooms) {
  const row = facts.rentals.find(r => r.bedrooms === bedrooms);
  return row && {...row, native:row.value, currency:'RUB', unit:'₽ по ППС / мес.', value:cadToRub(row.value)};
}

export function montrealStats(bedrooms: Bedrooms): PortraitStat[] {
  const {unemployment} = facts;
  const rent = montrealRent(bedrooms);
  const salaries = (['median','mean'] as const).map(key => {
    const cad = weeklyToMonthly(pay.weekly[key]);
    return {
      label:key === 'median' ? 'Медиана зарплат' : 'Средняя зарплата',
      value:cadToRub(cad), period:pay.period, url:pay.url, source:'ISQ',
      caption:money(cad,2)+' CAD · до налогов',
      note:pay.geo+'. Эквивалент за месяц по недельной зарплате ('+money(pay.weekly[key],2)+' CAD × 52 / 12). '+pay.scope,
    };
  });
  return [...salaries, ...(rent ? [{
    label:'Аренда · '+rent.label.toLowerCase(), value:rent.value, period:rent.period,
    url:rent.url, source:rent.source, caption:money(rent.native)+' CAD · агломерация', note:rent.scope,
  }] : []), {
    value:unemployment.value, period:unemployment.period, source:unemployment.source, url:unemployment.url, unit:'%',
    label:'Безработица', decimals:1, caption:'Агломерация', note:unemployment.scope,
  }];
}
