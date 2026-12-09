(function(){
  var nav=document.querySelector('.nav'),hero=document.querySelector('.svc-hero');
  if(hero){
    var service=document.body.getAttribute('data-service')||'sistema digital',tag=hero.querySelector('.svc-tag');hero.dataset.watermark=service.replace(/-/g,' ');
    var index=document.createElement('span');index.className='svc-index';index.textContent='[ 02 — '+(tag?tag.textContent:'SOLUCIONES')+' ]';hero.appendChild(index);
    var reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
    function resetHeroMotion(){hero.style.setProperty('--hero-x',0);hero.style.setProperty('--hero-y',0)}
    hero.addEventListener('pointermove',function(event){if(reducedMotion.matches)return;var rect=hero.getBoundingClientRect();hero.style.setProperty('--hero-x',((event.clientX-rect.left)/rect.width-.5).toFixed(3));hero.style.setProperty('--hero-y',((event.clientY-rect.top)/rect.height-.5).toFixed(3))});
    hero.addEventListener('pointerleave',resetHeroMotion);
    if(reducedMotion.addEventListener)reducedMotion.addEventListener('change',resetHeroMotion);
  }
  window.addEventListener('scroll',function(){if(nav)nav.classList.toggle('scrolled',window.scrollY>30)},{passive:true});
})();
