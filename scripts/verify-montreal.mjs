// Offline check. mtl-extract.json keeps the two complete WDI API replies,
// selected CSV/XLSX cells, Job Bank ranges and the Québec PDF page numbers.
// Update the extract from the publishers, never from the application's JSON.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const read = name => JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url), 'utf8'));
const region = 'Административный регион Монреаль (06)';
const city = {geo: 'Монреаль, город', geoLevel: 'city'};
const cma = {geo: 'Монреаль, агломерация (CMA)', geoLevel: 'cma'};
const sum = values => values.reduce((a, b) => a + b, 0);
const parseFrench = value => Number(value.replaceAll(' ', '').replace(',', '.'));

function check(row, expected, label) {
  for (const [field, value] of Object.entries(expected)) {
    assert.deepEqual(row[field], value, label + ' · ' + field);
  }
}

function verifyPPP(ppp, {wdi: {responses, csv}, checkedAt}) {
  const indicator = 'PA.NUS.PRVT.PP';
  const year = csv.year;
  check(ppp, {schemaVersion: 1, year, indicator, checkedAt, lastUpdated: csv.lastUpdated,
    url: 'https://data.worldbank.org/indicator/' + indicator, license: 'CC BY 4.0'}, 'WDI');
  check(ppp.csv, {file: csv.file, sha256: csv.sha256,
    url: 'https://api.worldbank.org/v2/en/indicator/' + indicator + '?downloadformat=csv'}, 'WDI CSV');
  assert.match(ppp.scope, /домашних хозяйств/);
  assert.match(ppp.unit, /международный доллар/);
  assert.match(ppp.limitation, /между городами/);
  assert(ppp.csv.locator.includes(String(year)) && ppp.limitation.includes(String(year)));
  assert(Number.isInteger(year) && year <= Number(checkedAt.slice(0, 4)) && csv.lastUpdated <= checkedAt);
  assert.equal(ppp.observations.length, 2);
  for (const [country, currency] of [['CAN', 'CAD'], ['RUS', 'RUB']]) {
    const [metadata, records] = responses[country];
    const [raw] = records;
    assert.equal(records.length, 1);
    check(metadata, {total: 1, sourceid: '2', lastupdated: csv.lastUpdated}, country);
    assert.equal(raw.indicator.id, indicator);
    check(raw, {countryiso3code: country, date: String(year), value: Number(csv.values[country])}, country);
    assert(Number.isFinite(raw.value) && raw.value > 0);
    // The archived responses are minified UTF-8 JSON without a trailing newline.
    const sha256 = createHash('sha256').update(JSON.stringify(responses[country])).digest('hex');
    check(ppp.observations.find(row => row.country === country), {
      currency, period: raw.date, rawValue: csv.values[country], locator: 'JSON [1][0].value', sha256,
    }, country);
    assert.equal(ppp.urls[currency], 'https://api.worldbank.org/v2/country/' + country +
      '/indicator/' + indicator + '?date=' + year + '&format=json');
    assert.equal(ppp.factors[currency], raw.value, currency + ' unrounded consumption PPP');
  }
}

function verifyPay(pay, {earnings, panorama, jobBank, checkedAt}, year) {
  // The four series are measured separately. Monthly equivalents use only
  // the weekly observations. There is no assumed 40-hour week for an NOC.
  check(pay, {cityKey: 'mtl', currency: 'CAD', basis: 'gross', geo: region, checkedAt,
    title: earnings.title, csvUrl: earnings.url, csvLabels: earnings.labelUrls,
    publishedAt: earnings.published, sectors: []}, 'ISQ 2305');
  assert.match(pay.url, /^https:\/\/statistique\.quebec\.ca\/fr\/document\/remuneration-hebdomadaire-et-horaire-/);
  assert.match(pay.source, /Institut de la statistique du Québec/);
  assert.match(pay.notesUrl, /^https:\/\/www150\.statcan\.gc\.ca\/n1\/pub\//);
  assert.match(pay.locator, /2305.*Montréal \(06\)/);
  assert.match(pay.scope, /до налогов/);
  assert.match(pay.monthlyRule, /Недельная зарплата × 52 \/ 12/);
  assert.equal(earnings.tri_genre['1'], 'Total (Genre)');
  const series = {'1': 'hourly.mean', '2': 'hourly.median', '3': 'weekly.mean', '4': 'weekly.median'};
  const tertr = 'Montréal (06)';
  check(pay.csvFields, {tertr, column: 'an_' + year, tri_genre: 1, tri_sal: series}, 'ISQ selection');
  assert.equal(earnings.rows.length, 4);
  for (const [n, row] of [[year, pay], [year - 1, pay.previous]]) {
    assert.equal(row.period, n + ' год');
    for (const [id, key] of Object.entries(series)) {
      const raw = earnings.rows.find(r => r.tri_sal === id);
      check(raw, {tertr, tri_genre: '1'}, key);
      const [period, metric] = key.split('.');
      const unit = period === 'weekly' ? 'hebdomadaire' : 'horaire';
      assert.equal(earnings.tri_sal[id], 'Salaire ' + unit + (metric === 'mean' ? ' moyen' : ' médian'));
      assert.equal(row[period][metric], parseFrench(raw['an_' + n]), n + ' ' + key);
      assert(row[period][metric] > 0);
    }
  }

  const v = pay.vacancies;
  const value = key => parseFrench(panorama.rows[key].value);
  assert.equal(panorama.region, 'Montréal');
  check(v, {period: panorama.year + ' год', geo: region, checkedAt, url: panorama.url,
    count: value('vacanciesThousands') * 1000, rate: value('vacancyPct'),
    unemploymentRate: value('unemploymentPct15to64'), meanHourly: value('meanHourlyOfferedCAD'),
    unemployedPerVacancy: value('unemployed15to64PerVacancy')}, 'Panorama');
  for (const {table} of Object.values(panorama.rows)) assert(v.locator.includes(table));
  assert.match(v.scope, /15–64/);
  assert.match(v.source, /Panorama des régions du Québec/);
  assert(!('hhIndex' in v), 'Unemployed people per vacancy is not the hh index');

  check(pay, {occupationsUrl: jobBank.url, occupationsUpdatedAt: jobBank.updated}, 'Job Bank');
  assert(pay.occupationsSource.includes(jobBank.region));
  assert.match(pay.occupationsLocator, /NOC.*Median \(\$\/hour\)/);
  assert.match(pay.occupationsScope, /часовые ставки по профессиям/);
  assert.deepEqual(pay.occupations.map(job => job.noc).sort(), Object.keys(jobBank.rows).sort());
  for (const job of pay.occupations) {
    const [originalName, low, median, high, method] = jobBank.rows[job.noc];
    assert(Number(low) <= Number(median) && Number(median) <= Number(high));
    assert.match(job.name, /[а-яё]/i);
    assert.deepEqual(job, {noc: job.noc, name: job.name, originalName, medianHourly: Number(median),
      period: jobBank.period.replace('-', '–'), source: jobBank.methods[method]}, 'NOC ' + job.noc);
  }
}

function verifyPyramid(pyramid, {municipalities: xlsx, checkedAt}, population) {
  check(pyramid, {cityKey: 'mtl', ...city, period: population.period, total: population.value,
    source: 'Institut de la statistique du Québec', xlsxURL: xlsx.url, xlsxSha256: xlsx.sha256,
    published: xlsx.published, dateChecked: checkedAt}, 'ISQ Municipalités');
  assert.match(pyramid.url, /^https:\/\/statistique\.quebec\.ca\/fr\/document\/population-et-structure/);
  assert.match(pyramid.locator, /66023.*95306–95308/);
  assert.match(pyramid.scope, /небинарные/);
  assert.equal(pyramid.bins.length, 15);
  const fields = ['male', 'female', 'total'];
  for (const [i, field] of fields.entries()) {
    const row = xlsx.rows[95306 + i];
    assert.deepEqual(row.slice(0, 7), [66023, 'Montréal', 'V', 66, 6, '2025p', i + 1]);
    assert.equal(row.length, 27);
    assert.equal(sum(row.slice(8)), row[7]);
    assert.equal(pyramid[field], row[7]);
    assert.equal(sum(pyramid.bins.map(bin => bin[field])), row[7]);
    for (const [j, bin] of pyramid.bins.entries()) {
      const col = String.fromCharCode(73 + j);
      const grouped = j === 14; // W:AA = 70–74 through 90+
      const age = grouped ? '70+' : xlsx.columns[8 + j];
      const range = col + '95306:' + (grouped ? 'AA' : col) + '95308';
      assert(bin.locator.startsWith(xlsx.sheet + '!' + range));
      check(bin, {age, [field]: grouped ? sum(row.slice(22)) : row[8 + j]}, age);
      assert.equal(bin.total, bin.male + bin.female, age);
    }
  }
}

function verifyContext(context, evidence) {
  const {checkedAt, statcan} = evidence;
  const {population, pyramid, unemployment, rentals} = context;
  check(context, {cityKey: 'mtl', checkedAt}, 'Montréal');
  function verifySeries(item, table, raw, geo) {
    const id = table.replaceAll('-', '').slice(0, 8);
    const base = 'https://www150.statcan.gc.ca/';
    const dguid = geo.geoLevel === 'city' ? '2021A00052466023' : '2021S0503462';
    assert.equal(raw.DGUID, dguid);
    check(item, {cityKey: 'mtl', ...geo, dguid, table, source: 'Statistics Canada',
      url: base + 't1/tbl1/en/tv.action?pid=' + id + '01', csvZipURL: base + 'n1/tbl/csv/' + id + '-eng.zip',
      csvSha256: statcan[table].sha256, published: statcan[table].published, dateChecked: checkedAt,
      vector: raw.VECTOR, value: Number(raw.VALUE)}, table);
    assert(item.locator.includes(raw.VECTOR) && item.locator.includes(table));
    if (geo.geoLevel === 'cma') assert.equal(item.coordinate, raw.COORDINATE);
  }

  const [previous, current] = statcan['17-10-0155-01'].rows;
  verifySeries(population, '17-10-0155-01', current, city);
  check(previous, {REF_DATE: '2024', VECTOR: current.VECTOR, DGUID: current.DGUID, UOM: 'Persons'}, '2024');
  check(current, {REF_DATE: '2025', UOM: 'Persons'}, '2025');
  check(population, {period: 'На 1 июля 2025', previousPeriod: 'На 1 июля 2024', unit: 'человек',
    previous: Number(previous.VALUE), change: population.value - Number(previous.VALUE)}, 'Municipality');
  verifyPyramid(pyramid, evidence, population);

  const types = ['No bedroom', '1 bedroom', '2 bedrooms'];
  assert.equal(rentals.length, types.length);
  for (const [bedrooms, item] of rentals.entries()) {
    const raw = statcan['46-10-0092-01'].rows[bedrooms];
    const type = 'Apartment - ' + types[bedrooms];
    check(raw, {REF_DATE: '2026-07', 'Rental unit type': type, Estimates: 'Average asking rent',
      UOM: 'Dollars'}, type);
    verifySeries(item, '46-10-0092-01', raw, cma);
    check(item, {bedrooms, label: ['Студия', '1 спальня', '2 спальни'][bedrooms], unit: 'CAD/мес',
      currency: 'CAD', period: 'III квартал 2026', periodKey: '2026-Q3', aggregation: 'mean',
      priceBasis: 'offer'}, type);
    assert(item.locator.includes(type) && item.locator.includes(raw.REF_DATE));
    assert.match(item.methodURL, /^https:\/\/www150\.statcan\.gc\.ca\/n1\/pub\/46-28-0001\//);
    assert.match(item.scope, /объявлениям/);
  }

  const [labour, unemployed, rate] = statcan['14-10-0460-01'].rows;
  for (const raw of [labour, unemployed, rate]) {
    check(raw, {REF_DATE: '2026-11', DGUID: '2021S0503462', Statistics: 'Estimate',
      'Data type': 'Seasonally adjusted', UOM: raw === rate ? 'Percent' : 'Persons in thousands'}, raw.VECTOR);
  }
  assert.equal(rate['Labour force characteristics'], 'Unemployment rate');
  verifySeries(unemployment, '14-10-0460-01', rate, cma);
  check(unemployment, {periodKey: rate.REF_DATE, period: 'Ноябрь 2026', unit: '%'}, 'Unemployment');
  assert.match(unemployment.scope, /сезонной/);
  assert.equal(unemployment.value, Number((100 * Number(unemployed.VALUE) / Number(labour.VALUE)).toFixed(1)));
}

export function verifyMontreal({
  pay = read('mtl-pay'), context = read('mtl-context'), ppp = read('ppp'), evidence = read('evidence/mtl-extract'),
} = {}) {
  assert.equal(evidence.schemaVersion, 1);
  assert.equal(new Date(evidence.checkedAt).toISOString().slice(0, 10), evidence.checkedAt);
  for (const item of [evidence.earnings, evidence.panorama, evidence.jobBank,
    evidence.municipalities, ...Object.values(evidence.statcan)]) {
    assert.match(item.sha256, /^[a-f0-9]{64}$/);
    const date = item.published ?? item.updated;
    if (date) assert(date <= evidence.checkedAt);
  }
  verifyPPP(ppp, evidence);
  verifyPay(pay, evidence, ppp.year);
  verifyContext(context, evidence);
  return {year: ppp.year, jobs: pay.occupations.length, rentals: context.rentals.length, bins: context.pyramid.bins.length};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const {year, jobs, rentals, bins} = verifyMontreal();
  console.log('Verified Montréal: %d consumption PPP, ISQ wages and vacancies, %d NOCs, %d rents, CMA unemployment, %d age groups.',
    year, jobs, rentals, bins);
}
