// THE VAULT — catalog-wide Fourthwall color swatches, staging only.
// Read-only: no prices, checkout links, or existing product click behavior are changed.
(()=>{'use strict';
 const API='/.netlify/functions/fourthwall?fwpath=%2Fcollections%2Fall%2Fproducts&currency=USD';
 const normalize=s=>String(s||'').normalize('NFKC').replace(/\s+/g,' ').trim().toLowerCase();
 const urlOf=x=>{const u=typeof x==='string'?x:x?.url||x?.src||x?.imageUrl;return typeof u==='string'&&/^https:\/\//.test(u)?u:'';};
 const imgOf=p=>[p?.images?.[0],p?.image,p?.imageUrl,p?.thumbnailUrl,p?.variants?.[0]?.images?.[0]].map(urlOf).find(Boolean)||'';
 const attrs=v=>{const a=v?.options||v?.attributes||{};if(Array.isArray(a))return Object.fromEntries(a.map(x=>[normalize(x.name||x.key),String(x.value||'')]));return Object.fromEntries(Object.entries(a).map(([k,val])=>[normalize(k),typeof val==='string'?val:String(val?.value||val?.name||'')]));};
 const colorOf=v=>{const a=attrs(v);return String(a.color||a.colour||v?.colorName||v?.color||'').trim();};
 const nameOf=p=>String(p?.name||p?.title||'').trim();
 const variants=p=>Array.isArray(p?.variants)?p.variants:[];
 const isApparel=p=>/shirt|tee|hoodie|sweatshirt|long sleeve|crewneck|tank|top/i.test([nameOf(p),p?.category?.name,p?.type].filter(Boolean).join(' '));
 const catalog=new Map();window.vaultSelectedColors=new Map();
 function mount(){
  const grid=document.querySelector('#productGrid');if(!grid)return;
  const cards=[...grid.querySelectorAll('article')];
   // Prefer the existing priced catalog card over supplemental preview cards for the same verified product.
   for(const p of catalog.values()){
    const n=normalize(nameOf(p));
    const duplicates=cards.filter(card=>[...card.querySelectorAll('strong,h2,h3')].some(x=>normalize(x.textContent)===n));
    const original=duplicates.find(card=>/view details/i.test(card.textContent)&&/from\s*\$/i.test(card.textContent));
    if(original)for(const card of duplicates){if(card!==original&&/see price at checkout|view shirt, colors & sizes/i.test(card.textContent)){card.hidden=true;card.style.setProperty('display','none','important');}}
   }
  for(const card of cards){
   if(card.hidden||card.dataset.vaultLiveSwatches==='1')continue;
   const labels=[...card.querySelectorAll('strong,h2,h3')].map(x=>normalize(x.textContent)).filter(Boolean);
   const matches=[...catalog.values()].filter(p=>labels.includes(normalize(nameOf(p))));
   if(matches.length!==1)continue; // Refuse ambiguous name matches.
   const p=matches[0],vs=variants(p),names=[...new Set(vs.map(colorOf).filter(Boolean))];
   if(names.length<2)continue;
   if(names.some(name=>!vs.some(v=>colorOf(v)===name&&imgOf(v))))continue;
   const img=card.querySelector('img');if(!img)continue;
   card.dataset.vaultLiveSwatches='1';
   const wrapper=document.createElement('div');wrapper.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px';
   const caption=document.createElement('span');caption.textContent='Available colors:';caption.style.cssText='font-size:12px;color:#ddd;width:100%';wrapper.append(caption);
   const original=img.src;
   for(const name of names){
    const b=document.createElement('button');b.type='button';b.textContent=name;b.setAttribute('aria-label','Preview '+name);
    b.style.cssText='font:12px system-ui;color:#fff;background:#252525;border:1px solid #888;border-radius:20px;padding:7px 10px;cursor:pointer';
    b.addEventListener('click',e=>{
      e.preventDefault();e.stopPropagation();
      for(const x of wrapper.querySelectorAll('button')){x.style.borderColor='#888';x.setAttribute('aria-pressed','false');}
      b.style.borderColor='#d4af37';b.setAttribute('aria-pressed','true');
      window.vaultSelectedColors.set(nameOf(p),name);
      const v=vs.find(x=>colorOf(x)===name&&imgOf(x));
      const variantImg=imgOf(v);
      if(variantImg)img.src=variantImg;
      caption.textContent='Preview color: '+name+' — confirm selection at checkout';
    });
    wrapper.append(b);
   }
   card.append(wrapper);
  }
 }
 async function start(){
  try{
   const response=await fetch(API,{cache:'no-store'});if(!response.ok)return;
   const data=await response.json();
   const roots=[data?.products,data?.results,data?.items,data?.data?.products,data?.data?.items,data?.data,data];
   const list=roots.find(Array.isArray)||roots.map(x=>x?.items||x?.results).find(Array.isArray)||[];
   for(const p of list){const n=normalize(nameOf(p));if(n)catalog.set(String(p.id||p.productId||p.uuid||n),p);}
   mount();
   const grid=document.querySelector('#productGrid');if(grid)new MutationObserver(mount).observe(grid,{childList:true});
  }catch(_){/* Leave existing storefront unchanged when API is unavailable. */}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
