(function(){
  var VERIFIED_URLS=["https://aj-sh.com/", "https://aj-sh.com/about-us/", "https://aj-sh.com/contact-us/", "https://aj-sh.com/insurance-covered/", "https://aj-sh.com/service/general-surgery/", "https://aj-sh.com/specialist/dr-anam-anis/", "https://aldhannahhospital.ae/", "https://aldhannahhospital.ae/about-us/", "https://aldhannahhospital.ae/clinics/emergency-medicine/", "https://aldhannahhospital.ae/clinics/general-surgery/", "https://aldhannahhospital.ae/clinics/oral-and-maxillofacial-surgery/", "https://aldhannahhospital.ae/contact-us/", "https://alsharqhospital.ae/", "https://alsharqhospital.ae/about-us/management-message/", "https://alsharqhospital.ae/about-us/vision-mission/", "https://americanspine.ae/", "https://assets.u.ae/api/public/content/5da55b5f30ae4c26b45c6aa117b8ce4f?v=b1a26471"];
  function isVer(u){return VERIFIED_URLS.indexOf(u)>=0;}
  var root=document.getElementById('fac'), id=(window.__DETAIL_ID__||new URLSearchParams(location.search).get('id')||(location.pathname.match(/\/facility\/([^\/]+)\.html$/)||[])[1]), esc=SG.esc;
  function q(o){ return o?'<p class="q">“'+esc(o.t.trim())+'…”</p><a class="srcl" href="'+esc(o.u)+'" rel="noopener" target="_blank">Source</a>':''; }
  function row(k,v){ return '<div>'+k+'</div><div>'+v+'</div>'; }
  SG.load().then(function(D){
    var c=D.byId[id]; if(!c){ root.innerHTML='<h1 class="ptitle">Facility not found</h1><p>This listing may have moved. <a href="'+(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')+'index.html#directory">Back to the directory</a>.</p>'; return; }
    document.title=c.name+' – '+c.emirate+' – Surgeons.ae';
    var md=document.querySelector('meta[name=description]'); if(md) md.setAttribute('content',c.name+' ('+c.emirate+'): '+D.typeMap[c.type]+', '+c.sector+', regulated by '+c.regulator_name+'. Licence evidence, specialties and sources.');
    var inC=SG.compareList().indexOf(c.id)>=0, ev=c.evidence;
    var h='<nav class="crumbs" aria-label="Breadcrumb"><a href="'+(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')+'index.html">Home</a> <span>/</span> <a href="'+(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')+'index.html?emirate='+encodeURIComponent(c.emirate)+'#directory">'+esc(c.emirate)+'</a> <span>/</span> <span aria-current="page">'+esc(c.name)+'</span></nav>';
    h+='<div class="fhead"><p class="eyebrow">'+esc(D.typeMap[c.type])+' · '+(c.sector==='public'?'Public':'Private')+'</p><h1 class="ptitle">'+esc(c.name)+'</h1><p class="muted" style="margin:0">'+esc(SG.loc(c))+'</p><div class="badges">'+SG.badges(c)+'</div>'+
      '<div class="factions">'+(c.website&&isVer(c.website)?'<a class="btn" href="'+esc(c.website)+'" rel="noopener" target="_blank">Official website ↗</a>':'<span class="btn ghost">No verified website (recheck pending)</span>')+'<label class="btn ghost cmp-toggle"><input type="checkbox" data-cmp="'+esc(c.id)+'"'+(inC?' checked':'')+'> Add to compare</label></div></div>';
    h+='<h2>Licence and operator</h2><div class="kv">'+row('Regulator',esc(c.regulator_name)+' ('+esc(c.regulator)+')')+row('Operator / group',c.group?esc(c.group):'Independent or not stated')+row('Sector',c.sector==='public'?'Public (government)':'Private')+
      row('Licence evidence',ev.map(function(e){ return '<b>'+esc(D.ev[e.k]||e.k)+'.</b> '+esc(e.t)+' <a class="srcl" href="'+esc(e.u)+'" rel="noopener" target="_blank">Source</a>'; }).join('<br>'))+
      (c.legal.length?row('Registered name'+(c.legal.length>1?'s':''),esc(c.legal.join('; '))):'')+'</div>';
    h+='<h2>Facilities</h2><div class="kv">'+row('Emergency department',c.ed?'Stated'+q(c.ed):SG.NS)+(c.trauma?row('Trauma / burns',q(c.trauma)):'')+row('Beds',c.beds&&c.beds.n?esc(c.beds.n)+' beds'+q(c.beds):SG.NS)+row('JCI accreditation',c.jci?'Stated on website'+q(c.jci):SG.NS)+row('Robotic surgery',c.robot?'Listed'+q(c.robot):SG.NS)+'</div>';
    h+='<h2>Surgical specialties</h2>'+(c.spec.length?'<p class="small">Specialties named on the facility or operator website.</p><div class="tags">'+c.spec.map(function(k){ return '<a class="tag" href="'+esc(c.spec_src[k])+'" rel="noopener" target="_blank">'+esc(D.specMap[k])+'</a>'; }).join('')+'</div>':'<p>'+SG.NS+'</p>');
    h+='<h2>Insurers listed</h2>'+(c.ins.length?'<p class="small">Copied from <a href="'+esc(c.ins_u)+'" rel="noopener" target="_blank">this page</a> of the facility’s or operator’s website. Networks depend on your plan tier, so always confirm with your insurer.</p><div class="tags">'+c.ins.map(function(i){ return '<span class="tag">'+esc(i)+'</span>'; }).join('')+'</div>':'<p>'+SG.NS+' Ask your insurer whether this facility is in your network. See <a href="'+(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')+'insurance.html">insurance by emirate</a>.</p>');
    if(c.surgeons.length){ h+='<h2>Surgeons</h2><p class="small">Named on the facility website and matched to the DHA Sheryan register at this facility. Alphabetical by surname. Check the licence before booking.</p><div class="tscroll"><table class="stable"><thead><tr><th>Name</th><th>DHA licence title</th><th>DHA ID</th></tr></thead><tbody>'+
      c.surgeons.map(function(s){ return '<tr><td>'+esc(s.n)+'</td><td>'+esc(s.s)+'</td><td><code>'+esc(s.id)+'</code></td></tr>'; }).join('')+'</tbody></table></div>'; }
    h+='<h2>Sources</h2><ol class="sources">'+c.sources.map(function(s){ return '<li>'+(isVer(s.u)?'<a href="'+esc(s.u)+'" rel="noopener" target="_blank">'+esc(s.l)+'</a>':esc(s.l)+' — <span dir="ltr">'+esc(s.u)+'</span> (recheck pending)')+'</li>'; }).join('')+'</ol><p class="small">Checked '+esc(c.checked)+'. A listing is not a recommendation. <a href="'+(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')+'guide-check-a-licence.html">How to check a licence</a>.</p>';
    h+='<div class="notice"><b>Information only.</b> This page isn’t medical advice. Consult a licensed doctor. In an emergency call 998 (ambulance) or 999.</div>';
    root.innerHTML=h; SG.bindCompare(root);
    var pageUrl='https://surgeons.ae'+(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')+'facility/'+encodeURIComponent(c.id)+'.html';
    var typ=c.type==='hospital'?'Hospital':'MedicalClinic';
    var addr={}; addr['@type']='PostalAddress'; addr.addressRegion=c.emirate; addr.addressCountry='AE';
    if(c.city) addr.addressLocality=c.city; else if(c.area) addr.addressLocality=c.area;
    if(c.area&&c.city) addr.addressLocality=c.area;
    var ld={}; ld['@context']='https://schema.org'; ld['@type']=typ; ld.name=c.name; ld.url=pageUrl; ld.address=addr;
    if(c.website){ ld.sameAs=c.website; }
    var crumbs={}; crumbs['@context']='https://schema.org'; crumbs['@type']='BreadcrumbList';
    crumbs.itemListElement=[
      {'@type':'ListItem',position:1,name:'Home',item:'https://surgeons.ae/'},
      {'@type':'ListItem',position:2,name:c.emirate,item:'https://surgeons.ae/index.html?emirate='+encodeURIComponent(c.emirate)+'#directory'},
      {'@type':'ListItem',position:3,name:c.name,item:pageUrl}
    ];
    function addLd(obj){ if(document.querySelector('script[data-static-ld]')) return; var sc=document.createElement('script'); sc.type='application/ld+json'; sc.textContent=JSON.stringify(obj); document.head.appendChild(sc); }
    addLd(ld); addLd(crumbs);
  }).catch(function(){ root.innerHTML='<p>Could not load the data. Please refresh.</p>'; });
})();
