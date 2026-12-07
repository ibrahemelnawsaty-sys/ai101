(function(){
'use strict';
var $=function(id){return document.getElementById(id);};
var stage=$('stage'),viewport=$('viewport'),slides=[],cur=0,data=null,els=[];
var KW=/^(def|return|for|in|if|elif|else|import|from|as|class|try|except|finally|with|while|break|continue|pass|lambda|and|or|not|is|None|True|False|raise|yield|global|del|assert|print|input|len|range|int|float|str|list|dict|set|open|type)$/;

function esc(t){return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
/* نص عادي: **غامق** و `شيفرة` وكلمات لاتينية معزولة اتجاهيًا */
function R(t){
  t=String(t==null?'':t);
  var out='',re=/(\*\*[^*]+\*\*|`[^`]+`)/g,last=0,m;
  function plain(x){
    x=esc(x);
    return x.replace(/[A-Za-z][A-Za-z0-9_.\-+\/#]*(?:\s+[A-Za-z][A-Za-z0-9_.\-+\/#]*)*/g,function(w){return '<bdi dir="ltr">'+w+'</bdi>';});
  }
  while((m=re.exec(t))){
    out+=plain(t.slice(last,m.index));
    var g=m[0];
    if(g.charAt(0)==='*'){out+='<strong>'+plain(g.slice(2,-2))+'</strong>';}
    else{out+='<code class="ic">'+esc(g.slice(1,-1))+'</code>';}
    last=m.index+g.length;
  }
  return out+plain(t.slice(last));
}
/* تلوين بايثون مبسّط */
function hl(code){
  var re=/(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|[fFrRbB]?"(?:\\.|[^"\\\n])*"|[fFrRbB]?'(?:\\.|[^'\\\n])*')|\b(\d+(?:\.\d+)?)\b|([A-Za-z_ء-ي][A-Za-z0-9_ء-ي]*)(\s*\()?/g;
  var out='',last=0,m;
  while((m=re.exec(code))){
    out+=esc(code.slice(last,m.index));
    if(m[1]){out+='<bdi dir="auto" class="t-c">'+esc(m[1])+'</bdi>';}
    else if(m[2]){out+='<bdi dir="auto" class="t-s">'+esc(m[2])+'</bdi>';}
    else if(m[3]){out+='<span class="t-n">'+m[3]+'</span>';}
    else if(m[4]){
      if(KW.test(m[4])&&!m[5]){out+='<span class="t-k">'+esc(m[4])+'</span>';}
      else if(KW.test(m[4])){out+='<span class="t-k">'+esc(m[4])+'</span>'+esc(m[5]);}
      else if(m[5]){out+='<span class="t-f">'+(/[\u0621-\u064A]/.test(m[4])?'<bdi dir="rtl">'+esc(m[4])+'</bdi>':esc(m[4]))+'</span>'+esc(m[5]);}
      else if(/[\u0621-\u064A]/.test(m[4])){out+='<bdi dir="rtl">'+esc(m[4])+'</bdi>';}
      else{out+=esc(m[4]);}
    }
    last=m.index+m[0].length;
  }
  return out+esc(code.slice(last));
}
function el(tag,cls,html){var e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}
function blocksHtml(blocks){
  var h='';
  (blocks||[]).forEach(function(b){
    if(b.k==='p'){h+='<p class="txt">'+R(b.t)+'</p>';}
    else if(b.k==='ul'||b.k==='ol'){h+='<'+b.k+' class="lst">'+b.items.map(function(i){return '<li>'+R(i)+'</li>';}).join('')+'</'+b.k+'>';}
    else if(b.k==='table'){h+='<ul class="lst">'+b.rows.slice(b.rows.length>1?1:0).map(function(r){return '<li>'+r.map(R).join(' · ')+'</li>';}).join('')+'</ul>';}
  });
  return h;
}
function head(s,label,cls){
  return '<div class="sl__top"><span class="kick '+(cls||'')+'">'+R(label)+'</span><span class="sl__no" dir="ltr"></span></div>';
}
function build(s,i,total){
  var d=el('section','sl sl--'+s.t);d.setAttribute('aria-label','شريحة '+(i+1));
  var h='';
  if(s.t==='cover'){
    var m='';for(var k in s.meta){m+='<span><b>'+esc(k)+'</b>'+R(s.meta[k])+'</span>';}
    h='<div class="cv"><img class="cv__logo" src="'+(window.__LOGO||'/brand/svg/athar-wordmark-white.svg')+'" alt="مركز أثر">'+
      '<div class="cv__chip">'+R(s.week||'البرنامج التأسيسي في الذكاء الاصطناعي')+'</div>'+
      '<div class="cv__day">اليوم <span dir="ltr">'+esc(parseInt(s.day,10))+'</span></div>'+
      '<h1 class="cv__t">'+R(s.title)+'</h1><p class="cv__p">'+R(s.intro)+'</p><div class="cv__m">'+m+'</div></div>';
  }else if(s.t==='objectives'){
    h=head(s,'أهداف اليوم')+'<h2 class="sl__h">ماذا سنتقن اليوم؟</h2><div class="sl__b"><div class="goals">'+
      s.items.map(function(x,j){return '<div class="goal"><i>'+(j+1)+'</i><span>'+R(x)+'</span></div>';}).join('')+'</div></div><div class="sl__foot"></div>';
  }else if(s.t==='concept'){
    h=head(s,s.kicker)+'<h2 class="sl__h">'+R(s.title)+'</h2><div class="sl__b"><ul class="pts">'+
      s.pts.map(function(p){return '<li>'+R(p)+'</li>';}).join('')+'</ul>'+
      (s.code?'<pre class="pre pre--code"><span class="pre__lbl">شيفرة</span>'+hl(s.code)+'</pre>':'')+
      (s.example?'<div class="ex"><span class="ex__tag">مثال</span><div class="ex__t">'+R(String(s.example).replace(/^\*\*مثال:?\*\*:?\s*/,''))+'</div></div>':'')+'</div><div class="sl__foot"></div>';
  }else if(s.t==='step'){
    var two=s.code&&s.out;
    h=head(s,s.kicker,'kick--t')+'<h2 class="sl__h">'+R(s.title)+'</h2><div class="sl__b">'+blocksHtml(s.blocks)+
      ((s.code||s.out)?'<div class="cols'+(two?' cols--2':'')+'">'+
        (s.code?'<pre class="pre pre--code"><span class="pre__lbl">'+esc((s.codeLabel&&s.codeLabel!=='python')?s.codeLabel:'الشيفرة')+'</span>'+hl(s.code)+'</pre>':'')+
        (s.out?'<pre class="pre pre--out"><span class="pre__lbl">الناتج المتوقع</span>'+esc(s.out)+'</pre>':'')+'</div>':'')+
      (s.note?'<div class="note"><span class="note__tag">لاحظ</span><div class="note__t">'+R(String(s.note).replace(/^\*\*[^*]+\*\*:?\s*/,''))+'</div></div>':'')+'</div><div class="sl__foot"></div>';
  }else if(s.t==='exercise'){
    h=head(s,s.tag||'تمرين')+'<h2 class="sl__h">'+R(s.title)+'</h2><div class="sl__b"><div class="exq">'+R(s.q)+'</div>'+
      (s.sol?'<button type="button" class="btn" data-sol>اعرض الحل</button><div class="exa" hidden>'+R(s.sol)+'</div>':'')+'</div><div class="sl__foot"></div>';
  }else if(s.t==='homework'){
    h=head(s,'للبيت','kick--t')+'<h2 class="sl__h">'+R(s.title)+'</h2><div class="sl__b"><div class="exq">'+R(s.text)+'</div></div><div class="sl__foot"></div>';
  }else if(s.t==='recap'){
    d.className+=' sl--end';
    h=head(s,'الخلاصة')+'<h2 class="sl__h">'+R(s.title)+'</h2><div class="sl__b">'+(s.paras||[]).map(function(p){return '<p class="txt">'+R(p)+'</p>';}).join('')+'</div><div class="sl__foot"></div>';
  }
  d.innerHTML=h;
  var no=d.querySelector('.sl__no');if(no){no.textContent=(i+1)+' / '+total;}
  var b=d.querySelector('[data-sol]');
  if(b){b.addEventListener('click',function(){reveal(d);});}
  return d;
}
function reveal(d){
  var a=d.querySelector('.exa'),b=d.querySelector('[data-sol]');if(!a)return;
  var open=a.hidden;a.hidden=!open;if(b)b.textContent=open?'أخفِ الحل':'اعرض الحل';fit(d);
}
/* ملاءمة المحتوى داخل الشريحة بتصغير الخط تدريجيًا */
function over(d,b){
  if(b.scrollHeight>b.clientHeight+2)return true;
  var ps=d.querySelectorAll('.pre');
  for(var i=0;i<ps.length;i++){if(ps[i].scrollHeight>ps[i].clientHeight+2||ps[i].scrollWidth>ps[i].clientWidth+2)return true;}
  return false;
}
function fit(d){
  var b=d.querySelector('.sl__b,.cv');if(!b)return;
  var t=d.className,kmax=/sl--(concept|exercise|homework)/.test(t)?1.32:(/sl--(recap|objectives)/.test(t)?1.12:1);
  var k=kmax;d.style.setProperty('--k',k);
  var guard=0;
  while(over(d,b)&&k>0.68&&guard++<40){k=Math.round((k-0.03)*100)/100;d.style.setProperty('--k',k);}
  b.classList.toggle('scroll',over(d,b));
}
function scale(){
  var ctl=document.body.classList.contains('fs')?0:56;
  var s=Math.min(window.innerWidth/1280,(window.innerHeight-ctl-(ctl?4:0))/720);
  s=Math.max(.2,s);
  stage.style.transform='scale('+s+')';
  stage.style.marginBlock=((720*s-720)/2)+'px';
  stage.style.marginInline=((1280*s-1280)/2)+'px';
}
function go(n,keep){
  n=Math.max(0,Math.min(els.length-1,n));
  if(els[cur])els[cur].classList.remove('on');
  cur=n;var d=els[cur];d.classList.add('on');fit(d);
  $('count').textContent=(cur+1)+' / '+els.length;
  $('prog').style.inlineSize=((cur+1)/els.length*100)+'%';
  $('c-prev').disabled=cur===0;$('c-next').disabled=cur===els.length-1;
  if(!keep){try{history.replaceState(null,'',location.pathname+location.search+'#'+(parseInt(data.day,10))+'/'+(cur+1));}catch(e){}}
  var h=d.querySelector('.sl__h,.cv__t');document.title=(h?h.textContent+' · ':'')+'اليوم '+parseInt(data.day,10);
}
function say(t){var m=$('msg');m.textContent=t;m.hidden=false;clearTimeout(say.t);say.t=setTimeout(function(){m.hidden=true;},4200);}
function fullscreen(on){
  var de=document.documentElement;
  if(on===undefined)on=!document.body.classList.contains('fs');
  if(on){document.body.classList.add('fs');if(de.requestFullscreen){de.requestFullscreen().catch(function(){});}}
  else{document.body.classList.remove('fs');if(document.fullscreenElement&&document.exitFullscreen){document.exitFullscreen().catch(function(){});}}
  scale();setTimeout(scale,60);
}
function overview(on){
  var o=$('overview');if(on===undefined)on=o.hidden;
  if(on){
    var g=$('ovgrid');g.innerHTML='';
    data.slides.forEach(function(s,i){
      var t=s.title||s.kicker||(s.t==='objectives'?'أهداف اليوم':'');if(s.t==='exercise'){t=(s.tag||'تمرين')+': '+t;}if(s.t==='cover'){t=s.title;}
      var b=el('button','ov'+(i===cur?' on':''),'<small>'+(i+1)+'</small><span>'+R(t)+'</span>');
      b.type='button';b.addEventListener('click',function(){overview(false);go(i);});g.appendChild(b);
    });
    o.hidden=false;var onb=g.querySelector('.on');if(onb)onb.scrollIntoView({block:'center'});
  }else{o.hidden=true;}
}
function printAll(){
  els.forEach(function(d){var wasOn=d.classList.contains('on');d.classList.add('on');fit(d);if(!wasOn)d.classList.remove('on');});
  document.querySelectorAll('.exa').forEach(function(a){a.hidden=false;});
  window.print();
}
function key(e){
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  var k=e.key;
  if(!$('overview').hidden){if(k==='Escape'||k==='g'||k==='G'){overview(false);e.preventDefault();}return;}
  if(k==='ArrowLeft'||k==='PageDown'||k===' '||k==='Enter'&&!/BUTTON|A/.test(document.activeElement.tagName)){go(cur+1);e.preventDefault();}
  else if(k==='ArrowRight'||k==='PageUp'||k==='Backspace'){go(cur-1);e.preventDefault();}
  else if(k==='Home'){go(0);e.preventDefault();}
  else if(k==='End'){go(els.length-1);e.preventDefault();}
  else if(k==='f'||k==='F'){fullscreen();}
  else if(k==='g'||k==='G'){overview(true);}
  else if(k==='s'||k==='S'){reveal(els[cur]);}
  else if(k==='Escape'&&document.body.classList.contains('fs')){fullscreen(false);}
}
function init(){
  var m=(location.hash||'').match(/^#(\d{1,2})(?:\/(\d+))?$/);
  var day=window.__DECK?window.__DECK.day:(m?('0'+m[1]).slice(-2):'01');
  var start=m&&m[2]?parseInt(m[2],10)-1:0;
  function boot(d){
    data=d;
    d.slides.forEach(function(s,i){var e=build(s,i,d.slides.length);stage.appendChild(e);els.push(e);});
    scale();go(start,true);
    if(/[?&]print=1/.test(location.search)){setTimeout(printAll,900);}
  }
  if(window.__DECK){$('c-home').hidden=true;boot(window.__DECK);}
  else{
    $('c-home').setAttribute('href','../#day-'+day);
    fetch('data/day-'+day+'.json').then(function(r){if(!r.ok)throw 0;return r.json();}).then(boot).catch(function(){
      stage.innerHTML='<div class="err">تعذّر تحميل شرائح هذا اليوم.<br>تأكد من اتصالك بالإنترنت ثم أعد فتح الصفحة، أو ارجع إلى صفحة الأيام واختر اليوم من جديد.</div>';
      scale();
    });
  }
  $('c-next').addEventListener('click',function(){go(cur+1);});
  $('c-prev').addEventListener('click',function(){go(cur-1);});
  $('c-grid').addEventListener('click',function(){overview();});
  $('c-full').addEventListener('click',function(){fullscreen();});
  $('c-print').addEventListener('click',function(){say('اختر «حفظ بصيغة PDF» من نافذة الطباعة لتحصل على ملف الشرائح.');setTimeout(printAll,400);});
  document.addEventListener('keydown',key);
  window.addEventListener('resize',function(){scale();if(els[cur])fit(els[cur]);});
  document.addEventListener('fullscreenchange',function(){if(!document.fullscreenElement&&document.body.classList.contains('fs')){document.body.classList.remove('fs');scale();}});
  window.addEventListener('hashchange',function(){var mm=(location.hash||'').match(/^#(\d{1,2})(?:\/(\d+))?$/);if(!mm||!data)return;if(('0'+mm[1]).slice(-2)!==data.day){location.reload();return;}if(mm[2]){go(parseInt(mm[2],10)-1,true);}});
  var ts=null;
  viewport.addEventListener('touchstart',function(e){ts=e.touches[0].clientX;},{passive:true});
  viewport.addEventListener('touchend',function(e){if(ts==null)return;var dx=e.changedTouches[0].clientX-ts;ts=null;if(Math.abs(dx)>60){go(cur+(dx<0?1:-1));}},{passive:true});
  var idle;document.addEventListener('mousemove',function(){document.body.classList.add('show');clearTimeout(idle);idle=setTimeout(function(){document.body.classList.remove('show');},2200);});
}
init();
})();
