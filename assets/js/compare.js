(function(){
  var root=document.getElementById('cmp'), esc=SG.esc;
  function render(D){ var ids=SG.compareList().filter(function(i){ return D.byId[i]; });
    if(!ids.length){ root.innerHTML='<div class="empty">You haven’t selected any facilities yet. Tick “Compare” on up to four listings in the <a href="index.html#directory">directory</a>.</div>'; return; }
    var F=ids.map(function(i){ return D.byId[i]; });
    var R=[['Emirate',function(c){ return esc(SG.loc(c)); }],['Type',function(c){ return esc(D.typeMap[c.type]); }],['Sector',function(c){ return c.sector==='public'?'Public':'Private'; }],['Operator',function(c){ return c.group?esc(c.group):'Independent'; }],
      ['Regulator',function(c){ return esc(c.regulator); }],['Licence evidence',function(c){ return esc(D.ev[c.evidence[0].k]); }],['Emergency dept.',function(c){ return c.ed?'Stated':SG.NS; }],['Beds',function(c){ return c.beds&&c.beds.n?esc(c.beds.n):SG.NS; }],
      ['JCI',function(c){ return c.jci?'Stated':SG.NS; }],['Robotic surgery',function(c){ return c.robot?'Listed':SG.NS; }],['Specialties',function(c){ return c.spec.length?esc(c.spec.map(function(k){ return D.specMap[k]; }).join(', ')):SG.NS; }],
      ['Insurers listed',function(c){ return c.ins.length?esc(c.ins.join(', ')):SG.NS; }],['Surgeons listed',function(c){ return c.surgeons.length||'None listed'; }],['Website',function(c){ return c.website?'<a href="'+esc(c.website)+'" rel="noopener" target="_blank">Visit ↗</a>':SG.NS; }]];
    root.innerHTML='<div class="tscroll"><table class="cmpt"><thead><tr><th></th>'+F.map(function(c){ return '<th><a href="'+(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')+'facility/'+encodeURIComponent(c.id)+'.html">'+esc(c.name)+'</a><br><button class="rm" data-rm="'+esc(c.id)+'">Remove</button></th>'; }).join('')+'</tr></thead><tbody>'+
      R.map(function(r){ return '<tr><th>'+r[0]+'</th>'+F.map(function(c){ return '<td>'+r[1](c)+'</td>'; }).join('')+'</tr>'; }).join('')+'</tbody></table></div><p class="small">From published sources, checked '+esc(D.meta.checked)+'. “Not stated” means our sources didn’t mention it. This isn’t a ranking.</p>'; }
  root.addEventListener('click',function(e){ var b=e.target.closest('[data-rm]'); if(!b) return; SG.toggleCompare(b.getAttribute('data-rm'),false); SG.load().then(render); });
  SG.load().then(render).catch(function(){ root.innerHTML='<p>Could not load the data. Please refresh.</p>'; });
})();
