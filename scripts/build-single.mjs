// Called after build:local. Attach evidence, the methodology and its downloads
// to the reader. Only external source publications require a connection.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {referenceFiles} from './build-methodology.mjs';
const input=process.env.PULSE_OUTPUT_DIR || 'local-output';
const out=process.argv[2] || join(input,'Zhitie-005.html');
const read=name=>readFileSync(name,'utf8');
const files={};
const prefix='https://github.com/IsNorseng/city-pulse/blob/main/';
const evidence=['mtl-extract','hh-cities-snapshot','city-profile-audit','market-extract','cian-direct-audit','city-supplements','msk-sector-wages-source','kgd-sector-wages-source','sector-wages-source','official-average-audit','ndfl-rules'];
const records = evidence.map(k=>[k,'evidence-'+k+'.json']);
for(const [k,file] of records)files[file]=read('data/evidence/'+k+'.json');
for(const name of referenceFiles){
  if(name==='overview.html')continue;
  let data=read(join(input,name));
  if(name==='additional-context.html'){
    // Prevent a cycle between Blob URLs. The catalogue already links here.
    data=data.replace(' · <a href="methodology.html">Методика основного набора</a>','');
    if(data.includes('href="methodology.html"'))throw Error('Unexpected link to the main catalogue');
  }
  if(name==='methodology.html'){
    for(const [k,file] of records)data=data.replaceAll(prefix+'data/evidence/'+k+'.json',file);
    const extra=[['cian-direct-audit','Циан · исходные строки и пересчёт цен'],['city-supplements','Москва и Калининград · население и занятость'],['msk-sector-wages-source','Москва · отраслевые зарплаты'],['kgd-sector-wages-source','Калининград · отраслевые зарплаты'],['sector-wages-source','Петербург · отраслевые зарплаты'],['official-average-audit','Региональные источники · средние значения'],['ndfl-rules','Ставки НДФЛ и пороги дохода']];
    data=data.replace(/<li><a href="https:\/\/github\.com\/IsNorseng\/city-pulse\/blob\/main\/docs\/data-audit\.md".*?<\/li>/,
      extra.map(([k,title])=>'<li><a href="evidence-'+k+'.json" download>'+title+' (JSON)</a></li>').join(''));
    data=data.replace(prefix+'docs/snapshot-sha256.json','checksums.json').replace('Контрольные суммы сохранённых файлов','Контрольные суммы вложенных таблиц и выписок');
    data=data.replace('Проект и исходный код ↗','Репозиторий проекта · версия на GitHub может отличаться ↗');
    if(data.includes(prefix))throw Error('Dependency on a remote data file');
  }
  files[name]=data;
}
files['checksums.json']=JSON.stringify(Object.fromEntries(Object.entries(files)
  .filter(([file])=>!file.endsWith('.html'))
  .map(([file,body])=>[file,createHash('sha256').update(body).digest('hex')])),null,2);
for(const [file,content] of Object.entries(files))if(file.endsWith('.html')){
  for(const [,target] of content.matchAll(/href="([^"#]+)(?:#[^"]*)?"/g)){
    if(!/^(https?:|data:|Житие.html)/.test(target)&&!(target in files))throw Error(file+' → '+target);
  }
}
const assets=Object.fromEntries(Object.entries(files).map(([name,content])=>[name,Buffer.from(content).toString('base64')]));
const inline=read('scripts/standalone-links.js').replace('/* FILES */{}',()=>JSON.stringify(assets));
const entry=read(join(input,'Житие.html'));
if(!entry.endsWith('</body></html>')&&!entry.trimEnd().endsWith('</body></html>'))throw Error('Unexpected reader layout');
writeFileSync(out,entry.replace('</body></html>',()=>'<script>'+inline+'</script></body></html>'));
console.log(out, Object.keys(assets).length, 'embedded files');
