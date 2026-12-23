import {cities, type CityKey} from './pulse-data';
import {findExtendedFact} from './extended-data';
import {averageObservation} from './average-data';
import {observation} from './real-data';
import {hhCity} from './labor-data';
import hh from '../data/hh-areas.json';
import media from '../data/portrait-media.json';
import type {Rooms} from './budget';

const images = import.meta.glob<string>('../assets/photos/*', {eager:true, query:'?url', import:'default'});
export function cityPhoto(city: CityKey, type: 'photos' | 'chapterPhotos' | 'housingPhotos' = 'photos') {
  const photo = media[type][city as keyof typeof media.photos];
  if (!photo) return;
  const src = images['../' + photo.localFile];
  return src ? {...photo, src} : undefined;
}

export type PortraitStat = {
  label: string; value: number; period: string; source: string; url: string;
  note: string; caption: string; unit?: string; decimals?: number;
};

/** Do not promote regional observations to city statistics or infer a net wage from HH. */
export function portraitStats(city: CityKey, rooms: Rooms) {
  const rows: PortraitStat[] = [];
  const median = findExtendedFact(city, 'actualMedian');
  const average = averageObservation(city, 'salary');
  const hhData = hhCity(city);
  const rent = observation(city, 'rent' + rooms);
  const food = averageObservation(city, 'foodMinimum');
  if (median?.value != null && ['city','federal_subject'].includes(median.geoLevel)) {
    rows.push({...median, value:median.value, label:'Медиана зарплат', source:'Росстат', caption:'Начислено до НДФЛ', note:median.geo+' · '+median.scope});
  } else if (average && /^\d{4} год$/.test(average.period)) {
    rows.push({...average, label:'Средняя зарплата', source:'Источник', caption:'Крупные и средние организации', note:average.source+' · '+average.geo+' · '+average.scope+' Налоговая база не указана.'});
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
  return rows;
}
