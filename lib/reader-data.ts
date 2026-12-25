import data from '../.build/reader.json';
import type {CityKey} from './pulse-data';
import type {Bedrooms} from './budget';
import {cadToRub} from './ppp';

export const {hh,real,markets,wages,populations,pyramids,pay,rentals,transport} = data;
export function observation(city:CityKey, id:string) {
  return data.housing.find(r=>r.cityKey===city && r.id===id);
}
export function montrealRent(bedrooms:Bedrooms) {
  const row=rentals.find(r=>r.bedrooms===bedrooms);
  return row && {...row,native:row.value,value:cadToRub(row.value)};
}
export function competitionLevel(value:number) {
  return [...hh.thresholds].reverse().find(step=>step.min<=value)?.label;
}
