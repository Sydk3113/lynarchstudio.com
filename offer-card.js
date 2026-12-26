(() => {
 const card=document.querySelector('#new-year-offer'), launcher=document.querySelector('#new-year-offer-launcher');
 if(!card || !launcher) return;
 const expires=Date.parse('2027-02-01T00:00:00+05:30'), opener=launcher.querySelector('[data-offer-open]');
 let timer;
 const hideExpired=()=>{if(Date.now()>=expires){card.hidden=launcher.hidden=true;clearTimeout(timer);return true;}return false;};
 if(hideExpired())return;
 launcher.hidden=false;
 const show=(manual=false)=>{
  if(hideExpired())return;
  if(!manual&&(document.hidden||document.querySelector('dialog[open]')||Array.from(document.querySelectorAll('video')).some(v=>!v.paused&&v.getBoundingClientRect().top<innerHeight&&v.getBoundingClientRect().bottom>0))){timer=setTimeout(show,2500);return;}
  clearTimeout(timer);launcher.hidden=true;opener.setAttribute('aria-expanded','true');card.hidden=false;
  if(manual)card.querySelector('[data-offer-close]').focus();
 };
 const dismiss=(restoreFocus)=>{
  card.hidden=true;clearTimeout(timer);if(hideExpired())return;
  launcher.hidden=false;opener.setAttribute('aria-expanded','false');if(restoreFocus)opener.focus();
 };
 opener.addEventListener('click',()=>show(true));
 card.querySelector('[data-offer-close]').addEventListener('click',()=>dismiss(true));
 card.querySelector('[data-enquiry]').addEventListener('click',()=>dismiss(false));
 card.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();dismiss(true);}});
 timer=setTimeout(show,8000);
 document.addEventListener('visibilitychange',hideExpired);setInterval(hideExpired,60000);
})();