(function(){
  var form=document.getElementById('filters'), list=document.getElementById('list'), count=document.getElementById('count'), chips=document.getElementById('chips'), more=document.getElementById('more'), shown=24, D;
  var tog=document.querySelector('.filters-toggle'); if(tog) tog.addEventListener('click',function(){ var f=tog.parentNode; f.classList.toggle('open'); tog.setAttribute('aria-expanded',f.classList.contains('open')); });
  var SEL=['q','emirate','type','sector','group','regulator','ins'], CB=['ed','jci','robot','surg'];
  var LBL={ed:'Emergency dept.',jci:'JCI stated',robot:'Robotic surgery',surg:'Surgeons listed'};
  function norm(s){ return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''); }
  function state(){ var s={spec:[]}; SEL.forEach(function(k){ s[k]=form.elements[k].value.trim(); }); CB.forEach(function(k){ s[k]=form.elements[k].checked; });
    form.querySelectorAll('input[name=spec]:checked').forEach(function(i){ s.spec.push(i.value); }); return s; }
  function fromURL(){ var u=new URLSearchParams(location.search);
    SEL.forEach(function(k){ var v=u.get(k); if(v==null) return; var el=form.elements[k]; if(el.tagName==='SELECT'&&![].some.call(el.options,function(o){return o.value===v;})) return; el.value=v; });
    CB.forEach(function(k){ if(u.get(k)) form.elements[k].checked=true; }); (u.get('spec')||'').split(',').forEach(function(v){ var el=form.querySelector('input[name=spec][value="'+v+'"]'); if(el) el.checked=true; }); }
  function toURL(s){ var u=new URLSearchParams(); SEL.forEach(function(k){ if(s[k]) u.set(k,s[k]); }); CB.forEach(function(k){ if(s[k]) u.set(k,'1'); }); if(s.spec.length) u.set('spec',s.spec.join(','));
    var qs=u.toString(); history.replaceState(null,'',location.pathname+(qs?'?'+qs:'')+location.hash); }
  function match(c,s){
    if(s.emirate&&c.emirate!==s.emirate) return false; if(s.type&&c.type!==s.type) return false; if(s.sector&&c.sector!==s.sector) return false; if(s.regulator&&c.regulator!==s.regulator) return false;
    if(s.group){ if(s.group==='__none'){ if(c.group) return false; } else if(c.group!==s.group) return false; }
    if(s.ins&&c.ins.indexOf(s.ins)<0) return false; if(s.ed&&!c.ed) return false; if(s.jci&&!c.jci) return false; if(s.robot&&!c.robot) return false; if(s.surg&&!c.surgeons.length) return false;
    if(s.spec.length&&!s.spec.every(function(k){ return c.spec.indexOf(k)>=0; })) return false;
    if(s.q){ var hay=norm([c.name,c.area,c.city,c.emirate,c.group,c.legal.join(' '),c.spec.map(function(k){return D.specMap[k];}).join(' '),D.typeMap[c.type],c.sector,c.regulator].join(' '));
      if(!norm(s.q).split(/\s+/).every(function(t){ return hay.indexOf(t)>=0; })) return false; }
    return true; }
  function render(reset){ var s=state(); if(reset) shown=24; toURL(s);
    var r=D.facilities.filter(function(c){ return match(c,s); });
    count.textContent=r.length+' of '+D.facilities.length+' facilities · alphabetical';
    var c=[]; if(s.q) c.push(['q','“'+s.q+'”']); ['emirate','regulator','ins'].forEach(function(k){ if(s[k]) c.push([k,s[k]]); }); if(s.type) c.push(['type',D.typeMap[s.type]]); if(s.sector) c.push(['sector',s.sector==='public'?'Public':'Private']);
    if(s.group) c.push(['group',s.group==='__none'?'Independent':s.group]); CB.forEach(function(k){ if(s[k]) c.push([k,LBL[k]]); }); s.spec.forEach(function(k){ c.push(['spec:'+k,D.specMap[k]]); });
    chips.innerHTML=c.map(function(x){ return '<button class="chip" type="button" data-k="'+SG.esc(x[0])+'" aria-label="Remove filter '+SG.esc(x[1])+'">'+SG.esc(x[1])+' ×</button>'; }).join('');
    list.innerHTML=r.length? r.slice(0,shown).map(function(x){ return SG.card(x,D); }).join('') : '<div class="empty">No facility matches all of these filters. Try removing one.</div>';
    more.hidden=r.length<=shown; more.textContent='Show more ('+(r.length-shown)+' remaining)'; }
  chips.addEventListener('click',function(e){ var b=e.target.closest('.chip'); if(!b) return; var k=b.getAttribute('data-k');
    if(k.indexOf('spec:')===0){ var el=form.querySelector('input[name=spec][value="'+k.slice(5)+'"]'); if(el) el.checked=false; } else if(CB.indexOf(k)>=0) form.elements[k].checked=false; else form.elements[k].value=''; render(true); });
  more.addEventListener('click',function(){ shown+=24; render(false); });
  form.addEventListener('input',function(){ render(true); }); form.addEventListener('change',function(){ render(true); }); form.addEventListener('submit',function(e){ e.preventDefault(); });
  form.addEventListener('reset',function(){ setTimeout(function(){ render(true); },0); });
  SG.bindCompare(list);
  var hq=document.getElementById('hq'); var hs=document.querySelector('.hero-search');
  if(hs) hs.addEventListener('submit',function(e){ e.preventDefault(); form.elements.q.value=hq.value; render(true); document.getElementById('directory').scrollIntoView({behavior:'smooth'}); });
  SG.load().then(function(d){ D=d; fromURL(); if(hq) hq.value=form.elements.q.value; render(true); }).catch(function(){ count.textContent='Could not load the directory data. Please refresh.'; });
})();
