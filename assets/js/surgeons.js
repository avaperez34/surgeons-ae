(function(){
  var form=document.getElementById('sf'), list=document.getElementById('slist'), cnt=document.getElementById('scount'), esc=SG.esc, ALL=[];
  function norm(s){ return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''); }
  function render(D){ var q=norm(form.q.value.trim()), k=form.k.value, f=form.f.value;
    var r=ALL.filter(function(s){ return (!k||s.k===k)&&(!f||s.fid===f)&&(!q||norm(s.n+' '+s.fn).indexOf(q)>=0); });
    cnt.textContent=r.length+' of '+ALL.length+' surgeons · alphabetical by surname';
    var g={}, order=[]; r.forEach(function(s){ var L=s.sur.charAt(0).toUpperCase(); if(!g[L]){ g[L]=[]; order.push(L); } g[L].push(s); });
    list.innerHTML=r.length?order.map(function(L){ return '<div class="sgroup"><h3>'+esc(L)+'</h3>'+g[L].map(function(s){ return '<div class="srow"><b>'+esc(s.n)+'</b><span>'+esc(s.s)+'</span><a href="'+(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')+'facility/'+encodeURIComponent(s.fid)+'.html">'+esc(s.fn)+'</a><code>DHA '+esc(s.id)+'</code></div>'; }).join('')+'</div>'; }).join(''):'<div class="empty">No surgeon matches. Try another search.</div>'; }
  SG.load().then(function(D){
    var seen={}; D.facilities.forEach(function(c){ c.surgeons.forEach(function(s){ var p=s.n.split(' '); ALL.push({n:s.n,s:s.s,k:s.k,id:s.id,fid:c.id,fn:c.name,sur:p[p.length-1]}); }); });
    ALL.sort(function(a,b){ return a.sur.localeCompare(b.sur)||a.n.localeCompare(b.n); });
    var fs=D.facilities.filter(function(c){ return c.surgeons.length; }); form.f.insertAdjacentHTML('beforeend',fs.map(function(c){ return '<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>'; }).join(''));
    var u=new URLSearchParams(location.search); if(u.get('k')) form.k.value=u.get('k'); if(u.get('f')) form.f.value=u.get('f');
    ['input','change'].forEach(function(ev){ form.addEventListener(ev,function(){ render(D); }); }); form.addEventListener('submit',function(e){ e.preventDefault(); }); render(D);
  }).catch(function(){ cnt.textContent='Could not load the data. Please refresh.'; });
})();
