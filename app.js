const $=s=>document.querySelector(s); const chat=$('#chat'), toggle=$('#chat-toggle'); function show(open){chat.hidden=!open;toggle.setAttribute('aria-expanded',String(open));if(open)$('#question').focus()}toggle.onclick=()=>show(chat.hidden);$('#close-chat').onclick=()=>{show(false);toggle.focus()};document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!chat.hidden){show(false);toggle.focus()}});$('#language').onclick=()=>{const active=document.body.classList.toggle('tamil');document.documentElement.lang=active?'ta':'en';$('#language').setAttribute('aria-pressed',String(active))};$('#year').textContent=new Date().getFullYear();function msg(value,kind){const p=document.createElement('p');p.className=kind;p.textContent=value;$('#messages').append(p);$('#messages').scrollTop=$('#messages').scrollHeight;return p}function fallback(q){if(/tamil|தமிழ்|[\u0b80-\u0bff]/i.test(q))return 'ERP, பில்லிங், சரக்கு மேலாண்மை மற்றும் AI தானியக்கம் பற்றி உதவுகிறோம். உங்கள் தேவைக்கு +91 90438 04079 என்ற எண்ணில் தொடர்பு கொள்ளுங்கள்.';if(/price|quote|cost|demo|contact/i.test(q))return 'Pricing depends on your requirements and implementation scope. Request a consultation using the contact form or WhatsApp +91 90438 04079.';if(/erp|odoo|stock|inventory|billing|account/i.test(q))return 'Odoo ERP connects sales, inventory, purchasing, billing, accounting and manufacturing. We can discuss which modules and customizations suit your business.';if(/ai|automat/i.test(q))return 'AI automation can assist with repetitive workflows, document processing and customer support. We first evaluate your workflow, data and security needs.';return 'We help with ERP, custom software, websites and AI automation. Tell us more via WhatsApp or the consultation form.'}let config=null,widgets={},widgetErrors={},initPromise=null,scriptPromise=null,initError='';
function showLeadStatus(message){$('#lead-status').textContent=message}
function loadTurnstile(){
  if(window.turnstile&&typeof window.turnstile.render==='function')return Promise.resolve();
  if(scriptPromise)return scriptPromise;
  scriptPromise=new Promise((resolve,reject)=>{
    const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.async=true;
    const timeout=setTimeout(()=>{s.remove();reject(new Error('CAPTCHA script timeout'))},12000);
    s.onload=()=>{clearTimeout(timeout);if(window.turnstile&&typeof window.turnstile.ready==='function'){let done=false;const readyTimeout=setTimeout(()=>{if(!done){done=true;reject(new Error('CAPTCHA initialization timeout'))}},8000);window.turnstile.ready(()=>{if(!done){done=true;clearTimeout(readyTimeout);resolve()}})}else reject(new Error('CAPTCHA unavailable'))};
    s.onerror=()=>{clearTimeout(timeout);s.remove();reject(new Error('CAPTCHA blocked'))};document.head.append(s);
  }).catch(e=>{scriptPromise=null;throw e});return scriptPromise;
}
function init(){
  if(initPromise)return initPromise;
  initError='';
  initPromise=(async()=>{
    if(!config||!config.leadEnabled){
      const r=await fetch('/api/config',{cache:'no-store',signal:AbortSignal.timeout(10000)});
      if(!r.ok)throw Error('Configuration unavailable');
      config=await r.json();
    }
    if(!(config.leadEnabled||config.aiEnabled))return;
    if(!config.siteKey)throw Error('CAPTCHA key missing');
    await loadTurnstile();
    for(const type of ['lead','chat']){
      if(!config[type==='lead'?'leadEnabled':'aiEnabled']||widgets[type]!==undefined)continue;
      widgetErrors[type]='';
      try{widgets[type]=window.turnstile.render('#'+type+'-challenge',{
        sitekey:config.siteKey,theme:'dark',action:type,
        callback:()=>{widgetErrors[type]='';if(type==='lead'&&$('#lead-status').dataset.challenge==='true'){showLeadStatus('Security check complete. You can send your inquiry.');delete $('#lead-status').dataset.challenge}},
        'error-callback':code=>{widgetErrors[type]=String(code||'unknown');if(type==='lead'){const p=$('#lead-status');p.dataset.challenge='true';showLeadStatus('Security check failed ('+widgetErrors[type]+'). Check the allowed domain and CAPTCHA site key, then retry.')}return true},
        'expired-callback':()=>{widgetErrors[type]='';if(type==='lead'){const p=$('#lead-status');p.dataset.challenge='true';showLeadStatus('Security check expired. Complete the refreshed check.')}try{window.turnstile.reset(widgets[type])}catch{}},
        'timeout-callback':()=>{if(type==='lead'){const p=$('#lead-status');p.dataset.challenge='true';showLeadStatus('Security check timed out. Please retry.')}try{window.turnstile.reset(widgets[type])}catch{}}
      });if(widgets[type]==null)delete widgets[type]}catch(e){widgetErrors[type]='render';delete widgets[type]}
    }
    if(config?.aiEnabled&&widgets.chat!==undefined)$('#mode').textContent='AI-powered help · Tamil / English';
  })().catch(e=>{initError=e.message||'Initialization failed'}).finally(()=>{initPromise=null});
  return initPromise;
}
init();
async function ask(q){q=q.trim().slice(0,500);if(!q)return;msg(q,'user');const p=msg('…','bot');const btn=$('#chat-form button');btn.disabled=true;try{if(config.aiEnabled&&widgets.chat!==undefined){const token=turnstile.getResponse(widgets.chat);if(!token){p.textContent='Complete the security check to use AI, or contact us on WhatsApp.';return}const r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:q,token})});const data=await r.json();if(r.ok&&data.answer){p.textContent=data.answer;return}}p.textContent=fallback(q)+' (Quick help)'}catch{p.textContent=fallback(q)+' (Quick help)'}finally{if(widgets.chat!==undefined)turnstile.reset(widgets.chat);btn.disabled=false}}$('#chat-form').onsubmit=e=>{e.preventDefault();const input=$('#question');ask(input.value);input.value=''};document.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>ask(b.dataset.q));$('#lead').onsubmit=async e=>{
  e.preventDefault();const f=e.currentTarget,status=$('#lead-status'),b=f.querySelector('button[type="submit"]');
  const data=Object.fromEntries(new FormData(f));data.consent=f.elements.consent.checked;b.disabled=true;
  let sent=false;
  try{
    if(!config?.leadEnabled||widgets.lead===undefined){showLeadStatus('Connecting to secure inquiry service…');await init()}
    if(initError){status.dataset.challenge='true';showLeadStatus('Security service could not load. Allow challenges.cloudflare.com in your browser and retry.');return}
    if(!config?.leadEnabled){showLeadStatus('Online storage is currently disabled by the server. Please contact us by email or WhatsApp.');return}
    if(widgets.lead===undefined){status.dataset.challenge='true';showLeadStatus('CAPTCHA could not initialize. Check the site key and allowed hostname, then retry.');return}
    if(widgetErrors.lead){const code=widgetErrors.lead;status.dataset.challenge='true';showLeadStatus('Security check failed ('+code+'). Verify the allowed hostname and retry.');try{window.turnstile.reset(widgets.lead)}catch{}return}
    data.token=window.turnstile.getResponse(widgets.lead);
    if(!data.token){status.dataset.challenge='true';showLeadStatus('Please complete the security check above, then send your inquiry.');return}
    delete status.dataset.challenge;showLeadStatus('Sending your inquiry…');sent=true;
    const r=await fetch('/api/leads',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
    const result=await r.json().catch(()=>({}));
    if(!r.ok||!result.ok){
      showLeadStatus(r.status===400?'Security check rejected or inquiry invalid. Complete the new check and retry.':r.status===503?'Online storage is unavailable. Please try again later.':'Could not save your inquiry to Google Sheets. Please retry or contact us by email.');return;
    }
    showLeadStatus('Thank you. Your inquiry has been securely submitted.');f.reset();
  }catch{showLeadStatus('Connection failed. Please retry or contact us by email or WhatsApp.')}
  finally{b.disabled=false;if(sent&&widgets.lead!==undefined)try{window.turnstile.reset(widgets.lead)}catch{}}
};

/* Progressive enhancement: content stays visible without JS. */
(()=>{const reduced=matchMedia('(prefers-reduced-motion: reduce)');if(reduced.matches)return;
if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting){e.target.classList.add('is-visible');observer.unobserve(e.target)}}},{threshold:.12});for(const group of document.querySelectorAll('.services,.steps,.industry-list')){Array.from(group.children).forEach((el,i)=>{if(el.getBoundingClientRect().top>innerHeight){el.style.setProperty('--reveal-delay',Math.min(i*65,260)+'ms');el.classList.add('reveal-pending');observer.observe(el)}})}}
const bar=document.createElement('div');bar.className='scroll-progress';bar.setAttribute('aria-hidden','true');document.body.append(bar);let pending=false;function update(){const max=document.documentElement.scrollHeight-innerHeight;bar.style.transform='scaleX('+(max>0?Math.min(1,Math.max(0,scrollY/max)):0)+')';pending=false}function schedule(){if(!pending){pending=true;requestAnimationFrame(update)}}addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);update();
if(matchMedia('(hover:hover) and (pointer:fine)').matches){const art=document.querySelector('.hero-art');art?.addEventListener('pointermove',e=>{if(reduced.matches)return;const b=art.getBoundingClientRect();art.style.setProperty('--ry',((e.clientX-b.left)/b.width-.5)*7+'deg');art.style.setProperty('--rx',-((e.clientY-b.top)/b.height-.5)*7+'deg')});art?.addEventListener('pointerleave',()=>{art.style.setProperty('--rx','0deg');art.style.setProperty('--ry','0deg')});document.querySelectorAll('.service').forEach(el=>el.addEventListener('pointermove',e=>{const b=el.getBoundingClientRect();el.style.setProperty('--mx',e.clientX-b.left+'px');el.style.setProperty('--my',e.clientY-b.top+'px')}))}
})();

/* Magnetic buttons only; keep the native mouse pointer. */
(()=>{const fine=matchMedia('(hover:hover) and (pointer:fine)'),reduced=matchMedia('(prefers-reduced-motion: reduce)');if(!fine.matches||reduced.matches)return;
document.querySelectorAll('.primary').forEach(el=>{el.classList.add('ot-magnetic');let left=0,top=0,w=1,h=1;function reset(){el.style.setProperty('--ot-mx','0px');el.style.setProperty('--ot-my','0px')}el.addEventListener('pointerenter',()=>{const b=el.getBoundingClientRect();left=b.left;top=b.top;w=b.width;h=b.height});el.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||reduced.matches||!fine.matches)return;el.style.setProperty('--ot-mx',Math.max(-7,Math.min(7,(e.clientX-left-w/2)*.1))+'px');el.style.setProperty('--ot-my',Math.max(-5,Math.min(5,(e.clientY-top-h/2)*.12))+'px')});el.addEventListener('pointerleave',reset);el.addEventListener('blur',reset);reduced.addEventListener('change',reset)});
})();
