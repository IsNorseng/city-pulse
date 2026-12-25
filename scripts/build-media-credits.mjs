import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

const {fonts} = JSON.parse(fs.readFileSync('data/portrait-media.json','utf8'));

export function writeMediaCredits(directory) {
  const cards = fonts.map(font => {
    const bytes = fs.readFileSync(font.localFile);
    if(bytes.length!==font.bytes || createHash('sha256').update(bytes).digest('hex')!==font.sha256)
      throw Error('Проверьте файл шрифта '+font.localFile);
    const file='fonts-'+font.family.toLowerCase()+'-license.txt';
    fs.copyFileSync(font.licenseFile,path.join(directory,file));
    return `<section><h2>${font.family}</h2>
      <a href="${font.sourceURL}">Страница шрифта</a> · <a href="${file}" download>Лицензия ${font.licenseName}</a>
      <p>WOFF2 · ${bytes.length.toLocaleString('ru-RU')} байт</p>
      <small>SHA-256 · ${font.sha256}</small></section>`;
  });
  const html=`<!DOCTYPE html><html lang="ru"><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Иллюстрации и шрифты — Житие</title>
  <style>body{background:#fcf8f2;color:#4a4b52;font:16px/1.6 system-ui,sans-serif;max-width:44em;padding:4vw;margin:auto}h1,h2{font:normal 2em Georgia,serif}a{color:#795368}section{border-top:1px solid #ddd0cf;margin:2em auto}small{overflow-wrap:anywhere}</style>
  <body><main><a href="index.html">← Вернуться к «Житию»</a>
  <h1>Иллюстрации и шрифты</h1>
  <p>Акварельные панорамы пяти городов и зарисовки для «Жития» созданы с помощью генеративной модели OpenAI. Это художественные образы.</p>
  <p>В заголовках используется Prata, в основном тексте — Manrope. Оба шрифта хранятся на сайте.</p>
  ${cards.join('')}
  </main></body></html>`;
  fs.writeFileSync(path.join(directory,'media-credits.html'),html);
}
