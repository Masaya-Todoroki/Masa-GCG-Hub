/* =====================================================================
   MASA'S GCG HUB — PROXY MAKER
   USER-EDITABLE SETTINGS: paper dimensions, card size, paths and limits.
   Existing DeckBuilder data/artwork are reused, never changed.
   ===================================================================== */
const PROXY_CONFIG = {
  CARD_SETS: [...Array.from({length:14},(_,i)=>'ST'+String(i+1).padStart(2,'0')),
              ...Array.from({length:6},(_,i)=>'GD'+String(i+1).padStart(2,'0')), 'EB01'],
  DATA_ROOT: 'DeckBuilder/Data',
  CARD_ROOT: 'DeckBuilder/Cards',
  ALT_ART_ROOT: 'images',
  CARD_WIDTH_MM: 63,
  CARD_HEIGHT_MM: 88,
  PAPER_SIZES: {A4:[210,297], A3:[297,420], A5:[148,210], 'US Letter':[215.9,279.4]},
  DEFAULT_PAPER: 'A4',
  DEFAULT_MARGIN_MM: 5,
  DEFAULT_GAP_MM: 5,
  MAX_MARGIN_MM: 25,
  MAX_GAP_MM: 10,
  DEFAULT_GUIDES: false,
  EXPORT_DPI: 300,
  GUIDE_WIDTH_MM: 0.13,
  MAX_TOTAL_CARDS: 300,
  MAX_COPIES_PER_ARTWORK: 99,
  CATALOGUE_BATCH: 72,
  DATA_TIMEOUT_MS: 12000,
  IMAGE_TIMEOUT_MS: 12000
};

(() => {
  'use strict';
  const C = PROXY_CONFIG, $ = id => document.getElementById(id);
  const state = {cards:[], byId:new Map(), selected:new Map(), activeArt:new Map(), page:0,
    visible:C.CATALOGUE_BATCH, exporting:false, artToken:0, failedSets:[], loaded:false};
  const artKey = (id, kind) => id+'|'+kind;
  const total = () => [...state.selected.values()].reduce((n,x)=>n+x.qty,0);
  const clamp = (n,min,max) => Math.min(max,Math.max(min,n));
  const mmToPx = mm => Math.round(mm*C.EXPORT_DPI/25.4);
  const el = (tag,cls,txt) => {const x=document.createElement(tag);if(cls)x.className=cls;if(txt!=null)x.textContent=txt;return x;};
  const button = (label, fn, cls) => {const b=el('button',cls,label);b.type='button';b.addEventListener('click',fn);return b;};
  function message(text='',error=false){$('message').textContent=text;$('message').classList.toggle('error',error);}
  function importMessage(text='',error=false){$('importStatus').textContent=text;$('importStatus').classList.toggle('error',error);}
  function strList(v){return (Array.isArray(v)?v:[v]).filter(x=>typeof x==='string'&&x.trim()).map(x=>x.trim());}
  function getSet(id){return id.split('-')[0];}
  // Extra Booster (EBxx) always follows other sets, including future EB releases.
  const ebRank = id => /^EB\d+$/i.test(getSet(id)) ? 1 : 0;
  const compareCards = (a,b) => ebRank(a.id)-ebRank(b.id) || a.id.localeCompare(b.id,undefined,{numeric:true});
  const orderedSelection = () => [...state.selected.values()].sort((a,b)=>ebRank(a.card.id)-ebRank(b.card.id));
  function artPaths(card,kind){
    const p=getSet(card.id), id=card.id;
    if(kind==='alt') return [C.ALT_ART_ROOT+'/'+p+'/'+id+'.webp', C.ALT_ART_ROOT+'/'+p+'/'+id+'.png'];
    return [C.CARD_ROOT+'/'+p+'/'+id+'.webp', C.CARD_ROOT+'/'+id+'.webp',
      C.CARD_ROOT+'/'+p+'/'+id+'.png', C.CARD_ROOT+'/'+id+'.png'];
  }
  const artLabel=kind=>kind==='alt'?'Alternate art':'Standard art';
  function attachImage(img, paths, fail, lazy=false){
    if(lazy)img.loading='lazy';
    let i=0;img.addEventListener('error',()=>{if(++i<paths.length)img.src=paths[i];else{img.hidden=true;fail?.();}});
    img.src=paths[0];
  }
  async function loadImage(paths){
    for(const src of paths){
      try {
        const img=await new Promise((resolve,reject)=>{
          const im=new Image(),timer=setTimeout(()=>{im.onload=im.onerror=null;reject(Error('Image timed out'));},C.IMAGE_TIMEOUT_MS);
          im.onload=()=>{clearTimeout(timer);resolve(im);}; im.onerror=()=>{clearTimeout(timer);reject(Error('Image unavailable'));};
          im.src=src;
        });
        if(img.naturalWidth&&img.naturalHeight)return img;
      }catch{}
    }
    throw Error('Artwork image unavailable');
  }
  function setOptions(id,values){
    const s=$(id), old=s.value;
    while(s.options.length>1)s.remove(1);
    for(const value of values){const o=el('option','',value);o.value=value;s.add(o);}
    if([...s.options].some(o=>o.value===old))s.value=old;
  }
  async function loadCards(){
    $('catalogueStatus').textContent='Loading card database…';
    const results=await Promise.allSettled(C.CARD_SETS.map(async set=>{
      const r=await fetch(C.DATA_ROOT+'/'+set+'.json',{signal:AbortSignal.timeout(C.DATA_TIMEOUT_MS)});
      if(!r.ok)throw Error(set);
      const data=await r.json();
      const cards=Array.isArray(data)?data:data.cards;
      if(!Array.isArray(cards))throw Error(set);
      return cards;
    }));
    state.failedSets=[];state.byId.clear();
    results.forEach((result,i)=>{
      if(result.status!=='fulfilled'){state.failedSets.push(C.CARD_SETS[i]);return;}
      for(const obj of result.value){
        if(!obj||typeof obj.id!=='string'||typeof obj.name!=='string')continue;
        const id=obj.id.toUpperCase().trim();
        if(!/^[A-Z0-9]+-\d{3}$/.test(id)||state.byId.has(id))continue;
        state.byId.set(id,{id,name:obj.name,set:getSet(id),
          colours:strList(obj.color??obj.colour??obj.colors??obj.colours),types:strList(obj.type)});
      }
    });
    state.cards=[...state.byId.values()].sort(compareCards);
    state.loaded=true;
    setOptions('set',[...new Set(state.cards.map(c=>c.set))]);
    setOptions('colour',[...new Set(state.cards.flatMap(c=>c.colours))].sort());
    setOptions('type',[...new Set(state.cards.flatMap(c=>c.types))].sort());
    $('importOpen').disabled=!state.cards.length;
    renderCatalogue();
  }
  function qty(id,kind){return state.selected.get(artKey(id,kind))?.qty||0;}
  function cardTotal(id){return qty(id,'standard')+qty(id,'alt');}
  function mutate(card,kind,delta,quiet=false){
    if(state.exporting)return 0;
    const key=artKey(card.id,kind), old=qty(card.id,kind);
    const next=clamp(old+delta,0,Math.min(C.MAX_COPIES_PER_ARTWORK,C.MAX_TOTAL_CARDS-total()+old));
    if(next)state.selected.set(key,{card,kind,qty:next});
    else state.selected.delete(key);
    if(!quiet){
      if(delta>0&&next-old<delta)message('Selection limit reached.',true);else message('');
      if($('selectedOnly').checked&&cardTotal(card.id)===0)renderCatalogue();
      else refreshTile(card);
      renderLayout();
    }
    return next-old;
  }
  function cardMatches(c){
    const q=$('search').value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return q.every(word=>(c.id+' '+c.name).toLowerCase().includes(word))
      &&(!$('set').value||c.set===$('set').value)
      &&(!$('colour').value||c.colours.includes($('colour').value))
      &&(!$('type').value||c.types.includes($('type').value))
      &&(!$('selectedOnly').checked||cardTotal(c.id)>0);
  }
  function quantityControls(card,kind){
    const row=el('div','qty-row'), num=el('span','',qty(card.id,kind));
    const minus=button('−',()=>mutate(card,kind,-1)), plus=button('+',()=>mutate(card,kind,1));
    minus.setAttribute('aria-label','Remove '+card.id+' '+artLabel(kind));
    plus.setAttribute('aria-label','Add '+card.id+' '+artLabel(kind));
    minus.disabled=!qty(card.id,kind)||state.exporting;
    plus.disabled=state.exporting||qty(card.id,kind)>=C.MAX_COPIES_PER_ARTWORK;
    row.append(minus,num,plus);return row;
  }
  function makeTile(card){
    let kind=state.activeArt.get(card.id)||'standard';
    if($('selectedOnly').checked&&!state.activeArt.has(card.id)&&!qty(card.id,kind)&&qty(card.id,'alt'))kind='alt';
    const tile=el('article','card-tile'+(cardTotal(card.id)?' selected':''));
    tile.dataset.cardId=card.id;
    const imageBtn=button('',()=>mutate(card,kind,1),'card-image');
    imageBtn.setAttribute('aria-label','Add '+card.name+' '+card.id+' '+artLabel(kind));
    imageBtn.disabled=state.exporting;
    const img=el('img');img.alt=card.name;
    attachImage(img,artPaths(card,kind),()=>imageBtn.append(el('span','missing','Image unavailable')),true);
    imageBtn.append(img);
    const code=el('span','card-code',card.id+(cardTotal(card.id)>qty(card.id,kind)?' · '+cardTotal(card.id)+' total':''));
    tile.append(imageBtn,code,el('div','card-name',card.name),quantityControls(card,kind),
      button(kind==='alt'?'Alternate art ▾':'Standard art ▾',()=>openArt(card),'art-button'));
    return tile;
  }
  function refreshTile(card){
    const old=[...$('cardGrid').children].find(x=>x.dataset.cardId===card.id);
    if(old)old.replaceWith(makeTile(card));
  }
  function renderCatalogue(){
    if(!state.loaded)return;
    const filtered=state.cards.filter(cardMatches), shown=filtered.slice(0,state.visible);
    const grid=$('cardGrid');grid.replaceChildren(...shown.map(makeTile));
    if(!shown.length)grid.append(el('p','empty',state.cards.length?'No matching cards.':'No card data found. Check the DeckBuilder/Data folder.'));
    const suffix=state.failedSets.length?' · '+state.failedSets.length+' set files unavailable':'';
    $('catalogueStatus').textContent=(state.cards.length?filtered.length+' cards'+suffix:'Card database unavailable');
    $('catalogueStatus').title=state.failedSets.length?'Unavailable sets: '+state.failedSets.join(', '):'';
    $('more').hidden=shown.length>=filtered.length;
  }
  async function openArt(card){
    if(state.exporting)return;
    const token=++state.artToken, dialog=$('artDialog'), options=$('artOptions');
    $('artTitle').textContent=card.id+' · '+card.name;
    options.replaceChildren();$('artStatus').textContent='Checking available artwork…';
    if(!dialog.open)dialog.showModal();
    const variants=['standard','alt'];
    const results=await Promise.allSettled(variants.map(k=>loadImage(artPaths(card,k))));
    if(!dialog.open||token!==state.artToken)return;
    let available=0;
    results.forEach((r,i)=>{
      if(r.status!=='fulfilled')return;
      available++;
      const kind=variants[i];
      const b=button('',()=>{
        state.activeArt.set(card.id,kind);dialog.close();refreshTile(card);
      },'art-option');
      b.setAttribute('aria-pressed',String(kind===(state.activeArt.get(card.id)||'standard')));
      const im=r.value;im.alt=artLabel(kind);b.append(im,el('span','',artLabel(kind)+' · '+qty(card.id,kind)+' selected'));options.append(b);
    });
    $('artStatus').textContent=available===2?'Select the artwork to use in the card browser.':available?'Only one artwork is available in the existing site files.':'No artwork found for this card.';
  }
  function getNumber(id,defaultValue,max){
    const raw=$(id).value;
    return raw===''?defaultValue:clamp(Number.isFinite(+raw)?+raw:defaultValue,0,max);
  }
  function layout(){
    const key=$('paper').value;
    let [w,h]=C.PAPER_SIZES[key]||C.PAPER_SIZES[C.DEFAULT_PAPER];
    if($('orientation').value==='landscape')[w,h]=[h,w];
    const margin=getNumber('margin',C.DEFAULT_MARGIN_MM,C.MAX_MARGIN_MM),gap=getNumber('gap',C.DEFAULT_GAP_MM,C.MAX_GAP_MM);
    const cw=C.CARD_WIDTH_MM,ch=C.CARD_HEIGHT_MM;
    const cols=Math.max(0,Math.floor((w-2*margin+gap+1e-8)/(cw+gap)));
    const rows=Math.max(0,Math.floor((h-2*margin+gap+1e-8)/(ch+gap)));
    const capacity=cols*rows, cards=[];
    for(const entry of orderedSelection())for(let i=0;i<entry.qty;i++)cards.push(entry);
    const pages=capacity?Math.ceil(cards.length/capacity):0;
    const x=(w-(cols*cw+Math.max(0,cols-1)*gap))/2;
    const y=(h-(rows*ch+Math.max(0,rows-1)*gap))/2;
    return {w,h,cw,ch,cols,rows,gap,capacity,cards,pages,x,y,guides:$('guides').checked,key,orientation:$('orientation').value};
  }
  const slot = (l,i) => [l.x+(i%l.cols)*(l.cw+l.gap), l.y+Math.floor(i/l.cols)*(l.ch+l.gap)];
  function renderSelection(){
    $('selectionSummary').textContent='Selected artwork ('+state.selected.size+')';
    const rows=orderedSelection().map(({card,kind,qty:q})=>{
      const row=el('div','selection-item');
      row.append(el('span','',card.id+' · '+card.name+(kind==='alt'?' (Alt)':'')),quantityControls(card,kind));
      return row;
    });
    $('selectionList').replaceChildren(...rows);
    $('clear').disabled=!state.selected.size||state.exporting;
  }
  function renderLayout(){
    const l=layout(), preview=$('paperPreview');
    state.page=clamp(state.page,0,Math.max(l.pages-1,0));
    $('totals').textContent=l.cards.length+' card'+(l.cards.length===1?'':'s')+' · '+l.pages+' page'+(l.pages===1?'':'s');
    $('capacity').textContent=l.capacity+' per sheet · '+l.cols+' × '+l.rows;
    $('pageLabel').textContent='Page '+(l.pages?state.page+1:0)+' of '+l.pages;
    $('prev').disabled=state.page<=0||state.exporting;
    $('next').disabled=state.page>=l.pages-1||state.exporting;
    $('printAll').disabled=!l.pages||state.exporting;
    $('exportPage').disabled=!l.pages||state.exporting;
    $('exportAll').disabled=!l.pages||state.exporting;
    $('importOpen').disabled=!state.cards.length||state.exporting;
    preview.style.aspectRatio=l.w+'/'+l.h;
    preview.replaceChildren();
    if(!l.pages)preview.append(el('p','paper-empty',l.cards.length?'No cards fit. Reduce margin or spacing.':'Select cards to preview your sheet.'));
    else l.cards.slice(state.page*l.capacity,(state.page+1)*l.capacity).forEach(({card,kind},i)=>{
      const [x,y]=slot(l,i), wrap=el('div','sheet-card'+(l.guides?' guide':''));
      Object.assign(wrap.style,{left:x/l.w*100+'%',top:y/l.h*100+'%',width:l.cw/l.w*100+'%',height:l.ch/l.h*100+'%'});
      const img=el('img');img.alt=card.id;
      attachImage(img,artPaths(card,kind),()=>{wrap.append(el('span','sheet-missing',card.id+' image unavailable'));});
      wrap.append(img);preview.append(wrap);
    });
    renderSelection();
  }
  function parseLine(line){
    const m=line.match(/\b([A-Z0-9]{1,12}-\d{3})\b/i);
    if(!m)return null;
    const before=line.slice(0,m.index).trim(),after=line.slice(m.index+m[0].length).trim();
    const b=before.match(/^(\d+)\s*(?:[x×*]\s*)?$/i);
    const a=after.match(/^\s*[x×*]?\s*(\d+)\s*$/i);
    const q=Number(b?.[1]||a?.[1]||1);
    if(!Number.isSafeInteger(q)||q<1)return null;
    return {id:m[1].toUpperCase(),qty:q};
  }
  function importText(){
    const misses=[], malformed=[];let count=0,limited=0;
    for(const raw of $('deckText').value.split(/\r?\n/)){
      const line=raw.trim();if(!line||line.startsWith('#')||/^(deck|main deck|sideboard|resource|tokens?)\s*:?$/i.test(line))continue;
      const parsed=parseLine(line);
      if(!parsed){malformed.push(line.slice(0,45));continue;}
      const card=state.byId.get(parsed.id);
      if(!card){misses.push(parsed.id);continue;}
      const added=mutate(card,'standard',parsed.qty,true);
      count+=added;limited+=parsed.qty-added;
    }
    state.visible=C.CATALOGUE_BATCH;renderCatalogue();renderLayout();
    const parts=[count+' cards added.'];
    if(misses.length)parts.push('Unknown: '+[...new Set(misses)].join(', ')+'.');
    if(malformed.length)parts.push('Unrecognised lines: '+malformed.join('; ')+'.');
    if(limited)parts.push(limited+' copies exceeded the selection limit.');
    if(misses.length||malformed.length||limited){importMessage(parts.join(' '),true);$('deckText').value='';}
    else if(count){$('importDialog').close();$('deckText').value='';message(parts.join(' '));}
    else importMessage('No cards added.',true);
  }

  /* PNG and ZIP output. Browser PNGs normally carry 96 DPI metadata;
     replace pHYs with exact pixels/metre so print apps can read 300 DPI. */
  const CRC_TABLE=Uint32Array.from({length:256},(_,n)=>{
    let c=n;for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;
  });
  function crc32(bytes){let c=0xffffffff;for(let i=0;i<bytes.length;i++)c=CRC_TABLE[(c^bytes[i])&255]^(c>>>8);return (c^0xffffffff)>>>0;}
  function withDpi(bytes){
    const ppm=Math.round(C.EXPORT_DPI/0.0254), data=new Uint8Array(21), dv=new DataView(data.buffer);
    dv.setUint32(0,9);data.set([112,72,89,115],4);dv.setUint32(8,ppm);dv.setUint32(12,ppm);data[16]=1;
    dv.setUint32(17,crc32(data.subarray(4,17)));
    const parts=[bytes.subarray(0,8)];let p=8;
    while(p+12<=bytes.length){
      const size=new DataView(bytes.buffer,bytes.byteOffset+p,4).getUint32(0);
      const end=p+12+size;if(end>bytes.length)throw Error('Invalid PNG output');
      const type=String.fromCharCode(...bytes.subarray(p+4,p+8));
      if(type!=='pHYs')parts.push(bytes.subarray(p,end));
      if(type==='IHDR')parts.push(data);
      p=end;
    }
    return new Blob(parts,{type:'image/png'});
  }
  function drawContain(ctx,img,x,y,w,h){
    const s=Math.min(w/img.naturalWidth,h/img.naturalHeight), iw=img.naturalWidth*s,ih=img.naturalHeight*s;
    ctx.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih);
  }
  async function renderPng(l,page,cache){
    const canvas=document.createElement('canvas');canvas.width=mmToPx(l.w);canvas.height=mmToPx(l.h);
    const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');
    ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
    const entries=l.cards.slice(page*l.capacity,(page+1)*l.capacity);
    try{
      for(let i=0;i<entries.length;i++){
        const {card,kind}=entries[i],key=artKey(card.id,kind);
        if(!cache.has(key))cache.set(key,loadImage(artPaths(card,kind)));
        let img;try{img=await cache.get(key);}catch{throw Error('Cannot export: '+card.id+' ('+artLabel(kind)+') image unavailable. Remove it or check the card files.');}
        const [mx,my]=slot(l,i),x=mmToPx(mx),y=mmToPx(my),w=mmToPx(mx+l.cw)-x,h=mmToPx(my+l.ch)-y;
        drawContain(ctx,img,x,y,w,h);
        if(l.guides){ctx.strokeStyle='#333';ctx.lineWidth=Math.max(1,mmToPx(C.GUIDE_WIDTH_MM));const inset=ctx.lineWidth/2;ctx.strokeRect(x+inset,y+inset,w-ctx.lineWidth,h-ctx.lineWidth);}
      }
      const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('PNG export failed')),'image/png'));
      return withDpi(new Uint8Array(await blob.arrayBuffer()));
    }finally{canvas.width=canvas.height=1;}
  }
  // A standards-compliant, uncompressed ZIP (PNG images are already compressed).
  async function zipFiles(files){
    const encoder=new TextEncoder(),locals=[],central=[];let offset=0,centralSize=0;
    const now=new Date(),time=(now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1),
      date=((Math.max(1980,now.getFullYear())-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate();
    for(const file of files){
      const name=encoder.encode(file.name),bytes=new Uint8Array(await file.blob.arrayBuffer()),size=bytes.length,crc=crc32(bytes);
      const local=new Uint8Array(30+name.length),a=new DataView(local.buffer);
      a.setUint32(0,0x04034b50,true);a.setUint16(4,20,true);a.setUint16(6,0x0800,true);
      a.setUint16(10,time,true);a.setUint16(12,date,true);a.setUint32(14,crc,true);a.setUint32(18,size,true);a.setUint32(22,size,true);a.setUint16(26,name.length,true);local.set(name,30);
      const dir=new Uint8Array(46+name.length),b=new DataView(dir.buffer);
      b.setUint32(0,0x02014b50,true);b.setUint16(4,20,true);b.setUint16(6,20,true);b.setUint16(8,0x0800,true);
      b.setUint16(12,time,true);b.setUint16(14,date,true);b.setUint32(16,crc,true);b.setUint32(20,size,true);b.setUint32(24,size,true);b.setUint16(28,name.length,true);b.setUint32(42,offset,true);dir.set(name,46);
      locals.push(local,file.blob);central.push(dir);offset+=local.length+size;centralSize+=dir.length;
    }
    const end=new Uint8Array(22),e=new DataView(end.buffer);
    e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,centralSize,true);e.setUint32(16,offset,true);
    return new Blob([...locals,...central,end],{type:'application/zip'});
  }
  function download(blob,name){
    const url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  async function exportImages(all){
    if(state.exporting)return;
    const l=layout();if(!l.pages)return;
    const pages=all?Array.from({length:l.pages},(_,i)=>i):[state.page];
    state.exporting=true;renderCatalogue();renderLayout();
    for(const id of ['paper','orientation','margin','gap','guides'])$(id).disabled=true;
    try{
      const files=[],cache=new Map(),base='GCG-proxies-'+l.key.replace(/\s+/g,'-')+'-'+l.orientation;
      for(const page of pages){
        message('Exporting page '+(files.length+1)+' of '+pages.length+'…');
        files.push({name:base+'-page-'+String(page+1).padStart(2,'0')+'.png',blob:await renderPng(l,page,cache)});
      }
      if(all)download(await zipFiles(files),base+'.zip');else download(files[0].blob,files[0].name);
      message('Export ready. Print at 100% actual size.');
    }catch(err){message(err.message||'Export failed.',true);}
    finally{
      state.exporting=false;for(const id of ['paper','orientation','margin','gap','guides'])$(id).disabled=false;
      renderCatalogue();renderLayout();
    }
  }
  /* Build every print page using the same physical card slots as PNG export.
     Original artwork is retained at source resolution, avoiding a second rasterisation. */
  async function buildPrintSheets(l,cache,onProgress=()=>{}){
    const sheets=el('div','proxy-print-sheets');
    sheets.setAttribute('aria-hidden','true');
    for(let page=0;page<l.pages;page++){
      onProgress(page);
      const sheet=el('section','proxy-print-sheet');
      // A tiny tolerance prevents fractional CSS-to-printer rounding adding blank pages.
      // Card positions themselves are unchanged and remain exact millimetre values.
      Object.assign(sheet.style,{width:l.w+'mm',height:(l.h-.2)+'mm'});
      const cards=l.cards.slice(page*l.capacity,(page+1)*l.capacity);
      for(let i=0;i<cards.length;i++){
        const {card,kind}=cards[i],key=artKey(card.id,kind);
        if(!cache.has(key))cache.set(key,loadImage(artPaths(card,kind)));
        let img;
        try{img=(await cache.get(key)).cloneNode(false);if(img.decode)await img.decode();}
        catch{throw Error('Cannot print: '+card.id+' ('+artLabel(kind)+') image unavailable. Remove it or check the card files.');}
        img.alt=card.id;
        const [x,y]=slot(l,i),wrap=el('div','proxy-print-card'+(l.guides?' guide':''));
        Object.assign(wrap.style,{left:x+'mm',top:y+'mm',width:l.cw+'mm',height:l.ch+'mm'});
        if(l.guides){wrap.style.outlineWidth=C.GUIDE_WIDTH_MM+'mm';wrap.style.outlineOffset=-C.GUIDE_WIDTH_MM+'mm';}
        wrap.append(img);sheet.append(wrap);
      }
      sheets.append(sheet);
    }
    return sheets;
  }
  let printCleanup=null;
  async function printAllSheets(){
    if(state.exporting)return;
    const l=layout();if(!l.pages)return;
    if(printCleanup)printCleanup();
    state.exporting=true;renderCatalogue();renderLayout();
    for(const id of ['paper','orientation','margin','gap','guides'])$(id).disabled=true;
    try{
      const sheets=await buildPrintSheets(l,new Map(),page=>message('Preparing print page '+(page+1)+' of '+l.pages+'…'));
      const style=el('style');
      style.textContent='@page { size: '+l.w+'mm '+l.h+'mm; margin: 0; }';
      document.head.append(style);document.body.append(sheets);
      document.documentElement.classList.add('proxy-print-active');
      document.body.classList.add('proxy-print-active');
      const cleanup=()=>{
        sheets.remove();style.remove();
        document.documentElement.classList.remove('proxy-print-active');
        document.body.classList.remove('proxy-print-active');
        window.removeEventListener('afterprint',cleanup);
        if(printCleanup===cleanup)printCleanup=null;
      };
      printCleanup=cleanup;
      window.addEventListener('afterprint',cleanup,{once:true});
      // Wait for image decoding and browser style/layout updates before the print dialog.
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      message('Print dialog ready. Select actual size (100%) and the matching paper size.');
      window.print();
    }catch(err){if(printCleanup)printCleanup();message(err.message||'Printing failed.',true);}
    finally{
      state.exporting=false;for(const id of ['paper','orientation','margin','gap','guides'])$(id).disabled=false;
      renderCatalogue();renderLayout();
    }
  }
  // Initialise page controls.
  for(const [name,dimensions] of Object.entries(C.PAPER_SIZES)){
    const opt=el('option','',name+' ('+dimensions.join(' × ')+' mm)');opt.value=name;$('paper').add(opt);
  }
  $('paper').value=C.DEFAULT_PAPER;$('margin').value=C.DEFAULT_MARGIN_MM;$('gap').value=C.DEFAULT_GAP_MM;$('guides').checked=C.DEFAULT_GUIDES;
  $('margin').max=C.MAX_MARGIN_MM;$('gap').max=C.MAX_GAP_MM;
  $('importOpen').disabled=true;
  for(const id of ['search','set','colour','type','selectedOnly'])$(id).addEventListener(id==='search'?'input':'change',()=>{state.visible=C.CATALOGUE_BATCH;renderCatalogue();});
  $('more').addEventListener('click',()=>{state.visible+=C.CATALOGUE_BATCH;renderCatalogue();});
  for(const id of ['paper','orientation','margin','gap','guides'])$(id).addEventListener('input',()=>{state.page=0;renderLayout();});
  for(const id of ['margin','gap'])$(id).addEventListener('change',()=>{$(id).value=getNumber(id,id==='margin'?C.DEFAULT_MARGIN_MM:C.DEFAULT_GAP_MM,id==='margin'?C.MAX_MARGIN_MM:C.MAX_GAP_MM);renderLayout();});
  $('prev').addEventListener('click',()=>{state.page--;renderLayout();});
  $('next').addEventListener('click',()=>{state.page++;renderLayout();});
  $('clear').addEventListener('click',()=>{if(state.exporting||!state.selected.size)return;state.selected.clear();state.page=0;renderCatalogue();renderLayout();message('Selection cleared.');});
  $('importOpen').addEventListener('click',()=>{importMessage();$('importDialog').showModal();$('deckText').focus();});
  for(const id of ['importClose','importCancel'])$(id).addEventListener('click',()=>$('importDialog').close());
  $('importForm').addEventListener('submit',event=>{event.preventDefault();importText();});
  $('artClose').addEventListener('click',()=>$('artDialog').close());
  $('artDialog').addEventListener('close',()=>state.artToken++);
  $('printAll').addEventListener('click',printAllSheets);
  $('exportPage').addEventListener('click',()=>exportImages(false));
  $('exportAll').addEventListener('click',()=>exportImages(true));
  renderLayout();loadCards().catch(err=>{$('catalogueStatus').textContent='Could not load card data.';console.error(err);});
})();
