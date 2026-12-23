import fs from 'node:fs';
import path from 'node:path';
import {build} from 'vite';
import react from '@vitejs/plugin-react';
import {writeLocalGuide} from './scripts/build-local-guide.mjs';
import {referenceFiles, observationCount} from './scripts/build-methodology.mjs';

const root=process.cwd();
const out=path.resolve(process.env.PULSE_OUTPUT_DIR || 'local-output');
const local=path.join(root,'.build/offline');
fs.mkdirSync(out,{recursive:true});
for (const name of referenceFiles) {
  const source=path.join(root,'public',name);
  const target=path.join(out,name);
  if (name.endsWith('.html')) {
    const html=fs.readFileSync(source,'utf8').replaceAll('href="index.html"','href="Житие.html"');
    fs.writeFileSync(target,html);
  } else fs.copyFileSync(source,target);
}

await build({
  configFile:false, publicDir:false, root, plugins:[react()],
  resolve:{alias:{'@':root}},
  define:{'process.env.NODE_ENV':'"production"'},
  build:{
    target:'es2020', outDir:local, emptyOutDir:true,
    lib:{entry:path.join(root,'local-entry.tsx'),name:'Zhitie',formats:['iife'],fileName:'zhitie'},
    cssCodeSplit:false, minify:true,
  },
});
const files=fs.readdirSync(local,{recursive:true});
const bundle=extension=>files.filter(f=>f.endsWith(extension))
  .map(f=>fs.readFileSync(path.join(local,f),'utf8')).join('\n');
const css=bundle('.css'), js=bundle('.js');
if (!css || !js) throw new Error('Bundle incomplete');
const favicon=encodeURIComponent(fs.readFileSync('public/favicon.svg','utf8'));
const html=`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Житие — документальные портреты городов</title><link rel="icon" href="data:image/svg+xml,${favicon}"><style>${css}</style></head><body><div id="app"></div><script>${js.replaceAll('</script','<\\/script')}</script></body></html>\n`;
fs.writeFileSync(path.join(out,'Житие.html'),html);
writeLocalGuide(out,observationCount,referenceFiles.includes('real-wages.json'));
console.log(JSON.stringify({html:path.join(out,'Житие.html'),bytes:Buffer.byteLength(html)}));
