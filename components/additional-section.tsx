"use client";
import {Bus,ChartNoAxesCombined,GraduationCap,Hospital,MapPin,Shield,Theater} from 'lucide-react';
import {cities,money,type CityKey} from '@/lib/pulse-data';
import context from '@/data/additional-context.json';
import universities from '@/data/additional-universities.json';
import {additionalTrends} from '@/lib/additional-trends';
import './additional-section.css';

const sources=context.sources;
type SourceId=keyof typeof sources;
function Sources({ids}:{ids:readonly string[]}){
  return <ul className="additional-sources">{ids.map(id=>{const s=sources[id as SourceId];return s&&<li key={id}><a href={s.url} target="_blank" rel="noreferrer">{s.name}</a><span>{s.period}</span></li>;})}</ul>;
}

export function AdditionalSources(){
  return <section className="additional-source-intro"><h2>Дополнительные условия жизни</h2><p>Транспорт, районы, образование, культура, безопасность и отдельные изменения. Определения и источники этого раздела сохранены отдельно от основного набора экономических показателей.</p><p><a href="additional-context.html" target="_blank" rel="noreferrer">Источники и ограничения «Дополнительно»</a> · <a href="additional-data.json" download>Данные дополнительного раздела (JSON)</a></p></section>;
}

export function AdditionalSection({city}:{city:CityKey}){
  const d=context.cities[city as keyof typeof context.cities];
  if(!d) return null;
  const trends=additionalTrends(city);
  const rows=universities.universities.filter(row=>row.cityKey===city);
  const rankings=universities.rankings.filter(ranking=>rows.some(row=>row.rankingId===ranking.id));
  return <div className="additional-section">
    <p className="additional-intro">Ещё несколько условий повседневной жизни. Это дополнение к доходам и бюджету: у каждого факта свой период, источник и пределы выводов.</p>
    <div className="additional-grid">
      <article className="additional-card" aria-labelledby="additional-transport"><p className="additional-topic"><Bus size={18}/>Транспорт</p><h2 id="additional-transport">{d.transport.heading}</h2><p>{d.transport.summary}</p>
        <div className="additional-traffic"><span className="additional-status">2ГИС · публикация: {d.transport.congestion.publicationLabel.toLowerCase()}</span><h3>Когда дороги замедляются</h3><p className="additional-traffic-value additional-traffic-time">{d.transport.congestion.peakWindow.from}–{d.transport.congestion.peakWindow.to}</p><p className="additional-period">Вечерний пик в исследовании 2ГИС</p><p className="additional-traffic-note">{d.transport.congestion.limitation}</p><p className="additional-traffic-note"><strong>Средняя загруженность за 2023–2026 не подтверждена.</strong></p></div>
        <details><summary>Что измерено и откуда данные</summary><p>{d.transport.congestion.currentStatus}</p><p>2ГИС сравнивает почасовую скорость со среднесуточной. Это справка о времени замедления, а не балл пробок или оценка длительности поездки. По ней города не ранжируются.</p><p>Для ежедневного пути важны адрес, время до остановки, частота и пересадки. Наличие метро или маршрута не измеряет доступность каждого дома.</p><Sources ids={[...d.transport.sourceIds,d.transport.congestion.sourceId]}/></details>
      </article>
      <article className="additional-card"><p className="additional-topic"><MapPin size={18}/>Условия в районах</p><h2>{d.districts.heading}</h2><p>{d.districts.summary}</p><details><summary>Ограничения и источники</summary><p>{d.districts.limitation}</p><Sources ids={d.districts.sourceIds}/></details></article>
      <article className="additional-card"><p className="additional-topic"><Hospital size={18}/>Медицина</p><h2>{d.medicine.heading}</h2><span className="additional-status">{d.medicine.status}</span><p>{d.medicine.summary}</p><details><summary>Что требуется для оценки</summary><p>{d.medicine.limitation}</p></details></article>
      <article className="additional-card"><p className="additional-topic"><Theater size={18}/>Культура и общение</p><h2>{d.culture.heading}</h2><p>{d.culture.summary}</p><details><summary>Охват и источник</summary><p>{d.culture.limitation}</p><Sources ids={d.culture.sourceIds}/></details></article>
    </div>
    <section className="additional-card additional-wide" aria-labelledby="additional-education"><p className="additional-topic"><GraduationCap size={18}/>Образование</p><div className="additional-section-head"><h2 id="additional-education">Вузы и их позиции</h2><span className="additional-period">{rows.length} вузов · {cities[city].name}</span></div><p>Вузы с подтверждёнными позициями. Места в разных рейтингах напрямую не сравниваются.</p>
      {rankings.map(ranking=><section className="additional-ranking" key={ranking.id} aria-label={`${ranking.name}, ${ranking.edition}`}><h3>{ranking.name} · {ranking.edition}</h3><p className="additional-period">{ranking.scope}</p><div className="additional-universities">{rows.filter(row=>row.rankingId===ranking.id).map(row=><div className="additional-university" key={row.id}><span>{row.name}</span><strong>{row.rankRange?`${row.rankRange[0]}–${row.rankRange[1]}`:`${row.rank}-е`}<small>{row.rankRange?' диапазон мест':' место'}</small></strong></div>)}</div><details><summary>Источник и методика рейтинга</summary><p>{ranking.limitation}</p><p><a href={ranking.sourceURL} target="_blank" rel="noreferrer">Таблица рейтинга</a> · <a href={ranking.methodologyURL} target="_blank" rel="noreferrer">Методика</a></p></details></section>)}
      <p className="additional-caption">Это подборка, не полный реестр вузов. Место учреждения не переносится на каждую программу. Число вузов на душу населения не рассчитано: нужен единый учёт головных организаций, филиалов и территории.</p>
    </section>
    <section className="additional-card additional-wide" aria-labelledby="additional-changes"><p className="additional-topic"><ChartNoAxesCombined size={18}/>Что меняется</p><h2 id="additional-changes">Население, заработок и расходы</h2><p className="additional-trend-summary">{trends.summary}</p><div className="additional-trends">{trends.rows.map(row=><article className="additional-trend" key={row.id}><h3>{row.label}</h3><p className="additional-trend-value">{row.valueText}</p><p className="additional-trend-change">{row.changeText}</p><p className="additional-period">{row.period} · {row.geo}</p><details><summary>Что означает изменение</summary><p>{row.limitation}</p><p><a href={row.url} target="_blank" rel="noreferrer">{row.source}</a></p></details></article>)}</div><p className="additional-caption">Это несколько наблюдаемых изменений, а не общий индекс уровня жизни. Периоды различаются. Номинальная зарплата и предложения вакансий не показывают реальный доход типичного жителя после роста цен.</p></section>
    <section className="additional-card additional-wide additional-safety" aria-labelledby="additional-safety"><p className="additional-topic"><Shield size={18}/>Безопасность</p><div className="additional-section-head"><h2 id="additional-safety">Что известно о преступности</h2><div><p className="additional-crime-value">{d.safety.approximate?'≈ ':''}{money(d.safety.value)}</p><span className="additional-period">зарегистрированных преступлений</span><p>{money(d.safety.change,1)}% к 2024 году</p></div></div><p className="additional-period">{d.safety.period} · {d.safety.geo}</p><div className="additional-crime-grid"><div><h3>Что зарегистрировали</h3>{'severe' in d.safety&&<p>Тяжких и особо тяжких — около {money(d.safety.severe.value)}; {money(d.safety.severe.change,1)}% к 2024 году.</p>}<p>Зарегистрированные случаи не равны всему объёму преступности и не определяют личный риск.</p><Sources ids={[d.safety.sourceId]}/></div><div><h3>За что осуждали</h3><span className="additional-status">Нет утверждённой городской разбивки</span><p>{d.safety.convictionsStatus}</p></div></div><details><summary>Как будет устроена судебная разбивка</summary><p>Нужны число и доля осуждённых по подтверждённым статьям или группам, общий период и охват судов. Для структуры по основной квалификации используется форма 10.3. Основные и дополнительные составы формы 10-а не складываются в распределение до 100%.</p><p>Группу наркотических преступлений нельзя автоматически назвать одной статьёй 228. Год вступления актов в силу не равен году регистрации преступлений. Осуждённые судами города не обязательно его жители.</p><Sources ids={['convictionMethod']}/></details><p className="additional-caption">Полная сопоставимая районная таблица не подтверждена. По сообщениям об отдельных происшествиях список «опасных районов» не составляется.</p></section>
    <AdditionalSources/>
  </div>;
}
