import type {CSSProperties,ReactNode} from 'react';
import {ArrowUpRight, BriefcaseBusiness, Building2, House, Info, Plus, Wallet} from 'lucide-react';
import {TabsList,TabsTrigger} from '@/components/ui/tabs';
import {cities,cityKeys,money,type CityKey} from '@/lib/pulse-data';
import {supplementFor} from '@/lib/supplements';
import context from '@/data/mtl-context.json';
import {pppRate,pppYear} from '@/lib/ppp';
import {AgeSexPyramid} from './pulse-demography';
import {portraitStats} from '@/lib/city-portraits';
import {formatExtendedNumber,findExtendedFact} from '@/lib/extended-data';
import {hhCity} from '@/lib/labor-data';
import hh from '@/data/hh-areas.json';
import extra from '@/data/additional-context.json';
import {PopulationSection} from './pulse-extended';
import {AdditionalSection} from './additional-section';
import {Affordability} from './affordability';
import type {Scenario} from './budget-controls';
import './city-publication.css';

const sections=[
  {id:'overview',name:'Обзор',icon:House},
  {id:'work',name:'Работа',icon:BriefcaseBusiness},
  {id:'housing',name:'Жильё',icon:Building2},
  {id:'budget',name:'Бюджет',icon:Wallet},
] as const;

export type View = typeof sections[number]['id'];
type Navigation = {onNavigate:(view:View)=>void};

export function CityPublicationShell({city,onCityChange,view,onNavigate,children}: Navigation & {
  city: CityKey; view:View; onCityChange:(key:CityKey)=>void; children:ReactNode;
}) {
  return <div className="city-publication" data-art={cities[city].artSet} style={{'--city-y':cities[city].artRow*(cities[city].artSet==='rivers'?100:50)+'%'} as CSSProperties}>
    <a href="#publication-content" className="publication-skip">Перейти к содержанию</a>
    <header className="publication-rail">
      <div className="publication-identity">
        <a className="publication-wordmark" href="#overview" aria-label="Житие — главная"
          onClick={e=>{e.preventDefault();onNavigate('overview');}}>
          <strong>житие<span>.</span></strong>
          <span className="publication-descriptor">Сколько стоит<br/>жить в твоём<br/>городе?</span>
        </a>
      </div>
      <label className="publication-city-select"><span className="visually-hidden">Выбрать город</span>
        <select value={city} onChange={e=>onCityChange(e.target.value as CityKey)}>
          {cityKeys.map(key=><option key={key} value={key}>{cities[key].name}</option>)}
        </select>
      </label>
      <TabsList className="publication-navigation" aria-label="Разделы издания">
        {sections.map(({id,name,icon:Icon})=><TabsTrigger key={id} value={id} className="publication-nav-item">
          <Icon size={20} aria-hidden="true"/><span>{name}</span>
        </TabsTrigger>)}
      </TabsList>
      <div className="publication-rail-tools">
        <div className="publication-city-list" role="group" aria-label="Выбрать город">
          <p>Город</p>
          {cityKeys.map(key=><button key={key} type="button" aria-pressed={key===city}
            onClick={()=>onCityChange(key)}><span/>{cities[key].name}</button>)}
        </div>
        <p className="publication-rail-motto">Город в цифрах.<br/>Жизнь в деталях.</p>
        <p className="publication-rail-note">Сохранённый выпуск<br/>{cities[city].edition}</p>
      </div>
    </header>
    <main className={'publication-main'+(view==='overview'?' publication-main--cover':'')} id="publication-content" tabIndex={-1}>
      <div className="publication-content">{children}</div>
      <footer className="publication-simple-footer">
        <span>Житие · {cities[city].edition} · Данные за разные периоды</span>
        <a href="methodology.html" target="_blank" rel="noreferrer">Источники и методика</a>
        <a href="overview.html">Версия без JavaScript</a>
        <a href="media-credits.html" target="_blank" rel="noreferrer">Иллюстрации и шрифты</a>
      </footer>
    </main>
  </div>;
}

function CityCover({city}: {city: CityKey}) {
  const issue = cities[city];
  return <section className="portrait-cover">
    <div className="portrait-panorama" role="img" aria-label={issue.alt}/>
    <div className="portrait-cover-heading">
      <p className="portrait-edition-line">{issue.edition} <span>Экономика города</span></p>
      <h1 id="portrait-title" aria-label={issue.name} tabIndex={-1}>
        {issue.titleLines.map(line=><span key={line}>{line}</span>)}
      </h1>
    </div>
  </section>;
}

function MainFacts({scenario}: {scenario: Scenario}) {
  const {city,draft} = scenario;
  const rows = portraitStats(city,draft.rooms,draft.bedrooms);
  return <section className="portrait-fact-strip" aria-label="Экономика города за месяц">
    <dl className="portrait-facts">{rows.map(stat=><div className="portrait-fact" key={stat.label}>
      <dt>{stat.label}</dt>
      <dd>
        <strong>{money(stat.value,stat.decimals)}{stat.unit !== '' && <small>{stat.unit === '%' ? '%' : ' ₽'}</small>}{city==='mtl' && stat.unit !== '%' && <small className="ppp-unit"> ППС</small>}</strong>
        <span>{stat.caption}</span>
        <span>{city==='mtl' && stat.source==='ISQ' && 'Регион · '}{stat.period} · <a href={stat.url} target="_blank" rel="noreferrer">{stat.source}</a></span>
        <details>
          <summary aria-label={'О показателе «'+stat.label+'»'}><Info size={15}/></summary>
          <p>{stat.note}</p>
        </details>
      </dd>
    </div>)}</dl>
    <p className="ppp-strip">
      <strong>Рубли по ППС</strong>
      <span>1 CAD ≈ {money(pppRate,2)} ₽ по средним ценам двух стран за {pppYear} год.</span>
      <a href="methodology.html#ppp" target="_blank" rel="noreferrer">Методика <ArrowUpRight aria-hidden="true" size={13}/></a>
      <a href="overview.html" target="_blank" rel="noreferrer">Сравнить зарплаты <ArrowUpRight aria-hidden="true" size={13}/></a>
    </p>
  </section>;
}

function Chapter({city,kind,onNavigate}: Navigation & {city:CityKey;kind:'work'|'housing'}) {
  const work = kind === 'work';
  const canadian = city === 'mtl';
  const market = hhCity(city);
  return <button className="chapter" onClick={()=>onNavigate(kind)}>
    <i aria-hidden="true" className={'sketch '+kind}/>
    <span><small>{work ? '01 / Работа' : '02 / Жильё'}</small>
      <strong>{work?'Зарплаты и конкуренция':canadian?'Аренда жилья':'Аренда и покупка'}</strong>
      <span>{work && market ? formatExtendedNumber(market.overall,1)+' резюме на вакансию · hh.ru · '+hh.period.toLowerCase() :
        work ? (canadian?'Ставки по профессиям и вакансии':'Зарплаты по отраслям и hh.индекс области') : 'Цены и доля вашего дохода'}</span>
    </span>
    <ArrowUpRight aria-hidden="true" size={20}/>
  </button>;
}

export function CityPortraitOverview({scenario,onNavigate}: Navigation & {scenario: Scenario}) {
  const {city} = scenario;
  const pop = city === 'mtl' ? context.population : supplementFor(city)?.population;
  const population = pop ?? findExtendedFact(city,'population');
  return <>
    <CityCover city={city}/>
    <MainFacts scenario={scenario}/>
    <div className="overview-body">
      <Affordability scenario={scenario} onBudget={()=>onNavigate('budget')}/>
      <div className="chapters">
        <Chapter city={city} kind="work" onNavigate={onNavigate}/>
        <Chapter city={city} kind="housing" onNavigate={onNavigate}/>
      </div>
      {population?.value!=null && <details className="fold" key={'population-'+city}>
        <summary><span>Население и демография</span>
          <span>{money(population.value)} человек · {population.period.toLowerCase()}</span><Plus aria-hidden="true"/></summary>
        {pop ? <>
          <div className="panel population-summary">
            <p className="eyebrow">{pop.geo}</p>
            <h2>{pop.change>0?'+':''}{money(pop.change)} чел. за год</h2>
            <p className="section-copy">{pop.previousPeriod} — {money(pop.previous)} жителей. {pop.period} — {money(pop.value)}. {pop.scope}</p>
            <p className="fine"><a href={pop.url} target="_blank" rel="noreferrer">{pop.source}</a>
              {'previousUrl' in pop && pop.previousUrl !== pop.url && <> · <a href={pop.previousUrl} target="_blank" rel="noreferrer">Предыдущий год</a></>}
            </p>
          </div>
          <AgeSexPyramid city={city}/>
        </> : <PopulationSection city={city}/>}
      </details>}
      {Object.prototype.hasOwnProperty.call(extra.cities,city) && <details className="fold" key={'extra-'+city}>
        <summary><span>Ещё о городе</span><span>Транспорт, районы, образование и культура</span><Plus aria-hidden="true"/></summary>
        <AdditionalSection city={city}/>
      </details>}
    </div>
  </>;
}
