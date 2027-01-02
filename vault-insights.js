// SURVYVAL INTELLIGENCE — anonymous first-party storefront signals.
// V2: short-lived random tab session key; no persistent visitor identifier, fingerprint, address or payment data.
(()=>{'use strict';
 const host=location.hostname;
 if(!/^(?:www\.)?thevaultempire\.com$|^warm-medovik-b368bb\.netlify\.app$/.test(host))return;
 if(navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||window.doNotTrack==='1')return;
 const q=new URLSearchParams(location.search);
 let qa=q.get('vaultAudit')==='1';
 try{if(qa)sessionStorage.setItem('vaultAudit','1');qa=qa||sessionStorage.getItem('vaultAudit')==='1'}catch(e){}
 const root=qa?'/vault-insights-qa/':'/vault-insights/';
 const key=qa?'vault_insights_qa_v2':'vault_insights_v2';
 const sources=new Set(['tiktok','instagram','facebook','youtube','google','bing','email','direct','shared','other']);
 function source(){
  const s=(q.get('utm_source')||'').toLowerCase();
  if(sources.has(s))return s;
  try {
   const h=new URL(document.referrer).hostname.toLowerCase();
   if(/(^|\.)tiktok\.com$/.test(h))return 'tiktok';
   if(/(^|\.)instagram\.com$/.test(h))return 'instagram';
   if(/(^|\.)(facebook\.com|fb\.com)$/.test(h))return 'facebook';
   if(/(^|\.)(youtube\.com|youtu\.be)$/.test(h))return 'youtube';
   if(/(^|\.)google\.[a-z.]+$/.test(h))return 'google';
   if(/(^|\.)bing\.com$/.test(h))return 'bing';
   return h===host?'direct':'other';
  }catch(e){return 'direct'}
 }
 function campaign(){const c=(q.get('utm_campaign')||'').toLowerCase();return /^vault-[a-z][a-z0-9-]{1,48}$/.test(c)?c:''}
 const product=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9-]{0,150}$/.test(s)?s:'';
 function restore(){try{const v=JSON.parse(sessionStorage.getItem(key)||'null');return v&&Number.isFinite(v.last)&&sources.has(v.source)&&/^[a-f0-9]{24}$/.test(v.sid)?v:null}catch(e){return null}}
 function sessionId(){return Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('')}
 let state=restore();
 function save(){try{sessionStorage.setItem(key,JSON.stringify(state))}catch(e){}}
 function ping(event,p='',first=false){
  const params=new URLSearchParams({s:state.source,v:'2',sid:state.sid});if(state.campaign)params.set('c',state.campaign);if(product(p))params.set('p',p);
  if(first)params.set('first','1');
  try{fetch(root+event+'.txt?'+params,{method:'GET',cache:'no-store',keepalive:true,credentials:'omit',referrerPolicy:'no-referrer'}).catch(()=>{})}catch(e){}
 }
 function active(){
  const now=Date.now();
  if(!state||now-state.last>30*60*1000){
   state={last:now,sid:sessionId(),source:source(),campaign:campaign(),cart:false,checkout:false};
   ping('session');
  }
  state.last=now;save();
 }
 window.vaultInsight=(event,params={})=>{
  try{
   if(!['page','view','cart','checkout','share','active'].includes(event))return;
   active();
   const p=product(params.content_ids?.[0]);
   if(event==='cart'||event==='checkout'){
    const first=!state[event];state[event]=true;save();ping(event,event==='cart'?p:'',first);
   }else ping(event,p);
  }catch(e){}
 };
 // A visible tab with recent input emits at most one active signal every two minutes.
 // Do not count hidden or idle tabs indefinitely; no click coordinates or input values are collected.
 let lastActivity=Date.now(), lastPulse=0;
 for(const name of ['pointerdown','keydown','touchstart','scroll'])window.addEventListener(name,()=>{lastActivity=Date.now()},{passive:true});
 function pulse(){const now=Date.now();if(document.visibilityState!=='visible'||now-lastActivity>5*60*1000||now-lastPulse<120000)return;lastPulse=now;window.vaultInsight('active')}
 function pageReady(){window.vaultInsight('page');pulse()}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',pageReady,{once:true});else pageReady();
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){lastActivity=Date.now();pulse()}});
 setInterval(pulse,120000);
})();


// GA4 – optional analytics only, separate from first-party signals and purchase flow.
(()=>{
 'use strict';
 const ID='G-ESFE4DGT0Q', KEY='vault_google_analytics_choice_v1';
 if(!/^(?:www\.)?thevaultempire\.com$/i.test(location.hostname))return;
 if(navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||window.doNotTrack==='1')return;
 try{if(new URLSearchParams(location.search).get('vaultAudit')==='1'||sessionStorage.getItem('vaultAudit')==='1')return}catch(e){}
 const prior=window.vaultInsight;
 let choice='', started=false, panel, preferenceButton;
 try{choice=localStorage.getItem(KEY)||''}catch(e){}
 const slug=x=>typeof x==='string'&&/^[a-z0-9][a-z0-9-]{0,150}$/i.test(x)?x:'';
 function safeLocation(){
  const u=new URL(location.origin+location.pathname), q=new URLSearchParams(location.search);
  for(const k of ['product','utm_source','utm_medium','utm_campaign','utm_content','utm_term']){
   const v=slug(q.get(k));if(v)u.searchParams.set(k,v);
  }
  return u.href;
 }
 function safeReferrer(){try{const r=new URL(document.referrer);return r.origin+'/'}catch(e){return ''}}
 function enabled(){return choice==='allow'&&started}
 function start(){
  if(started||choice!=='allow')return;
  started=true;
  window['ga-disable-'+ID]=false;
  window.dataLayer=window.dataLayer||[];
  window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};
  window.gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
  window.gtag('js',new Date());
  window.gtag('set','linker',{domains:['thevaultempire.com','the-vault-bit-shop.fourthwall.com']});
  window.gtag('config',ID,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:safeLocation(),page_referrer:safeReferrer()});
  window.gtag('event','page_view',{page_location:safeLocation(),page_referrer:safeReferrer()});
  const script=document.createElement('script');script.async=true;
  script.src='https://www.googletagmanager.com/gtag/js?id='+ID;
  document.head.append(script);
 }
 window.vaultInsight=function(event,params={}){
  try{if(typeof prior==='function')prior(event,params)}catch(e){}
  if(!enabled())return;
  try{
   const name={view:'view_item',cart:'add_to_cart',checkout:'begin_checkout',share:'share'}[event];
   if(!name)return;
   const ids=(Array.isArray(params.content_ids)?params.content_ids:[]).map(slug).filter(Boolean);
   const value=Number(params.value);
   const items=ids.map(id=>({item_id:id}));
   if(Array.isArray(params.contents))for(const item of items){
    const line=params.contents.find(x=>x.id===item.item_id);
    if(line&&Number.isFinite(Number(line.item_price)))item.price=Number(line.item_price);
    if(line&&Number.isFinite(Number(line.quantity)))item.quantity=Number(line.quantity);
   }
   const payload={page_location:safeLocation(),page_referrer:safeReferrer(),currency:'USD'};
   if(items.length)payload.items=items;
   if(Number.isFinite(value)&&value>=0)payload.value=value;
   if(name==='share'&&ids[0]){payload.item_id=ids[0];payload.content_type='product'}
   window.gtag('event',name,payload);
  }catch(e){}
 };
 function choose(next){
  choice=next;try{localStorage.setItem(KEY,next)}catch(e){}
  if(next==='allow'){
   window['ga-disable-'+ID]=false;
   if(started)window.gtag?.('consent','update',{analytics_storage:'granted'});
   else start();
  }else{
   window['ga-disable-'+ID]=true;
   if(started)window.gtag?.('consent','update',{analytics_storage:'denied'});
   for(const name of document.cookie.split(';').map(x=>x.split('=')[0].trim()).filter(x=>/^_ga(?:_|$)/.test(x))){
    for(const domain of ['', ';domain=thevaultempire.com',';domain=.thevaultempire.com'])document.cookie=name+'=;max-age=0;path=/'+domain;
   }
  }
  if(panel)panel.hidden=true;
 }
 function mount(){
  const btn=(label,handler)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='border:1px solid #b6a16a;background:#181818;color:#fff;padding:8px 12px;border-radius:4px;font:inherit;cursor:pointer;';b.addEventListener('click',handler);return b};
  panel=document.createElement('aside');panel.setAttribute('aria-label','Optional Google Analytics cookies');
  panel.style.cssText='position:relative;z-index:10;background:#171717;color:#fff;padding:10px 14px;font:13px/1.5 system-ui,sans-serif;display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:center;';
  const words=document.createElement('span');words.textContent='Optional Google Analytics cookies help us measure visits, product views and checkout activity. No payment details are sent. ';
  const privacy=document.createElement('a');privacy.href='https://policies.google.com/technologies/partner-sites';privacy.textContent='How Google uses data';privacy.target='_blank';privacy.rel='noopener noreferrer';privacy.style.color='#e2ca87';words.append(privacy);
  panel.append(words,btn('Allow analytics',()=>choose('allow')),btn('Decline',()=>choose('deny')));
  document.body.prepend(panel);
  // Inline display wins over the HTML hidden default, so explicitly enforce hidden state.
  const style=document.createElement('style');panel.id='vault-ga-consent';style.textContent='#vault-ga-consent[hidden]{display:none!important}';document.head.append(style);
  preferenceButton=btn('Analytics preferences',()=>{panel.hidden=false;panel.scrollIntoView({block:'start'})});
  preferenceButton.style.cssText+='margin:12px auto;display:block;';
  const footer=document.querySelector('footer')||document.body;footer.append(preferenceButton);
  panel.hidden=choice==='allow'||choice==='deny';
  if(choice==='allow')start();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
