import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const read = key => JSON.parse(readFileSync(new URL('../data/'+key+'.json',import.meta.url),'utf8'));
const decimal = raw => Number(String(raw).replaceAll(/\s/g,'').replace(',','.'));
const expect = (row, fields) => {
  for (const [k,v] of Object.entries(fields)) assert.deepEqual(row[k],v,k+' · '+(row.cityKey||row.section||'extract'));
};
const report = {
  msk:{sections:'ABCDEFGHIJKLMNOPQRSU',geoLevel:'federal_subject',host:'77.rosstat.gov.ru',populationLevel:'federal_subject'},
  kgd:{sections:'ABCDEFGHIJKLMNOPQRS',geoLevel:'city',host:'rosstat.gov.ru',populationLevel:'municipal'},
};
const readSectors = prefix=>Object.fromEntries(Object.keys(report).map(key=>[key,read(prefix+key+'-sector-wages'+(prefix?'-source':''))]));

function verifySectors(key, data, extract, salary, wage) {
  const target=report[key];
  expect(data,{cityKey:key,geoLevel:target.geoLevel,unit:'₽/мес',period:'2025 год',periodKey:'2025',basis:'gross',
    classification:'ОКВЭД 2',frequency:'annual',aggregation:'mean',checkedAt:salary.dateChecked});
  expect(data.source,{url:extract.sourceURL,sheet:extract.sheet,verification:'indexed_primary_rechecked'});
  assert.equal(new URL(data.source.url).hostname,target.host);
  assert.equal(data.overall.value,decimal(extract.overall.rawValue));
  assert.equal(data.overall.value,extract.overall.value);
  assert.equal(data.overall.value,decimal(wage.auxiliarySalaryRaw??wage.salaryRaw));
  assert.equal(Number(data.overall.value.toFixed(salary.decimals)),salary.value);
  if(key==='kgd') assert.match(data.scope,/без субъектов малого/);
  expect(extract,{column:data.periodKey,checkedAt:data.checkedAt});
  assert.equal(data.sectors.length,target.sections.length);
  assert.equal(extract.rows.length,target.sections.length);
  for (const [i,code] of [...target.sections].entries()) {
    const row=data.sectors[i], original=extract.rows[i];
    expect(original,{position:i+1,section:code,value:decimal(original.rawValue)});
    expect(row,{section:code,value:original.value});
    assert.equal(row.name.toLowerCase(),original.label.toLowerCase());
    assert(row.value>0 && row.shortName && row.locator);
  }
}

function verifyPopulation(key,p,table,e) {
  expect(p,{cityKey:key,period:'На 1 января 2025',previousPeriod:'На 1 января 2024',unit:'человек',
    geoLevel:report[key].populationLevel,previous:decimal(e.rawValues[0]),value:decimal(e.rawValues[1]),change:p.value-p.previous});
  assert.deepEqual(e.yearStart,[2024,2025]);
  for (const [i,url] of [p.previousUrl,p.url].entries()) {
    assert(new URL(url).hostname.endsWith('.rosstat.gov.ru'));
    assert.equal(new URL(url).hash,'#page='+e.sourcePages[i]);
  }
  if (e.districts2025) assert.equal(e.districts2025.reduce((a,b)=>a+b,0),p.value);
  assert.equal(Boolean(table),Boolean(e.ages));
  if(!table) return;
  const {order,singleYears0to69:years,all,age70plus}=e.ages;
  assert.deepEqual(order,['Всего','Женщины','Мужчины']);
  assert.equal(years.length,70);
  expect(table,{cityKey:key,period:p.previousPeriod,total:p.previous,geoLevel:p.geoLevel});
  assert.equal(table.bins.length,15);
  for (const [column,k] of ['total','female','male'].entries()) {
    assert.equal(table[k],all[column]);
    assert.equal(table.bins.reduce((sum,b)=>sum+b[k],0),table[k]);
    for (const [i,bin] of table.bins.entries()) {
      assert.equal(bin.age,i===14?'70+':(5*i)+'-'+(5*i+4));
      assert.equal(bin.total,bin.female+bin.male);
      const v=i===14?age70plus[column]:years.slice(5*i,5*i+5).reduce((sum,a)=>sum+a[column],0);
      assert.equal(bin[k],v);
    }
  }
}

function verifyRegion(regional,proof,city,hh,market) {
  const {api}=proof;
  expect(api,{url:hh.dataURL,period:hh.periodKey,id:'1020',parentId:'1020',cityId:city.hhAreaId,
    profileLabels:market.hhApi.profileLabels,sha256:market.hhApi.sha256});
  assert(!api.territoryIds.includes(city.hhAreaId) && api.territoryIds.includes(api.id));
  assert(!hh.cities.kgd);
  expect(regional,{cityKey:'kgd',geoLevel:'region',geo:city.region,areaId:api.id,periodKey:hh.periodKey,
    checkedAt:hh.checkedAt,period:hh.period,basis:'unspecified',url:'https://stats.hh.ru/kaliningrad_oblast',
    vacancies:+api.all.numberVacancies,resumes:+api.all.numberResumes,overall:+api.all.hhindex,
    offeredMedian:Math.round(+api.all.averageCompensation),expectedMedian:Math.round(+api.all.averageExpected)});
  assert.equal(Number((regional.resumes/regional.vacancies).toFixed(1)),regional.overall);
  assert.equal(regional.areas.length,26);
  assert.equal(new Set(regional.areas.map(a=>a.name)).size,26);
  const byName=new Map(Object.entries(api.hhindexByCode).map(([code,val])=>[api.profileLabels[code],+val]));
  for(const [i,row] of regional.areas.entries()) {
    expect(row,{position:i+1,name:proof.namesByPosition[i],value:proof.byPosition[i]});
    assert.equal(row.value,byName.get(row.name));
  }
}

export function verifySupplements({
  data=read('city-supplements'), evidence=read('evidence/city-supplements'), cities=read('cities'),
  sectors=readSectors(''), originals=readSectors('evidence/'), hh=read('hh-areas'),
  real=read('real-wages'), market=read('evidence/market-extract'),
}={}) {
  for (const set of [data,evidence]) assert.deepEqual(Object.keys(set).sort(),Object.keys(report).sort());
  for (const [key,entry] of Object.entries(data)) {
    const {wage,population,regionalHH}=evidence[key];
    const {salary}=entry;
    assert(cities[key].country==='RU' && cities[key].currency==='RUB');
    expect(salary,{cityKey:key,unit:'₽/мес',id:'salary',period:'2025 год',geoLevel:report[key].geoLevel,
      value:decimal(wage.salaryRaw),basis:'gross',aggregation:'mean',dateChecked:market.checkedAt});
    assert.equal(salary.url.split('#')[0],wage.sourceURL.split('#')[0]);
    assert.equal(entry.population.dateChecked,market.checkedAt);
    const index=real.find(r=>r.cityKey===key && !r.section);
    assert.equal(index.rawIndex,decimal(wage.realIndexRaw));
    assert.equal(index.url.split('#')[0],(wage.auxiliaryURL??wage.sourceURL).split('#')[0]);
    verifySectors(key,sectors[key],originals[key],salary,wage);
    verifyPopulation(key,entry.population,entry.pyramid,population);
    if(key==='kgd') verifyRegion(entry.regionalHH,regionalHH,cities[key],hh,market);
    else assert(!entry.regionalHH);
  }
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  verifySupplements();
  console.log('Verified Moscow and Kaliningrad wages, 39 sectors, populations and regional hh data.');
}
