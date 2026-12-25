// Assemble the website in dist first. The standalone edition never writes to docs.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {build} from 'vite';
import {referenceFiles} from './build-methodology.mjs';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const readData = name => JSON.parse(fs.readFileSync(`data/${name}.json`, 'utf8'));
const listFiles = directory => fs.readdirSync(directory, {recursive:true, withFileTypes:true})
  .filter(item => item.isFile())
  .map(item => path.join(item.parentPath, item.name).split(path.sep).join('/'));

// Publish only known files. In particular, never deploy a previous public/local.html.
await build({build:{copyPublicDir:false, assetsInlineLimit:0}});
for (const file of ['favicon.svg', ...referenceFiles]) {
  fs.copyFileSync(`public/${file}`, `dist/${file}`);
}
fs.writeFileSync('dist/.nojekyll', '\n');

// Catch broken relative links before copying a publishable release.
for (const file of fs.readdirSync('dist').filter(name=>name.endsWith('.html'))) {
  const html=fs.readFileSync('dist/'+file,'utf8');
  if (/data:(image|font)\//.test(html)) throw new Error('Inlined media in ' + file);
  for (const [,url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if (/^(https?:|#)/.test(url)) continue;
    if (url.startsWith('/') || !fs.existsSync(path.join('dist',url.split('#')[0]))) {
      throw new Error(`Broken reference in ${file}: ${url}`);
    }
  }
}

// Track the bytes of a fresh page, without archive downloads or HTTP compression.
const assets=listFiles('dist/assets');
const size=file=>fs.statSync(file).size;
const common=size('dist/index.html')+assets.filter(f=>/\.(css|js|woff2)$/.test(f)).reduce((n,f)=>n+size(f),0);
for (const city of Object.keys(readData('cities'))) {
  const find=key=>assets.find(f=>path.basename(f).startsWith(key+'-') && f.endsWith('.webp') &&
    !path.basename(f).startsWith(key+'-cup-'));
  const scene=find(city), cup=find(city+'-cup');
  if(!scene || !cup) throw Error('Missing city illustration for '+city);
  const bytes=common+size(scene);
  console.log(city+' · '+bytes+' bytes for first view');
  if(bytes>350000)console.warn('Check the size of the main page assets.');
}

fs.mkdirSync('docs',{recursive:true});
// Only assets is generated wholesale. Preserve the separately maintained audit files.
fs.rmSync('docs/assets',{recursive:true,force:true});
if (!referenceFiles.includes('real-wages.json')) fs.rmSync('docs/real-wages.json',{force:true});
fs.cpSync('dist','docs',{recursive:true});

const context = readData('additional-context');
const verificationDates = {
  housing:readData('verified-observations').checkedAt,
  averageReferences:readData('verified-averages').checkedAt,
  hhAndDemography:readData('demography-age-sex').checkedAt,
  salaryDistribution:readData('verified-city-profile').checkedAt,
  sectorWages:readData('sector-wages').checkedAt,
  additionalContext:context.checkedAt,
  additionalTraffic:context.trafficCheckedAt,
  hhAreas:readData('hh-areas').checkedAt,
  citySupplements:Object.values(readData('city-supplements')).flatMap(s=>[s.salary.dateChecked,s.population.dateChecked,s.pyramid?.dateChecked,s.regionalHH?.checkedAt]).filter(Boolean).sort().at(-1),
  mskSectors:readData('msk-sector-wages').checkedAt,
  kgdSectors:readData('kgd-sector-wages').checkedAt,
  ppp:readData('ppp').checkedAt,
  montrealContext:readData('mtl-context').checkedAt,
  montrealPay:readData('mtl-pay').checkedAt,
};
if (referenceFiles.includes('real-wages.json')) {
  verificationDates.realWages=readData('real-wages').map(row=>row.checkedAt).sort().at(-1);
}
// Use the release's verification date rather than the wall clock for reproducible rebuilds.
const checkedAt = Object.values(verificationDates).sort().at(-1);
const files = [
  ...listFiles('data'), ...listFiles('assets'),
  ...listFiles('dist').map(file=>'docs/'+file.slice('dist/'.length)),
  'docs/data-audit.md', 'docs/excluded-sources.json',
].sort().map(file => ({path:file,sha256:digest(fs.readFileSync(file))}));
const snapshot = {
  generatedAt:checkedAt, checkedAt, algorithm:'SHA-256',
  purpose:'Идентификация файлов фиксированного среза. Контрольная сумма не подтверждает достоверность первоисточника.',
  files, verificationDates,
  contentRepresentation:'Exact release bytes. Dates refer to the data release, not to a local rebuild.',
};
fs.writeFileSync('docs/snapshot-sha256.json', JSON.stringify(snapshot,null,2)+'\n');
console.log(`Pages ready in docs/. ${files.length} snapshot checksums.`);
