import type {ReactNode} from 'react';
import {ArrowUpRight, BriefcaseBusiness, Building2, House, Info, Plus, Wallet} from 'lucide-react';
import {TabsList,TabsTrigger} from '@/components/ui/tabs';
import {cities,cityKeys,money,type CityKey} from '@/lib/pulse-data';
import {cityPhoto,portraitStats} from '@/lib/city-portraits';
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
  return <div className="city-publication">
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
        <a href="media-credits.html" target="_blank" rel="noreferrer">Фотографии и лицензии</a>
      </footer>
    </main>
  </div>;
}

function CityCover({city}: {city: CityKey}) {
  const issue = cities[city];
  const photo = cityPhoto(city);
  return <section className="portrait-cover">
    {photo && <figure className="portrait-panorama">
      <img src={photo.src} alt={photo.alt} style={{objectPosition:issue.photoPosition}} fetchPriority="high"/>
      <figcaption><a href="media-credits.html" target="_blank" rel="noreferrer">{photo.author} · {photo.capturedAt.slice(0,4)}</a></figcaption>
    </figure>}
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
  const rows = portraitStats(city,draft.rooms);
  return <section className="portrait-fact-strip" aria-label="Экономика города за месяц">
    <dl className="portrait-facts">{rows.map(stat=><div className="portrait-fact" key={stat.label}>
      <dt>{stat.label}</dt>
      <dd>
        <strong>{money(stat.value,stat.decimals)}{stat.unit !== '' && <small> ₽</small>}</strong>
        <span>{stat.caption}</span>
        <span>{stat.period} · <a href={stat.url} target="_blank" rel="noreferrer">{stat.source}</a></span>
        <details>
          <summary aria-label={'О показателе «'+stat.label+'»'}><Info size={15}/></summary>
          <p>{stat.note}</p>
        </details>
      </dd>
    </div>)}</dl>
  </section>;
}

function Chapter({city,kind,onNavigate}: Navigation & {city:CityKey;kind:'work'|'housing'}) {
  const work = kind === 'work';
  const picture = cityPhoto(city,work?'chapterPhotos':'housingPhotos');
  const market = hhCity(city);
  return <button className="chapter" onClick={()=>onNavigate(kind)}>
    {picture && <img src={picture.src} loading="lazy" alt=""/>}
    <span><small>{work ? '01 / Работа' : '02 / Жильё'}</small>
      <strong>{work?'Зарплаты и конкуренция':'Аренда и покупка'}</strong>
      <span>{work && market ? formatExtendedNumber(market.overall,1)+' резюме на вакансию · hh.ru · '+hh.period.toLowerCase() :
        work ? 'Предложения и начисления' : 'Цены и доля вашего дохода'}</span>
    </span>
    <ArrowUpRight aria-hidden="true" size={20}/>
  </button>;
}

export function CityPortraitOverview({scenario,onNavigate}: Navigation & {scenario: Scenario}) {
  const {city} = scenario;
  const population = findExtendedFact(city,'population');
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
        <PopulationSection city={city}/>
      </details>}
      {Object.hasOwn(extra.cities,city) && <details className="fold" key={'extra-'+city}>
        <summary><span>Ещё о городе</span><span>Транспорт, районы, образование и культура</span><Plus aria-hidden="true"/></summary>
        <AdditionalSection city={city}/>
      </details>}
    </div>
  </>;
}
