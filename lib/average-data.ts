import {forCities, type CityKey} from './pulse-data';
import supplements from '../data/city-supplements.json';
import dataset from '../data/verified-averages.json';

export type AverageMetricId = 'salary'|'income'|'consumerExpenses'|'foodMinimum';
export type AverageObservation = {
  cityKey: CityKey;
  id: AverageMetricId;
  label: string;
  value: number;
  decimals: number;
  unit: string;
  period: string;
  geo: string;
  geoLevel: 'city'|'federal_subject';
  scope: string;
  description: string;
  url: string;
  source: string;
  published: string|null;
  dateChecked: string;
  locator: string;
  change: number|null;
  changeLabel: string|null;
  basis: 'gross'|'per_capita'|'standard_basket'|'unspecified';
  verification: 'direct_primary'|'indexed_primary';
  aggregation: 'mean'|'standard_cost';
  evidenceId: string;
};

const rows = [...dataset.observations,...Object.values(supplements).map(row=>row.salary)] as AverageObservation[];
export const averageObservations = forCities(city => rows.filter(row => row.cityKey === city));
export function averageObservation(city:CityKey,id:AverageMetricId) {
  return averageObservations[city].find(row=>row.id===id);
}
