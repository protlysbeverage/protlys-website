const BLOG_ENABLED = false; // Keep the journal in Coming Soon mode; no blog API or article requests are made.
const moon = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.2A8.6 8.6 0 0 1 9.8 3.5 8.8 8.8 0 1 0 20.5 14.2Z"/></svg>';
const sun = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>';
const themeButton = document.querySelector('.theme-toggle');
function updateThemeIcon(){if(!themeButton)return;const dark=document.documentElement.dataset.theme==='dark';themeButton.innerHTML=dark?sun:moon;themeButton.setAttribute('aria-label','Toggle dark mode');themeButton.title='Toggle dark mode'}
updateThemeIcon();
themeButton?.addEventListener('click',()=>{const next=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=next;try{localStorage.setItem('protlys-theme',next)}catch{}updateThemeIcon()});
const menuButton=document.querySelector('.menu-toggle');
const mobileMenu=document.querySelector('.mobile-menu');
menuButton?.addEventListener('click',()=>{const open=menuButton.getAttribute('aria-expanded')!=='true';menuButton.setAttribute('aria-expanded',String(open));menuButton.setAttribute('aria-label',open?'Close menu':'Open menu');mobileMenu.hidden=!open});
mobileMenu?.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{mobileMenu.hidden=true;menuButton?.setAttribute('aria-expanded','false');menuButton?.setAttribute('aria-label','Open menu')}));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mobileMenu&&!mobileMenu.hidden){mobileMenu.hidden=true;menuButton?.setAttribute('aria-expanded','false');menuButton?.setAttribute('aria-label','Open menu')}});
const weightSlider=document.getElementById('weight-slider');
weightSlider?.addEventListener('input',()=>{const w=Number(weightSlider.value);document.getElementById('weight-value').value=String(w);document.getElementById('protein-value').value=(w*.83).toFixed(1)});
const careLink=document.getElementById('email-care');
if(careLink){
  const params=new URLSearchParams(location.search);const requested=params.get('type')||'Help';
  const types=['Help','Feedback','Stock Protlys','Other'];let selected=types.includes(requested)?requested:'Other';
  const message=document.getElementById('support-message');
  if(requested==='Notify me about iPhone')message.value='Please notify me when the iPhone version is available.';
  if(requested==='Notify me about the blog')message.value='Please notify me when the Protlys blog is live.';
  const update=()=>{const subject='Protlys · '+selected;careLink.href='mailto:protlysbeverage@gmail.com?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(message?.value||'')};
  document.querySelectorAll('[data-type]').forEach(btn=>{const active=btn.dataset.type===selected;btn.classList.toggle('active',active);btn.setAttribute('aria-pressed',String(active));btn.addEventListener('click',()=>{selected=btn.dataset.type;document.querySelectorAll('[data-type]').forEach(other=>{const on=other===btn;other.classList.toggle('active',on);other.setAttribute('aria-pressed',String(on))});update()})});
  message?.addEventListener('input',update);update();
}
const orb=document.getElementById('breath-orb');
if(orb){
  const phase=document.getElementById('breath-phase'),clock=document.getElementById('breath-clock'),status=document.getElementById('breath-status');
  const start=document.getElementById('breath-start'),pause=document.getElementById('breath-pause'),resume=document.getElementById('breath-resume'),reset=document.getElementById('breath-reset'),again=document.getElementById('breath-again');
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let duration=120000,inhale=4000,exhale=4000,elapsedBefore=0,startedAt=0,running=false,finished=false,raf=0;
  const fmt=ms=>{const sec=Math.max(0,Math.ceil(ms/1000));return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')};
  const show=(el,on)=>{if(el)el.hidden=!on};
  const updatePhase=elapsed=>{const p=elapsed%(inhale+exhale);const inPhase=p<inhale;phase.textContent=inPhase?'breathe in':'breathe out';if(!reduced)orb.style.transform=inPhase?'scale(1.15)':'scale(.88)';status.textContent=inPhase?'Breathe in.':'Breathe out.'};
  const render=()=>{if(!running)return;const elapsed=elapsedBefore+(Date.now()-startedAt);const left=Math.max(0,duration-elapsed);clock.textContent=fmt(left);updatePhase(elapsed);if(left<=0){running=false;finished=true;cancelAnimationFrame(raf);clock.textContent='0:00';phase.textContent='Done';status.textContent='Done. Nice work. Take a moment before you carry on.';if(!reduced)orb.style.transform='scale(1)';show(start,false);show(pause,false);show(resume,false);show(again,true);return}raf=requestAnimationFrame(render)};
  const startRun=()=>{if(finished){elapsedBefore=0;finished=false}startedAt=Date.now();running=true;show(start,false);show(pause,true);show(resume,false);show(again,false);status.textContent='Session in progress.';render()};
  document.querySelectorAll('[data-minutes]').forEach(btn=>btn.addEventListener('click',()=>{running=false;finished=false;cancelAnimationFrame(raf);const mins=Number(btn.dataset.minutes);duration=mins*60000;inhale=4000;exhale=mins<=2?4000:6000;elapsedBefore=0;clock.textContent=fmt(duration);phase.textContent='breathe in';status.textContent='Ready when you are.';if(!reduced)orb.style.transform='scale(1)';document.querySelectorAll('[data-minutes]').forEach(other=>{const on=other===btn;other.classList.toggle('active',on);other.setAttribute('aria-pressed',String(on))});show(start,true);show(pause,false);show(resume,false);show(again,false)}));
  start?.addEventListener('click',startRun);
  pause?.addEventListener('click',()=>{if(!running)return;elapsedBefore+=Date.now()-startedAt;running=false;cancelAnimationFrame(raf);show(pause,false);show(resume,true);status.textContent='Paused. Take your time.'});
  resume?.addEventListener('click',()=>{if(running)return;startedAt=Date.now();running=true;show(resume,false);show(pause,true);status.textContent='Session in progress.';render()});
  reset?.addEventListener('click',()=>{running=false;finished=false;elapsedBefore=0;cancelAnimationFrame(raf);clock.textContent=fmt(duration);phase.textContent='breathe in';status.textContent='Ready when you are.';if(!reduced)orb.style.transform='scale(1)';show(start,true);show(pause,false);show(resume,false);show(again,false)});
  again?.addEventListener('click',()=>{elapsedBefore=0;finished=false;startRun()});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&running){cancelAnimationFrame(raf);render()}});
}
