// Assemble the website in dist first. The standalone edition never writes to docs.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {build} from 'vite';
import {referenceFiles} from './build-methodology.mjs';
import {writeMediaCredits} from './build-media-credits.mjs';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const readData = name => JSON.parse(fs.readFileSync(`data/${name}.json`, 'utf8'));
const listFiles = directory => fs.readdirSync(directory, {recursive:true, withFileTypes:true})
  .filter(item => item.isFile())
  .map(item => path.join(item.parentPath, item.name).split(path.sep).join('/'));

// Publish only known files. In particular, never deploy a previous public/local.html.
await build({build:{copyPublicDir:false, assetsInlineLimit:0}});
for (const file of ['favicon.svg', ...referenceFiles]) {
  if (file !== 'media-credits.html') fs.copyFileSync(`public/${file}`, `dist/${file}`);
}
fs.writeFileSync('dist/.nojekyll', '\n');

// Share the exact asset URLs between the cover and the credits for browser caching.
const assets = new Map(listFiles('dist/assets').map(file => [
  digest(fs.readFileSync(file)), path.relative('dist',file).split(path.sep).join('/'),
]));
writeMediaCredits('dist', asset => {
  if (!assets.has(asset.sha256)) {
    // Photos kept exclusively for the credits can be absent from the Vite graph.
    const name = `assets/${asset.sha256.slice(0,16)}${path.extname(asset.localFile)}`;
    fs.writeFileSync(`dist/${name}`,asset.buffer);
    assets.set(asset.sha256,name);
  }
  return './' + assets.get(asset.sha256);
});

// Catch broken relative links before copying a publishable release.
for (const file of fs.readdirSync('dist').filter(name=>name.endsWith('.html'))) {
  const html=fs.readFileSync('dist/'+file,'utf8');
  if (/(data:image\/jpeg|data:font\/ttf)/.test(html)) throw new Error('Inlined media in ' + file);
  for (const [,url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if (/^(https?:|#)/.test(url)) continue;
    if (url.startsWith('/') || !fs.existsSync(path.join('dist',url.split('#')[0]))) {
      throw new Error(`Broken reference in ${file}: ${url}`);
    }
  }
}

fs.mkdirSync('docs',{recursive:true});
// Only assets is generated wholesale. Preserve the separately maintained audit files.
fs.rmSync('docs/assets',{recursive:true,force:true});
if (!referenceFiles.includes('real-wages.json')) fs.rmSync('docs/real-wages.json',{force:true});
fs.cpSync('dist','docs',{recursive:true});

const media = readData('portrait-media');
const context = readData('additional-context');
const verificationDates = {
  housing:readData('verified-observations').checkedAt,
  averageReferences:readData('verified-averages').checkedAt,
  hhAndDemography:readData('demography-age-sex').checkedAt,
  salaryDistribution:readData('verified-city-profile').checkedAt,
  sectorWages:readData('sector-wages').checkedAt,
  portraitMedia:media.retrievedAt,
  additionalContext:context.checkedAt,
  additionalTraffic:context.trafficCheckedAt,
  portraitChapterMedia:media.chapterPhotosCheckedAt,
  portraitHousingMedia:media.housingPhotosCheckedAt,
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
