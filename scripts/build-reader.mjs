// The catalogue keeps the original tables. Send only fields used by the four tabs.
import fs from 'node:fs';

const read = file => JSON.parse(fs.readFileSync('data/'+file+'.json','utf8'));
const cities = read('cities');
const housing = read('verified-observations').observations;
const averages = read('verified-averages').observations;
const profile = read('verified-city-profile').facts;
const supplements = read('city-supplements');
const ages = read('demography-age-sex').tables;
const hh = read('hh-areas');
const totals = read('evidence/market-extract').hhApi.cities;
const real = read('real-wages');
const extra = read('additional-context');
const mtl = read('mtl-context'), pay = read('mtl-pay');
const sectors = [read('sector-wages'), ...Object.keys(supplements).map(k => read(k+'-sector-wages'))];
const pick = (item,fields) => Object.fromEntries(fields.split(' ').map(k=>[k,item[k]]));

const populations=[], pyramids=[], markets=[], wages=[];
for(const cityKey of Object.keys(cities)){
  const supplement=supplements[cityKey];
  const fact=id=>profile.find(r=>r.cityKey===cityKey && r.id===id);
  const pop=supplement?.population ?? (cityKey===mtl.cityKey ? mtl.population : fact('population'));
  if(pop)populations.push({
    cityKey,...pick(pop,'value period url source scope'),
    change:pop.change??fact(cityKey==='krd'?'populationCityChange':'populationChange')?.value,
  });
  // Hold back Krasnodar until its underlying age table can be verified again.
  const age=supplement?.pyramid ?? (cityKey===mtl.cityKey ? mtl.pyramid :
    ages.find(a=>a.cityKey===cityKey && a.geoLevel!=='municipal' && cityKey!=='krd'));
  if(age)pyramids.push({cityKey,...pick(age,'geo period'),
    bins:age.bins.map(b=>pick(b,'age male female'))});

  const market=hh.cities[cityKey] ?? supplement?.regionalHH;
  if(market)markets.push({
    cityKey,...pick(market,'geo url overall offeredMedian'),
    regional:market.geoLevel==='region',
    vacancies:market.vacancies??Number(totals[cityKey].all.numberVacancies),
    areas:market.areas.map(a=>pick(a,'name value')).sort((a,b)=>a.name.localeCompare(b.name,'ru')),
  });

  const group=sectors.find(s=>s.cityKey===cityKey);
  const avg=group?.overall??averages.find(a=>a.cityKey===cityKey && a.id==='salary');
  if(avg)wages.push({
    cityKey,value:avg.value,...pick(group??avg,'period scope basis'),
    source:group?.source.name??avg.source,url:group?.source.url??avg.url,
    sectors:group?.sectors.map(s=>pick(s,'shortName value section'))??[],
  });
}

const reader={
  populations,pyramids,markets,wages,
  housing:housing.map(r=>pick(r,'cityKey id value period periodKey rooms segment geoLevel aggregation priceBasis unit source url')),
  hh:pick(hh,'period thresholds'),
  real:real.map(r=>pick(r,r.section?'cityKey section value':'cityKey value scope geo url')),
  transport:Object.entries({spb:extra.sources.spbMetro,krd:extra.sources.krdTransport}).map(([cityKey,src])=>
    ({cityKey,summary:extra.cities[cityKey].transport.summary,...pick(src,'name url')})),
  pay:{...pick(pay,'period url occupationsUrl'),median:pay.weekly.median,
    occupations:pay.occupations.map(j=>pick(j,'noc name period medianHourly')),
    vacancies:pick(pay.vacancies,'period count unemployedPerVacancy url')},
  rentals:mtl.rentals.map(r=>pick(r,'bedrooms label value period url')),
};
fs.mkdirSync('.build',{recursive:true});
fs.writeFileSync('.build/reader.json',JSON.stringify(reader));
