import registry from '../data/cities.json';

export const cities = registry;
export type CityKey = keyof typeof cities;
export const cityKeys = Object.keys(cities) as CityKey[];
export const isCity = (key: unknown): key is CityKey => typeof key === 'string' && Object.prototype.hasOwnProperty.call(cities, key);

export function forCities<T>(select: (city: CityKey) => T): Record<CityKey, T> {
  return Object.fromEntries(cityKeys.map(city => [city, select(city)])) as Record<CityKey, T>;
}

export function money(n: number, decimals = 0) {
  return new Intl.NumberFormat('ru-RU', {maximumFractionDigits: decimals}).format(n);
}
