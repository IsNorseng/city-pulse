import snapshot from '../data/hh-areas.json';
import type {CityKey} from './pulse-data';

type CitySnapshot = (typeof snapshot.cities)[keyof typeof snapshot.cities];
const market: Partial<Record<CityKey, CitySnapshot>> = snapshot.cities;

export function hhCity(city: CityKey): CitySnapshot | undefined {
  return market[city];
}

export function competitionLevel(value: number) {
  return [...snapshot.thresholds].reverse().find(step => step.min <= value)?.label;
}
