import {useEffect, useState} from 'preact/hooks';
import {cities,cityKeys,forCities,isCity,type CityKey} from '@/lib/pulse-data';
import {amountKeys,calculateBudget,emptyDraft,maxAmount,validAmount,type BudgetDraft} from '@/lib/budget';
import {About, Cover, Living, Money, Navigation, Work,initialFilter,tabs,type View} from '@/components/reader';
export default function Home() {
  const [city,setCity] = useState<CityKey>(()=>{
    const key = new URLSearchParams(location.search).get('city');
    return isCity(key) ? key : cityKeys[0];
  });
  useEffect(()=>{
    if (!/^https?:$/.test(location.protocol)) return;
    const url = new URL(location.href);
    if (city === cityKeys[0]) url.searchParams.delete('city');
    else url.searchParams.set('city',city);
    if (url.href !== location.href) history.replaceState(history.state,'',url);
  },[city]);
  const [view,setView] = useState<View>('work');
  const [filters,setFilters]=useState(()=>forCities(initialFilter));
  const [drafts,setDrafts] = useState(()=>forCities(emptyDraft));
  const update = (patch: Partial<BudgetDraft>) => setDrafts(prev=>({...prev,[city]:{...prev[city],...patch}}));
  const go = (next: View, focus = true) => {
    setView(next);
    window.scrollTo({top:0, behavior:'instant'});
    if (focus) requestAnimationFrame(()=>document.querySelector<HTMLElement>('[role=tabpanel]:not([hidden])')?.focus({preventScroll:true}));
  };
  const scenario = {city, draft:drafts[city], update};
  const useSalary = (value: number, label: string) => {
    update({custom:{...drafts[city].custom,income:value},basis:'gross',salarySource:label});
    go('budget');
  };

  useEffect(()=>{
    type MC={registerTool:(tool:unknown,options:{signal:AbortSignal})=>unknown};
    const mc=(document as Document&{modelContext?:MC}).modelContext;
    if(!mc)return;
    const life=new AbortController();
    const tool={
      name:'configure_city_budget', title:'Рассчитать личный бюджет',
      description:'Рассчитать месячный бюджет в рублях. Для Монреаля суммы в рублях по ППС, доход только на руки (net). Ничего не сохраняет вне страницы.',
      inputSchema:{type:'object',properties:{
        city:{type:'string',enum:cityKeys},basis:{type:'string',enum:['gross','net']},
        ...Object.fromEntries(amountKeys.map(key=>[key,{type:'number',maximum:maxAmount,...(key==='income'?{exclusiveMinimum:0}:{minimum:0})}])),
      },required:['city','basis',...amountKeys],additionalProperties:false},
      annotations:{readOnlyHint:false},
      execute:(input:unknown)=>{
        const values=input as Record<string,unknown>;
        if(!values || !isCity(values.city) || (values.basis!=='gross' && values.basis!=='net') ||
          !amountKeys.every(key=>validAmount(values[key],key==='income')) ||
          Object.keys(values).some(key=>!['city','basis',...amountKeys].includes(key))) throw new Error('Некорректный сценарий');
        const key = values.city;
        if(cities[key].country !== 'RU' && values.basis === 'gross') throw new Error('Для Монреаля укажите доход на руки в рублях по ППС');
        const draft:BudgetDraft={...emptyDraft(),custom:Object.fromEntries(amountKeys.map(k=>[k,values[k] as number])),basis:values.basis};
        const {net,costs,left}=calculateBudget(draft);
        setCity(key);setDrafts(prev=>({...prev,[key]:draft}));setView('budget');
        return {city:key,net_income:net,expenses:costs,remainder:left,status:'user_scenario',quality:'D'};
      },
    };
    try{Promise.resolve(mc.registerTool(tool,{signal:life.signal})).catch(()=>{});}catch{}
    return()=>life.abort();
  },[]);

  return <div className="reader" data-city={city}>
    <Navigation city={city} view={view} onTab={v=>go(v,false)} choose={key=>{setCity(key);window.scrollTo(0,0)}}/>
    <main>
      <Cover city={city} view={view}/>
      <div className="pages" key={city}>
        {(Object.keys(tabs) as View[]).map(key=>
          <div key={key} role="tabpanel" id={'panel-'+key} aria-labelledby={'tab-'+key} hidden={key!==view} tabIndex={0}>
            {key===view && (view==='work'
              ? <Work city={city} filter={filters[city]} change={f=>setFilters(all=>({...all,[city]:f}))} transfer={useSalary} go={go}/>
              : view==='budget'? <Money scenario={scenario}/>
              : view==='living'? <Living scenario={scenario} go={go}/>
              : <About city={city}/>)}
          </div>)}
      </div>
    </main>
  </div>;
}
