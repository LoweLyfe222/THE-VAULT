// THE VAULT — read-only Fourthwall variant preview (staging only).
// No checkout, pricing, or catalog mutations. Never invent unavailable colors.
(() => {
  'use strict';
  const ID = 'c8f9f9eb-1a23-434e-8ef7-234da65aa7be';
  const CATEGORY = 'SURVYVAL Clothing Brand & Apparel';
  const KEY = 'vault-teetee-survyval';
  const API = '/.netlify/functions/fourthwall?fwpath=%2Fcollections%2Fall%2Fproducts&currency=USD';
  const STORE = 'https://the-vault-bit-shop.fourthwall.com';
  const pick = (...v) => v.find(x => typeof x === 'string' && x.startsWith('https://')) || '';
  const photo = p => {
    for (const x of [p?.images?.[0],p?.image,p?.imageUrl,p?.thumbnailUrl,p?.variants?.[0]?.images?.[0]]) {
      const url = typeof x === 'string' ? x : x?.url || x?.src || x?.imageUrl;
      if (pick(url)) return url;
    }
    return '';
  };
  const variants = p => Array.isArray(p?.variants) ? p.variants : [];
  const options = v => {
    const o = v?.options || v?.attributes || {};
    if (Array.isArray(o)) return Object.fromEntries(o.map(x => [String(x.name || x.key || '').toLowerCase(),String(x.value || '')]));
    return Object.fromEntries(Object.entries(o).map(([k,val])=>[k.toLowerCase(),String(val)]));
  };
  const colors = p => [...new Set(variants(p).map(v => options(v).color || options(v).colour || v.color || v.colorName).filter(Boolean))];
  const sizes = p => [...new Set(variants(p).map(v => options(v).size || v.size).filter(Boolean))];
  const el = (tag,text) => { const n=document.createElement(tag); if(text)n.textContent=text; return n; };
  function mount(p) {
    const grid=document.querySelector('#productGrid');
    if(!grid || document.getElementById(KEY)) return;
    const slug=String(p.slug || p.handle || '');
    if(!/^[a-z0-9-]+$/.test(slug)) return; // Never guess a purchase URL.
    const title=String(p.name || p.title || 'SURVYVAL — TeeTee').trim();
    const card=el('article'); card.id=KEY; card.dataset.collection=CATEGORY; card.dataset.brand='SURVYVAL';card.dataset.category='shirts';
    card.style.cssText='background:#151515;color:#fff;border:1px solid #b59a45;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:10px;max-width:360px';
    const image=el('img'); image.alt=title;image.loading='lazy';image.style.cssText='width:100%;aspect-ratio:1;object-fit:contain;background:#262626;border-radius:8px';if(photo(p))image.src=photo(p);
    const name=el('strong',title), info=el('span','View shirt, colors & sizes'), button=el('button','View options');
    button.type='button';button.style.cssText='background:#d4af37;color:#111;border:0;padding:12px;border-radius:6px;font-weight:700';
    card.append(image,name,info,button);grid.append(card);
    button.addEventListener('click',()=>{
      if(document.getElementById(KEY+'-modal'))return;
      const overlay=el('div');overlay.id=KEY+'-modal';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label',title);
      overlay.style.cssText='position:fixed;inset:0;z-index:2147483646;background:#000e;display:flex;justify-content:center;align-items:center;padding:14px';
      const panel=el('section');panel.style.cssText='background:#171717;color:#fff;border:1px solid #b59a45;border-radius:12px;padding:20px;max-height:90vh;overflow:auto;width:min(100%,500px);font-family:system-ui';
      const close=el('button','Close ×');close.onclick=()=>overlay.remove();close.style.cssText='float:right;padding:8px';
      const heading=el('h2',title);const preview=el('img');preview.alt=title;preview.style.cssText='display:block;width:100%;max-height:320px;object-fit:contain';if(photo(p))preview.src=photo(p);
      panel.append(close,heading,preview);
      const c=colors(p),s=sizes(p);let selectedColor='',selectedSize='';
      const checkout=el('a','Continue to Fourthwall checkout');checkout.href=STORE+'/products/'+slug;checkout.target='_blank';checkout.rel='noopener noreferrer';
      checkout.style.cssText='display:block;text-align:center;background:#d4af37;color:#111;padding:14px;margin-top:14px;border-radius:6px;text-decoration:none;font-weight:700';
      function group(label,values,onSelect){
        if(!values.length)return;
        const caption=el('p',label);const wrap=el('div');wrap.style.cssText='display:flex;flex-wrap:wrap;gap:8px';
        for(const value of values){const b=el('button',value);b.type='button';b.style.cssText='background:#272727;color:white;border:1px solid #aaa;padding:9px;border-radius:6px';b.onclick=()=>{for(const x of wrap.children)x.style.borderColor='#aaa';b.style.borderColor='#d4af37';onSelect(value);refresh();};wrap.append(b);}
        panel.append(caption,wrap);
      }
      function refresh(){
        const match=variants(p).find(v=>{const o=options(v);return (!c.length || (o.color||o.colour||v.color||v.colorName)===selectedColor)&&(!s.length||(o.size||v.size)===selectedSize);});
        const u=photo(match);if(u)preview.src=u;
        const ready=!!match;
        if(!u)preview.removeAttribute('src');
        checkout.setAttribute('aria-disabled',String(!ready));
        checkout.onclick=e=>{if(!ready)e.preventDefault();};
        checkout.style.opacity=ready?'1':'.5';checkout.style.pointerEvents=ready?'auto':'none';
      }
      if(c.length===1)selectedColor=c[0];
      if(c.length>1)group('Choose color',c,v=>{selectedColor=v;selectedSize='';updateSizes();});
      const sizePanel=el('div');panel.append(sizePanel);
      function updateSizes(){sizePanel.replaceChildren();const available=[...new Set(variants(p).filter(v=>!c.length||(options(v).color||options(v).colour||v.color||v.colorName)===selectedColor).map(v=>options(v).size||v.size).filter(Boolean))];for(const size of available){const b=el('button',size);b.type='button';b.onclick=()=>{selectedSize=size;for(const x of sizePanel.querySelectorAll('button'))x.setAttribute('aria-pressed',String(x===b));refresh();};sizePanel.append(b);}}
      updateSizes();
      const note=el('p','Fourthwall must confirm your selected color and size at checkout. This preview does not submit a variant to the cart.');
      note.style.cssText='font-size:12px;color:#bbb;line-height:1.5';panel.append(checkout,note);overlay.append(panel);overlay.onclick=e=>{if(e.target===overlay)overlay.remove();};document.body.append(overlay);refresh();close.focus();
    });
  }
  async function start(){
    try{
      const response=await fetch(API,{cache:'no-store'});if(!response.ok)return;
      const data=await response.json();
      const roots=[data?.products,data?.results,data?.items,data?.data?.products,data?.data?.items,data?.data,data];
      const list=roots.find(Array.isArray)||roots.map(x=>x?.items||x?.results).find(Array.isArray)||[];
      const p=list.find(x=>String(x.id||x.productId||x.uuid||'')===ID);
      if(!p)return;
      mount(p);
      const grid=document.querySelector('#productGrid');
      if(grid)new MutationObserver(()=>{if(!document.getElementById(KEY))mount(p);}).observe(grid,{childList:true});
      else {const observer=new MutationObserver(()=>{const g=document.querySelector('#productGrid');if(g){observer.disconnect();mount(p);new MutationObserver(()=>{if(!document.getElementById(KEY))mount(p);}).observe(g,{childList:true});}});observer.observe(document.body,{childList:true,subtree:true});}
    }catch(e){/* Fail closed; no guessed listings or variants. */}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();

// Rebuild preview after storefront environment configuration.
