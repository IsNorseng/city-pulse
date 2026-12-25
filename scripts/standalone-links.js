// This script is embedded by build-single. All imported documents are trusted,
// locally generated HTML. Make downloads in the window that uses them because
// file:// and a separately opened Blob document have different opaque origins.
(() => {
  const files=/* FILES */{};
  const types={html:'text/html',json:'application/json',csv:'text/csv',txt:'text/plain'};
  function populate(assets) {
    const urls=new Map();
    function connect(){
      for(const a of document.links){
        const [key,anchor]=a.getAttribute('href').split('#');
        if(!Object.prototype.hasOwnProperty.call(assets,key))continue;
        const [type,body]=assets[key];
        if(!urls.has(key)){
          const bytes=Uint8Array.from(atob(body),c=>c.charCodeAt(0));
          urls.set(key,URL.createObjectURL(new Blob([bytes],{type:type+';charset=utf-8'})));
        }
        a.href=urls.get(key)+(anchor?'#'+anchor:'');
        if(type!=='text/html'){a.download=key;a.removeAttribute('target')}
      }
    }
    const root=document.getElementById('app');
    if(root)new MutationObserver(connect).observe(root,{childList:true,subtree:true});
    connect();
  }
  const cache=Object.create(null);
  function pack(name){
    if(cache[name])return cache[name];
    const type=types[name.split('.').pop()];
    let body=files[name];
    if(type==='text/html'){
      const text=new TextDecoder().decode(Uint8Array.from(atob(body),c=>c.charCodeAt(0)));
      const deps=Object.create(null);
      for(const [,key] of text.matchAll(/href="([^"#]+)(?:#[^"]*)?"/g)){
        if(Object.prototype.hasOwnProperty.call(files,key)&&key!==name)deps[key]=pack(key);
      }
      const hydrate='<script>('+populate.toString()+')('+JSON.stringify(deps)+')<\/script>';
      const page=text.replaceAll('href="Житие.html"','href="#" onclick="window.close();return false;"')
        .replace('</body>',()=>hydrate+'</body>');
      const bytes=new TextEncoder().encode(page);
      let binary='';
      for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));
      body=btoa(binary);
    }
    return cache[name]=[type,body];
  }
  const main=Object.fromEntries(['methodology.html','additional-context.html','media-credits.html','verified-data.csv'].map(k=>[k,pack(k)]));
  populate(main);
})();
