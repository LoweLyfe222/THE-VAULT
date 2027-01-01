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

// VAULT BPBP bundle integration — isolated from the standard cart.
(()=>{'use strict';
 const SLUG='bpbp-bundle', ID='a2184e2a-1e5b-4f08-b721-c621881c98c7';
 const url='https://the-vault-bit-shop.fourthwall.com';
 const grid=document.getElementById('productGrid');
 if(!grid)return;
 const req=async(path,opts={})=>{
  const res=await fetch('/.netlify/functions/fourthwall?fwpath='+encodeURIComponent(path)+'&currency=USD',opts);
  if(!res.ok)throw new Error('Bundle service unavailable. Please try again.');
  return res.json();
 };
 const el=(tag,txt,style)=>{const n=document.createElement(tag);if(txt)n.textContent=txt;if(style)n.style.cssText=style;return n;};
 const money=v=>'$'+Number(v).toFixed(2);
 const valid=v=>v&&v.id&&v.stock?.type!=='OUT_OF_STOCK'&&Number.isFinite(Number(v.unitPrice?.value));
 function verify(b){
  if(b?.id!==ID||b.access?.type!=='PUBLIC'||b.state?.type!=='AVAILABLE'||b.pricingStrategy?.type!=='FIXED_PRICE'||!Number.isFinite(Number(b.price?.value))||b.offers?.length!==2||!b.offers.every(o=>o.state?.type==='AVAILABLE'&&o.variants?.some(valid)))throw new Error('Bundle is currently unavailable.');
  return b;
 }
 let bundle,dialog;
 const KEY='vault_multi_cart_v033';
 const readCart=()=>{try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a:[]}catch(_){return []}};
 const offerFor=id=>bundle?.offers.find(o=>o.variants.some(v=>v.id===id&&valid(v)));
 const selectedVariant=(o,id)=>o.variants.find(v=>v.id===id&&valid(v));
 const eligibleLine=()=>{const lines=readCart();const eligible=lines.filter(x=>x.quantity>0&&!x.previewOnly&&offerFor(x.variantId));return eligible.length&&new Set(eligible.map(x=>offerFor(x.variantId).id)).size===1?eligible[eligible.length-1]:null;};
 const button=(text,handler)=>{const n=el('button',text,'width:100%;margin-top:10px');n.type='button';n.className='btnacid';n.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();handler();});return n;};
 async function open(context){
  if(dialog?.open)return;
  if(!context?.variantId)context=null;
  const cartDialog=document.getElementById('vault-cart-dialog');
  const fromCart=!!context&&!!cartDialog?.open;
  if(fromCart)cartDialog.close();
  if(dialog)dialog.remove();
  dialog=el('dialog',null,'background:#151515;color:#fff;border:1px solid #a78a51;border-radius:12px;width:min(92vw,480px);max-height:88vh;padding:18px;overflow:auto;box-sizing:border-box');
  document.body.append(dialog);
  const close=el('button',context?'NO THANKS ×':'CLOSE ×','float:right;color:#fff;background:transparent;border:1px solid #777;padding:8px;cursor:pointer');close.type='button';close.onclick=()=>dialog.close();dialog.append(close,el('h2','BPBP · COMPLETE THE LOOK','font-size:20px;margin:38px 0 8px'),el('p',context?'Upgrade your cart and save. Your original item stays in your cart if you decline.':'Choose a size and color for each piece.','color:#ddd'));
  dialog.addEventListener('close',()=>{if(fromCart&&!cartDialog.open)cartDialog.showModal()},{once:true});
  const status=el('p','Checking live availability…','color:#d4b879');status.setAttribute('role','status');dialog.append(status);dialog.showModal();
  try{
   bundle=verify(await req('/products/'+SLUG));
   const form=el('div'),chosen=[];
   for(const offer of bundle.offers){
    const row=el('div',null,'margin:12px 0;display:grid;grid-template-columns:80px minmax(0,1fr);gap:12px;align-items:center');
    const img=el('img',null,'width:80px;height:100px;object-fit:contain;background:#222;border-radius:6px');img.alt=offer.name;img.src=offer.images?.[0]?.url||'';
    const field=el('div'),label=el('label',offer.name,'display:block;font-weight:700;margin-bottom:6px');
    const select=el('select',null,'width:100%;background:#262626;color:white;border:1px solid #777;padding:12px;border-radius:6px');
    select.setAttribute('aria-label',offer.name+' size and color');
    select.append(new Option('Select color and size',''));
    for(const v of offer.variants.filter(valid))select.append(new Option(v.attributes?.description||v.name,v.id));
    select.onchange=()=>{const v=offer.variants.find(v=>v.id===select.value);if(v?.images?.[0]?.url)img.src=v.images[0].url;refresh();};
    if(context&&selectedVariant(offer,context.variantId)){select.value=context.variantId;select.disabled=true;const v=selectedVariant(offer,context.variantId);if(v.images?.[0]?.url)img.src=v.images[0].url;}
    field.append(label,select);row.append(img,field);form.append(row);chosen.push({offer,select});
   }
   const total=el('p',null,'font-size:22px;font-weight:700;color:#e0bc64');
   const savings=el('p',null,'color:#ddd;font-size:13px');
   const pay=button(context?'ADD TO BUNDLE & CHECK OUT':'BUY BUNDLE · SECURE CHECKOUT',async()=>{
    pay.disabled=true;status.textContent='Verifying selection and creating checkout…';
    try{
     const fresh=verify(await req('/products/'+SLUG));
     const items=chosen.map(({offer,select})=>{
      const variant=fresh.offers.find(o=>o.id===offer.id)?.variants.find(v=>v.id===select.value);
      if(!valid(variant))throw new Error('A selected option is no longer available. Reopen the bundle and choose again.');
      return {variantId:variant.id,quantity:1,bundleId:fresh.id};
     });
     if(Number(fresh.price.value)!==Number(bundle.price.value))throw new Error('Bundle price changed. Reopen to review the new price.');
     if(context){
      const regular=readCart();let removed=false;const products=new Map();
      for(const line of regular){
       let qty=Number(line.quantity);if(!removed&&line.variantId===context.variantId&&qty>0){qty--;removed=true;}
       if(qty===0)continue;
       if(!Number.isInteger(qty)||qty<1||line.previewOnly||!line.slug||!line.variantId)throw new Error('Please review your regular cart before buying the bundle.');
       if(!products.has(line.slug))products.set(line.slug,await req('/products/'+encodeURIComponent(line.slug)));
       const p=products.get(line.slug),v=p.variants?.find(v=>v.id===line.variantId);
       if(!valid(v)||p.access?.type!=='PUBLIC'||p.state?.type!=='AVAILABLE'||Math.abs(Number(v.unitPrice.value)-Number(line.price))>0.009)throw new Error('A regular cart item changed. Please review it before checkout.');
       items.push({variantId:line.variantId,quantity:qty});
      }
      if(!removed)throw new Error('Your original item is no longer in the cart. Please reopen the offer.');
     }
     const cart=await req('/carts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items})});
     const grouped=cart.items?.filter(i=>i.groupedBy?.bundleId===ID)||[];
     if(!cart.id||grouped.length!==2||grouped[0].groupedBy.groupedId!==grouped[1].groupedBy.groupedId||cart.items.reduce((n,i)=>n+Number(i.quantity),0)!==items.reduce((n,i)=>n+i.quantity,0))throw new Error('Bundle checkout could not be verified. Please try again.');
     try{window.fbq?.('track','InitiateCheckout',{content_ids:[SLUG],content_type:'product',num_items:2,value:Number(fresh.price.value),currency:'USD'});}catch(_){}
     location.assign(url+'/checkout/?cartCurrency=USD&cartId='+encodeURIComponent(cart.id));
    }catch(e){status.textContent=e.message;pay.disabled=false;}
   });
   function refresh(){
    total.textContent=money(bundle.price.value);
    const selected=chosen.map(({offer,select})=>offer.variants.find(v=>v.id===select.value));
    pay.disabled=!selected.every(valid);
    const base=context&&selected.find(v=>v?.id===context.variantId);
    const other=selected.find(v=>v&&v.id!==context?.variantId);
    const saving=!pay.disabled?selected.reduce((a,v)=>a+Number(v.unitPrice.value),0)-Number(bundle.price.value):0;
    savings.textContent=pay.disabled?(base?'Add the '+(offerFor(base.id).name.includes('Hoodie')?'tee':'hoodie')+' for '+money(Number(bundle.price.value)-Number(base.unitPrice.value))+' more. Choose your size and color.':'Select both pieces to continue.'):(base&&other?'Add for '+money(Number(bundle.price.value)-Number(base.unitPrice.value))+' more. ':'')+'Save '+money(saving)+' versus buying separately.';
    pay.disabled=pay.disabled||saving<0;
   }
   form.append(total,savings,pay,el('p',context?'Your other cart items will be included at checkout. Shipping and tax calculated there.':'Bundle checkout is separate from your regular cart. Shipping and tax calculated at checkout.','font-size:12px;color:#bbb'));
   dialog.insertBefore(form,status);status.textContent='';refresh();
  }catch(e){status.textContent=e.message;const link=el('a','View bundle on Fourthwall','color:#d4b879');link.href=url+'/products/'+SLUG;dialog.append(link);}
 }
 function mount(){
  if(!bundle)return;
  const cards=[...grid.querySelectorAll('article')].filter(card=>card.id!=='vault-bpbp-bundle');
  for(const card of cards){if([...card.querySelectorAll('h3,strong')].some(x=>x.textContent.trim()==='BPBP Bundle — Complete the Look')){card.hidden=true;card.style.setProperty('display','none','important');}}
  const related=cards.filter(card=>[...card.querySelectorAll('h3,strong')].some(x=>/^(?:#1 Rule Hoodie|Rule #1 Tee)$/i.test(x.textContent.trim())));
  const existing=grid.querySelector('#vault-bpbp-bundle');
  if(!related.length){existing?.remove();return;}
  if(!existing){
   const card=el('article',null,'border:1px solid #a78a51;box-sizing:border-box;overflow:hidden');card.className='product';card.id='vault-bpbp-bundle';
   const images=el('div',null,'display:grid;grid-template-columns:1fr 1fr;gap:4px;background:#191919;aspect-ratio:1/1');
   for(const offer of bundle.offers){const img=el('img',null,'width:100%;height:100%;min-width:0;object-fit:contain');img.src=offer.images?.[0]?.url||'';img.alt=offer.name;img.loading='lazy';images.append(img);}
   card.append(images,el('p','BLESSED PEOPLE BLESS PEOPLE','color:#d4b879;font-size:11px'),el('h3','BPBP · Complete the Look'),el('div',money(bundle.price.value),'font-size:18px;color:#e0bc64;font-weight:700'),el('p','Hoodie + tee. Choose both sizes.','font-size:13px;color:#ddd'),button('SHOP BUNDLE',open));
   related[0].before(card);
  }
  for(const card of related){
   if(card.querySelector('[data-bpbp-upsell]'))continue;
   const cta=button('COMPLETE THE LOOK · '+money(bundle.price.value),open);cta.dataset.bpbpUpsell='1';cta.className='addcart';card.append(cta);
  }
 }
 document.addEventListener('click',e=>{
  if(!e.target.closest('#vault-add-selection')||!bundle)return;
  const id=document.getElementById('vault-size-select')?.value;
  if(!id||!offerFor(id))return;
  const before=readCart().find(x=>x.variantId===id)?.quantity||0;
  setTimeout(()=>{
   const after=readCart().find(x=>x.variantId===id);
   if(after?.quantity>before&&eligibleLine()&&document.getElementById('vault-cart-dialog')?.open)open(after);
  },0);
 },true);
 function mountCart(){
   const area=document.getElementById('vault-cart-lines');if(!area||!bundle)return;
   const line=eligibleLine();const existing=document.getElementById('vault-bpbp-cart-offer');
   if(!line){existing?.remove();return;}
   const offer=offerFor(line.variantId),v=selectedVariant(offer,line.variantId),other=bundle.offers.find(o=>o.id!==offer.id);
   if(!v||!other)return;
   const text='Complete the look: add '+(other.name.includes('Hoodie')?'the hoodie':'the tee')+' for '+money(Number(bundle.price.value)-Number(v.unitPrice.value))+' more';
   if(existing?.dataset.variant===line.variantId&&existing.textContent===text)return;
   existing?.remove();const cta=button(text,()=>open(eligibleLine()));cta.id='vault-bpbp-cart-offer';cta.dataset.variant=line.variantId;area.after(cta);
 }
 req('/products/'+SLUG).then(verify).then(b=>{bundle=b;mount();new MutationObserver(mount).observe(grid,{childList:true,subtree:true});mountCart();const area=document.getElementById('vault-cart-lines');if(area)new MutationObserver(mountCart).observe(area,{childList:true,subtree:true});if(new URL(location.href).searchParams.get('product')===SLUG)open();}).catch(()=>{});
})();

// Retry production deploy after credit recharge.
