import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {partialBalance, relocationIncome, emptyDraft, calculateBudget, purchasingPower, comparableRent, netSalary} from '../lib/budget.ts';
import {cadToRub, pppRate, rubToCad, weeklyToMonthly} from '../lib/ppp.ts';
import {verifyMarket} from './verify-market.mjs';

const read = file => JSON.parse(readFileSync(new URL('../data/' + file + '.json', import.meta.url)));
const offers = read('verified-observations').observations;
const get = (key,rooms) => offers.find(row=>row.cityKey===key && row.id==='rent'+rooms);
const complete = {income:90000, utilities:0, food:10000, transport:2000, connection:0};
const draft = patch => ({...emptyDraft(),custom:{...complete,...patch}});

test('the same net income is compared against the same apartment type',()=>{
  for(const [rooms,spbLeft,krdLeft] of [[1,47300,64500],[2,25300,48500]]){
    const a = get('spb',rooms), b = get('krd',rooms);
    assert(comparableRent(a,b));
    for (const [price,expected] of [[a,spbLeft],[b,krdLeft]]) {
      const result = calculateBudget(draft(),price.value);
      assert.equal(purchasingPower(result.net,result.rent).afterRent,expected);
      assert.equal(result.left,expected-12000);
    }
  }
  assert.equal(purchasingPower(90000,67200).share.toFixed(1),'74.7');
});

test('incompatible market offers cannot be compared',()=>{
  const a=get('spb',1),b=get('krd',1);
  for(const override of [{unit:'₽'},{priceBasis:'deal'},{periodKey:'2025-09'},{aggregation:'median'},
    {geoLevel:'region'},{url:'other'},{value:0},{rooms:2},{segment:'luxury'}]){
    assert(!comparableRent(a,{...b,...override}));
  }
  assert(!comparableRent(a));
});

test('a personal rent survives changes of offer and an empty field stays empty',()=>{
  for(const rent of [0,26000,95000]){
    assert.equal(calculateBudget(draft({rent}),67200).left,78000-rent);
  }
  assert.equal(calculateBudget(draft({rent:null}),67200).left,null);
  assert.equal(calculateBudget(draft({food:null}),67200).left,null);
  assert.equal(calculateBudget(draft({income:0}),67200).left,null);
  assert.equal(calculateBudget(draft({transport:-1}),67200).left,null);
  assert.equal(calculateBudget(draft({food:1e10}),67200).left,null);
  assert.equal(calculateBudget(emptyDraft()).costs,null);
});

test('gross pay uses annual progressive bands, net pay is untouched',()=>{
  assert.equal(netSalary(123341),107306.67);
  assert.equal(netSalary(200000),174000);
  assert.equal(netSalary(250000),216500);
  assert.equal(netSalary(500000),426500);
  assert.equal(calculateBudget({...draft({income:123341}),basis:'gross'},45600).net,107306.67);
  assert.equal(calculateBudget(draft({income:123341}),45600).net,123341);
});

test('purchasing power does not infer a basket or hide negative balances',()=>{
  assert.equal(purchasingPower(90000,45600,8563.4).baskets.toFixed(1),'5.2');
  assert.equal(purchasingPower(90000,26300).baskets,null);
  assert.equal(purchasingPower(10000,26300,8563.4).baskets,null);
  assert.equal(purchasingPower(0,26300),null);
  assert.equal(purchasingPower(123456,null),null);
});

test('unobserved cities do not inherit the publication or invalidate existing extracts',()=>{
  const cities={...read('cities'), test:{name:'Тестовый город'}};
  assert.deepEqual(verifyMarket({cities}),{areas:78,wages:23});
  const hh = read('hh-areas');
  hh.cities.spb.areas[0].value += 0.1;
  assert.throws(()=>verifyMarket({hh}));
  const wages = read('real-wages');
  wages.find(row=>row.cityKey==='krd').geoLevel='city';
  assert.throws(()=>verifyMarket({wages}));
});


test('national consumption PPP converts Canadian wages without first rounding the factor',()=>{
  const {weekly,hourly} = read('mtl-pay');
  assert(Math.abs(pppRate-24.397923448992568)<1e-12);
  assert.equal(Math.round(cadToRub(weeklyToMonthly(weekly.median))),116413);
  assert.equal(Math.round(cadToRub(weeklyToMonthly(weekly.mean))),133513);
  assert.equal(Math.round(cadToRub(hourly.median)),732);
  for (const n of [0, 0.01, 1490, 3300.78, 60000]) assert(Math.abs(rubToCad(cadToRub(n))-n)<1e-9);
});

test('Canadian housing uses bedrooms and net income, separate from the Russian offers',()=>{
  const rents = read('mtl-context').rentals;
  assert.deepEqual(rents.map(a=>Math.round(cadToRub(a.value))),[30253,36353,44648]);
  assert(!comparableRent(get('spb',1),rents[1]));
  const net = cadToRub(4000), rent = cadToRub(rents[1].value);
  const result = calculateBudget(draft({income:net,food:0,transport:0}),rent);
  assert.equal(result.net,net);
  assert.equal(purchasingPower(net,rent).share.toFixed(2),'37.25');
  assert.equal(rubToCad(result.left).toFixed(2),'2510.00');
});

test('December offers for all four Russian cities share an observation basis',()=>{
  for(const [rooms,moscow,baltic] of [[1,69200,32100],[2,106900,42300]]) {
    for (const [key,rent] of [['msk',moscow],['kgd',baltic]]) {
      assert(comparableRent(get('spb',rooms),get(key,rooms)));
      assert.equal(purchasingPower(110000,get(key,rooms).value).afterRent,110000-rent);
    }
  }
});

test('new city extracts reject region substitutions, damaged age groups and incorrect wages',async()=>{
  const {verifySupplements}=await import('./verify-supplements.mjs');
  verifySupplements();
  for (const change of [
    d=>d.kgd.regionalHH.geoLevel='city',
    d=>d.kgd.regionalHH.areas[4].value+=0.2,
    d=>d.msk.pyramid.bins[4].male++,
    d=>d.kgd.population.change++,
    d=>d.msk.salary.value++,
  ]) {
    const data=read('city-supplements');
    change(data);
    assert.throws(()=>verifySupplements({data}));
  }
  for (const key of ['msk','kgd']) {
    const sectors={msk:read('msk-sector-wages'),kgd:read('kgd-sector-wages')};
    sectors[key].sectors[8].value++;
    assert.throws(()=>verifySupplements({sectors}));
  }
});

test('partial spending updates the preview without reporting a complete budget',()=>{
  const calc=custom=>calculateBudget({...emptyDraft(),custom},42700);
  const start=calc({income:110000,food:18000});
  assert.equal(start.left,null);
  assert.equal(partialBalance(start),49300);
  assert.equal(partialBalance(calc({income:110000,food:18000,transport:2500})),46800);
  assert.equal(partialBalance(calc({income:110000,food:-1})),null);
  assert.equal(partialBalance(calc({income:110000,rent:null})),null);
  assert.equal(partialBalance(calc({income:110000,rent:0,food:0})),110000);
  assert.equal(partialBalance(calc({...complete})),35300);
});
test('relocation keeps the balance after rent, including custom rent and empty fields',()=>{
  const a=get('spb',1).value,b=get('msk',1).value;
  assert.equal(relocationIncome(110000,a,b),136500);
  assert.equal(relocationIncome(110000,26000,b),153200);
  assert.equal(relocationIncome(110000,null,b),null);
  assert.equal(relocationIncome(null,a,b),null);
  assert.equal(relocationIncome(110000,b,a),83500);
});
