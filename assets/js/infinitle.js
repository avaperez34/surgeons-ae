/* Infinitle assistant v1 - runs entirely in the browser on this site's own JSON data.
   No external requests, no API keys, no cookies, no tracking. */
(function(){
'use strict';
if(window.__infinitle) return; window.__infinitle = true;
var esc = function(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); };
var STOP = new RegExp('^(?:'+('a an the and or of to in on at near with for from by me my our we i you your it its is are was were be do does did can could would should will '+
 'show find list give get tell want wanna need looking look search any some all which what where who how many much more most less than also please there here have has had '+
 'that this these those one ones kids kid child children son daughter family best top good great nice cheap cheapest affordable budget under below over above '+
 'around about between max maximum min minimum least up upto per year yearly month annual aed usd sar qar bhd omr kwd dollar dollars dirham dirhams '+
 'million thousand rated rating ratings fee fees tuition price prices priced cost costs curriculum curricula language languages teach teaches teaching taught '+
 'school schools project projects development developments community communities property properties real estate new gulf gcc middle east area areas city cities '+
 'country countries type types status handover delivery delivered lowest highest sorted option options recommend suggestions suggest something anything everything stuff things thing').split(' ').join('|')+')$');

/* ---- shared parsing helpers ---- */
var MULT = {k:1e3,thousand:1e3,m:1e6,mn:1e6,million:1e6,b:1e9,billion:1e9};
var CURW = {aed:'AED',dh:'AED',dhs:'AED',dirham:'AED',dirhams:'AED',usd:'USD','us$':'USD','$':'USD',dollar:'USD',dollars:'USD',sar:'SAR',riyal:'SAR',riyals:'SAR',qar:'QAR',bhd:'BHD',bd:'BHD',omr:'OMR',kwd:'KWD'};
/* finds money amounts, e.g. "under AED 60,000", "$1.5m", "below 40k", "between 20k and 40k". Returns {min,max,cur,rest} */
function parseMoney(q){
  var re=/(?:(aed|usd|sar|qar|bhd|omr|kwd|us\$|\$|dhs?)\s*)?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k|m|mn|million|thousand|billion|b)?\b\s*(aed|usd|dollars?|dirhams?|sar|riyals?|qar|bhd|bd|omr|kwd|dhs?)?/g;
  var m, found=[], rest=q;
  while((m=re.exec(q))){
    var raw=m[2].replace(/,/g,''), val=parseFloat(raw), suf=m[3]&&m[3].toLowerCase(), cur=(m[1]||m[4]||'').toLowerCase();
    if(suf) val*=MULT[suf];
    var isYear = !suf && !cur && /^20[0-4]\d$/.test(raw);
    if(isYear || (!suf && !cur && val<1000) ) continue;
    var before=q.slice(Math.max(0,m.index-24),m.index);
    var dir = /(under|below|less than|up to|upto|max(?:imum)?|at most|within|cheaper than|no more than|<)\s*(?:aed|usd|us\$|\$|sar|qar|\s)*$/.test(before) ? 'max'
            : /(over|above|more than|at least|min(?:imum)?|from|starting|>)\s*(?:aed|usd|us\$|\$|sar|qar|\s)*$/.test(before) ? 'min' : '';
    found.push({val:val,cur:CURW[cur]||'',dir:dir,text:m[0],idx:m.index});
  }
  if(!found.length) return {rest:q};
  var out={cur:'',rest:q};
  found.forEach(function(f){ if(f.cur && !out.cur) out.cur=f.cur; });
  if(found.length>=2 && /between|from .* to|\bto\b|-/.test(q)){
    var a=found[0].val,b=found[1].val; out.min=Math.min(a,b); out.max=Math.max(a,b);
  } else {
    var f=found[0]; if(f.dir==='min') out.min=f.val; else out.max=f.val;
  }
  found.slice(0,2).forEach(function(f){ out.rest=out.rest.replace(f.text,' '); });
  out.rest=out.rest.replace(/\b(under|below|less than|up to|upto|max(?:imum)?|at most|within|cheaper than|no more than|over|above|more than|at least|min(?:imum)?|starting|between)\b/g,' ');
  return out;
}
function take(q, re){ var m=q.match(re); return m ? {hit:m, rest:q.replace(re,' ')} : null; }
function tokens(rest){ return rest.split(/[^a-z0-9\u0600-\u06ff'\-]+/).filter(function(t){ return t && t.length>1 && !STOP.test(t) && !/^(in|and|of|or)$/.test(t); }); }
function stem(t){ return t.replace(/'s$/,'').replace(/ies$/,'y').replace(/s$/,''); }
function wordRe(w){ var b=stem(w).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); return new RegExp('(?:^|[^a-z0-9])'+b+'(?:s|es|ies|y)?(?![a-z0-9])'); }
function fmtN(n){ return Math.round(n).toLocaleString('en-US'); }

/* ---- UI ---- */
var CSS = [
'.inf-btn{position:fixed;right:18px;bottom:18px;z-index:70;display:flex;align-items:center;gap:8px;height:54px;padding:0 18px 0 8px;border:0;border-radius:999px;background:#fff;color:#1C1633;font:600 14px/1 var(--sans,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif);cursor:pointer;box-shadow:0 6px 24px rgba(28,22,51,.28),0 0 0 2px rgba(255,255,255,.9);transition:transform .15s,bottom .25s}',
'.inf-btn:hover{transform:translateY(-2px)}.inf-btn:focus-visible,.inf-panel button:focus-visible,.inf-panel input:focus-visible,.inf-panel a:focus-visible{outline:3px solid #E5447F;outline-offset:2px}',
'.inf-btn img{width:46px;height:auto;display:block}',
'.inf-spin{display:inline-grid;place-items:center;perspective:180px;flex:none;line-height:0}',
'.inf-spin img{transform-origin:50% 50%;animation:inf-face-spin 5.5s ease-in-out infinite;backface-visibility:visible;will-change:transform}',
'@keyframes inf-face-spin{0%,72%{transform:rotateY(0deg)}94%{transform:rotateY(360deg)}100%{transform:rotateY(360deg)}}',
'@keyframes inf-face-spin-once{from{transform:rotateY(0deg)}to{transform:rotateY(360deg)}}',
'.inf-btn:hover .inf-spin img,.inf-logo:hover .inf-spin img,.network:hover .inf-spin img,.inf-spin:hover img{animation:inf-face-spin-once 1.2s ease-in-out}',
'.inf-panel{position:fixed;right:18px;bottom:84px;z-index:71;width:392px;max-width:calc(100vw - 20px);height:min(600px,calc(100vh - 110px));display:none;flex-direction:column;background:var(--ivory,#faf8f3);color:var(--ink,#0E1726);border:1px solid rgba(28,22,51,.14);border-radius:18px;box-shadow:0 24px 60px rgba(14,23,38,.35);overflow:hidden;font:400 14px/1.45 var(--sans,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif)}',
'.inf-panel.open{display:flex}',
'.inf-head{display:flex;align-items:center;gap:10px;padding:10px 12px;background:var(--ink,#0E1726);color:#fff}',
'.inf-head .inf-logo{flex:none;width:52px;height:38px;border-radius:12px;background:#fff;display:grid;place-items:center}.inf-head .inf-logo img{width:42px;display:block}',
'.inf-head b{display:block;font-size:15px;line-height:1.2}.inf-head small{display:block;font-size:11.5px;opacity:.75;line-height:1.25}',
'.inf-head .inf-x{margin-left:auto;background:none;border:0;color:#fff;font-size:26px;line-height:1;cursor:pointer;padding:4px 8px;border-radius:8px}.inf-head .inf-x:hover{background:rgba(255,255,255,.14)}',
'.inf-log{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:10px;-webkit-overflow-scrolling:touch}',
'.inf-m{max-width:92%;padding:9px 12px;border-radius:14px;word-wrap:break-word;overflow-wrap:anywhere}',
'.inf-m.bot{align-self:flex-start;background:#fff;border:1px solid var(--line,#e7e2d8);border-top-left-radius:4px}',
'.inf-m.me{align-self:flex-end;background:var(--ink,#0E1726);color:#fff;border-top-right-radius:4px}',
'.inf-m p{margin:0 0 6px}.inf-m p:last-child{margin-bottom:0}',
'.inf-int{display:flex;flex-wrap:wrap;gap:4px;margin:2px 0 8px}.inf-int span{font-size:11.5px;background:#f1ece0;border:1px solid var(--line,#e7e2d8);border-radius:999px;padding:1px 8px;color:#4a4a55}',
'.inf-res{display:block;margin:6px 0 0;padding:8px 10px;border:1px solid var(--line,#e7e2d8);border-radius:10px;background:var(--ivory,#faf8f3);text-decoration:none;color:inherit}',
'.inf-res:hover{border-color:var(--gold,#b08d4c);box-shadow:0 2px 8px rgba(14,23,38,.08)}.inf-res b{display:block;font-size:14px;color:var(--ink,#0E1726)}.inf-res span{display:block;font-size:12.5px;color:#5a6270;margin-top:1px}',
'.inf-all{display:inline-block;margin-top:8px;font-weight:600;color:var(--ink,#0E1726);text-decoration:underline;text-underline-offset:2px}',
'.inf-note{font-size:12.5px;color:#5a6270}',
'.inf-ex{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.inf-ex button{font:inherit;font-size:12.5px;text-align:left;background:#fff;color:var(--ink,#0E1726);border:1px solid var(--gold,#b08d4c);border-radius:999px;padding:5px 11px;cursor:pointer}.inf-ex button:hover{background:var(--ink,#0E1726);color:#fff}',
'.inf-form{display:flex;gap:8px;padding:10px 12px;border-top:1px solid var(--line,#e7e2d8);background:#fff}',
'.inf-form input{flex:1;min-width:0;font:inherit;font-size:16px;border:1px solid var(--line,#d9d3c4);border-radius:999px;padding:9px 14px;color:var(--ink,#0E1726);background:#fff}',
'.inf-form button{flex:none;font:inherit;font-weight:700;border:0;border-radius:999px;padding:0 16px;background:linear-gradient(135deg,#6A3DF0,#E5447F 60%,#FF8A3D);color:#fff;cursor:pointer}',
'.inf-foot{padding:5px 12px 8px;text-align:center;font-size:11.5px;color:#7a808c;background:#fff}',
'@media (max-width:640px){.inf-btn{right:12px;bottom:12px;width:56px;height:56px;padding:0;justify-content:center}.inf-btn img{width:42px}.inf-btn .inf-lbl{display:none}',
'.inf-panel{left:8px;right:8px;width:auto;max-width:none;bottom:8px;height:min(78vh,calc(100vh - 24px));height:min(78dvh,calc(100dvh - 24px))}.inf-btn.inf-hide{display:none}}',
'@media (prefers-reduced-motion:reduce){.inf-btn{transition:none}.inf-spin img,.inf-btn:hover .inf-spin img,.inf-logo:hover .inf-spin img,.network:hover .inf-spin img,.inf-spin:hover img{animation:none!important}}'
].join('\n');

function boot(SITE){
  var st=document.createElement('style'); st.textContent=CSS; document.head.appendChild(st);
  var btn=document.createElement('button'); btn.type='button'; btn.className='inf-btn'; btn.setAttribute('aria-label','Ask Infinitle, the assistant'); btn.setAttribute('aria-expanded','false'); btn.setAttribute('aria-controls','inf-panel');
  btn.innerHTML='<span class="inf-spin"><img src="assets/img/infinitle-logo.svg" alt="" width="46" height="32"></span><span class="inf-lbl">Ask Infinitle</span>';
  var pan=document.createElement('div'); pan.className='inf-panel'; pan.id='inf-panel'; pan.setAttribute('role','dialog'); pan.setAttribute('aria-label','Infinitle assistant');
  pan.innerHTML='<div class="inf-head"><div class="inf-logo"><span class="inf-spin"><img src="assets/img/infinitle-logo.svg" alt="" width="42" height="29"></span></div><div><b>Infinitle</b><small>'+esc(SITE.tagline)+'</small></div><button type="button" class="inf-x" aria-label="Close assistant">&times;</button></div>'+
   '<div class="inf-log" role="log" aria-live="polite"></div>'+
   '<form class="inf-form" autocomplete="off"><input type="text" name="q" placeholder="'+esc(SITE.placeholder)+'" aria-label="Ask Infinitle a question" maxlength="200"><button type="submit">Ask</button></form>'+
   '<div class="inf-foot">Powered by Infinitle</div>';
  document.body.appendChild(pan); document.body.appendChild(btn);
  document.querySelectorAll('.network img, .site-footer img[src*="infinitle-logo"]').forEach(function(img){
    if(img.closest('.inf-spin')) return;
    var w=document.createElement('span'); w.className='inf-spin';
    img.parentNode.insertBefore(w,img); w.appendChild(img);
  });
  var log=pan.querySelector('.inf-log'), form=pan.querySelector('form'), inp=form.q, data=null, loading=null, started=false;
  function add(cls,html){ var d=document.createElement('div'); d.className='inf-m '+cls; d.innerHTML=html; log.appendChild(d); log.scrollTop=log.scrollHeight; return d; }
  function load(){ if(data) return Promise.resolve(data); if(!loading) loading=fetch(SITE.dataUrl).then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); }).then(function(j){ data=SITE.prepare(j); return data; }); return loading; }
  function start(){
    if(started) return; started=true;
    var ex=SITE.examples.map(function(e){ return '<button type="button">'+esc(e)+'</button>'; }).join('');
    add('bot','<p>'+esc(SITE.intro)+'</p><p class="inf-note">Try one of these:</p><div class="inf-ex">'+ex+'</div>');
    load().catch(function(){});
  }
  function open(){ pan.classList.add('open'); btn.setAttribute('aria-expanded','true'); btn.classList.add('inf-hide'); start(); setTimeout(function(){ inp.focus({preventScroll:true}); },30); }
  function close(){ pan.classList.remove('open'); btn.setAttribute('aria-expanded','false'); btn.classList.remove('inf-hide'); btn.focus({preventScroll:true}); }
  btn.addEventListener('click',open);
  pan.querySelector('.inf-x').addEventListener('click',close);
  document.addEventListener('keydown',function(e){ if(e.key==='Escape' && pan.classList.contains('open')) close(); });
  log.addEventListener('click',function(e){ var b=e.target.closest('.inf-ex button'); if(b) ask(b.textContent); });
  form.addEventListener('submit',function(e){ e.preventDefault(); var q=inp.value.trim(); if(q){ inp.value=''; ask(q); } });
  function ask(q){
    add('me',esc(q));
    var wait=add('bot','<span class="inf-note">Searching the directory…</span>');
    load().then(function(d){
      var r; try{ r=SITE.answer(q,d); }catch(err){ r={html:'<p>Sorry, something went wrong while searching. Please try the filters on the directory page.</p>'}; if(window.console) console.warn('Infinitle',err); }
      wait.innerHTML=r.html; log.scrollTop=log.scrollHeight;
    }).catch(function(){ wait.innerHTML='<p>I could not load the directory data just now. Please try again in a moment.</p>'; });
  }
  /* lift the button above this site's fixed compare bar on small screens */
  var bar=document.querySelector('.compare-bar,.tray');
  if(bar && window.MutationObserver){ var sync=function(){ var up=bar.classList.contains('show') && window.matchMedia('(max-width:640px)').matches; btn.style.bottom= up ? (bar.offsetHeight+28)+'px' : ''; }; new MutationObserver(sync).observe(bar,{attributes:true,attributeFilter:['class']}); window.addEventListener('resize',sync); sync(); }
}
window.__infinitleBoot = boot;
/* ---- Surgeons.ae adapter: answers only from data/facilities.json (facilities, surgeons, guide/insurance/infrastructure snippets). No medical advice. ---- */
(function(){
var EM=[['Abu Dhabi',/\babu ?dhabi\b|\bauh\b|\bal ain\b|\bal dhafra\b/],['Dubai',/\bdubai\b|\bdxb\b/],['Sharjah',/\bsharjah\b|\bshj\b/],['Ras Al Khaimah',/\bras al ?khaimah\b|\brak\b/],['Ajman',/\bajman\b/],['Umm Al Quwain',/\bumm al ?quwain\b|\buaq\b/],['Fujairah',/\bfujairah\b/]];
var SP=[['general',/\bgeneral surg\w*\b|\bhernia\b|\bgall ?bladder\b|\bappendi\w*\b/],['lap',/\blaparoscop\w*\b|\bkeyhole\b|\bminimally invasive\b/],['bariatric',/\bbariatric\b|\bweight[- ]loss surg\w*\b|\bgastric (sleeve|bypass)\b|\bsleeve\b/],['colorectal',/\bcolorectal\b|\bcolon\b|\bbowel\b|\bhaemorrhoid\w*\b|\bhemorrhoid\w*\b/],
 ['hpb',/\bhpb\b|\bliver\b|\bpancrea\w*\b|\bbiliary\b|\btransplant\w*\b/],['vascular',/\bvascular\b|\bvaricose\b|\bveins?\b|\baneurysm\b/],['ortho',/\borthop\w*\b|\bspine\b|\bspinal\b|\bknee\b|\bhip\b|\bjoint replacement\b|\bfracture\w*\b/],['cardiothoracic',/\bcardiac surg\w*\b|\bheart surg\w*\b|\bcardiothoracic\b|\bthoracic\b|\bbypass surgery\b/],
 ['neuro',/\bneurosurg\w*\b|\bbrain surg\w*\b/],['urology',/\burolog\w*\b|\bkidney stones?\b|\bprostate\b/],['paeds',/\bpaediatric surg\w*\b|\bpediatric surg\w*\b|\bchildren'?s surg\w*\b/],['plastic',/\bplastic surg\w*\b|\breconstructive\b|\bcosmetic surg\w*\b/],['ent',/\bent\b|\bear,? nose\b|\botolaryng\w*\b|\btonsil\w*\b|\bsinus\b/],['oncology',/\boncolog\w*\b|\bcancer\b|\btumou?r\b/],['ophth',/\beye surg\w*\b|\bophthalm\w*\b|\bcataract\b|\blasik\b|\bretina\w*\b/]];
var TY=[['hospital',/\bhospitals?\b/],['daysurgery',/\bday[- ]surg\w*\b|\bday[- ]case\b|\bone[- ]day surg\w*\b/],['specialist',/\bspecialist (surgical )?cent(re|er)s?\b/]];
var RG=[['DHA',/\bdha\b|\bdubai health authority\b/],['DHCR',/\bdhcr\b|\bhealthcare city\b/],['DoH',/\bdoh\b|\bdepartment of health\b/],['MOHAP',/\bmohap\b|\bministry of health\b/],['SHA',/\bsha\b|\bsharjah health authority\b/]];
var MED=/\b(should i|shall i|do i need (surgery|an operation|to have)|am i (a )?(good )?candidate|is it safe for me|safe for me|right for me|suitable for me|my (pain|wound|stitches|scar|swelling|symptoms?|results?|test results?|scan|x-?ray|mri|blood)|dose|dosage|i (have|got|feel|am having) (pain|chest pain|swelling|infection|fever|bleeding|a lump|lumps?|shortness)|pregnan\w*|what medication|which (surgery|operation|procedure|treatment|surgeon|hospital) (is|would be) (best|right) for me|diagnos\w*|recovery time for me|can i eat|can i drive)\b/;
var EMERG=/\b(emergency|urgent|ambulance|heart attack|stroke|can'?t breathe|cannot breathe|unconscious|bleeding heavily|accident|998|999|a&e|er)\b/;
function norm(s){ return ' '+String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[\u2019']/g,"'").replace(/[?!;:()"\u201c\u201d,.]/g,' ').replace(/\s+/g,' ')+' '; }
var GEN=/^(hospital|hospitals|center|centre|medical|the|and|of|for|day|surgery|surgical|specialty|speciality|specialist|specialized|dubai|abu|dhabi|sharjah|ajman|fujairah|care|health|healthcare|city|clinic|one|uae|al|llc|international|private|general|emirates|royal|women|children|childrens|new)$/;
function prepare(j){
  j.specMap={}; j.spec.forEach(function(s){ j.specMap[s[0]]=s[1]; }); j.typeMap={}; j.types.forEach(function(t){ j.typeMap[t[0]]=t[1]; });
  j.facilities.forEach(function(c){ var n=norm(c.name.replace(/\(.*?\)/g,'').replace(/[–-]/g,' ')).trim(); c._n=n; c._toks=n.split(' ').filter(function(t){ return t.length>2 && !GEN.test(t); }); c._area=c.area?norm(c.area).trim():''; c._grp=c.group?norm(c.group.replace(/\(.*?\)/g,'')).trim():''; });
  j._surg=[]; j.facilities.forEach(function(c){ c.surgeons.forEach(function(s){ j._surg.push({n:s.n,_n:norm(s.n).trim(),s:s.s,k:s.k,id:s.id,f:c}); }); });
  return j;
}
function loc(c){ return [c.area,c.emirate].filter(Boolean).join(', '); }
function line(c,D){ return loc(c)+' \u00b7 '+D.typeMap[c.type]+' \u00b7 '+(c.sector==='public'?'Public':'Private')+' \u00b7 '+c.regulator+(c.ed?' \u00b7 Emergency dept.':'')+(c.jci?' \u00b7 JCI':''); }
function res(c,D){ return '<a class="inf-res" href="'+(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')+'facility/'+encodeURIComponent(c.id)+'.html"><b>'+esc(c.name)+'</b><span>'+esc(line(c,D))+'</span></a>'; }
function intHtml(c){ return c.length? '<div class="inf-int">'+c.map(function(x){return '<span>'+esc(x)+'</span>';}).join('')+'</div>' : ''; }
function exHtml(){ return '<div class="inf-ex">'+SITE.examples.map(function(e){return '<button type="button">'+esc(e)+'</button>';}).join('')+'</div>'; }
var EMH='<p class="inf-note" style="margin-top:8px"><b>In an emergency call 998 (ambulance) or 999.</b></p>';
var CONSULT='<p class="inf-note" style="margin-top:8px">General information only, not medical advice. Please consult a licensed doctor. In an emergency call 998 or 999.</p>';
function kbFind(D,q,em){ var tk=tokens(q.replace(/\b(guide|explain|what|is|how|does|do|tell|about)\b/g,' ')); if(!tk.length) return null;
  var best=null,bs=0; D.kb.forEach(function(k){ var hay=norm(k.t+' '+k.g+' '+k.a), s=0; tk.forEach(function(t){ if(wordRe(t).test(hay)) s+=(norm(k.t).indexOf(stem(t))>=0?3:1); }); if(em&&k.em&&k.em.indexOf(em)>=0) s+=2; if(em&&k.em&&k.em.indexOf(em)<0&&!(em!=='Dubai'&&em!=='Abu Dhabi'&&/Sharjah/.test(k.em))) s-=2; if(s>bs){bs=s;best=k;} }); return bs>=3?best:null; }
function kbHtml(k){ return '<p><b>'+esc(k.t)+(/[?.!]$/.test(k.t)?'':'.')+'</b> '+esc(k.a)+'</p><a class="inf-all" href="'+esc(k.u)+'">Read the full '+(k.g==='Insurance'||/insurance|plan/i.test(k.g)?'insurance explainer':k.g==='Infrastructure'||k.g==='Regulators'||k.g==='Digital health'?'infrastructure page':'guide')+' &rarr;</a>'; }
function kbBy(D,re,em){ var c=D.kb.filter(function(k){ return re.test(k.t+' '+k.u); }); if(em){ var e=c.filter(function(k){ return k.em&&k.em.indexOf(em)>=0; }); if(e.length) return e[0]; } return c[0]; }
function planFor(em){ return em==='Dubai'?'plan-dubai-essential-benefits-plan.html':em==='Abu Dhabi'?'plan-abu-dhabi-thiqa-basic-enhanced.html':em?'plan-northern-emirates-basic-health-insurance.html':null; }
function answer(raw,D){
  var q=norm(raw);
  if(q.trim().length<2) return {html:'<p>Ask me about UAE hospitals by emirate, specialty or insurer, about surgeons on the DHA register, or about health insurance and healthcare infrastructure.</p>'+exHtml()};
  var em1=null; EM.some(function(e){ if(e[1].test(q)){ em1=e[0]; return true; } return false; });
  if(/\b(chest pain|bleeding heavily|heavy bleeding|can'?t breathe|cannot breathe|unconscious|stroke|heart attack|severe pain|collapsed)\b/.test(q)) return {html:'<p><b>If this is happening now, call 998 for an ambulance (or 999) immediately.</b> I can\u2019t give medical advice. A doctor needs to assess you.</p><a class="inf-all" href="guide-emergency-care.html">How emergency care works in the UAE &rarr;</a>'};
  /* 0. medical advice -> refuse */
  if(MED.test(q)) return {html:'<p>I can\u2019t give medical advice or say what\u2019s right for you. Only a licensed doctor who has examined you can do that, so please consult one.</p><p><b>If it\u2019s urgent, call 998 for an ambulance or 999.</b></p><a class="inf-all" href="guide-how-surgery-works.html">How surgery works in the UAE &rarr;</a><p class="inf-note" style="margin-top:8px">You can check a doctor\u2019s licence first: <a href="guide-check-a-licence.html">how to check a licence</a>.</p>'};
  var best=/\b(best|top|leading|number one|no 1|cheapest|recommend\w*|good|famous)\b/.test(q);
  var emergQ=EMERG.test(q) && !/\b(emergency (department|room)s?|emergency dept|er departments?|a&e departments?)\b.*\b(in|near|at)\b/.test(q) && /\b(what|call|number|happen|insurance|cover\w*|pay|refuse|treat\w*|right|now|help|urgent)\b/.test(q);
  if(emergQ){ var ek=kbBy(D,/Emergency numbers/)||null, ek2=/\binsur\w*|cover\w*|pay\b/.test(q)?kbBy(D,/What insurance pays for emergencies/):(/\brefuse|right|without insurance|no insurance\b/.test(q)?kbBy(D,/right to emergency treatment/i):null);
    return {html:'<p><b>In a medical emergency, call 998 for an ambulance or 999 for police.</b> Emergency departments must treat emergency cases.</p>'+(ek2?kbHtml(ek2):ek?kbHtml(ek):'')+'<a class="inf-all" href="index.html?ed=1#directory">Hospitals with an emergency department &rarr;</a>'}; }
  /* 1. named surgeon */
  var sn=D._surg.filter(function(s){ var p=s._n.split(' '); return p.length>1 && q.indexOf(' '+p[0]+' ')>=0 && q.indexOf(' '+p[p.length-1]+' ')>=0; });
  if(sn.length && sn.length<=4) return {html:sn.map(function(s){ return '<p><b>'+esc(s.n)+'</b> is listed on the DHA Sheryan register as <i>'+esc(s.s)+'</i> (ID '+esc(s.id)+') at <a href="'+(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')+'facility/'+encodeURIComponent(s.f.id)+'.html">'+esc(s.f.name)+'</a>, and is named on that facility\u2019s website.</p>'; }).join('')+'<p class="inf-note">A listing is not a recommendation. Check the licence on Sheryan before booking.</p>'};
  /* 2. named facility */
  var named=D.facilities.filter(function(c){ if(q.indexOf(' '+c._n+' ')>=0) return true; if(c._toks.length===1 && c._grp && c._grp.split(' ')[0]===c._toks[0]) return false; if(c._toks.length>=3 && q.indexOf(' '+c._toks[0]+' ')>=0 && q.indexOf(' '+c._toks[1]+' ')>=0) return true; return c._toks.length && c._toks.every(function(t){ return q.indexOf(' '+t+' ')>=0; }) && (c._toks.length>1 || !/\b(in|near)\b/.test(q) || q.indexOf(' '+c._toks[0]+' ')>=0); });
  if(named.length>1){ var exact=named.filter(function(c){ return q.indexOf(' '+c._n+' ')>=0; }); if(exact.length) named=exact; }
  if(named.length>1 && em1){ var ne=named.filter(function(c){ return c.emirate===em1; }); if(ne.length) named=ne; }
  if(named.length && named.length<=4){
    if(named.length===1){ var c=named[0], ev=c.evidence[0];
      var h='<p><b>'+esc(c.name)+'</b> is a '+(c.sector==='public'?'public':'private')+' '+esc(D.typeMap[c.type].toLowerCase())+' in '+esc(loc(c))+(c.group?', operated by '+esc(c.group):'')+', regulated by '+esc(c.regulator_name)+'.</p><p>Licence evidence: '+esc(ev.t)+'</p>';
      var bits=[]; if(c.ed) bits.push('an emergency department'); if(c.jci) bits.push('JCI accreditation'); if(c.robot) bits.push('robotic surgery'); if(c.beds&&c.beds.n) bits.push(c.beds.n+' beds');
      if(bits.length) h+='<p>Its website states '+esc(bits.join(', '))+'.</p>';
      if(/\binsur\w*|network|accept\w*|daman|thiqa|cover\w*/.test(q)) h+='<p>'+(c.ins.length?'Insurers listed on its or its operator\u2019s website: '+esc(c.ins.join(', '))+'. Confirm with your insurer.':'Our sources don\u2019t list its insurers, so please ask your insurer.')+'</p>';
      else h+='<p>Surgical specialties listed: '+(c.spec.length?esc(c.spec.map(function(k){return D.specMap[k];}).join(', ')):'not stated by our sources')+'.</p>';
      if(c.surgeons.length) h+='<p>'+c.surgeons.length+' surgeon'+(c.surgeons.length>1?'s are':' is')+' listed on its page (named on its site and on the DHA register).</p>';
      return {html:h+res(c,D)+'<p class="inf-note" style="margin-top:8px">A listing is not a recommendation. Verify licences with the regulator.</p>'}; }
    return {html:'<p>Here are the facilities you mentioned:</p>'+named.map(function(c){ return res(c,D); }).join('')+'<a class="inf-all" href="compare.html" data-ids="'+esc(named.map(function(c){return c.id;}).join(','))+'" onclick="try{localStorage.setItem(\'sg-compare\',JSON.stringify(this.getAttribute(\'data-ids\').split(\',\')))}catch(e){}">Compare them side by side &rarr;</a>'}; }
  /* 3. parse filters */
  var f={em:[],sp:[],ty:[],rg:[],sec:null,ed:/\bemergency (department|room|dept)s?\b|\b24\/?7\b|\ba&e\b|\ber\b/.test(q),jci:/\bjci\b|\baccredit\w*\b/.test(q),robot:/\brobot\w*\b|\bda vinci\b/.test(q),ins:null,grp:null,area:null,surg:/\bsurgeons?\b|\bdoctors?\b/.test(q)}, chips=[];
  EM.forEach(function(e){ if(e[1].test(q)) f.em.push(e[0]); }); SP.forEach(function(s){ if(s[1].test(q)) f.sp.push(s[0]); }); TY.forEach(function(t){ if(t[1].test(q)) f.ty.push(t[0]); }); RG.forEach(function(r){ if(r[1].test(q)) f.rg.push(r[0]); });
  if(/\b(public|government|govt)\b/.test(q)) f.sec='public'; else if(/\bprivate\b/.test(q)) f.sec='private';
  D.insurers.slice().sort(function(a,b){return b.length-a.length;}).some(function(i){ var n=norm(i.replace(/\(.*?\)/g,'')).trim(); if(n.length>2 && q.indexOf(' '+n+' ')>=0){ f.ins=i; return true; } return false; });
  var gs={}; D.facilities.forEach(function(c){ if(c._grp) gs[c._grp]=c.group; }); Object.keys(gs).sort(function(a,b){return b.length-a.length;}).some(function(g){ var t=g.split(' ')[0]; if(q.indexOf(' '+g+' ')>=0 || (t.length>3 && !GEN.test(t) && q.indexOf(' '+t+' ')>=0 && /\b(group|hospitals|operator|run by|owned)\b/.test(q))){ f.grp=gs[g]; return true; } return false; });
  var areas={}; D.facilities.forEach(function(c){ if(c._area&&c._area.length>3&&!(f.rg.indexOf('DHCR')>=0&&/healthcare city/.test(c._area))) areas[c._area]=c.area; }); Object.keys(areas).sort(function(a,b){return b.length-a.length;}).some(function(a){ if(q.indexOf(' '+a+' ')>=0){ f.area=a; return true; } return false; });
  var insQ=/\binsur\w*\b|\bthiqa\b|\bebp\b|\bessential benefits\b|\bco-?pay\w*\b|\bco-?insurance\b|\bpre-?approv\w*\b|\bpre-?auth\w*\b|\bfines?\b|\bpenalt\w*\b|\bpolicy\b|\btpa\b|\bbasic (health )?(plan|package|insurance)\b|\benhanced plan\b/.test(q);
  var licQ=/\b(check|verify|look ?up|confirm)\b.*\blicen[cs]\w*\b|\blicen[cs]\w* (check|lookup|number)\b|\bis .* licensed\b|\bsheryan\b|\btamm\b/.test(q);
  var infraQ=/\bhow many (hospital |government |private |public )?(hospitals|beds|facilities)\b|\b(number|count) of (hospital )?(hospitals|beds)\b|\bbeds?\b.*\b(uae|emirate|total)\b|\binfrastructure\b|\bmalaffi\b|\briayati\b|\bnabidh\b|\bhealth information exchange\b|\bmedical touris\w*\b|\bgenome\b|\bstatistics?\b|\bregulators?\b|\bwho regulates\b|\boccupancy\b/.test(q);
  var costQ=/\b(cost|costs|price|prices|tariff|drg|how much|fees?)\b/.test(q) && !f.ins;
  if(licQ){ var lk=D.kb.filter(function(k){ return k.u==='guide-check-a-licence.html'; }); var em=f.em[0];
    var pick=lk.filter(function(k){ return em==='Dubai'?/Dubai/.test(k.t):em==='Abu Dhabi'?/Abu Dhabi/.test(k.t):em?/Northern/.test(k.t):/Which regulator/.test(k.t); })[0]||lk[0]; return {html:kbHtml(pick)}; }
  var structured=f.sp.length||f.ty.length||f.rg.length||f.sec||f.ed||f.jci||f.robot||f.ins||f.grp||f.area;
  if(/\bmedical touris\w*\b|\bhealth touris\w*\b/.test(q)){ var mt=kbBy(D,/Official figures/); if(mt) return {html:kbHtml(mt)}; }
  if(infraQ && /\bhow many|number of|count of\b/.test(q)){ f.ty=[]; structured=f.sp.length||f.rg.length||f.sec||f.ed||f.jci||f.robot||f.ins||f.grp||f.area; }
  if(/\bregulat\w*\b|\bwho licen[cs]\w*\b/.test(q) && !(f.sp.length||f.ins||f.grp||f.area||f.ed)){ var rk=D.kb.filter(function(k){ return k.g==='Regulators' && /Authority|Department|Ministry/.test(k.t); }), em3=f.em[0], rp=null;
    if(em3) rp=rk.filter(function(k){ return norm(k.t+' '+k.a).indexOf(norm(em3).trim())>=0 && !/Ministry/.test(k.t); })[0]||(em3!=='Dubai'&&em3!=='Abu Dhabi'?rk.filter(function(k){ return /Ministry/.test(k.t); })[0]:null);
    if(!rp) rp=kbBy(D,/Which regulator covers which emirate/); return {html:kbHtml(rp)}; }
  if(infraQ && !structured){ var ik=null;
    if(/\bhow many|number|count|beds?\b/.test(q) && f.em.length===1) ik=D.kb.filter(function(k){ return k.g==='Infrastructure' && k.em===f.em[0]; })[0];
    if(!ik) ik=kbFind(D,q,f.em[0]); if(!ik || (!/\bmalaffi|riayati|nabidh|regulat|genome|touris/.test(q) && ik.g!=='Infrastructure')) ik=D.kb.filter(function(k){ return k.u==='infrastructure.html' && !k.em; })[0];
    return {html:kbHtml(ik)}; }
  if(insQ && !(f.ins && (f.em.length||f.sp.length||f.ty.length||/\b(hospitals?|accept\w*|network|take)\b/.test(q)))){
    var em2=f.em[0], k2=null;
    if(/\bfines?\b|\bpenalt\w*\b/.test(q)) k2=em2?D.kb.filter(function(k){ return k.u===planFor(em2) && k.g==='Insurance'; })[0]:kbBy(D,/Who pays for my employer/);
    if(!k2 && /\bpre-?approv\w*|pre-?auth\w*|approval\b/.test(q)) k2=kbBy(D,/pre-authorisation|Surgery and pre-approval|Network and approvals/,em2);
    if(!k2 && /\bemergenc\w*\b/.test(q)) k2=kbBy(D,/What insurance pays for emergencies|Emergencies/,em2);
    if(!k2 && em2){ var pu=planFor(em2); k2=D.kb.filter(function(k){ return k.u===pu && k.g==='Insurance'; })[0]; }
    if(!k2) k2=kbFind(D,q,em2);
    if(!k2) k2=kbBy(D,/compulsory/);
    return {html:kbHtml(k2)+'<p class="inf-note" style="margin-top:8px">Your policy\u2019s table of benefits has the final word. <a href="insurance.html">Insurance by emirate</a>.</p>'}; }
  if(costQ && !structured){ var ck=kbFind(D,q,f.em[0]); if(!ck||!/costs|plan-/.test(ck.u)) ck=kbBy(D,/How hospital payments are regulated/); return {html:kbHtml(ck)+'<p class="inf-note" style="margin-top:8px">We don\u2019t publish prices for individual hospitals. Ask the hospital for a written estimate and your insurer about cover.</p>'}; }
  var topical=/\b(how (does|do|long|to)|what is|what are|what's|explain|why|referral|consent|tourism|travel|faq|rank\w*)\b/.test(q);
  if(topical && !structured){ var k=kbFind(D,q,f.em[0]); if(k) return {html:kbHtml(k)+(/guide-/.test(k.u)?'':'')};
    return {html:'<p>I couldn\u2019t find that in our sourced guide. I can list hospitals by emirate, specialty, insurer or operator, name DHA-registered surgeons, and explain insurance, emergencies, costs and infrastructure.</p>'+exHtml()}; }
  if(!structured && !f.em.length && !f.surg && !best){ var k3=kbFind(D,q); if(k3) return {html:kbHtml(k3)};
    return {html:'<p>I couldn\u2019t find that in our sourced guide. I can list hospitals by emirate, specialty, insurer or operator, name DHA-registered surgeons, and explain insurance, emergencies, costs and infrastructure.</p>'+exHtml()}; }
  /* 4. surgeons list */
  if(f.surg && !f.ed && !f.ins && !f.jci && !f.robot){
    var sl=D._surg.filter(function(s){ if(f.sp.length&&f.sp.indexOf(s.k)<0) return false; if(f.em.length&&f.em.indexOf(s.f.emirate)<0) return false; if(f.area&&s.f._area!==f.area) return false; if(f.grp&&s.f.group!==f.grp) return false; return true; });
    sl.sort(function(a,b){ var x=a.n.split(' ').pop(), y=b.n.split(' ').pop(); return x.localeCompare(y); });
    var pre0=best?'<p>I don\u2019t rank surgeons or say who is best. Here are the matching listings, alphabetical by surname.</p>':'';
    if(f.em.length && f.em.indexOf('Dubai')<0 && !sl.length) return {html:pre0+'<p>We only list surgeons we could match on the DHA register in Dubai. For '+esc(f.em.join(', '))+', check the regulator\u2019s register: <a href="guide-check-a-licence.html">how to check a licence</a>.</p>'};
    if(sl.length){ var ch=[]; if(f.sp.length) ch.push('Specialty: '+f.sp.map(function(s){return D.specMap[s];}).join(', ')); if(f.em.length) ch.push('Emirate: '+f.em.join(', '));
      return {html:intHtml(ch)+pre0+'<p>I found <b>'+sl.length+'</b> surgeon'+(sl.length>1?'s':'')+' named on facility websites and matched to the DHA register'+(sl.length>6?'. The first 6 by surname:':':')+'</p><ul>'+sl.slice(0,6).map(function(s){ return '<li><b>'+esc(s.n)+'</b>, '+esc(s.s)+', <a href="'+(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')+'facility/'+encodeURIComponent(s.f.id)+'.html">'+esc(s.f.name)+'</a></li>'; }).join('')+'</ul><a class="inf-all" href="surgeons.html'+(f.sp.length===1?'?k='+esc(f.sp[0]):'')+'">See all surgeons &rarr;</a><p class="inf-note" style="margin-top:8px">A listing is not a recommendation. Check the licence on Sheryan before booking.</p>'}; }
  }
  /* 5. facility list */
  var pool=D.facilities.filter(function(c){
    if(f.em.length&&f.em.indexOf(c.emirate)<0) return false; if(f.ty.length&&f.ty.indexOf(c.type)<0) return false; if(f.rg.length&&f.rg.indexOf(c.regulator)<0) return false; if(f.sec&&c.sector!==f.sec) return false;
    if(f.sp.length&&!f.sp.every(function(s){ return c.spec.indexOf(s)>=0; })) return false; if(f.ed&&!c.ed) return false; if(f.jci&&!c.jci) return false; if(f.robot&&!c.robot) return false;
    if(f.ins&&c.ins.indexOf(f.ins)<0) return false; if(f.grp&&c.group!==f.grp) return false; if(f.area&&c._area!==f.area) return false; return true; });
  if(f.em.length) chips.push('Emirate: '+f.em.join(', ')); if(f.area) chips.push('Area: '+areas[f.area]); if(f.sp.length) chips.push('Specialty: '+f.sp.map(function(s){return D.specMap[s];}).join(', ')); if(f.ty.length) chips.push('Type: '+f.ty.map(function(t){return D.typeMap[t];}).join(', '));
  if(f.sec) chips.push(f.sec==='public'?'Public':'Private'); if(f.rg.length) chips.push('Regulator: '+f.rg.join(', ')); if(f.grp) chips.push('Operator: '+f.grp); if(f.ins) chips.push('Insurer: '+f.ins); if(f.ed) chips.push('Emergency dept.'); if(f.jci) chips.push('JCI stated'); if(f.robot) chips.push('Robotic surgery');
  var pre=best?'<p>I don\u2019t rank hospitals or say which is best or cheapest. Here are the sourced listings that match, in alphabetical order.</p>':'';
  if(!pool.length) return {html:intHtml(chips)+pre+'<p>No facility in our directory matches all of that from its published information. Try fewer conditions.</p><a class="inf-all" href="index.html#directory">Open the directory &rarr;</a>'+(f.ed?EMH:'')};
  var n=pool.length, html=intHtml(chips)+pre+'<p>I found <b>'+n+'</b> facilit'+(n>1?'ies':'y')+' in our directory'+(n>5?'. The first 5 alphabetically:':':')+'</p>'+pool.slice(0,5).map(function(c){ return res(c,D); }).join('');
  var u=new URLSearchParams(); if(f.em.length===1) u.set('emirate',f.em[0]); if(f.sp.length) u.set('spec',f.sp.join(',')); if(f.ty.length===1) u.set('type',f.ty[0]); if(f.rg.length===1) u.set('regulator',f.rg[0]); if(f.sec) u.set('sector',f.sec);
  if(f.grp) u.set('group',f.grp); if(f.ins) u.set('ins',f.ins); if(f.ed) u.set('ed','1'); if(f.jci) u.set('jci','1'); if(f.robot) u.set('robot','1'); if(f.area) u.set('q',f.area);
  html+='<a class="inf-all" href="index.html?'+esc(u.toString())+'#directory">See '+(n>5?'all '+n:'them')+' in the directory &rarr;</a>';
  var notes=['Details are from each facility\u2019s website and official sources. A listing is not a recommendation.']; if(f.ins) notes.push('Insurer lists come from facility websites, so confirm cover with your insurer.');
  return {html:html+'<p class="inf-note" style="margin-top:8px">'+notes.join(' ')+'</p>'+(f.ed?EMH:'')};
}
var SITE={
  tagline:'Middle East answer engine \u00b7 UAE hospitals & insurance',
  placeholder:'Ask about hospitals, surgeons, insurance\u2026',
  intro:'Hi, I\u2019m Infinitle, the Middle East\u2019s answer engine and part of the Infinitle network. Ask me about UAE hospitals, surgeons, health insurance and healthcare infrastructure and I\u2019ll answer from our sourced guide.',
  examples:['Hospitals with an emergency department in Sharjah','Bariatric surgery in Dubai','What does Dubai\u2019s basic insurance cover for surgery?','How many hospital beds are there in Abu Dhabi?'],
  dataUrl:'data/facilities.json', prepare:prepare, answer:answer
};
function go(){ window.__infinitleBoot(SITE); }
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',go); else go();
})();

})();
