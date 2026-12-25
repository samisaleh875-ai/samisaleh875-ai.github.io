/* ندى — المعلّم الذكي (النسخة المحلية، غير منشورة)
   وظيفته: يشرح سبب الخطأ، مش بس يعرض الإجابة.
   قاعدة إلزامية: كل بطاقة شرح لازم تكون مربوطة بدرس + مصدر من الكتاب المدرسي الرسمي.
   لو الدرس مالوش مصدر بترقيم صفحات، البطاقة بتقول كده صريح وما بتخترعش. */
(function (g) {
  "use strict";

  /* ---------- قراءة blocks الدرس (النص مش JSON صارم، بنستخرج بعناية) ---------- */
  var RE_BLOCK = /\[\s*'([hp])'\s*,\s*'((?:[^'\\]|\\.)*)'\s*\]/g;

  function blocks(lesson) {
    var b = lesson && lesson.body;
    if (Array.isArray(b)) {
      return b.map(function (x) {
        return Array.isArray(x) ? { t: x[0], s: String(x[1] == null ? "" : x[1]) } : { t: "p", s: String(x) };
      });
    }
    var out = [], m, src = String(b || "");
    RE_BLOCK.lastIndex = 0;
    while ((m = RE_BLOCK.exec(src))) {
      out.push({ t: m[1], s: m[2].replace(/\\'/g, "'").replace(/\\\\/g, "\\") });
    }
    return out;
  }

  function clean(t) {
    return String(t == null ? "" : t)
      .replace(/^(صحيح|خطأ|صَحِيحٌ|خَطَأٌ)\s*[:：]\s*/, "")
      .replace(/[\u064B-\u0652\u0670]/g, function (c) { return c; })
      .trim();
  }

  /* ملخص الدرس: آخر نقاط تحت عنوان «الخلاصة» (أو آخر ٣ نقاط لو مفيش عنوان) */
  function summary(lesson) {
    var bs = blocks(lesson), i, start = -1, pts = [];
    for (i = 0; i < bs.length; i++) {
      if (bs[i].t === "h" && /خلاصة|الخلاصة|ملخص/.test(bs[i].s)) { start = i; break; }
    }
    if (start >= 0) {
      for (i = start + 1; i < bs.length && bs[i].t === "p"; i++) pts.push(bs[i].s);
    }
    if (!pts.length) {
      for (i = bs.length - 1; i >= 0 && pts.length < 3; i--) if (bs[i].t === "p") pts.unshift(bs[i].s);
    }
    return pts;
  }

  function hasPage(src) { return /[صص]\s*[0-9\u0660-\u0669]/.test(String(src || "")); }

  /* ---------- التشخيص ---------- */
  function diagnose(lesson, q, chosen) {
    if (!lesson || !q) return null;
    var right = q.a, ok = (chosen === right);
    var d = {
      ok: ok,
      lesson: lesson.title || "",
      lessonId: lesson.id || "",
      src: lesson.src || "",
      srcOk: hasPage(lesson.src),
      objective: lesson.obj || null,
      objKind: lesson.objKind || null,
      question: q.t || "",
      rightText: q.o[right] ? q.o[right][0] : "",
      rightWhy: q.o[right] ? clean(q.o[right][1]) : "",
      chosenText: (chosen != null && q.o[chosen]) ? q.o[chosen][0] : "",
      chosenWhy: (chosen != null && q.o[chosen]) ? clean(q.o[chosen][1]) : "",
      rules: summary(lesson),
      lessonObj: lesson
    };
    d.headline = ok
      ? "إجابتك صح — وده السبب اللي يثبّتها:"
      : "خلّينا نفكّها خطوة خطوة:";
    return d;
  }


  /* ---------- الخطوة الجاية من أخطاء الطالب نفسه ---------- */
  function arN(n){return String(n).replace(/[0-9]/g,function(d){return "٠١٢٣٤٥٦٧٨٩"[+d]})}
  function strip(t){return String(t==null?"":t).replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,"");}
  function progress(){try{return (g.S&&g.S.q)||{}}catch(e){return {}}}
  function nextStep(lesson){
    if(!lesson) return null;
    var q=progress(), n=(lesson.qs||[]).length, wrong=[], ok=0;
    for(var i=0;i<n;i++){var rec=q[lesson.id+"#"+i]||{};if(rec.ok===true)ok++;else if(rec.tries||rec.seen)wrong.push(i+1)}
    if(wrong.length){
      return {kind:"review",n:wrong.length,total:n,
        text:"أَخْطَأْتَ فِي "+wrong.length+" مِنْ "+n+" سُؤَالٍ فِي هَذَا الدَّرْسِ. خُذْهَا وَاحِدَةً وَاحِدَةً: "+
             (wrong.length>3?wrong.slice(0,3).join("، ")+"…":wrong.join("، "))+"، ثُمَّ أَعِدْ الِاخْتِبَارَ."};
    }
    if(ok>0&&ok===n) return {kind:"done",n:ok,total:n,text:"أَتْمَمْتَ كُلَّ أَسْئِلَةِ الدَّرْسِ. الْمُقْتَرَحُ: الدَّرْسُ التَّالِى، ثُمَّ مُرَاجَعَةٌ بَعْدَ يَوْمٍ."};
    return {kind:"start",n:0,total:n,text:"لَمْ تُجِبْ عَنْ أَسْئِلَةِ الدَّرْسِ بَعْدُ. الْمُقْتَرَحُ: اقْرَأِ الشَّرْحَ ثُمَّ ابْدَأِ الِاخْتِبَارَ ("+n+" أَسْئِلَة)."};
  }

  /* ---------- سؤال مفتوح: بحث في نص الدرس نفسه (بلا إنترنت) ---------- */
  var STOP={ "من":"","في":"","على":"","عن":"","ما":"","ماذا":"","لماذا":"","كيف":"","متى":"","اين":"","أين":"","هل":"","هو":"","هي":"","التي":"","الذي":"","و":"","او":"","أو":"","ثم":"","بعد":"","قبل":"","مع":"","هذا":"","هذه":"","ذلك":"","ان":"","أن":"","إن":"","كان":"","كانت":"","يكون":"","لا":"","لم":"","قد":"","كل":"","اي":"","أي":"","شرح":"","اشرح":"","وضح":"","وضّح":"","لي":"","ليه":"","ازاي":"","إزاي":"","ايه":"","إيه":"" };
  function toks(s){
    var t=strip(s).replace(/[^\u0621-\u064A0-9\u0660-\u0669A-Za-z\s]/g," ").split(/\s+/), out=[];
    for(var i=0;i<t.length;i++){var w=t[i];if(w.length<2)continue;if(STOP[w])continue;out.push(w)}
    return out;
  }
  function ask(question, lesson, limit){
    limit=limit||3;
    var words=toks(question);
    if(!words.length) return {found:false,words:[],hits:[]};
    var pool=[];
    (blocks(lesson)||[]).forEach(function(b){pool.push({src:"body",text:b.s})});
    (lesson&&lesson.qs||[]).forEach(function(q,i){
      pool.push({src:"q",text:q.t,idx:i});
      (q.o||[]).forEach(function(o){pool.push({src:"o",text:o[0]+" — "+o[1],idx:i})});
    });
    try{(g.D&&g.D.glossary||[]).forEach(function(t){
      var nm=t.t||t.term||"",df=t.d||t.def||t.definition||"";
      if(nm) pool.push({src:"glossary",text:nm+" — "+df});
    })}catch(e){}
    var hits=[];
    pool.forEach(function(p){
      var txt=strip(p.text).toLowerCase(), sc=0, hitWords=[];
      words.forEach(function(w){ if(txt.indexOf(String(w).toLowerCase())>=0){sc++; hitWords.push(w);} });
      if(sc>0) hits.push({score:sc, words:hitWords, src:p.src, idx:p.idx, text:p.text});
    });
    hits.sort(function(a,b){ return b.score-a.score || (b.words.length-a.words.length); });
    var top=hits.slice(0,limit);
    return {found:top.length>0, words:words, hits:top, total:hits.length};
  }
  function askHTML(question, lesson){
    var r=ask(question,lesson,3);
    if(!r.found) return '<div class="tutor-row warn">لَمْ أَجِدْ فِي هَذَا الدَّرْسِ كَلِمَةً مِنْ سُؤَالِكَ ('+esc(r.words.join("، "))+'). جَرِّبْ كَلِمَةً أُخْرَى مِنَ الدَّرْسِ، أَوِ اسْأَلْ مُدَرِّسَكَ.</div>';
    var h='<div class="tutor-row"><b>مِمَّا فِي هَذَا الدَّرْس:</b><ul>';
    r.hits.forEach(function(x){
      var t=String(x.text||""); if(t.length>260){var cut=t.slice(0,260);var m2=cut.match(/^[\s\S]*[.؟!]/);t=(m2?m2[0]:cut).replace(/[\s،؛:]+$/,"")+"…"}
      h+="<li>"+bi(esc(t))+'<span class="own src">'+(x.src==="q"?"سؤال "+arN(x.idx+1):(x.src==="o"?"تفسير سؤال "+arN(x.idx+1):(x.src==="glossary"?"قاموس ندى":"من الشرح")))+"</span></li>";
    });
    return h+"</ul></div>";
  }

  function bi(s){return String(s==null?"":s).replace(/([A-Za-z][A-Za-z0-9\u2070-\u209F.\-\/+]*)/g,'<bdi dir="ltr">$1</bdi>');}
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  /* ---------- بطاقة الشرح ---------- */
  function cardHTML(d) {
    if (!d) return "";
    var h = [];
    h.push('<div class="tutor' + (d.ok ? " ok" : "") + '">');
    h.push('<div class="tutor-h">معلّم ندى</div>');
    h.push('<p class="tutor-lead">' + esc(d.headline) + "</p>");

    if (!d.ok) {
      h.push('<div class="tutor-row"><b>مَا اخْتَرْتَهُ:</b> ' + esc(d.chosenText) + "</div>");
      h.push('<div class="tutor-row why-no"><b>لِمَاذَا هُوَ خَاطِئ:</b> ' + esc(d.chosenWhy || "هَذَا الِاخْتِيَارُ يَخُصُّ حَالَةً أُخْرَى غَيْرَ الَّتِي يَسْأَلُ عَنْهَا السُّؤَال.") + "</div>");
    }
    h.push('<div class="tutor-row why-ok"><b>الإِجَابَةُ الصَّحِيحَة:</b> ' + esc(d.rightText) + " — " + esc(d.rightWhy) + "</div>");

    if (d.objective) {
      var _ot = d.objKind === "unit" ? ' <span class="own">ناتج الباب الرسمي</span>' : (d.objKind === "derived" ? ' <span class="own">غير رسمي — مستنتج من محتوى الفصل</span>' : '');
      h.push('<div class="tutor-row"><b>ناتج التعلّم:</b> ' + esc(d.objective) + _ot + "</div>");
    } else {
      h.push('<div class="tutor-row warn"><b>نَاتِجُ التَّعَلُّم:</b> لَمْ يُكْتَبْ بَعْدُ لِهَذَا الدَّرْسِ (يُكْتَبُ مِنَ الكِتَاب).</div>');
    }

    if (d.rules && d.rules.length) {
      h.push('<div class="tutor-row"><b>القاعدة اللي تحفظها:</b><ul>' +
        d.rules.slice(0, 4).map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul></div>");
    }

    try{var ns=nextStep(d.lessonObj||null);}catch(e){var ns=null}
    if(ns) h.push('<div class="tutor-row step"><b>الخُطْوَةُ التَّالِيَة:</b> '+esc(ns.text)+"</div>");
    h.push('<div class="tutor-src">' + (d.srcOk
      ? "المصدر: " + esc(d.src) + " · الدرس: " + esc(d.lesson)
      : "الدرس «" + esc(d.lesson) + "» مالوش إحالة صفحة من الكتاب — محتاج تصحيح قبل النشر.") + "</div>");
    h.push("</div>");
    return h.join("");
  }

  /* ---------- ربط بالواجهة ---------- */
  var CSS = ''
    + '.tutorwrap{margin:14px 0 4px}'
    + '.tutorbtn{margin-top:10px}'
    + '.tutor{border:1px solid #e4ddcf;background:#fffdf7;border-radius:14px;padding:14px 16px;font-size:19px;line-height:1.9}'
    + '.tutor.ok{border-color:#bfe3cd;background:#f6fbf7}'
    + '.tutor-h{font-weight:700;color:#4c2c92;margin-bottom:6px;font-size:20px}'
    + '.tutor-lead{margin:0 0 10px;color:#3b3352}'
    + '.tutor-row{margin:0 0 8px}'
    + '.tutor-row ul{margin:4px 0 0;padding-inline-start:20px}'
    + '.why-no b{color:#a12b2b}.why-ok b{color:#1f7a4d}'
    + '.tutor-row.warn{color:#8a5a00}'
    + '.tutor-row.step{background:#f3efff;border-radius:10px;padding:8px 10px}'
    + '.askbox .own.src{display:block;margin-top:2px;font-size:14px;color:#8a829e;font-weight:400}'
    + '.tutor-ans{font-size:20px;line-height:1.95;margin:2px 0 10px;color:#241a3d}'
    + '.tutor-src{margin-top:10px;padding-top:8px;border-top:1px dashed #e4ddcf;font-size:16px;color:#5b5270}';
  function ensureCSS() {
    if (document.getElementById("tutorcss")) return;
    var st = document.createElement("style");
    st.id = "tutorcss"; st.textContent = CSS;
    document.head.appendChild(st);
  }

  function open(lesson, q, chosen) {
    ensureCSS();
    var d = diagnose(lesson, q, chosen);
    var host = document.getElementById("tutorhost");
    if (!host) {
      host = document.createElement("div");
      host.id = "tutorhost";
      host.className = "tutorwrap";
      var sc = document.getElementById("screen") || document.body;
      sc.appendChild(host);
    }
    host.innerHTML = cardHTML(d);
    host.scrollIntoView({ behavior: "smooth", block: "nearest" });
    return d;
  }


  /* ---------- محرّك الإجابة: رد مباشر مبني على فهرس معكوس ---------- */
  function norm(t){
    return strip(String(t==null?"":t))
      .replace(/[\u0623\u0625\u0622]/g,"\u0627")
      .replace(/\u0649/g,"\u064A")
      .replace(/\u0629/g,"\u0647")
      .replace(/\u0640/g,"");
  }
  var PREF=["وال","بال","كال","ال","لل","و","ف","ب","ل","ي","ت","ن","م"];
  var SUFF=["ها","هم","هن","كم","نا","ون","ين","ات","ان","ه","ي"];
  var ST3={"ايه":"","إيه":"","ليه":"","ازاي":"","إزاي":"","امتي":"","إمتى":"","امتى":"","يعني":"","كده":"","كدا":"","مش":"","عايز":"","عارف":"","حاجه":"","حاجة":"","قولي":"","اشرحلي":"","وضحلي":"","بين":"","ايه؟":""};
  function stem(w){
    var i;
    for(i=0;i<PREF.length;i++){var p=PREF[i];if(w.length>p.length+2&&w.indexOf(p)===0){w=w.slice(p.length);break}}
    for(i=0;i<SUFF.length;i++){var q=SUFF[i];if(w.length>q.length+2&&w.slice(-q.length)===q){w=w.slice(0,-q.length);break}}
    return w;
  }
  function ntoks(s){
    var t=norm(s).replace(/[^\u0621-\u064A0-9\u0660-\u0669A-Za-z\s]/g," ").split(/\s+/), out=[];
    for(var i=0;i<t.length;i++){
      var w=t[i];
      if(w.length<3||STOP[w]||ST3[w])continue;
      w=stem(w);
      if(w.length<3||STOP[w]||ST3[w])continue;
      out.push(w);
    }
    return out;
  }
  function uniq(a){var o={},r=[];for(var i=0;i<a.length;i++){if(!o[a[i]]){o[a[i]]=1;r.push(a[i])}}return r}
  function cover(of,by){var i,j,n=0;for(i=0;i<of.length;i++)for(j=0;j<by.length;j++)if(of[i]===by[j]){n++;break}return of.length?n/of.length:0}
  function tri(t){
    var x=norm(t).replace(/\s+/g," ").trim(), o={}, r=[];
    for(var i=0;i+3<=x.length;i++){var g=x.substr(i,3);if(!o[g]){o[g]=1;r.push(g)}}
    return r;
  }
  function triCover(q3,u3){var i,n=0;if(!q3.length)return 0;for(i=0;i<q3.length;i++)if(u3.indexOf(q3[i])>=0)n++;return n/q3.length}
  function has(a,x){for(var i=0;i<a.length;i++)if(a[i]===x)return true;return false}
  function nmatch(of,by){var i,n=0;for(i=0;i<of.length;i++)if(has(by,of[i]))n++;return n}
  function sents(txt){
    var t=String(txt||"").replace(/\s+/g," ").trim(), out=[], buf="";
    for(var i=0;i<t.length;i++){
      var c=t.charAt(i); buf+=c;
      if((c==="."||c==="؟"||c==="!"||c==="…"||c==="؛")&&(i+1>=t.length||t.charAt(i+1)===" ")){
        if(buf.trim())out.push(buf.trim()); buf="";
      }
    }
    if(buf.trim())out.push(buf.trim());
    return out;
  }
  var COLL=/(?![\u0621-\u064A])(بت|بي|بيت|بيم|بتت|مش|عشان|كده|كدا|اللي|دي|ده|دول|ازاي|إزاي|دايم|مفيش|بتاع|أوي|اوي|بقى|تبقى|يبقى|خلّي|خلي|يابنى)(?![\u0621-\u064A])/;
  function unitsOf(lesson){
    var bs=blocks(lesson), u=[], head="", i, j;
    for(i=0;i<bs.length;i++){
      if(bs[i].t==="h"){head=bs[i].s;continue}
      var ss=sents(bs[i].s);
      for(j=0;j<ss.length;j++){
        var x=ss[j].replace(/<[^>]+>/g,"").trim();
        if(x.length<12)continue;
        u.push({kind:"body",text:x,head:head,tk:uniq(ntoks(x)),coll:COLL.test(x)});
      }
    }
    (lesson&&lesson.qs||[]).forEach(function(q,qi){
      var qt=String(q.t||"").replace(/<[^>]+>/g,"").trim();
      if(qt.length>6) u.push({kind:"q",text:qt,qi:qi,tk:uniq(ntoks(qt))});
      (q.o||[]).forEach(function(o,oi){
        var txt=String(o[0]||"").replace(/<[^>]+>/g,"").trim();
        var why=clean(String(o[1]||"")).replace(/<[^>]+>/g,"").trim();
        if(!txt)return;
        u.push({kind:"o",text:txt,why:why,qi:qi,oi:oi,right:(oi===q.a),tk:uniq(ntoks(txt+" "+(oi===q.a?why:"")))});
      });
    });
    try{(g.D&&g.D.glossary||[]).forEach(function(gl){
      var k=String(gl[0]||""),v=String(gl[1]||"");
      if(k&&v) u.push({kind:"gloss",text:k+" — "+v,head:"قاموس ندى",tk:uniq(ntoks(k+" "+v))});
    })}catch(e){}
    return u;
  }
  var REFUSE='<div class="tutor-row warn">لَمْ أَجِدْ إِجَابَةً وَاضِحَةً فِي هَذَا الدَّرْسِ. جَرِّبْ سُؤَالًا آخَرَ، أَوْ كَلِمَةً مِنْ كَلِمَاتِ الدَّرْسِ، أَوِ اسْأَلْ مُدَرِّسَكَ.</div>';
  function qkind(q){
    var t=norm(q);
    if(/الفرق|تفرق|يفرق/.test(t))return "cmp";
    if(/ليه|لماذا|علل|سبب/.test(t))return "why";
    if(/ازاي|كيف|طريقه|خطوات|بيتعمل|نحسب|احسب/.test(t))return "how";
    if(/ايه|يعني|ما هو|ما هي|عرف|تعريف|اشرح/.test(t))return "def";
    return "what";
  }
  function clip(t,n){t=String(t||"");if(t.length<=n)return t;var c=t.slice(0,n);var m=c.match(/^[\s\S]*[.؟!،]/);return (m?m[0]:c).replace(/[\s،؛:]+$/,"")+"…"}
  function answerHTML(question, lesson){
    var qw=uniq(ntoks(question));
    if(!qw.length) return '<div class="tutor-row warn">اكتب سؤالك بكلمة واضحة من الدرس، وأنا أجاوبك.</div>';
    var units=unitsOf(lesson), i, j, N=units.length;
    var df={}, alltk={};
    for(i=0;i<N;i++){var tk=units[i].tk;for(j=0;j<tk.length;j++){alltk[tk[j]]=1;df[tk[j]]=(df[tk[j]]||0)+1}}
    var known=[]; for(i=0;i<qw.length;i++) if(alltk[qw[i]]) known.push(qw[i]);
    if(!known.length) return REFUSE;
    known.sort(function(a,b){return (df[a]||0)-(df[b]||0)});
    var rare=known.slice(0,2), k=qkind(question);
    function idf(w){return Math.log(1+N/(1+(df[w]||0)))}
    function scoreUnit(u){
      var sc=0, t=norm(u.text), early=false;
      for(var q=0;q<known.length;q++) if(has(u.tk,known[q])) sc+=idf(known[q]);
      if(u.kind==="body"||u.kind==="gloss"){
        if(/هو |هي |تعريف|يعرف|يسمى|عباره|يعني|يساوي|=/.test(t)) sc+=0.7;
        for(var r=0;r<rare.length;r++){var p=t.indexOf(rare[r]);if(p>=0&&p<22){sc+=0.8;break}}
      }
      if(u.kind==="o") sc*=0.75;
      if(u.kind==="q") sc*=0.9;
      return sc;
    }
    for(i=0;i<N;i++) units[i].sc=scoreUnit(units[i]);
    var best=null, bestQ=null;
    for(i=0;i<N;i++){
      var u=units[i];
      if(u.kind==="body"&&u.coll)continue;
      if(!best||u.sc>best.sc) best=u;
      if(u.kind==="q"&&(!bestQ||u.sc>bestQ.sc)) bestQ=u;
    }
    /* مطابقة لأفضل سؤال في بنك الدرس (نجرّب كل أسئلة البنك ونختار أقربها) */
    var candQ=null, candSc=-1;
    for(i=0;i<N;i++){
      var uq=units[i]; if(uq.kind!=="q")continue;
      var scq=nmatch(rare,uq.tk)*2 + cover(qw,uq.tk)*1.5 + cover(uq.tk,qw)*0.5;
      if(scq>candSc){candSc=scq;candQ=uq}
    }
    if(candQ && nmatch(rare,candQ.tk)>=1 && cover(qw,candQ.tk)>=0.5 && nmatch(qw,candQ.tk)>=2){
      bestQ=candQ;
    }
    if(bestQ && ((cover(qw,bestQ.tk)>=0.7&&cover(bestQ.tk,qw)>=0.5) || (nmatch(rare,bestQ.tk)>=2&&cover(qw,bestQ.tk)>=0.5))){
      var q=lesson.qs[bestQ.qi], opt=q.o[q.a];
      var optTxt=String(opt[0]||"").replace(/^\s*\([^)]*\)\s*/,"").replace(/^\s*[\u0621-\u064A]\s*[)\-]\s+/,"");
      var why=clean(String(opt[1]||"")).replace(/<[^>]+>/g,"").trim();
      var h=['<div class="tutor ans"><div class="tutor-h">إِجَابَة نَدَى</div>'];
      h.push('<p class="tutor-ans"><b>'+bi(esc(optTxt))+'</b></p>');
      if(why) h.push('<div class="tutor-row why-ok"><b>وَالسَّبَب:</b> '+bi(esc(why))+'</div>');
      var sup=null;
      for(i=0;i<N;i++){var uu=units[i];if(uu.kind!=="body"||uu.coll)continue;if(cover(known,uu.tk)>=0.6&&(!sup||uu.sc>sup.sc))sup=uu}
      if(sup) h.push('<div class="tutor-row"><b>وَمِمَّا يُوَضِّح:</b> '+bi(esc(clip(sup.text,240)))+'</div>');
      return finish(h,lesson);
    }
    /* سؤال مقارنة: نجيب جملة لكل طرف */
    if(k==="cmp"){
      var parts=norm(question).split(/بين|و(?=\S)/), legs=[];
      for(i=0;i<parts.length;i++){
        var seg=ntoks(parts[i]); if(seg.length<1)continue;
        var b=null;
        for(j=0;j<N;j++){var u2=units[j];if(u2.kind!=="body"||u2.coll)continue;
          if(!has(u2.tk,seg[0]))continue;
          if(!b||u2.sc>b.sc)b=u2}
        if(b&&!legs.some(function(x){return x.text===b.text}))legs.push(b);
      }
      if(legs.length>=2){
        var h2=['<div class="tutor ans"><div class="tutor-h">إِجَابَة نَدَى</div>'];
        for(i=0;i<legs.length;i++) h2.push('<div class="tutor-row"><b>'+(i?"وَالآخَر:":"الأَوَّل:")+'</b> '+bi(esc(clip(legs[i].text,220)))+'</div>');
        return finish(h2,lesson);
      }
    }
    /* إجابة من الشرح مع بوّابة ثقة */
    if(best && (best.kind==="body"||best.kind==="gloss") && !best.coll
       && best.text.length>=40
       && nmatch(known,best.tk)>=2 && cover(known,best.tk)>=0.6){
      var h3=['<div class="tutor ans"><div class="tutor-h">إِجَابَة نَدَى</div>'];
      h3.push('<p class="tutor-ans">'+bi(esc(clip(best.text,320)))+'</p>');
      if(best.head&&best.kind!=="gloss") h3.push('<div class="tutor-row"><b>تَحْتَ عُنْوَان:</b> '+esc(best.head)+'</div>');
      if(k==="why"&&!/لان|بسبب|نتيجه/.test(norm(best.text))){
        var rr=null;
        for(i=0;i<N;i++){var u3=units[i];if(u3.kind!=="body"||u3.coll)continue;
          if(!/لان|بسبب|نتيجه/.test(norm(u3.text)))continue;
          if(cover(known,u3.tk)>=0.5&&(!rr||u3.sc>rr.sc))rr=u3}
        if(rr) h3.push('<div class="tutor-row"><b>وَالسَّبَب فِيمَا يَلِى:</b> '+bi(esc(clip(rr.text,220)))+'</div>');
      }
      return finish(h3,lesson);
    }
    /* مسار بديل: تشابه حرفي (trigrams) — بيصمد لاختلاف الصياغة */
    var q3=tri(question), tb=null, tbs=0;
    for(i=0;i<N;i++){
      var ut=units[i];
      if(ut.kind!=="body"||ut.coll||ut.text.length<40)continue;
      var tc=triCover(q3, tri(ut.text));
      if(tc>tbs){tbs=tc;tb=ut}
    }
    if(tb&&tbs>=0.5&&cover(known,tb.tk)>=0.5&&nmatch(known,tb.tk)>=2){
      var h5=['<div class="tutor ans"><div class="tutor-h">إِجَابَة نَدَى</div>'];
      h5.push('<p class="tutor-ans">'+bi(esc(clip(tb.text,320)))+'</p>');
      if(tb.head) h5.push('<div class="tutor-row"><b>تَحْتَ عُنْوَان:</b> '+esc(tb.head)+'</div>');
      return finish(h5,lesson);
    }
    /* إجابة من بنك الدرس: الاختيار الصحيح + تفسيره */
    var bo=null;
    for(i=0;i<N;i++){var u4=units[i];if(u4.kind!=="o"||!u4.right)continue;
      if(nmatch(known,u4.tk)<2)continue;
      var qtk=uniq(ntoks(String((lesson.qs[u4.qi]||{}).t||"")));
      if(nmatch(rare,qtk)<2)continue;
      if(!bo||u4.sc>bo.sc)bo=u4}
    if(bo){
      var qo=lesson.qs[bo.qi], oo=qo.o[bo.oi];
      var ot=String(oo[0]||"").replace(/^\s*\([^)]*\)\s*/,"");
      var ow=clean(String(oo[1]||"")).replace(/<[^>]+>/g,"").trim();
      var h4=['<div class="tutor ans"><div class="tutor-h">إِجَابَة نَدَى</div>'];
      var leadBody=null;
      if(ot.length<34){for(i=0;i<N;i++){var ub=units[i];if(ub.kind!=="body"||ub.coll||ub.text.length<40)continue;
        if(cover(known,ub.tk)>=0.6&&(!leadBody||ub.sc>leadBody.sc))leadBody=ub}}
      if(leadBody){
        h4.push('<p class="tutor-ans">'+bi(esc(clip(leadBody.text,300)))+'</p>');
        h4.push('<div class="tutor-row"><b>وَالْخُلَاصَة:</b> '+bi(esc(ot))+'</div>');
      } else {
        h4.push('<p class="tutor-ans"><b>'+bi(esc(ot))+'</b></p>');
      }
      if(ow) h4.push('<div class="tutor-row why-ok"><b>وَالسَّبَب:</b> '+bi(esc(ow))+'</div>');
      h4.push('<div class="tutor-row"><b>وَالسُّؤَال الْمُقَابِل فِي كِتَابِكَ:</b> '+bi(esc(String(qo.t||"").replace(/<[^>]+>/g,"")))+'</div>');
      return finish(h4,lesson);
    }
    return REFUSE;
  }
  function finish(h,lesson){
    try{var ns=nextStep(lesson);if(ns)h.push('<div class="tutor-row step"><b>الْخُطْوَة التَّالِيَة:</b> '+esc(ns.text)+'</div>')}catch(e){}
    var src=(lesson&&lesson.src)||"";
    h.push('<div class="tutor-src">'+(hasPage(src)?"الْمَصْدَر: "+esc(src)+" · الدَّرْس: "+esc((lesson&&lesson.title)||""):"الدَّرْس: "+esc((lesson&&lesson.title)||"")+" (مَفِيش إِحَالَة صَفْحَة)")+'</div>');
    h.push('</div>');
    return h.join("");
  }

  g.NadaTutor = { diagnose: diagnose, cardHTML: cardHTML, open: open, blocks: blocks, summary: summary, nextStep: nextStep, ask: ask, askHTML: askHTML, answerHTML: answerHTML };
})(window);
