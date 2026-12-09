const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const root0 = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root0, file), 'utf8');

function fixture({ reduced = false, noGsap = false } = {}) {
  const classes = new Set(), events = {}, docEvents = {}, attrs = {};
  const button = { hidden:true, textContent:'', setAttribute:(k,v)=>attrs[k]=v,
    addEventListener:(k,v)=>events[k]=v, removeEventListener:k=>delete events[k] };
  const media = { matches:reduced, addEventListener:(_,fn)=>media.change=fn, removeEventListener:()=>{} };
  const document = { hidden:false, addEventListener:(k,v)=>docEvents[k]=v, removeEventListener:k=>delete docEvents[k], querySelector:()=>null };
  const channels = [];
  const root = { dataset:{}, classList:{add:x=>classes.add(x),remove:x=>classes.delete(x)},
    querySelector:s=>s==='[data-hero-motion]'?button:null,
    querySelectorAll:s=>s==='.hero-channel'?channels:[] };
  const animations = [];
  const gsap = { set:()=>{}, timeline:()=>{
    const anim={paused:true,to(){return this},from(){return this},fromTo(){return this},set(){return this},call(){return this},addLabel(){return this},seek(){return this},
      play(){this.paused=false;return this},pause(){this.paused=true;return this},kill(){this.killed=true;return this}};
    animations.push(anim);return anim;
  }};
  let observer;
  function IntersectionObserver(callback){observer={emit:on=>callback([{isIntersecting:on}]),observe(){},disconnect(){this.disconnected=true}};return observer;}
  const window = {};
  const file=path.join(__dirname,'../home-hero.js');
  assert.ok(fs.existsSync(file),'hero motion controller must exist');
  vm.runInNewContext(fs.readFileSync(file,'utf8'),{window,document});
  const controller=window.ppInitHomeHero(root,{gsap:noGsap?null:gsap,document,media,IntersectionObserver});
  return {root,button,attrs,media,document,events,docEvents,animations,controller,get observer(){return observer}};
}

test('hero motion pause survives visibility changes until explicitly resumed',()=>{
  const f=fixture();assert.equal(f.root.dataset.motion,'running');assert.equal(f.button.hidden,false);
  f.events.click();assert.equal(f.root.dataset.motion,'paused');assert.equal(f.attrs['aria-pressed'],'true');
  f.document.hidden=true;f.docEvents.visibilitychange();f.document.hidden=false;f.docEvents.visibilitychange();
  assert.equal(f.root.dataset.motion,'paused');assert.ok(f.animations.every(a=>a.paused));
  f.events.click();assert.equal(f.root.dataset.motion,'running');
});
test('offscreen and hidden page suspend motion and resume only when visible',()=>{
  const f=fixture();f.observer.emit(false);assert.equal(f.root.dataset.motion,'paused');
  f.observer.emit(true);assert.equal(f.root.dataset.motion,'running');
  f.document.hidden=true;f.docEvents.visibilitychange();assert.equal(f.root.dataset.motion,'paused');
  f.document.hidden=false;f.docEvents.visibilitychange();assert.equal(f.root.dataset.motion,'running');
});
test('live reduced-motion preference kills animation and hides the motion control',()=>{
  const f=fixture();f.media.matches=true;f.media.change();
  assert.equal(f.root.dataset.motion,'still');assert.equal(f.button.hidden,true);assert.ok(f.animations.every(a=>a.killed));
  f.media.matches=false;f.media.change();assert.equal(f.root.dataset.motion,'running');
});
test('reduced motion at load and unavailable GSAP leave a still readable hero',()=>{
  for(const options of [{reduced:true},{noGsap:true}]){const f=fixture(options);
    assert.equal(f.root.dataset.motion,'still');assert.equal(f.button.hidden,true);assert.equal(f.animations.length,0);}
});

test('reduced motion with a fine pointer preserves title text without hero-glyph spans',()=>{
  const created=[];
  const element=()=>({children:[],style:{},appendChild(child){this.children.push(child);},
    addEventListener(){},removeEventListener(){},getBoundingClientRect(){return {left:0,top:0,width:100,height:30};}});
  const inner=element(), title=element();
  const text={textContent:'Tu negocio',parentNode:{replaceChild(fragment){inner.children=fragment.children;}}};
  const document={hidden:false,querySelector:()=>null,addEventListener(){},removeEventListener(){},
    createTreeWalker(){let pending=true;return {nextNode(){if(!pending)return null;pending=false;return text;}};},
    createDocumentFragment:element,createTextNode:textContent=>({textContent}),
    createElement(){const node=element();created.push(node);return node;}};
  const root={dataset:{},classList:{add(){},remove(){}},
    querySelector:s=>s==='#hero-title'?title:null,
    querySelectorAll:s=>s==='.hero-reveal-line > span'?[inner]:[]};
  const window={};vm.runInNewContext(read('home-hero.js'),{window,document});
  const controller=window.ppInitHomeHero(root,{document,gsap:null,media:{matches:true,addEventListener(){},removeEventListener(){}},
    pointerMedia:{matches:true},addEventListener(){},removeEventListener(){}});
  assert.equal(created.filter(node=>node.className==='hero-glyph').length,0);
  assert.equal(text.textContent,'Tu negocio');
  assert.equal(root.dataset.motion,'still');
  controller.destroy();
});
test('destroy releases observer and page handlers',()=>{
  const f=fixture();f.controller.destroy();assert.equal(f.observer.disconnected,true);
  assert.equal(f.events.click,undefined);assert.equal(f.docEvents.visibilitychange,undefined);assert.ok(f.animations.every(a=>a.killed));
});

function realHero() {
  const real=require('../vendor/gsap-3.13.0.min.js').gsap;
  const attr=()=>({}), mk=(i)=>{const on=new Set(),a=attr();a['data-channel-index']=String(i);
    return {on,a,classList:{toggle:(name,force)=>{force?on.add(name):on.delete(name);}},setAttribute:(k,v)=>a[k]=v,getAttribute:k=>a[k],addEventListener(){},removeEventListener(){}};};
  const channels=Array.from({length:5},(_,i)=>mk(i)), buttons=Array.from({length:5},(_,i)=>mk(i));
  const lit=()=>channels.map((c,i)=>c.on.has('is-active')?i:-1).filter(i=>i>=0);
  const pressed=()=>buttons.map(b=>b.a['aria-pressed']);
  const timelines=[];
  const gsap={timeline:vars=>{const t=real.timeline(vars);timelines.push(t);return t;},set(){}};
  const button={hidden:true,setAttribute(){},addEventListener(){},removeEventListener(){}};
  const root={dataset:{},classList:{add(){},remove(){}},querySelector:s=>s==='[data-hero-motion]'?button:null,
    querySelectorAll:s=>s==='.hero-channel'?channels:s==='.hero-channel-btn'?buttons:[]};
  const document={querySelector:()=>null,hidden:false,addEventListener(){},removeEventListener(){}};
  const window={};vm.runInNewContext(read('home-hero.js'),{window,document});
  const controller=window.ppInitHomeHero(root,{gsap,document,media:{matches:false,addEventListener(){},removeEventListener(){}}});
  return {real,controller,timelines,lit,pressed};
}

test('one GSAP cycle moves the five fronts one at a time, keeps the buttons in sync and loops',()=>{
  const {real,controller,timelines,lit,pressed}=realHero();
  try{
    const story=timelines.find(t=>t.vars&&t.vars.repeat===-1);timelines.forEach(t=>t.pause());
    story.time(0.2);assert.deepEqual(lit(),[0]);assert.deepEqual(pressed(),['true','false','false','false','false']);
    story.time(3.8);assert.deepEqual(lit(),[1]);
    story.time(7.4);assert.deepEqual(lit(),[2]);
    story.time(11.0);assert.deepEqual(lit(),[3]);
    story.time(14.6);assert.deepEqual(lit(),[4]);assert.deepEqual(pressed(),['false','false','false','false','true']);
    story.totalTime(story.duration()+0.2);assert.deepEqual(lit(),[0]);
    assert.equal(timelines.filter(t=>t.vars&&t.vars.repeat===-1).length,1,'a single looping timer');
  }finally{controller.destroy();real.ticker.sleep();}
  assert.equal(lit().length,1,'the chosen front stays readable after destroy');
});

test('choosing a front shows it at once and the same cycle continues from there',()=>{
  const {real,controller,timelines,lit,pressed}=realHero();
  try{
    const story=timelines.find(t=>t.vars&&t.vars.repeat===-1);timelines.forEach(t=>t.pause());
    controller.choose(3);
    assert.deepEqual(lit(),[3]);assert.equal(pressed()[3],'true');
    assert.ok(Math.abs(story.time()-3*3.6)<0.05,'cycle jumps to the chosen front');
    story.time(3*3.6+3.7);assert.deepEqual(lit(),[4]);
    assert.equal(timelines.filter(t=>t.vars&&t.vars.repeat===-1).length,1,'no extra timers after choosing');
  }finally{controller.destroy();real.ticker.sleep();}
});

test('the hero is option 1: paper canvas, approved headline, board, decorative scheme and five front buttons',()=>{
  const html=read('index.html');
  const hero=html.match(/<section class="hero hero--editorial-option-1"[\s\S]*?<\/section>/)[0];
  assert.match(hero,/<h1 id="hero-title" class="hero-title" aria-label="Tu negocio te necesita\. Pero no para todo\.">/);
  assert.match(hero,/<span>TU NEGOCIO <em class="hero-serif">te necesita\.<\/em><\/span>[\s\S]*<span>PERO <mark class="hero-hiliter">NO PARA TODO\.<\/mark><\/span>/);
  const lists=[...hero.matchAll(/<ul class="hero-marquee-list"([^>]*)>([\s\S]*?)<\/ul>/g)];
  assert.equal(lists.length,2,'marquee has one readable list and one decorative copy');
  assert.equal(lists[0][2],lists[1][2]);assert.match(lists[1][1],/aria-hidden="true"/);assert.doesNotMatch(lists[0][1],/aria-hidden/);
  assert.ok(!/anuncios|garant|resultados/i.test(lists[0][2]),'marquee lists services, not promises');
  assert.ok(!/<img\b/.test(hero),'no founder portrait in the hero');
  const fronts=[...hero.matchAll(/<button type="button" class="hero-channel-btn" data-channel-index="(\d)" aria-pressed="(true|false)" aria-describedby="heroCh\1"><span class="hero-ch-num">0\d<\/span> <b>([^<]+)<\/b><\/button><p id="heroCh\d">([^<]+)<\/p>/g)];
  assert.deepEqual(fronts.map(m=>m[3]),['Tiendanube','Mercado Libre','Redes','SEO y GEO','Procesos']);
  assert.deepEqual(fronts.map(m=>m[2]),['true','false','false','false','false']);
  assert.ok(!/anuncios|garant|resultados|ventas aseguradas/i.test(fronts.map(m=>m[4]).join(' ')),'front captions must not promise outcomes');
  for(const m of fronts)assert.ok(m[4].length>20,m[3]+' needs a real description');
  assert.ok(!/<button[^>]*>(?:(?!<\/button>)[\s\S])*<p[\s>]/.test(hero),'no paragraphs inside buttons');
  assert.match(hero,/Mercado Libre Partner · Tiendanube Partner/);
  assert.equal([...hero.matchAll(/class="button[^"]*track-diagnosis[^"]*"[^>]*href="\/diagnostico"/g)].length,1);
  assert.match(hero,/href="\/auditoria-web"/);
  assert.match(hero,/<div class="splitflap-panel" aria-hidden="true">/);
  assert.match(hero,/<figure class="hero-illustration-box" aria-hidden="true">/);
  assert.ok(!/role="button"|tabindex|aria-live/.test(hero),'no extra tab stops or live regions in the hero');
  assert.match(hero,/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(hero,/<button class="hero-motion-toggle" data-hero-motion type="button" aria-pressed="false" hidden>/);
  assert.equal((html.match(/id="hero"/g)||[]).length,1);
});

test('the old photo hero, background threads, React bundle and device illustrations are gone from the home',()=>{
  const html=read('index.html');
  for(const gone of ['hero-threads','hero-system','laptop-photoreal','phone-photoreal','device-laptop','phone-notification','studio-photo','hero--studio'])assert.ok(!html.includes(gone),gone);
  assert.ok(!fs.existsSync(path.join(root0,'assets/home')),'assets/home should be removed');
  assert.ok(!/<link rel="preload" as="image" href="\/assets\/sobre-mi\/jonathan-estudio-hero\.webp"/.test(html),'no preload for a photo the hero no longer shows');
  // La foto sigue publicada porque la usa el JSON-LD de la persona.
  assert.ok(fs.statSync(path.join(root0,'assets/sobre-mi/jonathan-estudio-hero.webp')).size<120000,'photo budget');
});

test('the hero never hides its text when scripts or motion are unavailable',()=>{
  const css=read('home-hero.css'),js=read('home-hero.js');
  assert.match(css,/prefers-reduced-motion:reduce/);
  assert.match(js,/overflow:'hidden'/);            // el overflow solo existe durante el revelado
  assert.match(js,/clearProps:'overflow'/);
  assert.ok(!/opacity\s*:\s*0\b/.test(css),'no element starts invisible in the hero CSS');
  assert.ok(!/setInterval|setTimeout/.test(js),'the cycle lives in GSAP, not in loose timers');
});
