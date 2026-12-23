import {ArrowRight} from 'lucide-react';
import {money} from '@/lib/pulse-data';
import {observation} from '@/lib/real-data';
import {cityPhoto} from '@/lib/city-portraits';
import {ObservationCard,RecordMeta} from './pulse-records';
import {IncomeControls, RoomPicker, signedMoney, useScenario, type Scenario} from './budget-controls';

export function HousingSection({scenario,onBudget}:{scenario:Scenario;onBudget:()=>void}) {
  const {city, draft, update} = scenario;
  const {offer, market, result} = useScenario(scenario);
  const photo = cityPhoto(city,'housingPhotos');
  const sqm = observation(city,'sqm'), sale = observation(city,'sale1');
  const apply = () => {
    update({custom:{...draft.custom,rent:undefined}});
    onBudget();
  };
  return <>
    <div className="housing-lead">
      <section className="panel">
        <div className="section-heading">
          <h2>Аренда</h2>
          <RoomPicker value={draft.rooms} onChange={rooms=>update({rooms})}/>
        </div>
        {offer ? <>
          <p className="hero-number">{money(offer.value)}<span>{offer.unit}</span></p>
          <p className="section-copy">{offer.scope}</p>
          <RecordMeta data={offer}/>
          <IncomeControls scenario={scenario}/>
          <div aria-live="polite">
            {market && <>
              <div className="stat-line"><span>Доля дохода на аренду</span><strong>{money(market.share,1)}%</strong></div>
              <div className="stat-line"><span>После аренды</span><strong>{signedMoney(market.afterRent)}</strong></div>
            </>}
          </div>
          {draft.custom.rent !== undefined && <p className="fine">В бюджете есть своя сумма аренды. Кнопка ниже заменит её средней ценой.</p>}
          <button className="editorial-action" onClick={apply}>Взять эту аренду в бюджет <ArrowRight size={17}/></button>
        </> : <p>Для выбранной квартиры пока нет проверенных данных.</p>}
      </section>
      {photo && <figure><img src={photo.src} alt={photo.alt}/><figcaption>
        <a href="media-credits.html" target="_blank" rel="noreferrer">{photo.author} · {photo.capturedAt.slice(0,4)}</a>
      </figcaption></figure>}
    </div>
    {(sqm || sale) && <details className="fold">
      <summary><span>Покупка квартиры</span><span>Вторичный рынок</span><span>+</span></summary>
      <div className="purchase">{sale && <ObservationCard data={sale} label="Однокомнатная квартира"/>}
        {sqm && <ObservationCard data={sqm} label="Средняя цена квадратного метра"/>}</div>
      {result.net ? <>
        {sale && <div className="stat-line"><span>Цена однокомнатной / годовой доход</span><strong>{money(sale.value/(result.net*12),1)} ×</strong></div>}
        {sqm && <div className="stat-line"><span>На сумму годового дохода</span><strong>{money(result.net*12/sqm.value,1)} м²</strong></div>}
      </> : <p>Чтобы сопоставить цены с годовым доходом, укажите заработок выше.</p>}
      <p className="model-note">Годовой доход равен двенадцати месячным доходам на руки. Расходы и ипотека не учтены. Периоды цен могут отличаться.</p>
    </details>}
  </>;
}
