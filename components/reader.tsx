import {useState} from 'preact/hooks';
import type {ComponentChildren} from 'preact';
import {cities,cityKeys,money,type CityKey} from '@/lib/pulse-data';
import {hh,real,markets,wages,populations,pyramids,pay,rentals,transport as transportData,
  observation,montrealRent,competitionLevel} from '@/lib/reader-data';
import {cadToRub,weeklyToMonthly,pppRate,pppYear} from '@/lib/ppp';
import {emptyDraft,netSalary,validAmount,comparableRent,partialBalance,relocationIncome} from '@/lib/budget';
import {AmountInput,HousingPicker,useScenario,type Scenario} from './budget-controls';

const icons={
  pin:'M12 22S4 15 4 10a8 8 0 1 1 16 0c0 5-8 12-8 12ZM15 10a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
  down:'m6 9 6 6 6-6',right:'M4 12h16m-7-7 7 7-7 7',link:'M5 19 19 5H6m13 0v13'
};
function Icon({name,size=17}:{name:keyof typeof icons;size?:number}){
  return <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill="none"><path d={icons[name]}/></svg>
}

export const tabs={work:'Работа',budget:'Бюджет',living:'Жизнь',about:'О данных'};
export type View=keyof typeof tabs;
type Go=(next:View)=>void;
type Place={city:CityKey};
const rub=(n:number)=>money(n)+' ₽';
const sign=(n:number)=>(n<0?'−':n>0?'+':'')+rub(Math.abs(n));
export const initialFilter=()=>({industry:'',field:'',job:''});
const trend=(city:CityKey)=>real.find(r=>r.cityKey===city && r.url);
const isCA=(city:CityKey)=>cities[city].country==='CA';

export function Navigation({city,choose,view,onTab}:Place&{choose:(c:CityKey)=>void;view:View;onTab:Go}){
  const keys=Object.keys(tabs) as View[];
  return <header><div className="bar">
    <span className="mark">житие<span>.</span></span>
    <div role="tablist" aria-label="Разделы" className="nav">
      {keys.map((key,i)=><button key={key} role="tab" id={'tab-'+key}
        aria-controls={'panel-'+key} aria-selected={view===key} tabIndex={view===key?0:-1}
        onClick={()=>onTab(key)} onKeyDown={e=>{
          const index={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:keys.length-1}[e.key];
          if(index==null)return;
          e.preventDefault();
          const next=keys[(index+keys.length)%keys.length];
          onTab(next);
          document.getElementById('tab-'+next)?.focus();
        }}>{tabs[key]}</button>)}
    </div>
    <label className="city"><Icon name="pin"/><span>{cities[city].name}</span>
      <select aria-label="Выбрать город" value={city} onChange={e=>choose(e.currentTarget.value as CityKey)}>
        {cityKeys.map(key=><option key={key} value={key}>{cities[key].name}</option>)}
      </select><Icon name="down" size={16}/>
    </label>
  </div></header>
}
export function Cover({city,view}:Place&{view:View}){
  const c=cities[city];
  return <div className={'panorama '+(view==='work'?'':'compact')} data-town={city}>
    <div role="img" aria-label={c.alt} className="scene"/>
    <div className="title"><span className="kicker">{isCA(city)?'Канада':'Россия'}</span>
    <h1 aria-label={c.name}>{c.titleLines.map(l=><span key={l}>{l}</span>)}</h1></div>
  </div>
}
function Select({title,value,options,onPick}:{title:string;value:string;options:[string,string][];onPick:(v:string)=>void}){
  return <label className="chooser"><span>{title}</span><span className="selectbox">
    <select aria-label={title} value={value} onChange={e=>onPick(e.currentTarget.value)}>
      {options.map(([id,label])=><option value={id} key={id}>{label}</option>)}
    </select><Icon name="down"/></span></label>
}
function Next({children,onClick}:{children:ComponentChildren;onClick:()=>void}){
  return <button className="next" onClick={onClick}>{children}<Icon name="right" size={18}/></button>
}
function Big({value,unit}:{value:string;unit?:string}){
  return <div className="big" aria-live="polite"><strong>{value}</strong>{unit && <span>{unit}</span>}</div>
}
function Row({name,children}:{name:string;children:ComponentChildren}){
  return <div className="row"><span>{name}</span><strong>{children}</strong></div>
}

export function Work({city,filter,change,transfer,go}:Place&{filter:ReturnType<typeof initialFilter>;change:(f:ReturnType<typeof initialFilter>)=>void;transfer:(n:number,label:string)=>void;go:Go}){
  const avg=wages.find(w=>w.cityKey===city);
  const sector=avg?.sectors.find(s=>s.section===filter.industry);
  const wage=sector?.value??avg?.value;
  const known=avg?.basis==='gross';
  const market=markets.find(m=>m.cityKey===city);
  const area=market?.areas.find(a=>a.name===filter.field);
  const score=area?.value??market?.overall;
  const job=pay.occupations.find(j=>j.noc===filter.job);
  const growth=trend(city);
  const sectorTrend=sector&&real.find(r=>r.cityKey===city && r.section===sector.section);
  const geo=market?.geo??cities[city].name;
  if(isCA(city))return <div className="pair">
    <section><h2>Сколько здесь платят?</h2>
      <Select title="Профессия" value={filter.job} onPick={job=>change({...filter,job})}
        options={[[ '', 'Все профессии'],...pay.occupations.map(o=>[o.noc,o.name] as [string,string])]}/>
      <Big value={rub(cadToRub(job?job.medianHourly:weeklyToMonthly(pay.median)))} unit={job?'за час':'в месяц'}/>
      <p>{job?job.name+' · '+money(job.medianHourly,2)+' CAD в час. Медиана до налогов.':'Медиана за неделю в пересчёте на месяц · '+money(weeklyToMonthly(pay.median),2)+' CAD до налогов.'}</p>
      <p className="quiet">Регион Монреаль · {job?job.period:pay.period}. Рубли с учётом покупательной способности в двух странах.</p>
      <Next onClick={()=>go('budget')}>Рассчитать свой бюджет</Next>
    </section>
    <section><h2>Легко ли найти работу?</h2>
      <p className="context">Регион Монреаль · {pay.vacancies.period}</p>
      <Big value={money(pay.vacancies.unemployedPerVacancy,1)} unit="безработных на вакансию"/>
      <p>В среднем за год было {money(pay.vacancies.count)} вакансий. В расчёт входят безработные 15–64 лет.</p>
      <p className="quiet">В России считают резюме на hh.ru. Сравнивать эти два показателя напрямую нельзя.</p>
    </section>
  </div>;
  return <>
    <div className="pair">
      <section><h2>Сколько здесь платят?</h2>
        {avg?.sectors.length?<Select title="Отрасль работодателя" value={filter.industry} onPick={industry=>change({...filter,industry})}
          options={[[ '', 'Все отрасли'],...avg.sectors.map(r=>[r.section,r.shortName] as [string,string])]}/>:
          <p className="context">Крупные и средние организации · Все отрасли</p>}
        {wage!=null && <>
          <Big value={rub(wage)} unit="в месяц"/>
          <p>Средняя зарплата {known?'до вычета налога':'по городу'} за {avg?.period}.{city==='kgd'?' Малый бизнес не учтён.':''}</p>
          {sector&&<p className="quiet">{sector.shortName}. Учтены все должности в отрасли.</p>}
          {sectorTrend&&<p className="quiet">С учётом роста цен к 2024 году — {sectorTrend.value===0?'без изменений':(sectorTrend.value>0?'рост на ':'снижение на ')+money(Math.abs(sectorTrend.value),1)+' %'}.</p>}
          {known?<><p className="quiet">При такой зарплате на руки выйдет около <b>{rub(netSalary(wage))}</b>.</p>
            <Next onClick={()=>transfer(wage,(sector?.shortName??'Средняя зарплата')+' за '+avg?.period)}>Взять эту зарплату в бюджет</Next></>:
            <><p className="quiet">Источник не уточняет, вычтен ли налог. В бюджет можно вписать свой доход.</p><Next onClick={()=>go('budget')}>Рассчитать свой бюджет</Next></>}
        </>}
      </section>
      {market && score!=null && <section><h2>Легко ли найти работу?</h2>
        <Select title="Сфера поиска работы" value={filter.field} onPick={field=>change({...filter,field})}
          options={[[ '', 'Все сферы'],...market.areas.map(m=>[m.name,m.name] as [string,string])]}/>
        <Big value={money(score,1)} unit="резюме на вакансию"/>
        <p><b>{competitionLevel(score)}.</b> {market.regional?'Данные по области · ':''}{geo}. {hh.period}.</p>
        <p className="quiet">{area?area.name+'. ':''}{sector&&!area?'Выберите сферу поиска отдельно. ':''}Чем больше активных резюме на вакансию, тем выше конкуренция на hh.ru.</p>
      </section>}
    </div>
    {market&&<details className="fold"><summary>Сколько вакансий и как меняются зарплаты?</summary>
      <div className="inside">
        <h3>{geo} · все сферы, {hh.period.toLowerCase()}</h3>
        <p>На hh.ru в среднем было <b>{money(market.vacancies)}</b> активных вакансий.</p><p>Медиана зарплат в вакансиях — <b>{rub(market.offeredMedian)}</b> в месяц. В расчёт попали объявления с указанной оплатой. Порядок учёта налога неизвестен.</p>
        {growth&&<><h3>{growth.geo} · все отрасли</h3><p>С учётом роста цен средняя зарплата за 2025 год {growth.value>=0?'выросла':'снизилась'} на <b>{money(Math.abs(growth.value),1)} %</b> по сравнению с 2024 годом.{city==='kgd'?' Учтены крупные и средние предприятия.':''}</p></>}
      </div>
    </details>}
  </>
}

function Compare({scenario}:{scenario:Scenario}){
  const {city,draft}=scenario;
  const {result,offer}=useScenario(scenario);
  const [to,setTo]=useState<CityKey>(city==='msk'?'spb':'msk');
  const dest=isCA(to)?montrealRent(draft.bedrooms):observation(to,'rent'+draft.rooms);
  const cross=isCA(city)||isCA(to);
  if(!offer||!dest)return null;
  const valid=cross||comparableRent(observation(city,'rent'+draft.rooms),observation(to,'rent'+draft.rooms));
  const diff=result.rent!=null && validAmount(result.rent)?dest.value-result.rent:null;
  const needed=relocationIncome(result.net,result.rent,dest.value);
  return <details className="fold compare"><summary>Какой доход покроет разницу в аренде при переезде?</summary>
    <div className="inside">
      <Select title="Куда переехать" value={to} onPick={x=>setTo(x as CityKey)}
        options={cityKeys.filter(k=>k!==city).map(k=>[k,cities[k].name])}/>
      {cross&&<div className="roomline"><span>{isCA(to)?'Монреаль':'Россия'}</span><HousingPicker scenario={scenario} montreal={isCA(to)}/></div>}
      {!valid?<p>Ставки относятся к разным выборкам. Сравнить их пока нельзя.</p>:diff===null?<p>Проверьте сумму аренды в бюджете.</p>:<>
        <Row name={'Аренда сейчас · '+cities[city].name}>{rub(result.rent!)}</Row>
        <Row name={'Средняя аренда · '+cities[to].name}>{rub(dest.value)}</Row>
        {needed!==null && needed>0?<><h3>Доход на руки при новой аренде</h3><Big value={rub(needed)} unit="в месяц"/>
          <p>После аренды останется столько же, сколько сейчас.{Math.abs(diff)>=.5?' Разница в доходе '+sign(diff)+' в месяц.':''}</p></>:
          <p>Разница в аренде составляет <b>{sign(diff)}</b> в месяц. {needed===null?'Для расчёта зарплаты укажите доход выше.':'Сейчас аренда стоит больше дохода. Для оценки переезда сравните полные расходы.'}</p>}
        <p className="quiet">Здесь учтена только разница в аренде. Переезд, залог и комиссия в расчёт не входят. {cities[to].name} · {dest.period.toLowerCase()}.{cross?' В Канаде считаем спальни, в России — комнаты. Для Монреаля это примерная оценка по покупательной способности двух стран. Ставки относятся к разным периодам и типам жилья.':''}</p>
      </>}
    </div>
  </details>
}

export function Money({scenario}:{scenario:Scenario}){
  const {city,draft,update}=scenario;
  const {result,offer,canadian,cad,changeAmount,personal}=useScenario(scenario);
  const {custom}=draft;
  const [expanded,setExpanded]=useState(false);
  const full=result.left!==null;
  const unfilled=result.fields.filter(x=>x.id!=='rent'&&x.value==null).length;
  const amount=partialBalance(result);
  const invalid=result.fields.some(x=>x.value!=null&&!validAmount(x.value));
  const currency=cad?'CAD':'₽';
  return <>
    <div className="pair calc">
      <section>
        <h2>Доход и жильё</h2>
        <div className="fields">
          <AmountInput label="Доход за месяц" value={custom.income} onChange={n=>changeAmount('income',n)} income cad={cad}/>
          {canadian?<Select title="Валюта ввода" value={draft.inputCurrency} options={[['RUB','Рубли с учётом цен'],['CAD','Канадские доллары']]} onPick={v=>update({inputCurrency:v==='CAD'?'CAD':'RUB'})}/>:
            <Select title="Сумма" value={draft.basis} options={[['net','На руки'],['gross','До налога']]} onPick={v=>update({basis:v==='gross'?'gross':'net',salarySource:undefined})}/>}
        </div>
        {canadian?<p className="quiet">Доход после налогов и расходы указываются в одной валюте. Итог в рублях с учётом разницы цен между странами.</p>:
         draft.basis==='gross'&&result.net!==null&&<p className="quiet">{draft.salarySource&&draft.salarySource+' · '}На руки примерно {rub(result.net)}.</p>}
        <div className="roomline"><span>Квартира</span><HousingPicker scenario={scenario}/></div>
        <AmountInput label="Аренда за месяц" value={result.rent} onChange={v=>changeAmount('rent',v)} cad={cad}/>
        {offer&&(custom.rent===undefined?<p className="quiet">Средняя цена в объявлениях · {canadian?'агломерация Монреаля, ':''}{offer.period.toLowerCase()}. Можно вписать свою сумму.</p>:
          <button className="textbtn" onClick={()=>update({custom:{...custom,rent:undefined}})}>Вернуть среднюю аренду · {cad&&'native' in offer?money(offer.native)+' '+currency:rub(offer.value)}</button>)}
        <details className="extras" open={expanded} onToggle={e=>setExpanded(e.currentTarget.open)}>
          <summary>Другие расходы за месяц</summary>
          <div className="fields">{result.fields.filter(x=>x.id!=='rent').map(x=>
            <AmountInput key={x.id} label={x.name} value={x.value} onChange={v=>changeAmount(x.id,v)} cad={cad}/>)}</div>
          <p className="quiet">Если расхода нет, укажите 0. Пустое поле означает, что сумма пока неизвестна.</p>
        </details>
        <button className="textbtn" onClick={()=>{update(emptyDraft());setExpanded(false)}}>Сбросить расчёт</button>
      </section>
      <section className="outcome">
        <div aria-live="polite">
          <h2>{amount!=null&&amount<0?'Сколько не хватает?':'Сколько останется?'}</h2>
          {amount!=null?<><Big value={rub(Math.abs(amount))} unit="в месяц"/>
            <p>{full?'После аренды, ЖКХ, продуктов, транспорта и связи.':unfilled===4?'После оплаты аренды. Другие расходы пока не учтены.':'После аренды и указанных расходов. Пока без расходов по статьям «'+result.fields.filter(x=>x.value==null).map(x=>x.name).join('», «')+'».'}</p>
            {personal&&<div className="share"><div><span style={{width:Math.min(100,personal.share)+'%'}}/></div><p>На аренду уходит <b>{money(personal.share,1)} %</b> дохода на руки.</p></div>}
            {full&&result.net!==null&&<><Row name="Учтённые расходы">{rub(result.costs!)}</Row>
              {amount>0&&<Row name="Доля остатка в доходе">{money(amount/result.net*100,1)} %</Row>}</>}
            {!full&&<button className="textbtn" onClick={()=>{
              setExpanded(true);requestAnimationFrame(()=>document.querySelector<HTMLElement>('.extras input:placeholder-shown, .extras input[aria-invalid=true]')?.focus());
            }}>{unfilled===4?'Учесть другие расходы':unfilled===0?'Проверить расходы':'Заполнить оставшиеся расходы'}</button>}
          </>:<p>{invalid?'Исправьте сумму в выделенном поле.':result.net===null?'Введите доход за месяц, чтобы увидеть остаток после аренды.':'Укажите стоимость аренды. Если жильё бесплатное, введите 0.'}</p>}
        </div>
        <i className="sketch cup" aria-hidden="true"/>
      </section>
    </div>
    <Compare scenario={scenario}/>
    <p className="quiet end">У каждого города свой расчёт. После перезагрузки введённые суммы исчезнут.</p>
  </>
}
function people(city:CityKey){
  return populations.find(p=>p.cityKey===city);
}
function AgePicture({city}:Place){
  const t=pyramids.find(p=>p.cityKey===city);
  if(!t)return null;
  const high=Math.max(...t.bins.flatMap(b=>[b.male,b.female]));
  return <details className="fold"><summary>Сколько жителей каждого возраста?</summary>
    <div className="inside">
      <p className="quiet">{t.geo} · {t.period.toLowerCase()}. Длина полосы — число жителей.</p>
      <div className="age"><strong>Мужчины{isCA(city)&&'+'}</strong><span>Лет</span><strong>Женщины{isCA(city)&&'+'}</strong></div>
      {[...t.bins].reverse().map(b=><div className="age" key={b.age}>
        <span><i style={{width:100*b.male/high+'%'}}/>{money(b.male)}</span><b>{b.age.replace('-','–')}</b><span><i style={{width:100*b.female/high+'%'}}/>{money(b.female)}</span></div>)}
    </div>
  </details>
}
export function Living({scenario,go}:{scenario:Scenario;go:Go}){
  const {city,draft,update}=scenario;
  const {offer,canadian}=useScenario(scenario);
  const pop=people(city);
  const sale=observation(city,'sale1'),sqm=observation(city,'sqm');
  const town=transportData.find(t=>t.cityKey===city);
  return <>
    <div className="pair life">
      <section>
        <h2>Сколько стоит снять жильё?</h2>
        <HousingPicker scenario={scenario}/>
        {offer&&<><Big value={rub(offer.value)} unit="в месяц"/>
          <p>Средняя ставка в объявлениях · {offer.period.toLowerCase()}.</p>
          {'native' in offer&&<p className="quiet">Агломерация Монреаля · {money(offer.native)} CAD. В рублях учтена разница цен между странами.</p>}
          <Next onClick={()=>{update({custom:{...draft.custom,rent:undefined}});go('budget')}}>{draft.custom.rent!==undefined?'Заменить свою аренду в бюджете':'Взять эту аренду в бюджет'}</Next>
        </>}
      </section>
      {pop?.value!=null&&<section>
        <h2>Сколько здесь жителей?</h2>
        <p className="context">{city==='kgd'?'Городской округ':'Город'} · {pop.period.toLowerCase()}</p>
        <Big value={money(pop.value)} unit="человек"/>
        {pop.change!=null&&<p>За год жителей стало на <b>{money(Math.abs(pop.change))}</b> {pop.change>=0?'больше':'меньше'}.</p>}
        {canadian&&<p className="quiet">Предварительная оценка.</p>}
        {town&&<p className="quiet">{town.summary}</p>}
      </section>}
    </div>
    {sale&&sqm&&<details className="fold"><summary>Сколько стоит купить квартиру?</summary>
      <div className="inside"><h3>Вторичный рынок</h3>
        <Row name={'Квадратный метр · '+sqm.period.toLowerCase()}>{rub(sqm.value)}</Row>
        <Row name={'Однокомнатная · '+sale.period.toLowerCase()}>{rub(sale.value)}</Row>
        <p className="quiet">Цена метра — средняя по объявлениям. Цена квартиры приведена для справки за январь. Эти суммы относятся к разным срезам.</p></div>
    </details>}
    <AgePicture city={city}/>
  </>
}

function Source({url,children}:{url:string;children:ComponentChildren}){
  return <a href={url} target="_blank" rel="noreferrer">{children}<Icon name="link" size={14}/></a>
}
export function About({city}:Place){
  const avg=wages.find(w=>w.cityKey===city);
  const market=markets.find(m=>m.cityKey===city);
  const growth=trend(city),pop=people(city);
  const rent=observation(city,'rent1'),sale=observation(city,'sale1'),sqm=observation(city,'sqm');
  const transport=transportData.find(t=>t.cityKey===city);
  return <div className="about">
    <h2>Откуда взялись цифры?</h2>
    <p>У каждого показателя своя дата. Данные собраны вручную и не обновляются в реальном времени.</p>
    <details className="fold"><summary>Что проверено 25 декабря 2026 года</summary><div className="inside">
      {isCA(city)?<>
        <p>Сверены зарплаты в регионе, 17 профессий в Job Bank, число вакансий и безработных на вакансию, три ставки аренды, численность и возраст жителей. Показатели Канады переведены в рубли по данным Всемирного банка о ценах для потребителей.</p>
        <p>Зарплата относится к административному региону, аренда — к агломерации, население — к самому городу. Ставки аренды за III квартал 2026 года взяты из экспериментальной статистики объявлений.</p>
      </>:<>
        <p>По таблицам Циан за декабрь сверены ставки аренды однокомнатных и двухкомнатных квартир и цена метра. Проверены 26 сфер поиска и общий индекс hh.ru за ноябрь.</p>
        <p>{city==='krd'?'Для Краснодара подтверждена средняя зарплата в крупных и средних организациях. Изменение с поправкой на цены относится ко всему краю. Отраслевых зарплат по городу здесь пока нет.':'Проверены общая средняя зарплата и отраслевые значения за 2025 год. Средняя включает опытных сотрудников и новичков. По ней нельзя определить стартовый оклад.'}</p>
        <p>Данные о населении и часть зарплат сверены по индексированному тексту официальных публикаций. Некоторые исходные файлы не открылись напрямую.{city==='krd'?' Возрастную пирамиду пока скрыли, поскольку исходную таблицу повторно прочитать не удалось.':''}</p>
      </>}
      <p>Проверка охватывает показатели на основных экранах. Архивные таблицы в каталоге сохраняют свои даты проверки. Значения на экранах округлены, расчёт использует исходные суммы.</p>
    </div></details>
    <details className="fold"><summary>Зарплаты и налоги</summary><div className="inside">
      {isCA(city)?<>
        <p>Медиана делит работников по уровню оплаты на две равные группы. Для региона Монреаль берём медиану за неделю и умножаем на 52/12. В отдельных профессиях показана оплата за час. Число часов в месяц неизвестно.</p>
        <Source url={pay.url}>Зарплаты в регионе</Source><Source url={pay.occupationsUrl}>Оплата по профессиям</Source>
      </>:<>
        {avg?.sectors.length?<><p>{avg.scope}</p><p>Отрасль определяем по работе всей организации. Бухгалтер ресторана попадёт в общепит, а бухгалтер банка — в финансы.</p>
          <Source url={avg.url}>{avg.source} · {avg.period}</Source>
          {city==='msk'&&<p>В сборнике «Москва в цифрах» см. таблицу 5.7, печатная страница 27.</p>}
          {city==='spb'&&growth?.url&&<Source url={growth.url}>Петростат · таблица 4.5 в PDF</Source>}</>:avg&&<><p>{avg.scope} Уточнения про налог нет.</p><Source url={avg.url}>{avg.source}</Source></>}
        <p>За год берём двенадцать одинаковых зарплат. Налог по каждой ставке считаем только с суммы в пределах её диапазона. Средний месячный налог вычитаем из зарплаты. Личные вычеты и другие доходы здесь не учтены.</p>
        {growth?.url&&<><p>{growth.scope}</p>{city!=='spb'&&<Source url={growth.url}>Рост зарплаты с учётом цен</Source>}</>}
        <Source url="methodology.html#budget">Расчёт налога</Source>
      </>}
    </div></details>
    <details className="fold"><summary>Вакансии и конкуренция</summary><div className="inside">
      {market?<><p>hh.индекс показывает, сколько активных резюме приходится на одну активную вакансию. У одного человека может быть несколько резюме. Индекс не предсказывает срок поиска работы. Профессия относится к работе человека, отрасль — к деятельности его работодателя.</p>
        <p>Показатели вакансий и зарплаты в объявлениях относятся к разным выборкам. Зарплату указывают не во всех объявлениях.</p>
        <Source url={market.url}>{market.geo} · hh.ru · {hh.period.toLowerCase()}</Source>
        <p>По шкале hh.ru до 2 резюме на вакансию означает острый дефицит соискателей, от 2 до 4 — дефицит. С 4 начинается умеренная конкуренция, с 8 — высокая, с 12 — крайне высокая.</p>
        <Source url="methodology.html#hh-areas">Таблица по сферам</Source></>:<>
        <p>Число безработных в возрасте 15–64 лет делят на количество вакансий в административном регионе Монреаль. См. рисунок 2.2.4.</p>
        <Source url={pay.vacancies.url}>Статистический институт Квебека</Source></>}
    </div></details>
    <details className="fold"><summary>Стоимость жилья</summary><div className="inside">
      {rent?<><p>Циан показывает среднюю ставку в объявлениях о долгосрочной аренде без элитных квартир. Это срез на дату публикации. Ставка в договоре может отличаться. Для цены метра масштаб указан на графике в тысячах рублей.</p>
        <Source url={rent.url}>Аренда · {rent.period.toLowerCase()}</Source>
        {sale&&<Source url={sale.url}>Однокомнатная квартира · {sale.period.toLowerCase()}</Source>}
        {sqm&&<Source url={sqm.url}>Цена метра · {sqm.period.toLowerCase()}</Source>}</>:<>
          <p>Объявления в агломерации Монреаля сгруппированы по числу спален. В России считают все жилые комнаты.</p>
          <Source url={rentals[0].url}>Статистическая служба Канады</Source></>}
    </div></details>
    <details className="fold"><summary>Бюджет, переезд и сравнение цен</summary><div className="inside">
      <p>Из дохода на руки вычитаем аренду и каждую заполненную статью. Пустые поля остаются неизвестными. Остаток посчитан только по указанным расходам. Другие траты могут уменьшить сумму сбережений.</p>
      <p>Чтобы сохранить ту же сумму после переезда, прибавляем к текущему доходу на руки разницу между новой и текущей арендой. Разовые расходы и изменение других цен в расчёт не входят.</p>
      <p>Для Канады берём средние цены двух стран за {pppYear} год. Один канадский доллар по покупательной способности равен примерно {money(pppRate,1)} ₽. Обменный курс и цены в конкретных районах могут отличаться.</p>
      <Source url="methodology.html#ppp">Формула пересчёта и данные Всемирного банка</Source>
    </div></details>
    <details className="fold"><summary>Население{transport?' и транспорт':''}</summary><div className="inside">
      {pop&&<><p>{pop.scope}</p><Source url={pop.url}>{pop.source} · {pop.period.toLowerCase()}</Source></>}
      {city==='krd'&&<p>Население указано в границах самого города. В муниципальное образование также входят сельские территории.</p>}
      {isCA(city)&&<p>Знак «+» повторяет обозначения источника. В эти две группы статистическая служба также распределяет небинарных жителей.</p>}
      {city!=='krd'&&city!=='kgd'&&<Source url={isCA(city)?'methodology.html#montreal':'methodology.html#age'}>Возраст и границы территории</Source>}
      {transport&&<Source url={transport.url}>Транспорт · {transport.name}</Source>}
    </div></details>
    <details className="fold"><summary>Все источники и таблицы</summary><div className="inside">
      <Source url="methodology.html">Каталог источников и формулы</Source>
      <Source url="additional-context.html">Дополнительные сведения о городах</Source>
      <Source url="verified-data.csv">Скачать основные показатели России (CSV)</Source>
      <Source url="media-credits.html">Иллюстрации и шрифты</Source>
    </div></details>
  </div>
}
