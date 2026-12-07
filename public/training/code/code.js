(function(){
'use strict';
var $=function(id){return document.getElementById(id);};
var KW=/^(def|return|for|in|if|elif|else|import|from|as|class|try|except|finally|with|while|break|continue|pass|lambda|and|or|not|is|None|True|False|raise|yield|global|del|assert|print|input|len|range|int|float|str|list|dict|set|open|type)$/;
function esc(t){return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function plain(x){return esc(x).replace(/[A-Za-z][A-Za-z0-9_.\-+\/#]*(?:\s+[A-Za-z][A-Za-z0-9_.\-+\/#]*)*/g,function(w){return '<bdi dir="ltr">'+w+'</bdi>';});}
function R(t){
  var out='',re=/(\*\*[^*]+\*\*|`[^`]+`)/g,last=0,m;t=String(t);
  while((m=re.exec(t))){out+=plain(t.slice(last,m.index));var g=m[0];
    out+=g.charAt(0)==='*'?'<strong>'+plain(g.slice(2,-2))+'</strong>':'<code class="ic">'+esc(g.slice(1,-1))+'</code>';last=m.index+g.length;}
  return out+plain(t.slice(last));
}
function hl(code){
  var re=/(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|[fFrRbB]?"(?:\\.|[^"\\\n])*"|[fFrRbB]?'(?:\\.|[^'\\\n])*')|\b(\d+(?:\.\d+)?)\b|([A-Za-z_ء-ي][A-Za-z0-9_ء-ي]*)(\s*\()?/g;
  var out='',last=0,m,ar=/[ء-ي]/;
  function id(x){return ar.test(x)?'<bdi dir="rtl">'+esc(x)+'</bdi>':esc(x);}
  while((m=re.exec(code))){
    out+=esc(code.slice(last,m.index));
    if(m[1]){out+='<bdi dir="auto" class="t-c">'+esc(m[1])+'</bdi>';}
    else if(m[2]){out+='<bdi dir="auto" class="t-s">'+esc(m[2])+'</bdi>';}
    else if(m[3]){out+='<span class="t-n">'+m[3]+'</span>';}
    else if(m[4]){
      if(KW.test(m[4])){out+='<span class="t-k">'+esc(m[4])+'</span>'+esc(m[5]||'');}
      else if(m[5]){out+='<span class="t-f">'+id(m[4])+'</span>'+esc(m[5]);}
      else{out+=id(m[4]);}
    }
    last=m.index+m[0].length;
  }
  return out+esc(code.slice(last));
}
function codeBlock(src,label){
  return '<div class="cell"><button class="cp" type="button" aria-label="نسخ الشيفرة" title="نسخ"><svg aria-hidden="true"><use href="#i-copy"/></svg></button><pre class="pre pre--code"><span class="lbl">'+esc(label||'الشيفرة')+'</span><code>'+hl(src)+'</code></pre></div>';
}
/* ماركداون مبسّط: عناوين وفقرات وقوائم واقتباس وكتل وتفاصيل */
function md(text){
  var lines=text.split('\n'),i=0,h='',para=[];
  function flush(){if(para.length){h+='<p>'+R(para.join(' '))+'</p>';para=[];}}
  while(i<lines.length){
    var l=lines[i];
    if(/^```/.test(l)){flush();var lang=l.slice(3).trim(),buf=[];i++;while(i<lines.length&&!/^```/.test(lines[i])){buf.push(lines[i]);i++;}i++;
      var body=buf.join('\n');
      h+=(lang==='text'||lang==='')?'<pre class="pre pre--out"><span class="lbl">الناتج المتوقع</span>'+esc(body)+'</pre>':codeBlock(body,lang);continue;}
    if(/^<details/.test(l)){flush();var sum='الحل',inner=[];i++;while(i<lines.length&&!/^<\/details>/.test(lines[i])){var m2=lines[i].match(/<summary>(.*?)<\/summary>/);if(m2){sum=m2[1];}else{inner.push(lines[i]);}i++;}i++;
      h+='<details><summary>'+esc(sum)+'</summary>'+md(inner.join('\n'))+'</details>';continue;}
    var hm=l.match(/^(#{1,4})\s+(.*)$/);
    if(hm){flush();var n=hm[1].length;h+='<h'+n+'>'+R(n===3?hm[2].replace(/^\d+\.\s*/,''):hm[2])+'</h'+n+'>';i++;continue;}
    if(/^>/.test(l)){flush();var q=[];while(i<lines.length&&/^>/.test(lines[i])){q.push(lines[i].replace(/^>\s?/,''));i++;}h+='<blockquote>'+R(q.join(' '))+'</blockquote>';continue;}
    if(/^\s*[-*] /.test(l)){flush();var it=[];while(i<lines.length&&/^\s*[-*] /.test(lines[i])){it.push('<li>'+R(lines[i].replace(/^\s*[-*] /,''))+'</li>');i++;}h+='<ul>'+it.join('')+'</ul>';continue;}
    if(/^\d+\. /.test(l)){flush();var o=[];while(i<lines.length&&/^\d+\. /.test(lines[i])){o.push('<li>'+R(lines[i].replace(/^\d+\. /,''))+'</li>');i++;}h+='<ol>'+o.join('')+'</ol>';continue;}
    if(!l.trim()){flush();i++;continue;}
    para.push(l.trim());i++;
  }
  flush();return h;
}
function toast(t){var e=$('toast');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(function(){e.hidden=true;},3200);}
function copy(txt){
  if(navigator.clipboard&&navigator.clipboard.writeText){return navigator.clipboard.writeText(txt);}
  return new Promise(function(res,rej){var t=document.createElement('textarea');t.value=txt;document.body.appendChild(t);t.select();try{document.execCommand('copy')?res():rej();}catch(e){rej(e);}t.remove();});
}
function init(){
  var m=(location.hash||'').match(/^#(\d{1,2})$/),day=m?('0'+m[1]).slice(-2):'02';
  var isPy=day==='01',file=isPy?'../notebooks/hello.py':'../notebooks/day-'+day+'.ipynb';
  $('home').setAttribute('href','../#day-'+day);
  $('dl').setAttribute('href',file);
  $('dl').setAttribute('download',isPy?'hello.py':'day-'+day+'.ipynb');
  fetch(file).then(function(r){if(!r.ok)throw 0;return isPy?r.text():r.json();}).then(function(d){
    var h='';
    if(isPy){
      $('ttl').textContent='اليوم 1 · ملف hello.py';
      h='<div class="md"><h1>اليوم الأول: ملف hello.py</h1><p>أول برنامج تشغّله بعد التثبيت. احفظه باسم <code class="ic">hello.py</code> ثم شغّله من الطرفية بالأمر <code class="ic">python3 hello.py</code> على macOS أو <code class="ic">python hello.py</code> على Windows.</p></div>'+codeBlock(d,'hello.py');
    }else{
      var title='',open_=false,n=0;
      d.cells.forEach(function(c,ci){
        var src=Array.isArray(c.source)?c.source.join(''):c.source;
        if(c.cell_type==='markdown'){
          var mm=src.match(/^#\s+(.+)$/m);
          if(ci===0&&mm){title=mm[1];h+='<div class="md hero">'+md(src)+'</div>';return;}
          src=src.replace(/^\*\*(الناتج المتوقع|الناتج)[^*]*\*\*:?\s*$/mg,'');
          if(/^###\s/m.test(src)){if(open_){h+='</section>';}n++;open_=true;h+='<section class="step" data-n="'+n+'">';}
          h+='<div class="md">'+md(src)+'</div>';
        }else{h+=codeBlock(src,'الشيفرة');}
      });
      if(open_){h+='</section>';}
      $('ttl').innerHTML=plain(title||'التطبيق العملي');document.title=(title||'التطبيق العملي')+' · التطبيق العملي';
    }
    $('main').innerHTML=h;
    $('main').addEventListener('click',function(e){var b=e.target.closest('.cp');if(!b)return;var code=b.parentNode.querySelector('pre code');copy(code.textContent).then(function(){toast('تم نسخ الشيفرة.');}).catch(function(){toast('تعذّر النسخ. حدّد الشيفرة وانسخها يدويًا.');});});
    if(/[?&]print=1/.test(location.search)){setTimeout(function(){window.print();},600);}
  }).catch(function(){
    $('main').innerHTML='<p class="state">تعذّر تحميل الأكواد الآن. أعد تحميل الصفحة بعد لحظات، أو ارجع إلى صفحة اليوم.</p>';
  });
  $('pr').addEventListener('click',function(){document.querySelectorAll('details').forEach(function(x){x.open=true;});window.print();});
  window.addEventListener('hashchange',function(){location.reload();});
}
init();
})();
