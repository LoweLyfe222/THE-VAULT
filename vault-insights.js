// SURVYVAL INTELLIGENCE — anonymous first-party storefront signals.
// No personal identifiers, no cart contents, no address, no payment data.
(()=>{'use strict';
 const host=location.hostname;
 if(!/^(?:www\.)?thevaultempire\.com$|^warm-medovik-b368bb\.netlify\.app$/.test(host))return;
 if(navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||window.doNotTrack==='1')return;
 const q=new URLSearchParams(location.search);
 let qa=q.get('vaultAudit')==='1';
 try{if(qa)sessionStorage.setItem('vaultAudit','1');qa=qa||sessionStorage.getItem('vaultAudit')==='1'}catch(e){}
 const root=qa?'/vault-insights-qa/':'/vault-insights/';
 const key=qa?'vault_insights_qa_v1':'vault_insights_v1';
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
 function restore(){try{const v=JSON.parse(sessionStorage.getItem(key)||'null');return v&&Number.isFinite(v.last)&&sources.has(v.source)?v:null}catch(e){return null}}
 let state=restore();
 function save(){try{sessionStorage.setItem(key,JSON.stringify(state))}catch(e){}}
 function ping(event,p='',first=false){
  const params=new URLSearchParams({s:state.source});if(state.campaign)params.set('c',state.campaign);if(product(p))params.set('p',p);
  if(first)params.set('first','1');
  try{fetch(root+event+'.txt?'+params,{method:'GET',cache:'no-store',keepalive:true,credentials:'omit',referrerPolicy:'no-referrer'}).catch(()=>{})}catch(e){}
 }
 function active(){
  const now=Date.now();
  if(!state||now-state.last>30*60*1000){
   state={last:now,source:source(),campaign:campaign(),cart:false,checkout:false};
   ping('session');
  }
  state.last=now;save();
 }
 window.vaultInsight=(event,params={})=>{
  try{
   if(!['page','view','cart','checkout','share'].includes(event))return;
   active();
   const p=product(params.content_ids?.[0]);
   if(event==='cart'||event==='checkout'){
    const first=!state[event];state[event]=true;save();ping(event,event==='cart'?p:'',first);
   }else ping(event,p);
  }catch(e){}
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>window.vaultInsight('page'),{once:true});
 else window.vaultInsight('page');
})();
