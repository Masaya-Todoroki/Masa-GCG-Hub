// IMAGE SETTINGS — shared by all pages. Website branding stays on GitHub Pages.
window.GCGImages = (() => {
    const storage = {enabled:true, base:'https://masa-gcg-assets-worker.masayatodoroki.workers.dev'};
    const folders = {
        cards:'DeckBuilder/Cards', alternate:'images', legacyCards:'Cards',
        reveals:'images', thumbnails:'images/SetThumbnails', avatars:'images/Avatars',
        branding:'images/Branding', emoji:'images/emojis', race:'images/gundamrace-assets',
        store:'images/store-promos', promos:'images'
    };
    const icons = {
        logo:'logo.png', favicon:'favicon.png', game:'GCG_Icon.webp',
        store:'storepromoicon.png', resource:'resourcepromoicon.png',
        bracket:'bracketicon.png', pairings:'aapairingsicon.png'
    };
    const formats=['webp','png','jpg','jpeg','avif','gif'];
    const artworkFormats=formats.slice(0,2);
    const revealSuffix={Reveals:'Reveal', AASP:'_AASPReveal'};
    const emoji={shining:'ShiningFinger.webp',darkness:'DarknessFinger.webp'};
    const url=GCGSite.url;
    const localRoots=Object.fromEntries(Object.entries(folders).map(([key,value])=>[key,url(value)]));
    const asset=relative=>storage.enabled
        ? storage.base+'/site-assets/'+relative.split('/').map(encodeURIComponent).join('/')
        : url(relative);
    const remoteRoots={
        cards:storage.base+'/cards', alternate:storage.base+'/alternate', legacyCards:storage.base+'/cards',
        reveals:storage.base+'/reveals', thumbnails:storage.base+'/site-assets/images/SetThumbnails',
        avatars:storage.base+'/avatars', branding:localRoots.branding,
        emoji:storage.base+'/site-assets/images/emojis', race:storage.base+'/site-assets/images/gundamrace-assets',
        store:storage.base+'/promos/store-promos', promos:storage.base+'/promos'
    };
    const roots=storage.enabled?remoteRoots:localRoots;
    function artwork(id,kind='standard',legacy=false) {
        const set=/^T-\d+$/i.test(id)?'Tokens':id.split('-')[0];
        if (storage.enabled) {
            const root=kind==='alt'?roots.alternate:roots.cards;
            return artworkFormats.map(ext=>root+'/'+set+'/'+id+'.'+ext);
        }
        if (kind==='alt') return artworkFormats.map(ext=>roots.alternate+'/'+set+'/'+id+'.'+ext);
        const paths=(root,ext)=>[root+'/'+set+'/'+id+'.'+ext,root+'/'+id+'.'+ext];
        const list=artworkFormats.flatMap(ext=>paths(roots.cards,ext));
        return legacy?list.concat(paths(roots.legacyCards,formats[0])):list;
    }
    const card=(id,kind)=>artwork(id,kind)[0];
    const reveal=(set,feature)=>roots.reveals+'/'+set+'/'+set+revealSuffix[feature]+'.'+formats[0];
    const thumbnail=set=>roots.thumbnails+'/'+encodeURIComponent(set)+'.'+formats[0];
    const icon=name=>roots.branding+'/'+icons[name];
    const cardBack=asset('images/basic/Card_White.png');
    document.documentElement.style.setProperty('--gcg-icon-image','url("'+icon('game')+'")');
    document.documentElement.style.setProperty('--gcg-fence-image','url("'+roots.race+'/Fence.webp")');
    document.addEventListener('DOMContentLoaded',()=>{
        for (const el of document.querySelectorAll('[data-gcg-icon]'))
            el[el.tagName==='LINK'?'href':'src']=icon(el.dataset.gcgIcon);
        for (const el of document.querySelectorAll('[data-gcg-emoji]'))
            el.src=roots.emoji+'/'+emoji[el.dataset.gcgEmoji];
    });
    return {storage,roots,localRoots,asset,icon,emoji,formats,artwork,card,reveal,thumbnail,cardBack};
})();
