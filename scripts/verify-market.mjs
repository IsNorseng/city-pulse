import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const read = name => JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url), 'utf8'));
const sections = [...'ABCDEFGHIJKLMNOPQRS'];

// These links identify the reviewed extracts. A city can be registered without
// any market data. Only cities with evidence participate in each check.
const hhPages = {
  spb: 'https://stats.hh.ru/saint_petersburg?vacanciesForDisabilitiesProfArea=sales',
  krd: 'https://stats.hh.ru/krasnodar',
};
const wageReports = {
  spb: {
    source: 'Петростат', geoLevel: 'federal_subject',
    url: 'https://78.rosstat.gov.ru/storage/mediabank/11000326.pdf#page=27',
  },
  krd: {
    source: 'Краснодарстат', geoLevel: 'region',
    url: 'https://23.rosstat.gov.ru/storage/mediabank/SEP_Kk_press%20_2025.pdf#page=1',
  },
};

function verifyHH(cities, hh, evidence) {
  assert.equal(hh.schemaVersion, 1);
  assert.equal(hh.periodKey, evidence.period);
  assert.match(hh.periodKey, /^\d{4}-(0[1-9]|1[0-2])$/);
  const month = new Date(hh.periodKey + '-01T00:00:00Z');
  const monthName = month.toLocaleString('ru-RU', {month: 'long', timeZone: 'UTC'});
  assert.equal(hh.period.toLowerCase(), monthName + ' ' + month.getUTCFullYear());
  assert.equal(hh.checkedAt, evidence.checkedAt);
  assert(hh.checkedAt.slice(0, 7) > hh.periodKey, 'hh month must be complete');
  assert.equal(hh.source, 'hh Статистика');
  assert.equal(hh.indicator, 'hh.индекс');
  assert.equal(hh.unit, 'активных резюме на вакансию');
  assert.equal(hh.basis, 'unspecified', 'Tax basis is unknown for hh medians');
  assert.equal(hh.salaryUnit, '₽/мес');
  assert.match(hh.locator, /профобластях/i);
  assert.match(hh.salaryLocator, /медиан/i);
  assert.deepEqual(hh.thresholds.map(step => step.min), [0, 2, 4, 8, 12]);
  for (const step of hh.thresholds) assert.match(step.label, /\S/);
  assert.deepEqual(Object.keys(hh.cities).sort(), Object.keys(evidence.hh).sort(), 'hh coverage differs from extract');

  let count = 0;
  for (const [key, raw] of Object.entries(evidence.hh)) {
    const city = cities[key], data = hh.cities[key];
    assert(city && hhPages[key], 'Unknown hh source for ' + key);
    assert.equal(data.url, hhPages[key], key + ' hh source');
    assert.equal(data.geo, city.name, key + ' hh city');
    assert.match(data.areaId, /^\d+$/);
    assert.equal(data.areaId, city.hhAreaId, key + ' hh city ID');
    assert(Number.isFinite(data.overall) && data.overall >= 0);
    assert.equal(data.overall, raw.index, key + ' hh.индекс');
    for (const [field, original] of [['offeredMedian', raw.offer], ['expectedMedian', raw.expected]]) {
      assert(Number.isSafeInteger(original) && original > 0, key + ' ' + field);
      assert.equal(data[field], original, key + ' ' + field);
    }
    assert.equal(raw.byPosition.length, 26, key + ' incomplete hh extract');
    assert.equal(raw.namesByPosition.length, raw.byPosition.length);
    assert.equal(new Set(raw.namesByPosition).size, raw.byPosition.length, key + ' repeated hh area');
    assert.equal(data.areas.length, raw.byPosition.length, key + ' hh area count');
    for (const [i, row] of data.areas.entries()) {
      const label = key + ' hh row ' + (i + 1);
      assert.equal(row.position, i + 1, label + ' position');
      assert.equal(row.name, raw.namesByPosition[i], label + ' area');
      assert(Number.isFinite(row.value) && row.value >= 0, label);
      assert.equal(row.value, raw.byPosition[i], label + ' index');
      count++;
    }
  }
  return count;
}

function verifyWages(cities, wages, sectors, evidence) {
  const {year, baseline, ...extracts} = evidence.rosstat;
  assert.equal(year, baseline + 1);
  assert.equal(sectors.periodKey, String(year));
  assert.equal(sectors.cityKey, 'spb');
  assert.equal(sectors.geo, cities.spb.name);
  assert.equal(sectors.geoLevel, 'federal_subject');
  assert.equal(sectors.classification, 'ОКВЭД 2');
  assert.equal(sectors.source.name, wageReports.spb.source);
  assert.deepEqual(extracts.spb.columns, ['rub', 'nominalIndex', 'realIndex']);
  assert.equal(extracts.spb.values.length, sections.length + 1);
  assert.deepEqual(sectors.sectors.map(s => s.section).sort(), sections);
  assert.equal(extracts.spb.values[0][0], sectors.overall.value, 'Petersburg annual mean');

  // The PDF contains the total followed by A–S. Match the workbook by section
  // code so that reordering its rows cannot attach a rate to the wrong sector.
  const expected = new Map();
  for (const [key, extract] of Object.entries(extracts)) {
    assert(cities[key] && wageReports[key], 'Unknown wage source for ' + key);
    expected.set(key, key === 'spb' ? extract.values[0][2] : extract.realIndex);
  }
  for (const [i, section] of sections.entries()) {
    const [rub, , realIndex] = extracts.spb.values[i + 1];
    const sector = sectors.sectors.find(s => s.section === section);
    assert.equal(sector.value, rub, 'Petersburg rubles for section ' + section);
    expected.set('spb/' + section, realIndex);
  }

  for (const row of wages) {
    const key = row.cityKey;
    const id = row.section === undefined ? key : key + '/' + row.section;
    assert(expected.has(id), 'Unknown or repeated wage observation ' + id);
    const report = wageReports[key], city = cities[key];
    assert.equal(row.source, report.source, id + ' publisher');
    assert.equal(row.url, report.url, id + ' report');
    assert.equal(row.geoLevel, report.geoLevel, id + ' geographic level');
    assert.equal(row.geo, report.geoLevel === 'region' ? city.region : city.name, id + ' territory');
    assert.equal(row.period, year + ' год к ' + baseline + ' году', id + ' period');
    assert.equal(row.checkedAt, evidence.checkedAt, id + ' review date');
    assert.equal(row.indicator, 'Изменение реальной начисленной зарплаты');
    assert.equal(row.unit, '%');
    assert.match(row.locator, /\S/);
    assert.match(row.scope, /\S/);
    assert(Number.isFinite(row.rawIndex) && row.rawIndex > 0, id + ' index');
    assert.equal(row.rawIndex, expected.get(id), id + ' original real index');
    assert.equal(row.value, Number((row.rawIndex - 100).toFixed(1)), id + ' change in percent');
    expected.delete(id);
  }
  assert.equal(expected.size, 0, 'Missing wage observations: ' + [...expected.keys()].join(', '));
}

export function verifyMarket({
  cities = read('cities'), hh = read('hh-areas'), wages = read('real-wages'),
  sectors = read('sector-wages'), evidence = read('evidence/market-extract'),
} = {}) {
  assert.match(evidence.checkedAt, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(new Date(evidence.checkedAt).toISOString().slice(0, 10), evidence.checkedAt);
  const areas = verifyHH(cities, hh, evidence);
  verifyWages(cities, wages, sectors, evidence);
  return {areas, wages: wages.length};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = verifyMarket();
  console.log('Verified against saved extracts: %d hh area indices, %d real wage changes.', result.areas, result.wages);
}
