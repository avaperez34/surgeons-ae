/* Surgeons.ae shared helpers */
var SG=(function(){
  var KEY='sg-compare', data=null, p=null;
  function load(){ if(data) return Promise.resolve(data); if(!p) p=fetch('/data/facilities.json').then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); }).then(function(j){
    j.specMap={}; j.spec.forEach(function(s){ j.specMap[s[0]]=s[1]; }); j.typeMap={}; j.types.forEach(function(t){ j.typeMap[t[0]]=t[1]; });
    j.byId={}; j.facilities.forEach(function(c){ j.byId[c.id]=c; }); data=j; return j; }); return p; }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  var NS='<span class="ns">Not stated by our sources</span>';
  function compareList(){ try{ var a=JSON.parse(localStorage.getItem(KEY)||'[]'); return Array.isArray(a)?a.slice(0,4):[]; }catch(e){ return []; } }
  function setCompare(a){ try{ localStorage.setItem(KEY,JSON.stringify(a.slice(0,4))); }catch(e){} updateNavCount(); }
  function toggleCompare(id,on){ var a=compareList(), i=a.indexOf(id); if(on&&i<0){ if(a.length>=4){ alert('You can compare up to 4 facilities. Remove one first.'); return false; } a.push(id); } if(!on&&i>=0) a.splice(i,1); setCompare(a); return true; }
  function updateNavCount(){ var n=compareList().length; document.querySelectorAll('[data-cmp-count]').forEach(function(el){ el.textContent=n; el.hidden=!n; });
    var bar=document.getElementById('cmpbar'); if(bar){ bar.classList.toggle('show',n>0); var t=document.getElementById('cmptext'); if(t) t.textContent=n+' of 4 selected to compare'; } }
  function loc(c){ return [c.area, c.city&&c.city!==c.area?c.city:null, c.emirate].filter(Boolean).join(', '); }
  function badges(c){ var b=[]; if(c.ed) b.push('<span class="badge ed">Emergency dept.</span>'); if(c.jci) b.push('<span class="badge t">JCI stated</span>'); if(c.robot) b.push('<span class="badge">Robotic surgery</span>'); if(c.surgeons.length) b.push('<span class="badge">'+c.surgeons.length+' surgeon'+(c.surgeons.length>1?'s':'')+' listed</span>'); return b.join(''); }
  function card(c,D){
    var inC=compareList().indexOf(c.id)>=0, sv=c.spec.slice(0,4), u=(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')+'facility/'+encodeURIComponent(c.id)+'.html';
    return '<article class="card"><div class="top"><span class="pill'+(c.sector==='public'?' pub':'')+'">'+(c.sector==='public'?'Public':'Private')+'</span><span>'+esc(D.typeMap[c.type])+' · '+esc(c.regulator)+(c.group?' · '+esc(c.group):'')+'</span></div>'+
      '<h3><a href="'+u+'">'+esc(c.name)+'</a></h3><p class="loc">'+esc(loc(c))+'</p><div class="badges">'+badges(c)+'</div>'+
      '<div class="tags">'+sv.map(function(k){ return '<span class="tag">'+esc(D.specMap[k])+'</span>'; }).join('')+(c.spec.length>4?'<span class="tag more">+'+(c.spec.length-4)+' more</span>':'')+'</div>'+
      '<div class="foot"><label class="cmp-toggle"><input type="checkbox" data-cmp="'+esc(c.id)+'"'+(inC?' checked':'')+'> Compare</label><a class="more" href="'+u+'">Details →</a></div></article>';
  }
  function bindCompare(root){ root.addEventListener('change',function(e){ var t=e.target; if(t&&t.matches&&t.matches('[data-cmp]')){ if(!toggleCompare(t.getAttribute('data-cmp'),t.checked)) t.checked=false; } }); }
  function init(){ var b=document.querySelector('.menu-btn'), n=document.querySelector('.nav'); if(b&&n) b.addEventListener('click',function(){ n.classList.toggle('open'); b.setAttribute('aria-expanded',n.classList.contains('open')); });
    var cl=document.getElementById('cmpclear'); if(cl) cl.addEventListener('click',function(){ setCompare([]); document.querySelectorAll('[data-cmp]').forEach(function(i){ i.checked=false; }); });
    updateNavCount(); }
  document.addEventListener('DOMContentLoaded',init);
  return {load:load,esc:esc,NS:NS,compareList:compareList,setCompare:setCompare,toggleCompare:toggleCompare,card:card,bindCompare:bindCompare,loc:loc,badges:badges};
})();
(function(){var s=document.createElement('script');s.src='assets/js/infinitle.js';s.defer=true;document.head.appendChild(s);})();
/* inf-legal-nav */
(function(){
  function mount(){
    if (document.querySelector('.inf-legal')) return;
    var net = document.querySelector('nav.inf-net');
    if (!net) return;
    var ar = /^ar\b/i.test(document.documentElement.lang || '');
    var nav = document.createElement('nav');
    nav.className = 'inf-legal';
    nav.setAttribute('aria-label', ar ? 'قانوني' : 'Legal');
    nav.innerHTML = ar
      ? '<a href="privacy.html">الخصوصية</a><span aria-hidden="true"> · </span><a href="contact.html">اتصل بنا</a>'
      : '<a href="privacy.html">Privacy</a><span aria-hidden="true"> · </span><a href="contact.html">Contact</a>';
    net.insertAdjacentElement('afterend', nav);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
