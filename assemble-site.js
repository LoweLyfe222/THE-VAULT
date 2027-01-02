// Rebuild the original V053 website from small GitHub-uploadable UTF-8 parts.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const root = __dirname;
const parts = Array.from({length: 12}, (_, i) => 'index.part' + String(i + 1).padStart(2, '0') + '.txt');
for (const part of parts) {
  if (!fs.existsSync(path.join(root, part))) throw new Error('Missing '+part+' — upload all 12 V053 website parts');
}
const output = path.join(root, 'index.html');
const fd = fs.openSync(output, 'w');
try {
  for (const part of parts) fs.writeSync(fd, fs.readFileSync(path.join(root, part)));
} finally {
  fs.closeSync(fd);
}
const actual = crypto.createHash('sha256').update(fs.readFileSync(output)).digest('hex');
const expected = 'db101a702df0f19ced23cc6d59f5d54deb84903e62a2915c7265c9ab55574b34';
if (actual !== expected) throw new Error('V053 website checksum mismatch — aborting deploy');
console.log('V053 website assembled and SHA-256 verified');

// Inject the small recovery script after checksum verification, without editing the original V053 parts.
const html = fs.readFileSync(output, 'utf8');
if (!html.includes('</body>')) throw new Error('V053 HTML body closing tag missing');
// Write the original approved artwork as real image files, rather than giant data URIs
// inside JavaScript product records. This also fixes product detail images.
const angel = html.match(/class="vault-v009-main"\s+src="(data:image\/webp;base64,[^"]+)"/);
const hat = html.match(/id="vault-cap-detail"[\s\S]{0,600}?<img\s+src="(data:image\/png;base64,[^"]+)"/);
if (!angel || !hat) throw new Error('Original Angel or Dad Hat artwork missing');
const assetsDir=path.join(root,'assets');
fs.mkdirSync(assetsDir,{recursive:true});
fs.writeFileSync(path.join(assetsDir,'signature-angel-original.webp'),Buffer.from(angel[1].split(',')[1],'base64'));
fs.writeFileSync(path.join(assetsDir,'make-gas-original.png'),Buffer.from(hat[1].split(',')[1],'base64'));
console.log('Original product images extracted into real /assets/ files');
// Remove only the exact upper duplicate Dad Hat entry from the original catalog array.
const upperHatRecord = '{"name": "Make Gas $2.40 Again Dad Hat", "brand": null, "category": "extras", "price": 26.99, "image": "https://warm-medovik-b368bb.netlify.app/assets/make-gas-cap.png", "cap": true}';
if (html.split(upperHatRecord).length !== 2) throw new Error('Upper hat entry mismatch; refusing unsafe build');
const catalogHtml = html.replace(upperHatRecord, '');
console.log('Removed upper catalog Dad Hat record; featured hat and other listings unchanged');
const restored = catalogHtml
  .replaceAll('https://warm-medovik-b368bb.netlify.app/assets/74f7a5565d40943399281ec1.webp', '/assets/signature-angel-original.webp')
  .replaceAll('https://warm-medovik-b368bb.netlify.app/assets/make-gas-cap.png', '/assets/make-gas-original.png');
if (restored.includes('https://warm-medovik-b368bb.netlify.app/assets/74f7a5565d40943399281ec1.webp') || restored.includes('https://warm-medovik-b368bb.netlify.app/assets/make-gas-cap.png')) throw new Error('Unreplaced missing product photo URL');
const repaired = restored
  .replaceAll('https://warm-medovik-b368bb.netlify.app/assets/imperial-royal-dynasty.avif', '/assets/imperial-royal-dynasty.jpg')
  .replaceAll('https://warm-medovik-b368bb.netlify.app/assets/imperial-bad-boys.avif', '/assets/imperial-bad-boys.jpg');
fs.writeFileSync(output, repaired.replace('</body>', '<script defer src="/image-recovery.js"></script></body>'));
if (!fs.existsSync(path.join(assetsDir,'signature-angel-original.webp')) || !fs.existsSync(path.join(assetsDir,'make-gas-original.png'))) throw new Error('Original image files were not created');
console.log('V053 image fallback enabled; product catalog and checkout unchanged');

// Put the sharing metadata near the start of the head for social crawlers.
const siteUrl = 'https://thevaultempire.com/';
const previewPath = 'assets/vault-facebook-share.jpg';
if (!fs.existsSync(path.join(root, previewPath))) throw new Error('Approved social thumbnail missing');

const openGraph = [
  '<meta property="og:type" content="website">',
  '<meta property="og:title" content="THE VAULT — LoweLyfe Holdings LLC">',
  '<meta property="og:description" content="SURVYVAL • Meditating Monkey • Imperial Elephant • Imperial Meditation • I’m Dope. Shop the collections.">',
  `<meta property="og:url" content="${siteUrl}">`,
  `<meta property="og:image" content="${siteUrl}${previewPath}">`,
  `<meta property="og:image:secure_url" content="${siteUrl}${previewPath}">`,
  '<meta property="og:image:type" content="image/jpeg">',
  '<meta property="og:image:width" content="1200">',
  '<meta property="og:image:height" content="630">',
  '<meta property="og:image:alt" content="THE VAULT streetwear artwork featuring its five collections">',
].join('');

const page = fs.readFileSync(output, 'utf8');
if (!page.includes('</title>')) throw new Error('V053 page title closing tag missing');
fs.writeFileSync(output, page.replace('</title>', '</title>' + openGraph));
console.log('Approved THE VAULT social thumbnail installed');


// Search-engine metadata only; preserve original V053 source, catalog and checkout.
const seoTitle = 'THE VAULT | SURVYVAL Streetwear & Graphic Tees';
const seoDescription = 'Shop THE VAULT by LoweLyfe Holdings LLC. Discover SURVYVAL streetwear, graphic tees and original apparel collections including Meditating Monkey and Imperial Elephant.';
let seoPage = fs.readFileSync(output, 'utf8');
if (!/<title[^>]*>[\s\S]*?<\/title>/i.test(seoPage)) throw new Error('SEO title tag missing; refusing unsafe deploy');
seoPage = seoPage.replace(/<title[^>]*>[\s\S]*?<\/title>/i, '<title>' + seoTitle + '</title>');
seoPage = seoPage.replace(/<meta\s+[^>]*name=["']description["'][^>]*>/gi, '');
seoPage = seoPage.replace(/<meta\s+[^>]*content=["'][^"']*["'][^>]*name=["']description["'][^>]*>/gi, '');
seoPage = seoPage.replace('</title>', '</title><meta name="description" content="' + seoDescription + '">');
fs.writeFileSync(output, seoPage);
console.log('THE VAULT Google search title and description updated; V053 parts and checkout unchanged');
// Add one approved product card without changing the original catalog or checkout.
let finalHtml = fs.readFileSync(output, 'utf8');
if (!finalHtml.includes('</body>')) throw new Error('Missing closing body tag');
finalHtml = finalHtml.replace('</body>', '<script defer src="/estoy-long-sleeve.js"></script><script defer src="/fourthwall-catalog-color-swatches.js"></script><script defer src="/storyboard-shop-all-scroll.js"></script></body>');
fs.writeFileSync(output, finalHtml);


let variantHtml=fs.readFileSync(output,'utf8');
const paginationAnchor="const batch=listFrom(d);";
if(variantHtml.split(paginationAnchor).length!==2||variantHtml.split("if(!d.paging?.hasNextPage || !batch.length)break;").length!==2)throw Error('Pagination patch anchor mismatch');
variantHtml=variantHtml.replace(paginationAnchor,paginationAnchor+'\n  const before=list.length;').replace("if(!d.paging?.hasNextPage || !batch.length)break;","if(!batch.length || list.length===before)break;");

function replaceExact(a,b){if(variantHtml.split(a).length!==2)throw Error('Variant patch anchor mismatch: '+a.slice(0,80));variantHtml=variantHtml.replace(a,b);}
replaceExact("const sel=$('vault-size-select'),status=$('vault-size-status');if(!sel)return;", "const sel=$('vault-size-select'),status=$('vault-size-status');if(!sel)return; const add=$('vault-add-selection');add.disabled=true;");
replaceExact("sel.replaceChildren();variants.forEach(v=>{", `const colorOf=v=>String(v.attributes?.color?.name||v.attributes?.color?.value||v.attributes?.colour?.name||v.options?.color?.name||v.options?.color||v.colorName||v.attributes?.color||'');
  const colors=[...new Set(variants.map(colorOf).filter(Boolean))];
  const imageOf=v=>v?.images?.[0]?.url||v?.image?.url||v?.imageUrl||'';
  const requested=window.vaultSelectedColors?.get(p.name);
  let color=colors.includes(requested)?requested:colors[0];
  const body=$('vault-live-body');
  const picture=body.querySelector('img');
  function populate(){
  sel.replaceChildren();variants.filter(v=>!color||colorOf(v)===color).forEach(v=>{`);
replaceExact("o.dataset.size=v.attributes?.size?.name||v.name||'One size';\n   o.dataset.price=", "o.dataset.size=v.attributes?.size?.name||v.name||'One size';o.dataset.color=colorOf(v);o.dataset.image=imageOf(v);\n   o.dataset.price=");
replaceExact("status.textContent='Select your size and add to THE VAULT cart.';", `add.disabled=!sel.value;
  const v=variants.find(v=>v.id===sel.value);if(picture&&imageOf(v))picture.src=imageOf(v);
  }
  if(colors.length>1){const label=document.createElement('label');label.textContent='CHOOSE COLOR';const picker=document.createElement('select');picker.className='vault-commerce-select';picker.setAttribute('aria-label','Choose color');for(const name of colors){const o=document.createElement('option');o.value=name;o.textContent=name;picker.append(o);}picker.value=color;picker.onchange=()=>{color=picker.value;populate();};sel.parentElement.prepend(label,picker);}
  sel.onchange=()=>{const v=variants.find(v=>v.id===sel.value);if(picture&&imageOf(v))picture.src=imageOf(v);add.disabled=!v;};
  populate();
  status.textContent='Select your size and add to THE VAULT cart.';`);
replaceExact("size:o.dataset.size||'Standard',price:", "size:[o.dataset.color,o.dataset.size||'Standard'].filter(Boolean).join(' / '),image:o.dataset.image||p.image,price:");
replaceExact("photo.src=matched?.image||x.image;", "photo.src=x.image||matched?.image;");
fs.writeFileSync(output,variantHtml);




 // Published catalog owns the storefront; retire legacy preview cards once it loads.
 let cleanHtml=fs.readFileSync(output,'utf8');
 const edits=[
 ["const explicitlyMapped=listing.find(x=>x.slug===storedMap[old.id]);","const explicitlyMapped=listing.find(x=>x.slug===storedMap[old.id]);"],
 ["image:old.mockup||old.image,price:Number(match.variants","image:match.images?.[0]?.url||old.mockup||old.image,price:Number(match.variants"],
 ["if(changed)renderProducts();","/* vault published catalog ready */ renderProducts();"]
 ];
 for(const [a,b] of edits){if(cleanHtml.split(a).length!==2)throw Error('Catalog cleanup anchor mismatch: '+a);cleanHtml=cleanHtml.replace(a,b);}
 fs.writeFileSync(output,cleanHtml);

 // Use published catalog listings only for these two products.
 let angelPage=fs.readFileSync(output,'utf8');
 angelPage=angelPage.replace('</head>','<style>.fw-survyval-feature,#vault-estoy-long-sleeve{display:none!important}</style></head>');
 // Retire the curated legacy Angel card only after the published catalog is available.
 const angelAnchor="const name=item.name||item.title||'Fourthwall product';";
 if(angelPage.split(angelAnchor).length!==2)throw Error('Signature Angel catalog anchor mismatch');
 angelPage=angelPage.replace(angelAnchor,angelAnchor+`
   if(/^(?:SURVYVAL\\s*\\|\\s*)?Signature Angel Heavyweight Hoodie$/i.test(name.trim())){
     for(const p of DEFAULT_PRODUCTS.filter(p=>p.signature===true&&p.category==='hoodies'))window.vaultReplacedOriginalIds.add(p.id);
   }
 `);
 fs.writeFileSync(output,angelPage);

 // Remove the legacy Signature Angel record from liveCatalog itself, not DEFAULT_PRODUCTS.
 let duplicatePage=fs.readFileSync(output,'utf8');
 const legacyAngelRecord='{"name": "Signature Angel Heavyweight Hoodie", "brand": 0, "category": "hoodies", "price": 69.99, "image": "/assets/signature-angel-original.webp", "signature": true},';
 if(duplicatePage.split(legacyAngelRecord).length!==2)throw Error('Legacy Angel record mismatch');
 duplicatePage=duplicatePage.replace(legacyAngelRecord,'');
 fs.writeFileSync(output,duplicatePage);

// Remove the retired gas hat from the hero, detail dialog, timer and published catalog.
let noGasPage=fs.readFileSync(output,'utf8');
function removeGasExact(re,replacement,label){
 if([...noGasPage.matchAll(new RegExp(re.source,'g'))].length!==1)throw Error('Gas hat removal anchor mismatch: '+label);
 noGasPage=noGasPage.replace(re,replacement);
}
removeGasExact(/<button type="button" class="vault-cap"[\s\S]*?<\/button>/,'','hero');
removeGasExact(/<dialog id="vault-cap-detail"[\s\S]*?<\/dialog>/,'','detail');
removeGasExact(/const capPhoto=document\.querySelector\('#vault-cap-detail img'\);[\s\S]*?VIEW THE \$2\.40 HAT →<\/button><\/div>\x60/,"document.getElementById('hatDisplay').innerHTML='';",'featured timer');
const gasAnchor="const name=item.name||item.title||'Fourthwall product';";
if(noGasPage.split(gasAnchor).length!==2)throw Error('Gas catalog anchor mismatch');
noGasPage=noGasPage.replace(gasAnchor,gasAnchor+String.raw`
   if(/make\s+gas\s+\$?2[.\s]?40\s+again/i.test(name)) continue;
 `);
fs.writeFileSync(output,noGasPage);


// Unsung Legends: classify the six published shirts as SURVYVAL tees,
// even when the Fourthwall title does not contain "shirt" or "tee".
let legendsPage=fs.readFileSync(output,'utf8');
const legendsAnchor="category:/hoodie/i.test(name)?'hoodies':/shirt|tee/i.test(name)?'tees':/hat|cap/i.test(name)?'hats':'accessories'";
if(legendsPage.split(legendsAnchor).length!==2)throw Error('Unsung Legends category anchor mismatch');
legendsPage=legendsPage.replace(legendsAnchor,"category:/^(?:SURVYVAL\\s*\\|\\s*)?(?:The Distinguished Don|Harlem Royalty|Alice Runs the Hous[e]?|The Queen of Comebacks|The Freshest Butler|Nobody['’]s Fool)(?:\\b|$)/i.test(name.trim())?'tees':/hoodie/i.test(name)?'hoodies':/shirt|tee/i.test(name)?'tees':/hat|cap/i.test(name)?'hats':'accessories'");
fs.writeFileSync(output,legendsPage);

// Unsung Legends product image gallery
let galleryPage=fs.readFileSync(output,'utf8');
const galleryAnchor="const data=await fw('/products/'+encodeURIComponent(p.slug));";
if(galleryPage.split(galleryAnchor).length!==2)throw Error('Product gallery anchor mismatch');
galleryPage=galleryPage.replace(galleryAnchor,()=>galleryAnchor+"\n  if((/^survyval-land-shark-/.test(p.slug)||/^(?:.*Alice Runs the Hous[e]?|(?:SURVYVAL\\s*\\|\\s*)?(?:The Distinguished Don|Harlem Royalty|The Queen of Comebacks|The Freshest Butler|Nobody['’]s Fool))\\b/i.test(p.name.trim())) && sel.isConnected){\n   const body=document.getElementById('vault-live-body'),picture=body?.querySelector('img');\n   if(picture){\n    const photos=[...(data.images||[]),...(data.variants||[]).flatMap(v=>v.images||[])];if(/Alice Runs the Hous[e]?/i.test(p.name)){const collect=(x,k='')=>{if(!x)return;if(Array.isArray(x)){x.forEach(v=>collect(v,k));return;}if(typeof x==='object'){Object.entries(x).forEach(([key,v])=>collect(v,key));return;}if(typeof x==='string'&&/^(url|src|imageUrl|mockupUrl|backImageUrl)$/i.test(k)&&/^https:\\/\\//.test(x)&&/image|mockup|cdn/i.test(x))photos.push(x);};collect(data);}\n    const urls=[...new Set(photos.map(x=>typeof x==='string'?x:x?.url).filter(u=>typeof u==='string'&&/^https:\\/\\//.test(u)))];\n    if(p.image&&!urls.includes(p.image))urls.unshift(p.image);\n    const gallery=document.createElement('div');\n    gallery.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin:12px 0';\n    const heading=document.createElement('strong');heading.textContent='PRODUCT VIEWS — tap to see full artwork';heading.style.width='100%';gallery.append(heading);\n    urls.forEach((url,index)=>{\n     const button=document.createElement('button');button.type='button';button.style.cssText='background:#171512;color:white;border:1px solid #c7a96a;border-radius:8px;padding:5px;width:100px;cursor:pointer';\n     const thumb=document.createElement('img');thumb.src=url;thumb.alt='Product view '+(index+1);thumb.style.cssText='width:100%;height:90px;object-fit:contain';\n     const label=document.createElement('span');label.textContent='View '+(index+1);button.append(thumb,label);\n     button.onclick=()=>{picture.src=url;picture.scrollIntoView({block:'nearest',behavior:'smooth'});};gallery.append(button);\n    });\n    if(urls.length>1)picture.after(gallery);\n   }\n  }\n");
fs.writeFileSync(output,galleryPage);


 // Meta Pixel base tracking — no customer identifiers or checkout changes.
 const pixelPage=fs.readFileSync(output,'utf8');
 const pixelCode=`<!-- Meta Pixel Code -->
<script>
// Production hosts only: deploy previews and branch deploys never send analytics.
if(/^(?:www\\.)?thevaultempire\\.com$|^warm-medovik-b368bb\\.netlify\\.app$/.test(location.hostname)){
!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '1097835116591753');
fbq('track', 'PageView');
}else{window.fbq=function(){};}
</script>
<!-- End Meta Pixel Code -->`;
 if(pixelPage.includes('1097835116591753')||pixelPage.split('</head>').length!==2)throw Error('Pixel insertion guard failed');
 fs.writeFileSync(output,pixelPage.replace('</head>',()=>pixelCode+'\n</head>'));


// BPBP: use the published catalog entry and the existing in-Vault detail/cart flow.
let bpbpPage=fs.readFileSync(output,'utf8');
const bpbpAnchor="if(changed)renderProducts();";
const bpbpRender="/* vault published catalog ready */ renderProducts();";
if(bpbpPage.split(bpbpRender).length!==2)throw Error('BPBP catalog anchor mismatch');
bpbpPage=bpbpPage.replace(bpbpRender,()=>bpbpRender+String.raw`
   const bpIndex=liveCatalog.findIndex(p=>p.slug==='rule-1-tee');
   if(bpIndex>=0){
    const bp=liveCatalog[bpIndex];
    const oldFeature=document.querySelector('.fw-survyval-feature');
    const inner=document.querySelector('#heroVault .vault-inner');
    if(inner&&!inner.querySelector('[data-bpbp-hero]')){const hero=document.createElement('button');hero.type='button';hero.className='vault-cap';hero.dataset.bpbpHero='1';hero.style.cssText='position:absolute;inset:0;display:flex;align-items:center;justify-content:center;z-index:5;background:transparent;border:0;cursor:pointer;width:100%;height:100%';hero.setAttribute('aria-label','Shop Rule #1 Tee');
     // Size the garment, not the image file: Fourthwall mockups are 1536x2048 with transparent
     // padding; the shirt fills 76.7% of the height (rows 240-1811) and 95.6% of the width.
     // Dashed ring = 76% of the inner circle (76cqi), so 80% of it = 60.8cqi garment height,
     // i.e. 79cqi image height. Width follows the 3:4 aspect, so nothing is clipped or stretched.
     const layer=()=>{const im=document.createElement('img');im.decoding='async';im.style.cssText='position:absolute;left:50%;top:50%;height:79cqi;width:auto;aspect-ratio:3/4;max-width:none;max-height:none;object-fit:contain;transform:translate(-50%,-50%);display:block;pointer-events:none;transition:opacity .9s ease-in-out';return im;};
     const img=layer();img.src=bp.image;img.alt='Blessed People Bless People Rule #1 Tee';
     const back=layer();back.alt='';back.setAttribute('aria-hidden','true');back.style.opacity='0';
     hero.append(img,back);
     // Rotate only through this product's real Fourthwall color-variant photos (one per color).
     {const src=listing.find(p=>p.slug==='rule-1-tee');const seen=new Set();const colors=[];
      for(const v of src?.variants||[]){const name=v?.attributes?.color?.name;const u=(v?.images||[]).map(x=>typeof x==='string'?x:x?.url).find(u=>typeof u==='string'&&/^https:\/\//.test(u));
       if(!name||!u||seen.has(name))continue;seen.add(name);colors.push({name,url:u});}
      const startAt=Math.max(0,colors.findIndex(c=>c.url===bp.image));
      const ordered=colors.slice(startAt).concat(colors.slice(0,startAt));
      const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)');
      if(ordered.length>1&&!reduce?.matches){
       // Preload and keep only photos that actually load; a single verified photo stays static.
       Promise.all(ordered.map(c=>new Promise(ok=>{const t=new Image();t.onload=()=>ok(t.naturalWidth?c:null);t.onerror=()=>ok(null);t.src=c.url;}))).then(list=>{
        const ok=list.filter(Boolean);if(ok.length<2)return;
        let i=0,front=img,rear=back;front.src=ok[0].url;front.alt='Rule #1 Tee — '+ok[0].name;
        front.dataset.vaultRotor=rear.dataset.vaultRotor='on';
        setInterval(()=>{
         if(document.hidden||reduce?.matches||!front.isConnected)return;
         i=(i+1)%ok.length;const c=ok[i];rear.src=c.url;
         (rear.decode?rear.decode():Promise.resolve()).catch(()=>{}).then(()=>{
          rear.style.opacity='1';front.style.opacity='0';rear.alt='Rule #1 Tee — '+c.name;rear.removeAttribute('aria-hidden');front.alt='';front.setAttribute('aria-hidden','true');
          [front,rear]=[rear,front];
         });
        },3500);
       });
      }
     }
     hero.onclick=()=>window.openVaultListing(liveCatalog.findIndex(p=>p.slug==='rule-1-tee'));inner.append(hero);}
    if(oldFeature&&!document.getElementById('vault-bpbp-feature')){
     const feature=document.createElement('section');feature.id='vault-bpbp-feature';
     feature.style.cssText='text-align:center;padding:24px 16px;margin:16px auto;max-width:650px;color:inherit';
     const heading=document.createElement('h2');heading.textContent='Blessed People Bless People';
     const sub=document.createElement('p');sub.textContent='SRVL Rule #1';
     const button=document.createElement('button');button.type='button';button.style.cssText='display:block;margin:auto;background:transparent;border:0;color:inherit;cursor:pointer;width:100%';
     const photo=document.createElement('img');photo.src=bp.image;photo.alt='Rule #1 Tee';photo.style.cssText='width:100%;max-width:420px;display:block;margin:auto;border-radius:8px';
     const label=document.createElement('p');label.textContent='SHOP RULE #1 TEE — $'+bp.price.toFixed(2);
     button.append(photo,label);button.onclick=()=>window.openVaultListing(liveCatalog.findIndex(p=>p.slug==='rule-1-tee'));
     feature.append(heading,sub,button);oldFeature.before(feature);
    }
   }
 `);
fs.writeFileSync(output,bpbpPage);

// Published block-letter BPBP hoodie: retain existing catalog and variant checkout.
let blockPage=fs.readFileSync(output,'utf8');
const blockAnchor=bpbpRender;
if(blockPage.split(blockAnchor).length!==2)throw Error('Block hoodie catalog anchor mismatch');
blockPage=blockPage.replace(blockAnchor,()=>String.raw`
   for(const item of liveCatalog.filter(p=>p.slug==='block-letter-j-1-rule')){
    item.brand='SURVYVAL Clothing Brand & Apparel';item.category='hoodies';
   }
 `+blockAnchor);
fs.writeFileSync(output,blockPage);

// Repair BPBP images from the same published product detail endpoint, never substitute artwork.
let bpFix=fs.readFileSync(output,'utf8');
const bpFixAnchor="const bpIndex=liveCatalog.findIndex(p=>p.slug==='rule-1-tee');";
if(bpFix.split(bpFixAnchor).length!==2)throw Error('BPBP repair anchor mismatch');
bpFix=bpFix.replace(bpFixAnchor,()=>String.raw`
   const bpUrl=x=>{const u=typeof x==='string'?x:x?.url||x?.src||x?.imageUrl;return typeof u==='string'&&/^https:\/\//.test(u)?u:'';};
   const bpItems=liveCatalog.filter(p=>p.slug==='rule-1-tee'||p.slug==='block-letter-j-1-rule'||/^survyval-land-shark-/.test(p.slug)||/blessed people bless people|rule #1/i.test(p.name||''));
   for(const item of bpItems){
    item.brand='SURVYVAL Clothing Brand & Apparel';
    if(item.slug==='rule-1-tee')item.category='tees';
    if(/^survyval-land-shark-/.test(item.slug))item.category='tees';
    if(item.slug==='block-letter-j-1-rule')item.category='hoodies';
    const previous=item.image;
    fw('/products/'+encodeURIComponent(item.slug)).then(raw=>{
     const d=raw?.product||raw?.data?.product||raw?.data||raw;
     const url=[...(d.images||[]),d.image,d.imageUrl,d.thumbnailUrl,...(d.variants||[]).flatMap(v=>[...(v.images||[]),v.image,v.imageUrl])].map(bpUrl).find(Boolean);
     if(!url)return;
     item.image=url;
     for(const img of document.querySelectorAll('img')){
      if((previous&&img.getAttribute('src')===previous&&previous!==url&&img.closest('#vault-bpbp-feature,[data-bpbp-hero]'))||(item.slug==='rule-1-tee'&&img.closest('#vault-bpbp-feature,[data-bpbp-hero]')))if(img.dataset.vaultRotor!=='on')img.src=url;
     }
     renderProducts();
    }).catch(()=>{});
   }
 `+bpFixAnchor);
fs.writeFileSync(output,bpFix);

// Ensure explicitly published BPBP products are included even when the collection response omits them.
let bpDirect=fs.readFileSync(output,'utf8');
const bpListAnchor='const listing=await published();';
if(bpDirect.split(bpListAnchor).length!==2)throw Error('BPBP direct listing anchor mismatch');
bpDirect=bpDirect.replace(bpListAnchor,()=>String.raw`
  const listing=await published().catch(()=>[]);
  for(let i=listing.length-1;i>=0;i--){if(['bpbp-back-print-hoodie','bpbp-back-print-tee'].includes(listing[i].slug)||['64788509-290c-4d2d-89e9-29737c032e12','9b8584ac-913b-496a-9994-011e8dd031ca'].includes(listing[i].id))listing.splice(i,1);}
  for(const slug of ['bpbp-srvl-rule-1-back-print-hoodie','bpbp-srvl-rule-1-back-print-tee','rule-1-tee','block-letter-j-1-rule','survyval-land-shark-edition-graphic-tee','survyval-land-shark-overlook-hotel-edition-graphic-tee','survyval-land-shark-sakura-dynasty-edition-tee']){
   if(listing.some(p=>p.slug===slug))continue;
   try{
    const raw=await fw('/products/'+encodeURIComponent(slug));
    const p=raw?.product||raw?.data?.product||raw?.data||raw;
    if(p&&(p.name||p.title)&&Array.isArray(p.variants)&&p.variants.length)listing.push({...p,slug});
   }catch(e){console.warn('BPBP product unavailable',slug,e.message);}
  }
 `);
fs.writeFileSync(output,bpDirect);

// SHOP ALL PIECES only: recover missing card photos by exact published slug.
// Leave collection views, hero, product data, prices and checkout untouched.
let allPhotos=fs.readFileSync(output,'utf8');
const allCardAnchor='function liveCatalogCard(p){';
if(allPhotos.split(allCardAnchor).length!==2)throw Error('Shop All card anchor mismatch');
allPhotos=allPhotos.replace(allCardAnchor,()=>String.raw`
const vaultAllPhotoCache=new Map();
function vaultRecoverAllPhoto(card,p){
 if(!showEveryBrand||!card||!p.slug)return;
 const current=card.querySelector('img');
 if(current&&current.complete&&current.naturalWidth)return;
 const recover=()=>{
  if(!showEveryBrand||!card.isConnected)return;
  if(!vaultAllPhotoCache.has(p.slug)){
   vaultAllPhotoCache.set(p.slug,fw('/products/'+encodeURIComponent(p.slug)).then(raw=>{
    const d=raw?.product||raw?.data?.product||raw?.data||raw;
    return [...(d.images||[]),d.image,d.imageUrl,d.thumbnailUrl,...(d.variants||[]).flatMap(v=>[...(v.images||[]),v.image,v.imageUrl])].map(x=>typeof x==='string'?x:x?.url||x?.src||x?.imageUrl||x?.originalUrl).filter(x=>typeof x==='string'&&/^https:\/\//.test(x));
   }).catch(()=>[]).then(async urls=>{try{const response=await fetch('/.netlify/functions/product-image?slug='+encodeURIComponent(p.slug));if(response.ok){const data=await response.json();if(data.image)urls.push(data.image);}}catch{}return urls;}));
  }
  vaultAllPhotoCache.get(p.slug).then(urls=>{
   if(!showEveryBrand||!card.isConnected)return;
   const old=card.querySelector('img,.vault-live-no-photo,[role="img"]');
   if(!old||(old.tagName==='IMG'&&old.complete&&old.naturalWidth))return;
   const candidates=[...new Set(p.backFirstImage?[p.backFirstImage,...urls]:urls)];
   function attempt(i){
    if(i>=candidates.length||!showEveryBrand||!card.isConnected)return;
    const probe=new Image();probe.onload=()=>{
     if(!showEveryBrand||!card.isConnected)return;
     const target=card.querySelector('img,.vault-live-no-photo,[role="img"]');
     if(!target||(target.tagName==='IMG'&&target.complete&&target.naturalWidth))return;
     const img=document.createElement('img');img.alt=p.name;img.src=probe.src;target.replaceWith(img);
    };probe.onerror=()=>attempt(i+1);probe.src=candidates[i];
   }attempt(0);
  });
 };
 if(current&&!current.complete){current.addEventListener('error',recover,{once:true});if(!p.backFirstImage)setTimeout(()=>{if(!current.naturalWidth)recover();},1500);}else recover();
}
`+allCardAnchor);
const allRenderAnchor='function renderProducts(){';
if(allPhotos.split(allRenderAnchor).length!==2)throw Error('Shop All render anchor mismatch');
allPhotos=allPhotos.replace(allRenderAnchor,()=>String.raw`
function vaultScheduleAllPhotos(){
 if(!showEveryBrand)return;
 requestAnimationFrame(()=>{
  if(!showEveryBrand)return;
  for(const card of document.querySelectorAll('#productGrid .vault-live-card')){
   const title=(card.querySelector('h3')?.textContent||card.querySelector('img')?.alt||card.querySelector('[role="img"] span:last-child')?.textContent||'').trim();
   const matches=liveCatalog.filter(p=>p.name.trim()===title);
   if(matches.length===1)vaultRecoverAllPhoto(card,matches[0]);
  }
 });
}
`+allRenderAnchor+'vaultScheduleAllPhotos();');
fs.writeFileSync(output,allPhotos);

// Consolidated published catalog: one complete, de-duplicated request to the Netlify proxy
// (which paginates Fourthwall server-side) replaces the oversize size=100 loop that returned 502.
// Prices come only from live (or clearly-labelled last-verified) Fourthwall variants.
let catalogPage=fs.readFileSync(output,'utf8');
function patchCatalog(a,b,label){if(catalogPage.split(a).length!==2)throw Error('Catalog consolidation anchor mismatch: '+label);catalogPage=catalogPage.replace(a,()=>b);}
const publishedFn=catalogPage.match(/async function published\(\)\{[\s\S]*?return publishedProducts;\n\}/);
if(!publishedFn||!publishedFn[0].includes("size=100"))throw Error('Catalog consolidation anchor mismatch: published()');
patchCatalog(publishedFn[0],String.raw`async function published(){
 if(publishedProducts)return publishedProducts;
 const d=await fw('/collections/all/products');
 const meta=d?.vault||{stale:false};window.vaultCatalogMeta=meta;
 const list=[];const seen=new Set();
 for(const item of listFrom(d)){if(!item?.slug||seen.has(item.id||item.slug)||seen.has(item.slug))continue;seen.add(item.id||item.slug);seen.add(item.slug);list.push(item)}
 if(!list.length)throw Error('Fourthwall returned no published products.');
 publishedProducts=list.filter(x=>!x.access?.type||x.access.type==='PUBLIC');
 vaultShowCatalogStatus(meta);
 return publishedProducts;
}`,'published()');
patchCatalog('let publishedProducts=null;',String.raw`let publishedProducts=null;
const vaultFromPrice=x=>{const n=(x?.variants||[]).map(v=>Number(v.unitPrice?.value)).filter(n=>Number.isFinite(n)&&n>0);return n.length?Math.min(...n):0};
function vaultShowCatalogStatus(meta){
 document.getElementById('vault-catalog-stale')?.remove();
 if(!meta?.stale)return;
 const when=meta.fetchedAt?new Date(meta.fetchedAt).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'}):'';
 const note=document.createElement('p');note.id='vault-catalog-stale';note.setAttribute('role','status');
 note.style.cssText='margin:12px auto;max-width:900px;padding:12px 16px;border:1px solid #b59a45;border-radius:10px;background:#171512;color:#f0ce65;font:600 13px/1.5 system-ui,sans-serif;text-align:center';
 note.textContent='Live store connection is temporarily unavailable. Showing the last verified catalog'+(when?' ('+when+')':'')+'. Prices and sizes are re-checked live before anything can be added to the cart.';
 document.getElementById('productGrid')?.before(note);
}`,'catalog status');
patchCatalog('const listing=await published().catch(()=>[]);',"const listing=await published().catch(e=>{window.vaultCatalogMeta={stale:true,reason:e.message};vaultShowCatalogStatus(window.vaultCatalogMeta);return [];});",'listing fallback');
patchCatalog('price:Number(match.variants?.[0]?.unitPrice?.value)||0','price:vaultFromPrice(match)','original price');
patchCatalog('price:Number(item.variants?.[0]?.unitPrice?.value)||0','price:vaultFromPrice(item)','listing price');
patchCatalog("/shirt|tee/i.test(name)?'tees':/hat|cap/i.test(name)?'hats':'accessories'","/shirt|tee|long\\s*sleeve/i.test(name)?'tees':/\\b(?:hat|cap)\\b/i.test(name)?'extras':'accessories'",'categories');
patchCatalog("for(const item of liveCatalog.filter(p=>p.slug==='block-letter-j-1-rule')){",String.raw`{const vaultLive=new Map(listing.map(x=>[x.slug,x]));for(const p of liveCatalog){const x=p.slug&&vaultLive.get(p.slug);const price=x&&vaultFromPrice(x);if(price)p.price=price;}}
   for(const item of liveCatalog.filter(p=>p.slug==='block-letter-j-1-rule')){`,'seed prices');
patchCatalog("<div class=\"price\">${p.cap?'':'From '}${money(p.price)}</div>","<div class=\"price\">${p.cap?'':'From '}${money(p.price)}${window.vaultCatalogMeta?.stale&&p.slug?' <small>(last verified)</small>':''}</div>",'stale price label');
// Shop All photo recovery runs outside the commerce script, where fw() is not in scope (threw "fw is not defined").
patchCatalog('async function fw(path,opts={}){','window.vaultFw=(...a)=>fw(...a);\nasync function fw(path,opts={}){','fw export');
patchCatalog("vaultAllPhotoCache.set(p.slug,fw('/products/'","vaultAllPhotoCache.set(p.slug,window.vaultFw('/products/'",'photo recovery fw');
// Legacy approved-artwork cards: never auto-attach an unrelated listing (e.g. a T-shirt card to a hoodie,
// or the unpublished Crowned Duo to another Imperial Meditation tee). Ties fall back to the existing chooser.
patchCatalog("1020:['crowned duo','imperial meditation']","1020:['crowned duo']",'crowned duo alias');
patchCatalog(" const scored=list.map(x=>{"," const scored=list.filter(x=>!(/t-shirt|\\btee\\b/i.test(p.name)&&/hoodie/i.test(x.name||x.title||''))).map(x=>{",'match garment type');
patchCatalog(" return scored[0]?.score>=65?scored[0].item:null;"," return scored[0]?.score>=65&&scored[0].score>(scored[1]?.score||0)?scored[0].item:null;",'match uniqueness');
fs.writeFileSync(output,catalogPage);
console.log('Published catalog consolidated: complete pagination, de-duplication, live prices, stale fallback');

// Retire the 20 legacy original-artwork tee cards (DEFAULT_PRODUCTS ids 1001-1020) from every customer-facing
// catalog and category view. They duplicated published Fourthwall listings ("VIEW LIVE PRICE" cards).
// The artwork stays in the source data and in Owner Access; only the storefront grid stops rendering it.
// The old one-to-one swap loop is also disabled so each published product appears once, through the
// canonical listing path, with its own Fourthwall image, price, brand and category.
{
 let legacyPage=fs.readFileSync(output,'utf8');
 const retire=(a,b,label)=>{if(legacyPage.split(a).length!==2)throw Error('Legacy artwork retirement anchor mismatch: '+label);legacyPage=legacyPage.replace(a,b);};
 retire(" const originalGarments=products.filter(p=>!window.vaultReplacedOriginalIds?.has(p.id)&&",
        " const originalGarments=products.filter(p=>!(p.id>=1001&&p.id<=1020)&&!p.teeApproved&&!window.vaultReplacedOriginalIds?.has(p.id)&&",'grid filter');
 retire("for(const old of DEFAULT_PRODUCTS.filter(p=>p.id>=1001&&p.id<=1020)){",
        "for(const old of []){ /* legacy artwork swap retired: published listings render canonically */",'swap loop');
 fs.writeFileSync(output,legacyPage);
 console.log('Legacy original-artwork cards retired from customer-facing catalog views');
}

// VAULT DISPLAY feature campaign: Blessed People Bless People Rule #1 Tee.
// Fixed absolute deadline, Jan 8 2027 12:01 AM CST = 2027-01-08T06:01:00Z. The countdown no longer
// reads or writes a per-browser end time, so refreshing, a new device or cleared storage cannot reset it,
// and the viewer's timezone does not matter (only epoch milliseconds are compared).
// At expiry only the feature campaign ends: the timer shows zeros and "FEATURE ENDED", the color rotation
// stops on the current Rule #1 Tee photo, and no other product is selected automatically. The store,
// catalog, cart, checkout and the Rule #1 Tee listing stay available.
{
 let cdPage=fs.readFileSync(output,'utf8');
 const cd=(a,b,label)=>{if(cdPage.split(a).length!==2)throw Error('Feature countdown anchor mismatch: '+label);cdPage=cdPage.replace(a,()=>b);};
 const DEADLINE='Date.UTC(2027,0,8,6,1,0)';
 cd("let drop=read('tv_drop',{title:'THE VAULT',desc:'The $2.40 hat is featured in THE VAULT for this timed release.',end:Date.now()+24*3600000,open:true});",
    "const VAULT_FEATURE_DEADLINE="+DEADLINE+"; /* 2027-01-08T06:01:00Z = Jan 8 2027 12:01 AM CST */\nwindow.VAULT_FEATURE_DEADLINE=VAULT_FEATURE_DEADLINE;window.vaultFeatureEnded=()=>Date.now()>=VAULT_FEATURE_DEADLINE;\nlet drop={title:'THE VAULT',desc:'Blessed People Bless People Rule #1 Tee is featured in THE VAULT DISPLAY.',end:VAULT_FEATURE_DEADLINE,open:true};",'drop state');
 cd("function renderHat(){let left=drop.end-Date.now(),expired=left<=0||!drop.open;document.getElementById('dropTitle').textContent='THE VAULT';document.getElementById('dropDesc').textContent='The $2.40 hat is featured in THE VAULT for this timed release.';let timer=document.getElementById('timer');timer.classList.toggle('expired',expired);document.getElementById('timerState').textContent=expired?'● VAULT CLOSED':'● RELEASE WINDOW LIVE';document.getElementById('heroVault').classList.toggle('is-open',!expired);document.getElementById('heroVault').classList.toggle('is-closed',expired);document.getElementById('doorLabel').textContent=expired?'VAULT CLOSED':'VAULT OPEN';document.getElementById('enterDrop').disabled=expired;document.getElementById('enterDrop').style.opacity=expired?'.45':'1';",
    "function renderHat(){drop.end=VAULT_FEATURE_DEADLINE;drop.open=true;let left=VAULT_FEATURE_DEADLINE-Date.now(),expired=left<=0;document.getElementById('dropTitle').textContent='THE VAULT DISPLAY';document.getElementById('dropDesc').textContent=expired?'The Blessed People Bless People Rule #1 Tee VAULT DISPLAY feature has ended. The tee and the full store remain available.':'Blessed People Bless People Rule #1 Tee is featured in THE VAULT DISPLAY until Jan 8, 2027, 12:01 AM CST.';let timer=document.getElementById('timer');timer.classList.toggle('expired',expired);timer.dataset.deadline=new Date(VAULT_FEATURE_DEADLINE).toISOString();document.getElementById('timerState').textContent=expired?'● FEATURE ENDED':'● FEATURE LIVE';document.getElementById('heroVault').classList.add('is-open');document.getElementById('heroVault').classList.remove('is-closed');document.getElementById('doorLabel').textContent='VAULT OPEN';document.getElementById('enterDrop').disabled=false;document.getElementById('enterDrop').style.opacity='1';",'render');
 cd("<p>When this release timer reaches zero, the display closes. The owner can open a new window for the next drop.</p>",
    "<p>Featured in THE VAULT DISPLAY until Jan 8, 2027, 12:01 AM CST. When the timer reaches zero, only the feature ends; the store stays open.</p>",'section copy');
 cd("<div style=\"color:#aaa;font-size:13px;line-height:1.6\" id=\"dropDesc\">The $2.40 hat is featured in THE VAULT for this timed release.</div>",
    "<div style=\"color:#aaa;font-size:13px;line-height:1.6\" id=\"dropDesc\">Blessed People Bless People Rule #1 Tee is featured in THE VAULT DISPLAY until Jan 8, 2027, 12:01 AM CST.</div>",'initial copy');
 cd("document.getElementById('enterDrop').onclick=()=>{if(drop.open&&drop.end>Date.now())document.getElementById('hatDisplay').scrollIntoView({behavior:'smooth',block:'center'});else notify('This release window is closed.')};",
    "document.getElementById('enterDrop').onclick=()=>document.getElementById('heroVault').scrollIntoView({behavior:'smooth',block:'center'});",'enter button');
 cd("setInterval(()=>{if(drop.open&&drop.end<=Date.now()){drop.open=false;save()}renderHat()},1000);",
    "setInterval(renderHat,1000);",'tick');
 // Owner timer controls cannot move or close this fixed campaign; a new feature needs explicit owner approval in code.
 cd("document.getElementById('startTimer').onclick=()=>{",
    "document.getElementById('startTimer').onclick=()=>{notify('This VAULT DISPLAY feature ends at a fixed time: Jan 8, 2027, 12:01 AM CST.');return;",'owner start');
 cd("document.getElementById('closeVaultNow').onclick=()=>{",
    "document.getElementById('closeVaultNow').onclick=()=>{notify('This VAULT DISPLAY feature ends at a fixed time: Jan 8, 2027, 12:01 AM CST.');return;",'owner close');
 cd("if(document.hidden||reduce?.matches||!front.isConnected)return;",
    "if(document.hidden||reduce?.matches||!front.isConnected||window.vaultFeatureEnded?.())return;",'rotation stop');
 if(/Date\.now\(\)\+24\*3600000/.test(cdPage))throw Error('Rolling 24-hour countdown still present');
 fs.writeFileSync(output,cdPage);
 console.log('VAULT DISPLAY feature countdown fixed to 2027-01-08T06:01:00Z');
}

// SKUB DOSE playlist: owner-supplied original CONAN (Bar-Barian Chronicles.I) MP3 becomes the opening track.
// The three existing embedded songs are kept in order after it. The FREE FREESTYLE 1:48 hand-off is tied to
// that track by title, not by playlist position, so CONAN always plays to its natural end.
{
 const conanPath='assets/audio/skub-dose-conan-bar-barian-chronicles-i.mp3';
 const conanFile=path.join(root,conanPath);
 if(!fs.existsSync(conanFile))throw Error('CONAN audio file missing');
 const head=fs.readFileSync(conanFile).subarray(0,3).toString('latin1');
 if(head!=='ID3')throw Error('CONAN audio file is not an MP3');
 let mPage=fs.readFileSync(output,'utf8');
 const mx=(a,b,label)=>{if(mPage.split(a).length!==2)throw Error('Music anchor mismatch: '+label);mPage=mPage.replace(a,()=>b);};
 const conanTitle='CONAN (Bar-Barian Chronicles.I)';
 mx("const tracks=[\n{title:'FREE FREESTYLE',",
    "const tracks=[\n{title:'"+conanTitle+"',src:'/"+conanPath+"'},\n{title:'FREE FREESTYLE',",'playlist start');
 mx("audio.addEventListener('timeupdate',()=>{if(index===0 && audio.currentTime>=108){",
    "audio.addEventListener('timeupdate',()=>{if(tracks[index].title==='FREE FREESTYLE' && audio.currentTime>=108){",'freestyle 1:48');
 mx('<div id="vmpTitle">SKUB DOSE · FREE FREESTYLE</div>',
    '<div id="vmpTitle">SKUB DOSE · '+conanTitle+'</div>','initial title');
 for(const t of ["{title:'FREE FREESTYLE',","{title:'Good Fellas',","{title:'Fuckn"])if(!mPage.includes(t))throw Error('Existing track missing: '+t);
 fs.writeFileSync(output,mPage);
 console.log('CONAN (Bar-Barian Chronicles.I) added as opening SKUB DOSE track');
}

// SHOP ALL PIECES is the default catalog view on first entry: every published product renders
// without a click. Brand tiles (incl. Imperial Meditation) and the category bar still narrow the
// view; SHOP ALL PIECES / ALL PIECES reset it. Initial load does not scroll and the hero is untouched.
{
 let sPage=fs.readFileSync(output,'utf8');
 const sx=(a,b,label)=>{if(sPage.split(a).length!==2)throw Error('Shop All default anchor mismatch: '+label);sPage=sPage.replace(a,()=>b);};
 sx("let showEveryBrand=false;\nwindow.showVaultCatalog=",
    "let showEveryBrand=true;\nwindow.showVaultCatalog=",'initial all brands');
 sx("let vaultView='collections';\nconst APPROVED_COLLECTION_COVERS=",
    "let vaultView='pieces';\nconst APPROVED_COLLECTION_COVERS=",'initial pieces view');
 // No brand tile reads "SELECTED" while the full catalog is shown.
 sx("btn.className='brandtile'+(activeBrand===i?' active':'');btn.innerHTML=`<div class=\"brandshot\">${teeArt(i)}</div><strong>${escapeHtml(b)}</strong><span class=\"openline\">${activeBrand===i?'SELECTED ✓':'VIEW COLLECTION　→'}</span>`;",
    "const vaultTileOn=!showEveryBrand&&activeBrand===i;btn.className='brandtile'+(vaultTileOn?' active':'');btn.innerHTML=`<div class=\"brandshot\">${teeArt(i)}</div><strong>${escapeHtml(b)}</strong><span class=\"openline\">${vaultTileOn?'SELECTED ✓':'VIEW COLLECTION　→'}</span>`;",'brand tile state');
 // Re-sync tile highlight when returning to the full catalog.
 sx("window.showVaultCatalog=function(){showEveryBrand=true;setVaultCategory('all');};",
    "window.showVaultCatalog=function(){showEveryBrand=true;renderBrands();setVaultCategory('all');};",'reset tiles');
 sx("document.querySelectorAll('.brandtile').forEach((b,i)=>b.classList.toggle('active',i===activeBrand));",
    "document.querySelectorAll('.brandtile').forEach((b,i)=>b.classList.toggle('active',!showEveryBrand&&i===activeBrand));",'brand tile highlight');
 // Shop All now renders while the page is still loading; wait for the store helper before recovering photos.
 // The published-catalog render that follows schedules recovery again once the helper exists.
 sx("function vaultRecoverAllPhoto(card,p){\n if(!showEveryBrand||!card||!p.slug)return;",
    "function vaultRecoverAllPhoto(card,p){\n if(!showEveryBrand||!card||!p.slug||typeof window.vaultFw!=='function')return;",'photo recovery guard');
 fs.writeFileSync(output,sPage);
 console.log('SHOP ALL PIECES set as the default catalog view on first entry');
}

// SURVYVAL — The Timeless Empire Knitted Bomber (live Fourthwall product 3c953106-…): the live catalog
// already returns it, but the generic name rules filed it under an unlisted 'accessories' category with a
// string brand, so it was absent from the SURVYVAL collection and every category tab. Assign it to the
// SURVYVAL line (brand index 0) and a new JACKETS & OUTERWEAR category, and show its real front/back/angle
// photos from the live product detail. Price, sizes and the in-Vault cart flow stay on the live data.
{
 let jPage=fs.readFileSync(output,'utf8');
 const jx=(a,b,label)=>{if(jPage.split(a).length!==2)throw Error('Jackets category anchor mismatch: '+label);jPage=jPage.replace(a,()=>b);};
 jx("const vaultCategories={all:'ALL PIECES',tees:'T-SHIRTS',hoodies:'HOODIES',extras:'HATS & ACCESSORIES'};",
    "const vaultCategories={all:'ALL PIECES',tees:'T-SHIRTS',hoodies:'HOODIES',jackets:'JACKETS & OUTERWEAR',extras:'HATS & ACCESSORIES'};",'category names');
 jx('<button type="button" class="category-choice" data-category="hoodies" onclick="setVaultCategory(\'hoodies\')">HOODIES</button>',
    '<button type="button" class="category-choice" data-category="hoodies" onclick="setVaultCategory(\'hoodies\')">HOODIES</button><button type="button" class="category-choice" data-category="jackets" onclick="setVaultCategory(\'jackets\')">JACKETS &amp; OUTERWEAR</button>','category button');
 jx('/* vault published catalog ready */ renderProducts();',String.raw`{const vaultBomber=listing.find(x=>x.id==='3c953106-86c8-4692-8761-5fdbaaba02a2');
    for(const item of liveCatalog.filter(p=>vaultBomber&&p.slug===vaultBomber.slug)){item.brand=0;item.category='jackets';}}
   {const newLegends=new Set(["c5657292-a915-47ce-bdfb-48e23bb55175","2d14653d-3175-476f-a5c9-27b9e2afff06","a4428fb4-b142-4793-b9f2-a497893b2b9c","b9e46e4f-ab5b-48a5-adb6-524ac91a45d6","c408abcc-3533-4d70-bb4f-0969e537a8e3","6db8a4e2-ae2c-494f-b0da-33fc781bf269","2a01d113-ab1b-484f-82cb-bd2e26527328","33edc63c-9d1d-4ab9-9c23-696d6de60ea6"]);const slugs=new Set(listing.filter(x=>newLegends.has(x.id)).map(x=>x.slug));for(const item of liveCatalog.filter(p=>slugs.has(p.slug))){item.brand=0;item.category='tees';}}
   // Unsung Legends/Heroes: the verified second distinct published image is the back.
   {const backFirstIds=new Set(["33edc63c-9d1d-4ab9-9c23-696d6de60ea6","2a01d113-ab1b-484f-82cb-bd2e26527328","6db8a4e2-ae2c-494f-b0da-33fc781bf269","c408abcc-3533-4d70-bb4f-0969e537a8e3","b9e46e4f-ab5b-48a5-adb6-524ac91a45d6","2d14653d-3175-476f-a5c9-27b9e2afff06","a4428fb4-b142-4793-b9f2-a497893b2b9c","c5657292-a915-47ce-bdfb-48e23bb55175","a793f9a6-f892-4990-bf1a-1338b7680b2d","b17f92e5-8c12-463e-89b4-4c53015dada9","10bc2314-54d5-41a3-87cc-2dbdf4cebf77","cb1d76d3-7a82-4ef2-bec5-1b16cde92bfb","4d3b9eef-060c-4125-883d-47ffb107c788","1e3840c0-664e-4384-a060-6fbad94a9046"]);
    const backFirst=new Map(listing.filter(x=>backFirstIds.has(x.id)).map(x=>[x.slug,[...new Set((x.images||[]).map(img=>img?.url).filter(u=>typeof u==='string'&&/^https:\/\//.test(u)))]]));
    for(const p of liveCatalog){const views=backFirst.get(p.slug);if(views?.length>1&&views[0]===p.image)p.backFirstImage=views[1];}}
   /* vault published catalog ready */ renderProducts();`,'bomber assignment');
 jx("const data=await fw('/products/'+encodeURIComponent(p.slug));",String.raw`const data=await fw('/products/'+encodeURIComponent(p.slug));
  if((['bpbp-srvl-rule-1-back-print-hoodie','bpbp-srvl-rule-1-back-print-tee'].includes(p.slug)||data?.id==='3c953106-86c8-4692-8761-5fdbaaba02a2'||["c5657292-a915-47ce-bdfb-48e23bb55175","2d14653d-3175-476f-a5c9-27b9e2afff06","a4428fb4-b142-4793-b9f2-a497893b2b9c","b9e46e4f-ab5b-48a5-adb6-524ac91a45d6","c408abcc-3533-4d70-bb4f-0969e537a8e3","6db8a4e2-ae2c-494f-b0da-33fc781bf269","2a01d113-ab1b-484f-82cb-bd2e26527328","33edc63c-9d1d-4ab9-9c23-696d6de60ea6"].includes(data?.id))&&sel.isConnected){
   const body=document.getElementById('vault-live-body'),picture=body?.querySelector('img');
   // Fourthwall repeats the same six views per size: front, back, then four angles.
   const urls=[...new Set((data.images||[]).map(x=>x?.url).filter(u=>typeof u==='string'&&/^https:\/\//.test(u)))].slice(0,6);
   if(picture&&urls.length>1&&!body.querySelector('[data-vault-views]')){
    const gallery=document.createElement('div');gallery.dataset.vaultViews='1';gallery.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin:12px 0';
    const heading=document.createElement('strong');heading.textContent='PRODUCT VIEWS — tap to see front & back';heading.style.width='100%';gallery.append(heading);
    urls.forEach((url,index)=>{
     const button=document.createElement('button');button.type='button';button.style.cssText='background:#171512;color:white;border:1px solid #c7a96a;border-radius:8px;padding:5px;width:90px;cursor:pointer';
     const thumb=document.createElement('img');thumb.src=url;thumb.loading='lazy';thumb.alt=p.name+' — '+(['Front','Back'][index]||'View '+(index+1));thumb.style.cssText='width:100%;height:90px;object-fit:contain';
     const label=document.createElement('span');label.textContent=['Front','Back'][index]||'View '+(index+1);button.append(thumb,label);
     button.onclick=()=>{picture.src=url;picture.scrollIntoView({block:'nearest',behavior:'smooth'});};gallery.append(button);
    });
    picture.after(gallery);
   }
  }`,'bomber views');
 jx("const photo=p.image?`<img src=\"${p.image}\" alt=\"${title}\" loading=\"lazy\">`:","const photo=(p.backFirstImage||p.image)?`<img src=\"${p.backFirstImage||p.image}\" alt=\"${title}\" loading=\"lazy\">`:","Unsung card initial image");
 jx("const photo=p.image?`<img src=\"${p.image}\" alt=\"${title}\">`:","const photo=(p.backFirstImage||p.image)?`<img src=\"${p.backFirstImage||p.image}\" alt=\"${title}\">`:","Unsung detail initial image");
 jx("function populate(){\n  sel.replaceChildren();variants.filter(v=>!color||colorOf(v)===color).forEach(v=>{","function populate(initial=false){\n  sel.replaceChildren();variants.filter(v=>!color||colorOf(v)===color).forEach(v=>{","Preserve existing image on first size load");
 jx("const v=variants.find(v=>v.id===sel.value);if(picture&&imageOf(v))picture.src=imageOf(v);\n  }","const v=variants.find(v=>v.id===sel.value);if(picture&&imageOf(v)&&!(initial&&p.backFirstImage))picture.src=imageOf(v);\n  }","Keep back on initial modal load");
 jx("  populate();\n  status.textContent='Select your size and add to THE VAULT cart.';","  populate(true);\n  status.textContent='Select your size and add to THE VAULT cart.';","Initialize existing size selection");
 fs.writeFileSync(output,jPage);
 console.log('Timeless Empire Knitted Bomber filed under SURVYVAL · JACKETS & OUTERWEAR');
}


// Direct product links reuse the existing catalog, product dialog and checkout.
{
 let linkPage=fs.readFileSync(output,'utf8');
 const lx=(a,b,label)=>{if(linkPage.split(a).length!==2)throw Error('Product link anchor mismatch: '+label);linkPage=linkPage.replace(a,()=>b);};
 lx("const original=window.openVaultListing;\nwindow.openVaultListing=function(i){","const original=window.openVaultListing;\n const vaultProductDialog=$('vault-live-detail');\n const vaultProductLink=slug=>{const url=new URL('/',location.origin);url.searchParams.set('product',slug);return url.href;};\n function vaultSetProductURL(slug){\n  try{const url=new URL(location.href);if(slug)url.searchParams.set('product',slug);else url.searchParams.delete('product');if(url.href!==location.href)history.replaceState(history.state,'',url.href);}catch(e){console.warn('Product URL could not be updated',e);}\n }\n vaultProductDialog?.addEventListener('close',()=>{if(!vaultProductDialog.open)vaultSetProductURL(null);});\n window.openVaultListing=function(i){","existing product dialog");
 lx("body.appendChild(block);const cartShortcut=","body.appendChild(block);\n vaultSetProductURL(p.slug);\n const share=document.createElement('button');share.type='button';share.className='outlinebtn';share.textContent='COPY PRODUCT LINK';share.style.cssText='display:block;width:100%;margin-top:12px;padding:12px';\n share.addEventListener('click',async()=>{\n  const url=vaultProductLink(p.slug);\n  try{await navigator.clipboard.writeText(url);share.textContent='LINK COPIED';}catch(e){window.prompt('Copy this direct product link:',url);}\n });\n body.appendChild(share);\n const cartShortcut=","copy product link");
 lx("/* vault published catalog ready */ renderProducts();","/* vault published catalog ready */ renderProducts();\n const vaultRequestedSlug=new URLSearchParams(location.search).get('product');\n if(vaultRequestedSlug){\n  const vaultRequestedIndex=liveCatalog.findIndex(p=>p.slug===vaultRequestedSlug&&listing.some(x=>x.slug===p.slug)&&!p.cap);\n  if(vaultRequestedIndex>=0){\n   window.openVaultListing(vaultRequestedIndex);\n  }else{\n   const note=document.createElement('p');note.setAttribute('role','status');note.style.cssText='max-width:900px;margin:12px auto;padding:12px;text-align:center;color:inherit';\n   note.textContent=listing.length?'This product is no longer available. You can still shop all pieces below.':'We could not load this product right now. Please refresh to try again or shop the collection.';\n   document.getElementById('productGrid')?.before(note);\n   if(listing.length)vaultSetProductURL(null);\n  }\n }","open exact published link after catalog loads");
 fs.writeFileSync(output,linkPage);
 console.log('Direct links enabled for published Vault products');
}

// Conversion refinements; preserve the approved catalog and existing Fourthwall checkout.
{
 let page=fs.readFileSync(output,'utf8');
 const changes=[
  {
    "from": " const share=document.createElement('button');share.type='button';share.className='outlinebtn';share.textContent='COPY PRODUCT LINK';share.style.cssText='display:block;width:100%;margin-top:12px;padding:12px';\n share.addEventListener('click',async()=>{\n  const url=vaultProductLink(p.slug);\n  try{await navigator.clipboard.writeText(url);share.textContent='LINK COPIED';}catch(e){window.prompt('Copy this direct product link:',url);}\n });\n body.appendChild(share);",
    "to": " const share=document.createElement('button');share.type='button';share.className='vault-share-icon';\n share.setAttribute('aria-label','Share product');share.title='Share product';\n share.style.cssText='display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:10px;border:1px solid rgba(212,184,121,.42);border-radius:50%;background:transparent;color:#d4b879;cursor:pointer;flex:0 0 auto';\n share.innerHTML='<svg viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"18\" cy=\"5\" r=\"3\"/><circle cx=\"6\" cy=\"12\" r=\"3\"/><circle cx=\"18\" cy=\"19\" r=\"3\"/><path d=\"m8.7 10.5 6.6-4M8.7 13.5l6.6 4\"/></svg>';\n const shareRow=document.createElement('div');shareRow.style.cssText='display:flex;justify-content:flex-end;align-items:center;gap:8px;margin:0 0 4px';\n shareRow.dataset.vaultShare='1';\n const feedback=document.createElement('span');feedback.setAttribute('role','status');feedback.style.cssText='font-size:12px;color:#d4b879';\n shareRow.append(feedback,share);body.prepend(shareRow);\n share.addEventListener('click',async()=>{\n  const url=vaultProductLink(p.slug);\n  if(typeof navigator.share==='function'){\n   try{await navigator.share({title:p.name,text:'THE VAULT EMPIRE',url});return}catch(e){if(e?.name==='AbortError')return;}\n  }\n  try{await navigator.clipboard.writeText(url);feedback.textContent='Link copied';setTimeout(()=>{feedback.textContent=''},2500);}catch(e){window.prompt('Copy this product link:',url);}\n });\n vaultTrack('ViewContent',{content_ids:[p.slug],content_name:p.name,content_type:'product'});",
    "label": "compact share"
  },
  {
    "from": "const KEY='vault_multi_cart_v033';",
    "to": "const KEY='vault_multi_cart_v033';\nconst SIZE_KEY='vault_preferred_size_v1';\nconst normalizeSize=s=>String(s||'').trim().toUpperCase().replace(/\\s+/g,'');\nconst wearableSize=s=>/^(?:XXXS|XXS|XS|S|M|L|XL|[2-7]XL|XXL|XXXL|XXXXL|SMALL|MEDIUM|LARGE|X-LARGE)$/.test(normalizeSize(s));\nfunction getSizePreference(){try{return JSON.parse(localStorage.getItem(SIZE_KEY)||'{}')||{}}catch(e){return {}}}\nfunction rememberSize(p,size){if(!wearableSize(size))return;try{const pref=getSizePreference();pref[p.category||'apparel']=size;pref.last=size;localStorage.setItem(SIZE_KEY,JSON.stringify(pref))}catch(e){}}\nfunction vaultTrack(event,params){try{if(typeof window.fbq==='function')window.fbq('track',event,params)}catch(e){}}",
    "label": "local size preference and event helper"
  },
  {
    "from": "const id=o.value;const p=liveCatalog[Number(sel.dataset.catalogIndex)];if(!p)return;",
    "to": "const id=o.value;const p=liveCatalog.find(x=>x.slug===sel.dataset.productSlug);if(!p||o.dataset.preview==='true'||$('vault-add-selection')?.disabled)return;\n rememberSize(p,o.dataset.size);",
    "label": "stable product and selected variant"
  },
  {
    "from": "save();$('vault-live-detail').close();showCart();msg('Added to THE VAULT cart.');",
    "to": "save();vaultTrack('AddToCart',{content_ids:[p.slug],content_name:p.name,content_type:'product',contents:[{id:p.slug,quantity:1,item_price:Number(o.dataset.price)}],value:Number(o.dataset.price),currency:'USD'});$('vault-live-detail').close();showCart();msg('Added to THE VAULT cart.');",
    "label": "confirmed add analytics"
  },
  {
    "from": "$('vault-size-select').dataset.catalogIndex=i;",
    "to": "$('vault-size-select').dataset.catalogIndex=i;$('vault-size-select').dataset.productSlug=p.slug;",
    "label": "stable slug"
  },
  {
    "from": "function populate(initial=false){\n  sel.replaceChildren();variants.filter(v=>!color||colorOf(v)===color).forEach(v=>{",
    "to": "function populate(initial=false){\n  const previous=sel.selectedOptions[0]?.dataset.size;\n  const pref=getSizePreference();\n  const wanted=previous||pref[p.category||'apparel']||pref.last;\n  sel.replaceChildren();const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Choose your size';placeholder.disabled=true;sel.appendChild(placeholder);\n  variants.filter(v=>!color||colorOf(v)===color).forEach(v=>{",
    "label": "explicit size choice"
  },
  {
    "from": "add.disabled=!sel.value;\n  const v=variants.find(v=>v.id===sel.value);",
    "to": "const available=[...sel.options].filter(o=>o.value);\n  const preferred=available.find(o=>normalizeSize(o.dataset.size)===normalizeSize(wanted));\n  const oneSize=available.length===1&&/^one\\s*size$/i.test(available[0].dataset.size||'')?available[0]:null;\n  sel.value=(preferred||oneSize)?.value||'';\n  add.disabled=!sel.value;\n  status.textContent=preferred?(previous?'Size selected.':'Your preferred size is selected. Change it if needed.'):oneSize?'One size available.':'Choose your size to add to the cart.';\n  const v=variants.find(v=>v.id===sel.value);",
    "label": "auto restore preferred size only if valid"
  },
  {
    "from": "sel.onchange=()=>{const v=variants.find(v=>v.id===sel.value);if(picture&&imageOf(v))picture.src=imageOf(v);add.disabled=!v;};\n  populate(true);\n  status.textContent='Select your size and add to THE VAULT cart.';",
    "to": "sel.onchange=()=>{const v=variants.find(v=>v.id===sel.value);if(picture&&imageOf(v))picture.src=imageOf(v);add.disabled=!v;status.textContent=v?'Size selected — ready to add to cart.':'Choose your size to add to the cart.';};\n  populate(true);",
    "label": "size feedback"
  },
  {
    "from": "if(data.access?.type && data.access.type!=='PUBLIC')throw Error('This product is not published.');",
    "to": "if(!sel.isConnected||sel!==$('vault-size-select'))return;\n  if(data.access?.type && data.access.type!=='PUBLIC')throw Error('This product is not published.');",
    "label": "stale modal response guard"
  },
  {
    "from": "if(!result.id)throw Error('Checkout could not be created.');",
    "to": "if(!result.id)throw Error('Checkout could not be created.');\n  vaultTrack('InitiateCheckout',{content_ids:cart.map(x=>x.slug),content_type:'product',num_items:cart.reduce((n,x)=>n+x.quantity,0),value:Number(cart.reduce((n,x)=>n+x.price*x.quantity,0).toFixed(2)),currency:'USD'});",
    "label": "checkout handoff analytics"
  },
  {
    "from": "if(/^(?:www\\.)?thevaultempire\\.com$|^warm-medovik-b368bb\\.netlify\\.app$/.test(location.hostname)){",
    "to": "let vaultAudit=false;try{if(new URLSearchParams(location.search).get('vaultAudit')==='1')sessionStorage.setItem('vaultAudit','1');vaultAudit=sessionStorage.getItem('vaultAudit')==='1'}catch(e){}\nif(!vaultAudit&&/^(?:www\\.)?thevaultempire\\.com$|^warm-medovik-b368bb\\.netlify\\.app$/.test(location.hostname)){",
    "label": "exclude QA sessions"
  }
];
 for(const {from,to,label} of changes){if(page.split(from).length!==2)throw Error('Conversion patch anchor mismatch: '+label);page=page.replace(from,()=>to);}
 fs.writeFileSync(output,page);
 console.log('Compact native product share, remembered size and funnel events installed');
}

// SURVYVAL INTELLIGENCE — first-party event signals via tiny static resources and existing private Netlify request logs.
{
 let page=fs.readFileSync(output,'utf8');
 const changes=[
  {
    "from": "function vaultTrack(event,params){try{if(typeof window.fbq==='function')window.fbq('track',event,params)}catch(e){}}",
    "to": "function vaultTrack(event,params){try{if(typeof window.fbq==='function')window.fbq('track',event,params)}catch(e){}try{const name={ViewContent:'view',AddToCart:'cart',InitiateCheckout:'checkout'}[event];if(name)window.vaultInsight?.(name,params)}catch(e){}}"
  },
  {
    "from": "await navigator.share({title:p.name,text:'THE VAULT EMPIRE',url});return",
    "to": "await navigator.share({title:p.name,text:'THE VAULT EMPIRE',url});window.vaultInsight?.('share',{content_ids:[p.slug]});return"
  },
  {
    "from": "await navigator.clipboard.writeText(url);feedback.textContent='Link copied';",
    "to": "await navigator.clipboard.writeText(url);window.vaultInsight?.('share',{content_ids:[p.slug]});feedback.textContent='Link copied';"
  }
];
 for(const {from,to} of changes){if(page.split(from).length!==2)throw Error('Intelligence anchor mismatch: '+from.slice(0,90));page=page.replace(from,()=>to);}
 const source=fs.readFileSync(path.join(root,'vault-insights.js'),'utf8');
 if(page.split('</head>').length!==2||/<\/script/i.test(source))throw Error('Intelligence script guard failed');
 page=page.replace('</head>',()=>'<script>'+source+'</script></head>');
 for(const name of ['vault-insights','vault-insights-qa']){const dir=path.join(root,name);fs.mkdirSync(dir,{recursive:true});for(const ev of ['session','page','view','cart','checkout','share','active'])fs.writeFileSync(path.join(dir,ev+'.txt'),'OK\n');}
 fs.writeFileSync(output,page);
 console.log('SURVYVAL INTELLIGENCE first-party signals installed; no dashboard data published');
}


// Owner analytics: a navigation-only shortcut to the independently authenticated private Page.
// Do not embed or fetch private metrics or trust the existing browser-only demo gate.
{
 const ownerPage=fs.readFileSync(output,'utf8');
 const anchor="<dialog id=\"ownerDialog\"><div class=\"modalhead\"><h2>OWNER CONTROL ROOM</h2><button class=\"x\" id=\"closeDialog\" aria-label=\"Close\">×</button></div><div class=\"modalbody\">";
 const markup="<section id=\"vault-intelligence-owner\" aria-label=\"Private owner analytics\" style=\"border:1px solid #b6a16a;border-radius:8px;padding:14px;margin:0 0 14px\"><h3 style=\"margin:0 0 6px;color:#d4b879\">VAULT INTELLIGENCE</h3><p style=\"margin:0 0 12px;color:#aaa;font-size:12px\">Private sales and storefront analytics. Sign in to your authorized ChatGPT account.</p><a class=\"outlinebtn\" href=\"https://chatgpt.com/space/page_397e8959e37c8191b0e499371737fa6f\" target=\"_blank\" rel=\"noopener noreferrer\" style=\"display:inline-block;text-decoration:none;max-width:100%\">OPEN OWNER DASHBOARD ↗</a></section>";
 if(ownerPage.split(anchor).length!==2 || ownerPage.includes('id="vault-intelligence-owner"')) throw Error('Owner intelligence insertion anchor mismatch');
 fs.writeFileSync(output,ownerPage.replace(anchor,()=>anchor+markup));
 console.log('Private owner dashboard shortcut installed; no metrics exposed or checkout changed');
}
