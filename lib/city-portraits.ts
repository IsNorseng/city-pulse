import {sectorWagesForCity} from './sector-wages';
import {supplementFor} from './supplements';
import {cities, type CityKey} from './pulse-data';
import {findExtendedFact} from './extended-data';
import {averageObservation} from './average-data';
import {observation} from './real-data';
import {hhCity} from './labor-data';
import hh from '../data/hh-areas.json';
import {montrealStats} from './montreal';
import type {Bedrooms, Rooms} from './budget';

export type PortraitStat = {
  label: string; value: number; period: string; source: string; url: string;
  note: string; caption: string; unit?: string; decimals?: number;
};

/** Do not promote regional observations to city statistics or infer a net wage from HH. */
export function portraitStats(city: CityKey, rooms: Rooms, bedrooms: Bedrooms) {
  if (city === 'mtl') return montrealStats(bedrooms);
  const rows: PortraitStat[] = [];
  const median = findExtendedFact(city, 'actualMedian');
  const average = averageObservation(city, 'salary');
  const sectors = sectorWagesForCity(city);
  const hhData = hhCity(city);
  const rent = observation(city, 'rent' + rooms);
  const food = averageObservation(city, 'foodMinimum');
  if (median?.value != null && ['city','federal_subject'].includes(median.geoLevel)) {
    rows.push({...median, value:median.value, label:'Медиана зарплат', source:'Росстат', caption:'Начислено до НДФЛ', note:median.geo+' · '+median.scope});
  } else if (sectors) {
    rows.push({label:'Средняя зарплата', value:sectors.overall.value, decimals:1,
      period:sectors.period,source:sectors.source.name,url:sectors.source.url,
      caption:city==='kgd'?'До НДФЛ · без малого бизнеса':'Начислено до НДФЛ',
      note:sectors.geo+' · '+sectors.scope+' '+sectors.overall.locator});
  } else if (average && /^\d{4} год$/.test(average.period)) {
    rows.push({...average, label:'Средняя зарплата', source:'Источник', caption:average.basis==='gross'?'Начислено до НДФЛ':'Крупные и средние организации', note:average.source+' · '+average.geo+' · '+average.scope+(average.basis==='unspecified'?' Налоговая база не указана.':'')});
  }
  if (hhData) rows.push({
    label:'Медиана в вакансиях', value:hhData.offeredMedian, period:hh.period,
    caption:'Предложения на hh.ru', source:'hh.ru', url:hhData.url,
    note:hhData.geo+' · '+hh.salaryLocator,
  });
  if (rent) rows.push({...rent, label:'Аренда · '+rooms+'-комн.', caption:'Средняя в объявлениях', source:'Циан', note:rent.geo+' · '+rent.scope});
  if (food) rows.push({...food, label:'Набор продуктов', caption:'Условный минимум', period:food.period.replace('Цены декабря','Декабрь'),
    source:'Источник', note:food.source+' · '+food.geo+' · '+food.description+' '+food.scope});
  else if (hhData) rows.push({label:'Конкуренция на hh.ru', caption:'Резюме на вакансию', value:hhData.overall,
    period:hh.period, unit:'', decimals:1, source:'hh.ru', url:hhData.url, note:cities[city].name+' · '+hh.description});
  const population = supplementFor(city)?.population;
  if (!hhData && population) {
    const sqm = observation(city,'sqm');
    if (sqm) rows.push({...sqm,label:'Цена за м²',caption:'Вторичный рынок',source:'Циан',note:sqm.geo+' · '+sqm.scope});
    rows.push({label:'Население',caption:'Городской округ',value:population.value,period:population.period,
      url:population.url,source:population.source,unit:'',note:population.scope});
  }
  return rows;
}
