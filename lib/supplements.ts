import data from '../data/city-supplements.json';
import type {CityKey} from './pulse-data';

type Supplement = typeof data[keyof typeof data];
const byCity: Partial<Record<CityKey, Supplement>> = data;
export const supplementFor = (city:CityKey) => byCity[city];
export function regionalMarket(city:CityKey) {
  const entry = byCity[city];
  return entry && 'regionalHH' in entry ? entry.regionalHH : undefined;
}
