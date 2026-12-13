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
finalHtml = finalHtml.replace('</body>', '<script defer src="/estoy-long-sleeve.js"></script><script defer src="/construction-series-second.js"></script><script defer src="/meditating-monkey-royal-crown.js"></script><script defer src="/survyval-mad-max.js"></script><script defer src="/survyval-shottas-stairway.js"></script><script defer src="/survyval-shottas-final.js"></script><script defer src="/survyval-teetee-variant-preview.js"></script><script defer src="/fourthwall-catalog-color-swatches.js"></script><script defer src="/storyboard-shop-all-scroll.js"></script></body>');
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
    if(inner&&!inner.querySelector('[data-bpbp-hero]')){const hero=document.createElement('button');hero.type='button';hero.className='vault-cap';hero.dataset.bpbpHero='1';hero.style.cssText='position:absolute;inset:0;display:flex;align-items:center;justify-content:center;z-index:5;background:transparent;border:0;cursor:pointer;width:100%;height:100%';hero.setAttribute('aria-label','Shop Rule #1 Tee');const img=document.createElement('img');img.src=bp.image;img.alt='Blessed People Bless People Rule #1 Tee';img.style.cssText='width:76%;height:76%;object-fit:contain;display:block';hero.append(img);hero.onclick=()=>window.openVaultListing(liveCatalog.findIndex(p=>p.slug==='rule-1-tee'));inner.append(hero);}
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
      if((previous&&img.getAttribute('src')===previous&&previous!==url&&img.closest('#vault-bpbp-feature,[data-bpbp-hero]'))||(item.slug==='rule-1-tee'&&img.closest('#vault-bpbp-feature,[data-bpbp-hero]')))img.src=url;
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
  for(const slug of ['rule-1-tee','block-letter-j-1-rule','survyval-land-shark-edition-graphic-tee','survyval-land-shark-overlook-hotel-edition-graphic-tee','survyval-land-shark-sakura-dynasty-edition-tee']){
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
   const candidates=[...new Set(urls)];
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
 if(current&&!current.complete){current.addEventListener('error',recover,{once:true});setTimeout(()=>{if(!current.naturalWidth)recover();},1500);}else recover();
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
