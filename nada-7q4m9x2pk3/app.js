const D=window.NADA_DATA,$=s=>document.getElementById(s);
try{D.subjects=D.subjects.filter(function(s){return s.ready})}catch(e){}
const DAY=86400000,IV=[1,3,7,30];
const LS=(function(){try{var k="__nada_t";localStorage.setItem(k,"1");localStorage.removeItem(k);return localStorage}catch(e){var m={};return{getItem:function(k){return (k in m)?m[k]:null},setItem:function(k,v){m[k]=v},removeItem:function(k){delete m[k]}}}})();
const jget=function(k,d){try{var v=JSON.parse(LS.getItem(k));return (v&&typeof v==="object")?v:d}catch(e){return d}};
let P=jget("nada_p",{});
let S=Object.assign({q:{},days:[],daily:{},exams:{},rank:0,calc:null,plan:null},jget("nada_s",{}));
const save=function(){try{LS.setItem("nada_p",JSON.stringify(P));LS.setItem("nada_s",JSON.stringify(S))}catch(e){}};
D.subjects.forEach(s=>s.units.forEach(u=>u.lessons.sort((a,b)=>(a.ord||99)-(b.ord||99))));
const lessonsOf=s=>s.units.flatMap(u=>u.lessons);
const allQ=s=>lessonsOf(s).flatMap(l=>{
 if(l.qs&&l.qs.length) return l.qs.map((q,i)=>({q,key:l.id+"#"+i,l}));
 var n=(l.nq||0),o=[];for(var i=0;i<n;i++)o.push({q:null,key:l.id+"#"+i,l});return o});
const nqs=l=>(l&&l.qs)?l.qs.length:((l&&l.nq)||0);
const allN=s=>lessonsOf(s).reduce((a,l)=>a+nqs(l),0);
var SUBOF=null;
function subOfLesson(id){if(!SUBOF){SUBOF={};D.subjects.forEach(function(s){(s.units||[]).forEach(function(u){(u.lessons||[]).forEach(function(l){SUBOF[l.id]=s.id})})})}return SUBOF[id]||null}
var UNITOF=null;
function unitOfLesson(id){if(!UNITOF){UNITOF={};D.subjects.forEach(function(s){(s.units||[]).forEach(function(u){(u.lessons||[]).forEach(function(l){UNITOF[l.id]=u.id})})})}return UNITOF[id]||null}
/* [25 Dec 2026] تحميل وحدة واحدة بس (الباب/الوحدة) بدل ملف المادة كله */
function mergeUnit(sid,uid){
 var C=window.NADA_UNITS&&window.NADA_UNITS[sid+"/"+uid];if(!C)return false;
 var s=D.subjects.find(function(x){return x.id===sid});if(!s)return false;
 var U=(s.units||[]).find(function(u){return u.id===uid});if(!U)return false;
 (U.lessons||[]).forEach(function(l){
  var src=null;(C.units||[]).forEach(function(cu){if(cu.id!==uid)return;(cu.lessons||[]).forEach(function(cl){if(cl.id===l.id)src=cl})});
  if(src){if(src.qs)l.qs=src.qs;if(src.body)l.body=src.body;if(src.bdv)l.bdv=src.bdv}});
 return true}
function ensureUnit(sid,uid,cb){
 var s=D.subjects.find(function(x){return x.id===sid});
 if(!s||!s.ready||!uid||s._loaded){cb();return}
 if(window.NADA_UNITS&&window.NADA_UNITS[sid+"/"+uid]){mergeUnit(sid,uid);cb();return}
 var sc=document.createElement("script");
 sc.src="split/u/"+sid+"-"+uid+".js";
 sc.onload=function(){if(!mergeUnit(sid,uid)){ensureSub(sid,cb);return}cb()};
 sc.onerror=function(){ensureSub(sid,cb)};
 document.head.appendChild(sc);
}
function isLoaded(sid){var s=D.subjects.find(function(x){return x.id===sid});return !s||!s.ready||s._loaded===true}
function mergeSub(sid){var C=window.NADA_CONTENT&&window.NADA_CONTENT[sid];if(!C)return false;
 var s=D.subjects.find(function(x){return x.id===sid});if(!s)return false;
 (s.units||[]).forEach(function(u){(u.lessons||[]).forEach(function(l){
  var src=null;(C.units||[]).forEach(function(cu){if(cu.id!==u.id)return;(cu.lessons||[]).forEach(function(cl){if(cl.id===l.id)src=cl})});
  if(src){if(src.qs)l.qs=src.qs;if(src.body)l.body=src.body;if(src.bdv)l.bdv=src.bdv}})});
 s._loaded=true;return true}
function offlineMsg(s){set(s.name||"ندى",'<div class="note" style="text-align:center;padding:24px 12px;line-height:2">هَذِهِ المَادَّةُ غَيْرُ مُتَاحَةٍ دُونَ اتِّصَالٍ بِالإِنْتَرْنِت.<br>اتَّصِلْ بِالإِنْتَرْنِت مَرَّةً وَاحِدَةً لِتُحَمَّلَ، وَبَعْدَهَا تَعْمَلُ بِلَا اتِّصَال.<br><button class="btn" style="margin-top:16px" onclick="location.reload()">إِعَادَةُ المُحَاوَلَة</button></div>')}
function applySkel(s,C){
 var byId={};(C.units||[]).forEach(function(u){byId[u.id]=u});
 (s.units||[]).forEach(function(u){
  var f=byId[u.id];if(!f)return;
  if(f.name)u.name=f.name;if(f.term)u.term=f.term;
  var lm={};(f.lessons||[]).forEach(function(l){lm[l.id]=l});
  (u.lessons||[]).forEach(function(l){var full=lm[l.id];if(!full)return;for(var k in full){if(k==='id'||k==='nq'||k==='ord'||k==='term')continue;l[k]=full[k]}});
 });
 s._skel=true;
}
/* [25 Dec 2026] بيانات الدروس الكاملة (العنوان/الهدف/المصدر) بتتحمّل مع صفحة المادة أو الدرس، مش مع فتح التطبيق */
function ensureSkel(sid,cb){
 var s=D.subjects.find(function(x){return x.id===sid});
 if(!s||!s.ready||s._skel){cb();return}
 var C=window.NADA_SKEL&&window.NADA_SKEL[sid];
 if(C){applySkel(s,C);cb();return}
 var sc=document.createElement("script");
 sc.src="split/skel-"+sid+".js";
 sc.onload=function(){var C2=window.NADA_SKEL&&window.NADA_SKEL[sid];if(C2)applySkel(s,C2);cb()};
 sc.onerror=function(){cb()};
 document.head.appendChild(sc);
}
function ensureSub(sid,cb){
 var s=D.subjects.find(function(x){return x.id===sid});
 if(!s||!s.ready||s._loaded){cb();return}
 set(s.name||"ندى",'<div class="note" style="text-align:center;padding:24px 12px">… جَارٍ تَحْمِيلُ '+s.name+' …</div>');
 var C=window.NADA_CONTENT&&window.NADA_CONTENT[sid];
 if(C){mergeSub(sid);cb();return}
 var sc=document.createElement("script");
 sc.src="split/data-"+sid+".js";
 sc.onload=function(){if(!window.NADA_CONTENT||!window.NADA_CONTENT[sid]){offlineMsg(s);return}mergeSub(sid);cb()};
 sc.onerror=function(){offlineMsg(s)};
 document.head.appendChild(sc);
}
var _bgDone=false;
function bgPrefetch(){
 if(_bgDone)return;_bgDone=true;
 try{
  var c=navigator.connection||{};
  if(c.saveData)return;
  if(navigator.onLine===false)return;
  /* [25 Dec 2026] على نت بطيء أو جهاز ضعيف: منزّلش كل مواد المنهج في الخلفية */
  var _et=c.effectiveType||"";
  if(_et==="slow-2g"||_et==="2g"||_et==="3g")return;
  if(c.downlink&&c.downlink<1.5)return;
  if(navigator.deviceMemory&&navigator.deviceMemory<=2)return;
 }catch(e){}
 var list=D.subjects.filter(function(s){return s.ready}).map(function(s){return s.id});
 var i=0;
 function step(){
  if(navigator.onLine===false)return;
  while(i<list.length&&(window.NADA_CONTENT&&window.NADA_CONTENT[list[i]]))i++;
  if(i>=list.length)return;
  var sid=list[i++];
  var sc=document.createElement("script");
  sc.src="split/data-"+sid+".js";
  sc.onload=function(){setTimeout(step,1200)};
  sc.onerror=function(){setTimeout(step,4000)};
  document.head.appendChild(sc);
 }
 setTimeout(step,3000);
}
function ensureAll(cb){var list=D.subjects.filter(function(s){return s.ready&&!s._loaded}).map(function(s){return s.id});
 if(!list.length){cb();return}
 var i=0;set("ندى",'<div class="note" style="text-align:center;padding:24px 12px">… جَارٍ تَحْمِيلُ المُحْتَوَى …</div>');
 (function step(){if(i>=list.length){cb();return}var sid=list[i++];ensureSub(sid,step)})();
}
const findL=id=>{for(const s of D.subjects)for(const l of lessonsOf(s))if(l.id==id)return [s,l]};
const findK=k=>{const [id,i]=k.split("#");const r=findL(id);if(!r||!r[1].qs)return null;return {q:r[1].qs[+i],key:k,l:r[1],s:r[0]}};
const dr=n=>n==1?"دَرْسٌ وَاحِد":n==2?"دَرْسَانِ":n<=10?ar(n)+" دُرُوسٍ":ar(n)+" دَرْسًا";
const uiEN=()=>{try{return !!(window.nadaLang&&window.nadaLang()==="en")}catch(e){return false}};
const qc=n=>uiEN()?qcEN(n):(n==1?"سُؤَالٌ وَاحِد":n==2?"سُؤَالَانِ":n<=10?ar(n)+" أَسْئِلَةٍ":ar(n)+" سُؤَالًا");
const drEN=n=>n==1?"1 lesson":n+" lessons";const qcEN=n=>n==1?"1 question":n+" questions";
const fmt=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const today=()=>fmt(new Date());
const pz=n=>(Number(n)===0?"٠":ar(n));
const ar=n=>bdN(n);const bdN=n=>String(n).replace(/[0-9]/g,d=>"٠١٢٣٤٥٦٧٨٩"[d]);const BDAR=/[\u0621-\u064A\u066E-\u06D3\u06FA-\u06FF]/;
const isEN=()=>{try{return !!(window.nadaLang&&nadaLang()==="en")}catch(e){return false}};
const uword=(s,g)=>{var n=(s&&s.units&&s.units[0]&&s.units[0].name)||"";/^الفصل/.test(n)?0:1;var a=/^الفصل/.test(n)?["فُصُولُ","فُصُولِ"]:["أَبْوَابُ","أَبْوَابِ"];return a[g?1:0]};
const unitsMeta=s=>isEN()?(s.units.length+" units · "+lessonsOf(s).length+" lessons"):(ar(s.units.length)+" "+uword(s)+" · "+dr(lessonsOf(s).length));
const lessonsMeta=u=>isEN()?(u.lessons.length+" lessons"):dr(u.lessons.length);
const nmb=n=>(window.nadaLang&&window.nadaLang()==="en")?String(n):ar(n);

const FX={"current":"V = I × R","kirchhoff":"Σ I = 0","kirch-app":"V = V<sub>B</sub> − I r","ch1-ex":"1/R = 1/R<sub>1</sub> + 1/R<sub>2</sub>","mag-field":"B = μ<sub>0</sub>I / (2πd)","mag-coil":"B = μ<sub>0</sub>NI / (2r)","mag-solenoid":"B = μ<sub>0</sub>NI / ℓ","mag-force":"F = B I ℓ sin θ","mag-parallel":"F = μ<sub>0</sub>I<sub>1</sub>I<sub>2</sub>ℓ / (2πd)","mag-torque":"τ = B I A N sin θ","mag-galvanometer":"θ / I = الحَساسِيَّة","mag-convert":"R<sub>s</sub> = I<sub>g</sub>R<sub>g</sub> / (I − I<sub>g</sub>)","ch2-ex":"τ = B I A N","ind-faraday":"emf = − N Δφ / Δt","ind-lenz":"I<sub>ind</sub> يُعَاكِسُ التَّغَيُّرَ","ind-mutual":"(emf)<sub>2</sub> = − M ΔI<sub>1</sub> / Δt","ind-self":"(emf)<sub>1</sub> = − L ΔI / Δt","ind-wire":"emf = B ℓ v sin θ","ind-dynamo":"emf = N B A ω sin θ","ind-eff":"I<sub>eff</sub> = 0.707 I<sub>max</sub>","ind-dc":"AC → DC","ind-transformer":"V<sub>s</sub> / V<sub>p</sub> = N<sub>s</sub> / N<sub>p</sub>","ch3-ex":"N<sub>p</sub>/N<sub>s</sub> = I<sub>s</sub>/I<sub>p</sub>","ac-r":"V = V<sub>max</sub> sin ωt","ac-l":"X<sub>L</sub> = 2π f L","ac-c":"X<sub>C</sub> = 1 / (2π f C)","ac-z":"Z = √(R² + X<sub>L</sub>²)","ac-rc":"V = √(V<sub>R</sub>² + V<sub>C</sub>²)","ac-rlc":"f = 1 / (2π√(L C))","ch4-ex":"Z = √(R² + (X<sub>L</sub> − X<sub>C</sub>)²)","ch5-blackbody":"λ<sub>m</sub> ∝ 1 / T","ch5-quanta":"E = h ν","ch5-photoelectric":"½ m v² = h ν − h ν<sub>c</sub>","ch5-compton":"p = h / λ = h ν / c","ch5-debroglie":"λ = h / p<sub>L</sub>","ch5-ex":"E = h ν","ch6-bohr":"2π r = n λ","ch6-hydrogen":"E<sub>n</sub> = −13.6 / n²","ch6-spectra":"λ = c / ν","ch6-xrays":"ΔE = h c / λ","ch6-uses":"10⁻⁸ → 10⁻¹³ m","ch6-ex":"h ν = E<sub>2</sub> − E<sub>1</sub>","ch7-spont":"فوتون + ذرة مثارة → ٢ فوتون","ch7-props":"طيف ضيق · توازٍ · ترابط","ch7-parts":"وسط + طاقة + تجويف","ch7-inversion":"N<sub>2</sub> &gt; N<sub>1</sub>","ch7-hene":"632.8 nm","ch7-uses":"هولوجرام = تداخل","ch7-ex":"N<sub>2</sub> &gt; N<sub>1</sub>","ch8-intro":"حرارة ← إلكترون + فجوة","ch8-dope":"n p = n<sub>i</sub>²","ch8-junction":"وصلة pn = دايود","ch8-diode":"AC → DC","ch8-transistor":"β = I<sub>C</sub> / I<sub>B</sub>","ch8-digital":"0 · 1 = رقمى","ch8-ex":"β = α / (1 − α)","chem1-intro":"d-block = انتقالية","chem1-config":"Cr 3d⁵ · Cu 3d¹⁰","chem1-props":"إلكترون مفرد = بارا","chem1-uses":"الحديد 5.1% من القشرة","chem1-iron":"تحميص = حديد أنقى","chem1-steel":"Fe₂O₃ + 3CO → 2Fe + 3CO₂","chem1-alloys":"سبيكة = فلز + فلز","chem1-fechem":"2Fe + 3Cl₂ → 2FeCl₃","chem1-oxides":"FeO · Fe₂O₃ · Fe₃O₄","chem1-ex":"عُدَّ المُفْرَدَ فِي d","chem2-intro":"نوعى: إيه؟ كمى: قد إيه؟","chem2-carb":"CO₂ يعكّر ماء الجير","chem2-sulf":"SO₂ يُخَضِّرُ · H₂S يُسَوِّدُ","chem2-thio":"NO بنى محمر عند الفوهة","chem2-hal":"AgCl أبيض · AgI أصفر","chem2-nit":"حلقة بنية = NO₃⁻","chem2-ba":"BaSO₄ لا يذوب فى HCl","chem2-cat":"Al أَبْيَض · Fe³⁺ بُنِّيّ مُحْمَرّ","chem2-titr":"MₐVₐ/nₐ = M_bV_b/n_b","chem2-titr2":"Ca(OH)₂ = 0.3125 mol/L","chem2-grav":"BaCl₂·2H₂O = 14.79% ماء","chem2-ex":"تَقْوِيمُ البَابِ مَحْلُولٌ كَامِلًا","chem3-intro":"اتزان = معدلين متساويين","chem3-rate":"معدل = Δتركيز ÷ Δزمن","chem3-law":"Kc = نواتج ÷ متفاعلات","chem3-kc":"Kc < 1 ← المتفاعلات غالبة","chem3-temp":"طارد: حرارة أقل ← نواتج","chem3-lech":"ضغط أعلى ← مولات أقل","chem3-cat":"حفاز = طاقة تنشيط أقل","chem3-ionic":"قوى: تأين كامل","chem3-ostwald":"α = √(Ka ÷ C)","chem3-h3o":"[H₃O⁺] = √(Ca × Ka)","chem3-kw":"Kw = [H⁺][OH⁻] = 10⁻¹⁴","chem3-ph":"pH + pOH = 14","chem3-ksp":"Ksp = [Pb²⁺][Br⁻]²","chem3-ex":"تَقْوِيمُ البَابِ مَحْلُولٌ كَامِلًا","chem4-intro":"أكسدة = فقد e⁻","chem4-daniel":"Zn → Zn²⁺ + 2e⁻","chem4-potential":"قطب H₂ = صفر","chem4-series":"Li أقوى مختزل","chem4-emf":"emf = 0.34 + 0.76 = 1.1","chem4-primary":"Zn + HgO → ZnO + Hg","chem4-secondary":"Pb + PbO₂ + 2H₂SO₄ → 2PbSO₄ + 2H₂O","chem4-li":"LiC<sub>6</sub> ⇌ C<sub>6</sub> + Li⁺","chem4-corrosion":"Fe → Fe²⁺ + 2e⁻","chem4-protect":"الخارصين أنشط من الحديد","chem4-electrolysis":"كهربا ← تفاعل كيميائى","chem4-faraday":"1 F = 96500 C","chem4-apps":"كريوليت = 950°C","chem4-ex":"emf = كاثود − أنود","chem5-intro":"فوهلر ١٨٢٨ = يوريا","chem5-abundance":"عضوية : غير عضوية = ٢٠ : ١","chem5-diff":"تشتعل ← ماء + CO₂","chem5-formula":"بنائية = ترتيب الذرات","chem5-detect":"CuSO₄ أزرق = H₂O","chem5-hydro":"CₙH₂ₙ₊₂ = ألكانات","chem5-name":"2-ميثيل بنتان","chem5-methane":"CH₃COONa + NaOH → CH₄ + Na₂CO₃","chem5-alkprops":"١–٤ غاز · ٥–١٧ سائل","chem5-halo":"CH₄ + Cl₂ → CH₃Cl + HCl","chem5-crack":"C₈H₁₈ → C₄H₁₀ + C₄H₈","chem5-alkene":"CₙH₂ₙ = ألكينات","chem5-alkene2":"C₂H₅OH → C₂H₄ + H₂O","chem5-addition":"رَابِطَةُ باي تَنْكَسِرُ · سيجما تَبْقَى","chem5-polymer":"مونومر → بوليمر","chem5-polymer2":"n × 28 = كتلة البوليمر","chem5-alkyne":"CₙH₂ₙ₋₂ = ألكاينات","chem5-ethyne":"CaC₂ + 2H₂O → C₂H₂ + Ca(OH)₂","chem5-alkyne2":"باى × ٢ ← مرحلتان","chem5-cyclo":"CₙH₂ₙ = حلقية","chem5-benzene":"كِيكُولِيه ١٩٦٥ = حَلَقَة","chem5-benzprep":"C₆H₁₄ → C₆H₆ + 4H₂","chem5-benzname":"أرثو ٢ · ميتا ٣ · بارا ٤","chem5-benzreact":"C₆H₆ + 3H₂ → C₆H₁₂","chem5-benzsub":"C₆H₆ + Cl₂ → C₆H₅Cl + HCl","chem5-ex":"تَقْوِيمُ البَابِ مَحْلُولٌ كَامِلًا","bio1-plant":"كيوتين · سوبرين · لجنين","bio1-skeleton":"٢٠٦ عظمة = محورى + طرفى","bio1-vertebrae":"٣٣ فقرة فى ٥ مجموعات","bio1-skull-cage":"٨ مخى + ١٤ وجهى","bio1-appendicular":"الحزام = نصفان متماثلان","bio1-lowerlimb":"فخذ · ظنبوب · شظية","bio1-cartilages":"غضروف = بلا أوعية","bio1-joints":"ليفى · غضروفى · زلالى","bio1-ligaments-tendons":"وتر أخيل = سمانة ← كعب","bio1-movement":"انتحاء لمسى = لفّ حلزونى","bio1-muscular":"٦٢٠ عضلة = حركة","bio1-muscle-structure":"أكتين فاتح · ميوسين غامق","bio1-nerve-muscle":"أستيل كولين = انقباض","bio1-contraction":"الخُيُوطُ تَنْزَلِقُ ولَا تَقْصُر","bio1-fatigue":"لاكتيك = إجهاد","bio1-atp-spasm":"نقص ATP = شد عضلى","bio1-ex":"تَقْوِيمُ البَابِ مَحْلُولٌ كَامِلًا","bio2-hormones":"ستارلينج ١٩٠٥ = هرمون","bio2-glands":"قنوية · صماء · مختلطة","bio2-pituitary":"النخامية = الغدة السيدة","bio2-gh":"GH = بناء بروتين → نمو","bio2-thyroid":"يود ← ثيروكسين","bio2-goitre":"يود أقل ← تضخم","bio2-parathyroid":"باراثورمون يرفع الكالسيوم","bio2-adrenal":"قشرة · لب = كظرية","bio2-pancreas":"ألفا · بيتا = سكر","bio2-insulin":"أنسولين = سكر أقل","bio2-diabetes-glucagon":"جلوكاجون = كبد فقط","bio2-gonads":"خصية · مبيض = جنس","bio2-gastro":"جاسترين ← معدة","bio2-ex":"تَقْوِيمُ البَابِ مَحْلُولٌ كَامِلًا","bio3-intro":"تكاثر = استمرار النوع","bio3-asexual":"لاجنسى = ميتوزى ٢ن","bio3-binary":"الأَمِيبَا = خَلِيَّتَان","bio3-budding":"برعم = خلية جديدة","bio3-regeneration":"نجم البحر = تجديد","bio3-spores":"بوغ = غلاف سميك","bio3-parthenogenesis":"ذكر النحل = ن","bio3-tissue-culture":"خلية = نبات كامل","bio3-sexual":"نصف العدد ثم يتضاعف","bio3-conjugation":"أنبوبة اقتران ← زيجوسبور","bio3-gametes":"٤ أمشاج ذكرية · بويضة واحدة","bio3-plasmodium":"إنسان لاجنسى · بعوضة جنسى","bio3-fern":"٢ن ⇄ ن = تعاقب أجيال","bio3-flower":"٤ دوائر: كأس · تويج · عطيل · متاع","bio3-pollen":"٢ن ← ميوزى ← ٤ × ن","bio3-pollination":"متك ← وصمة = تلقيح","bio3-doublefert":"ن + بويضة · ن + ٢ قطبى","bio3-seed":"مبيض ← ثمرة · بويضة ← بذرة","bio3-malegenital":"خصية · بربخ · حبل منوى","bio3-testis":"أنابيب منوية + خلايا بينية","bio3-spermatogenesis":"تكاثر · نمو · نضج · تحول","bio3-sperm":"رأس · رقبة · وسط · ذيل","bio3-femalegenital":"مبيض · قناة فالوب · رحم · مهبل","bio3-oogenesis":"بويضة + ٣ أجسام قطبية","bio3-cycle":"٢٨ يوم · FSH · LH · بروجستيرون","bio3-menstrualphases":"FSH ← تكاثر · LH ← تبويض","bio3-fertilization":"قناة فالوب · ٣٠٠–٥٠٠ مليون","bio3-embryo":"زيجوت ← توتة ← انغراس","bio3-pregnancy":"مشيمة ← غذاء · بروجستيرون","bio3-contraception":"حبوب · لولب · واقى · تعقيم","bio3-twins":"بويضتان = غير متماثلين","bio3-ivf":"إخصاب خارجى ثم زرع","bio3-gametebanks":"-١٢٠° · ٢٠ سنة","bio3-review":"تقويم الباب كامل بأجوبته","bio4-intro":"مناعة = مقاومة الممرضات","bio4-plantpre":"كيوتين + جدار = حاجز أول","bio4-plantind":"فلين · تيلوزات · صموغ","bio4-plantbio":"فينولات · بروتينات مضادة","bio4-primary":"نخاع العظم + تيموس = نضج","bio4-secondary":"طحال · لوزتان · عقد","bio4-wbc":"محببة · غير محببة","bio4-bcells":"B = ١٠–١٥٪ ← أجسام مضادة","bio4-tcells":"TH · TC · TS","bio4-nk":"NK = بيرفورين","bio4-chemicals":"كيموكين · إنترلوكين · متمم","bio4-antibody":"Y = ٢ ثقيلة + ٢ خفيفة","bio4-abmech":"تعادل · تلزن · تحلل","bio4-natural":"جلد · دموع · لعاب · حمض","bio4-inflam":"هيستامين ← توسع ونفاذية","bio4-mhc":"MHC = عرض الأنتيجين","bio4-humoral":"B + TH ← بلازمية ← أجسام","bio4-cellular":"TC = بيرفورين","bio4-stages":"أولية ٥–١٠ أيام · ثانوية أسرع","bio4-ex":"تَقْوِيمُ البَابِ مَحْلُولٌ كَامِلًا","bio5-intro":"٢٠ حمضًا · ٤ قواعد","bio5-griffith":"R + S ميتة = تحول","bio5-avery":"DNase يوقف التحول","bio5-hershey":"P٣٢ دَاخِلًا · S٣٥ خَارِجًا","bio5-rna":"أمشاج = نص DNA","bio5-nucleotide":"سكر + فوسفات + قاعدة","bio5-franklin":"أشعة X ← حلزون","bio5-watson":"A=T · G≡C","bio5-replication":"قالب ← نسختين","bio5-enzymes":"هيليكيز يفتح · بوليميريز يبنى","bio5-strands":"قائدة مستمرة · متأخرة قطع","bio5-origins":"حقيقيات: نقاط كتير","bio5-repair":"٥٠٠٠ قاعدة يوميًا","bio5-plasmid":"دايرة + بلازميد","bio5-packing":"٢ متر ← نواة ٢ ميكرون","bio5-genome":"الجينوم = كل الـDNA","bio5-repetitive":"مئات النسخ + مُحفِّز","bio5-mutation-def":"طفرة = تغيّر مفاجئ","bio5-gene-mut":"استبدال · حذف · إضافة","bio5-chrom-num":"٤٤ + XXY / ٤٤ + XO","bio5-chrom-struct":"قلب ١٨٠° = انقلاب","bio5-origin":"تلقائية · مستحثة","bio5-review":"كل الباب فى صفحة","bio6-intro":"DNA ← RNA ← بروتين","bio6-proteins":"بناء · تنظيم","bio6-amino":"٢٠ حمض · هيكل واحد","bio6-peptide":"رابطة ببتيدية","bio6-rna-diff":"ريبوز · U بدل T","bio6-mrna":"نسخ · AUG بداية","bio6-code":"٤³ = ٦٤ كودون","bio6-table":"AUG ← ميثيونين","bio6-init":"AUG أول كودون","bio6-elong":"P ← A · ٣ خطوات","bio6-stop":"توقف · بوليسوم","bio6-tech":"تهجين ١٠٠°م","bio6-hybrid":"تهجين = تطابق أقوى","bio6-restrict":"٤–٧ قواعد = موقع قطع","bio6-sticky":"نهاية لاصقة + ليجيز","bio6-cloning":"بلازميد + جين = نسخ","bio6-cdna-pcr":"RNA ← cDNA بـTaq","bio6-recombinant":"١٩٨٢ أنسولين بشرى","bio6-agri":"جين ← محصول مقاوم","bio6-genome":"٢٥٠٠٠ جين · ٢٣ كروموسوم","bio6-review":"تَقْوِيمُ البَابِ مَحْلُولٌ كَامِلًا","bio7-intro":"الجيولوجيا = علم الأرض","bio7-branches1":"صخر · معدن · ميه · تركيب","bio7-branches2":"طبقات · حفريات · كيمياء","bio7-branches3":"هندسة · بترول · جيوفيزياء","bio7-crust":"سيال ٦٠ كم · سيما ٨–١٢ كم","bio7-mantle":"٨٤٪ · عمق ٢٩٠٠ كم","bio7-core":"لب ٣٤٨٦ كم · ٥٠٠٠°م","bio7-struct":"أولية مناخ · ثانوية تكتونى","bio7-folds":"طية = انثناء الطبقات","bio7-foldelem":"محدبة ↑ · مقعرة ↓","bio7-faults":"صدع = كسر + حركة","bio7-faulttypes":"عادى شد · معكوس ضغط","bio7-faultimp":"صدع = خامات ومياه","bio7-joints":"مفصل = كسر بلا حركة","bio7-unconf":"عدم توافق = سطح فاصل","bio7-minintro":"معدن = أساس الصخر","bio7-mindef":"معدن: صلب طبيعى متجانس","bio7-mingroups":"أكاسيد · كبريتيدات","bio7-crystal":"بلورة = ترتيب ذرى منتظم","bio7-axes":"محور · زاوية · تماثل","bio7-systems3":"مكعب · رباعى · معينى","bio7-systems4":"سداسى · ثلاثى = ٤","bio7-luster":"معدنى · زجاجى · لؤلؤى","bio7-streak":"مسحوق البيريت = أسود","bio7-hardness":"تلك ١ ← ماس ١٠","bio7-cleavage":"مِيكَا رَقَائِق · هَالِيت","bio7-rocktypes":"نارية · رسوبية · متحولة","bio7-igneous":"نارية = أم الصخور","bio7-bowen":"١٢٠٠° ← ٧٠٠°","bio7-igcomp":"سيليكا: ٤٥ · ٥٥ · ٦٦٪","bio7-texture":"بطيء خشن · سريع زجاجى","bio7-equiv":"جرانيت · ريوليت","bio7-intrusive":"باثوليث · لاكوليث","bio7-extruded":"لافا · بريشيا · قنابل","bio7-sed":"٣/٤ المساحة · ٥٪ الحجم","bio7-clastic":"٢ مم حصى · ٦٢ ميكرون","bio7-chemical":"تبخر = جبس وملح","bio7-biogenic":"صدفة ← حجر جيرى","bio7-coal":"نبات بلا هواء = فحم","bio7-oil":"٢–٤ كم · ٧٠–١٠٠°","bio7-oilshale":"كيروسين + ٤٨٠° = زيت","bio7-metamorphism":"حرارة + ضغط = تحول","bio7-massive":"رخام · كوارتزيت","bio7-foliated":"سليت · شيست · نايس","bio7-rockcycle":"هاتون ١٧٨٥ = الدورة","bio7-cyclesteps":"تجوية · نقل · ترسيب","bio7-cycleinner":"تحول · صهر · تبلر","bio7-review":"الباب السابع كامل"};
function srcFix(s){s=String(s).replace(/([\u0660-\u0669]{4})\s*\/\s*([\u0660-\u0669]{4})/g,'<span dir="ltr" style="unicode-bidi:isolate">$1/$2</span>');return s.replace(/([\u0660-\u0669\u06F0-\u06F90-9]+)\s*[-\u2013]\s*([\u0660-\u0669\u06F0-\u06F90-9]+)/g,'<span dir="ltr" style="unicode-bidi:isolate">$1\u2013$2</span>')}
function srcEn(s){
 var t=String(s||'');
 t=t.replace(/كتاب الوزارة/g,'Ministry of Education textbook');
 t=t.replace(/الوحدة الأولى/g,'Unit 1').replace(/الوحدة الثانية/g,'Unit 2').replace(/الوحدة الثالثة/g,'Unit 3').replace(/الوحدة الرابعة/g,'Unit 4').replace(/الوحدة الخامسة/g,'Unit 5').replace(/الوحدة السادسة/g,'Unit 6').replace(/الوحدة السابعة/g,'Unit 7');
 t=t.replace(/الموضوع الأول/g,'Topic 1').replace(/الموضوع الثاني/g,'Topic 2').replace(/الموضوع الثالث/g,'Topic 3').replace(/الموضوع الرابع/g,'Topic 4').replace(/الموضوع الخامس/g,'Topic 5');
 t=t.replace(/قسم الأدب والنصوص/g,'Literature and Texts section');
 t=t.replace(/طبعة ٢٠٢٦\/٢٠٢٧/g,'2026/2027 edition');
 t=t.replace(/(^|[\s،:(])ص\s*(?=[0-9\u0660-\u0669])/g,'$1pp. ');
 t=t.replace(/[٠-٩]/g,function(c){return String(c.charCodeAt(0)-0x660)});
 t=t.replace(/،/g,', ').replace(/\s+/g,' ').replace(/\s*,\s*/g,', ');
 t=t.replace(/\(النص ودراسته\)/g,'(the text and its study)').replace(/\(التعليق\)/g,'(commentary)').replace(/\(نص القصة\)/g,'(the story text)').replace(/والتدريبات/g,'and the exercises');
 return t.trim();
}
function set(t,h){$("ttl").textContent=t;$("app").innerHTML=h;var _fl=document.getElementById("footlinks");if(_fl){_fl.innerHTML=FOOT}else{$("app").innerHTML=h+FOOT}window.scrollTo(0,0);var _r=(location.hash||"").replace(/^#/,"").split("/")[0];$("bk").classList.toggle("off",_r===""||_r==="subjects");wire();cntPaint();if(window.nadaApplyLang)nadaApplyLang();cntPaint()}
function mark(){const t=today();if(!S.days.includes(t))S.days.push(t)}
function streak(){const st=new Set(S.days);let n=0,d=new Date();if(!st.has(fmt(d)))d.setDate(d.getDate()-1);while(st.has(fmt(d))){n++;d.setDate(d.getDate()-1)}return n}
function record(key,ok){const r=S.q[key]||{box:0,due:0};
 if(!ok){r.ok=false;r.box=0;r.due=Date.now()+IV[0]*DAY;r.tracked=true}
 else{if(r.tracked&&r.due>Date.now()){r.ok=true}else{if(r.ok===false||r.tracked){r.box=(r.box||0)+1;if(r.box>=IV.length){r.tracked=false;r.due=0}else{r.due=Date.now()+IV[r.box]*DAY}}r.ok=true}}
 S.q[key]=r;mark()}
const dueKeys=()=>Object.keys(S.q).filter(k=>S.q[k].tracked&&S.q[k].due<=Date.now()&&findK(k));
const wrongKeys=()=>Object.keys(S.q).filter(k=>S.q[k].ok===false&&findK(k));
function pct(s){const a=allQ(s);return a.length?Math.round(100*a.filter(x=>(S.q[x.key]||{}).ok===true).length/a.length):0}
function upct(u){const a=u.lessons.flatMap(l=>Array.from({length:nqs(l)},(_,i)=>l.id+"#"+i));return a.length?Math.round(100*a.filter(k=>(S.q[k]||{}).ok===true).length/a.length):0}
/* ---- نجوم ورتب ---- */
const RANKS=[[0,"طَالِبٌ جَدِيدٌ"],[3,"مُجْتَهِدٌ"],[8,"مُتَمَيِّزٌ"],[15,"نَجْمُ الدُّفْعَةِ"],[25,"دُكْتُورُ المُسْتَقْبَلِ"]];
const starsFor=(sc,n)=>{const p=sc/n;return p>=.9?3:p>=.7?2:p>=.5?1:0};
const totalStars=()=>Object.values(P).reduce((a,p)=>a+(p.stars||0),0)+Object.values(S.exams).reduce((a,e)=>a+2*starsFor(e,100),0);
const rankIdx=()=>{const t=totalStars();let r=0;RANKS.forEach((x,i)=>{if(t>=x[0])r=i});return r};
const badges=()=>D.subjects.filter(s=>s.ready&&s.badge&&pct(s)>=80).map(s=>s.badge);
/* ---- القاموس ---- */
const strip=t=>t.replace(/[\u064B-\u0652\u0670\u0640]/g,"");
const isL=c=>c&&/[\u0621-\u064A]/.test(c);
function linkTerms(txt){const G=D.glossary||[];if(!G.length)return txt;
 const cs=[],mp=[];for(let i=0;i<txt.length;i++){if(!/[\u064B-\u0652\u0670\u0640]/.test(txt[i])){cs.push(txt[i]);mp.push(i)}}
 const n=cs.join(""),hits=[];const terms=G.map((g,gi)=>({k:strip(g.t),gi})).sort((a,b)=>b.k.length-a.k.length);
 for(const {k,gi} of terms){let from=0,p;while((p=n.indexOf(k,from))>=0){from=p+1;if(isL(n[p+k.length]))continue;if(isL(n[p-1])&&!(k.startsWith('ال')&&'وبلفك'.includes(n[p-1])&&!isL(n[p-2])))continue;if(hits.some(h=>p<h[1]&&p+k.length>h[0]))continue;hits.push([p,p+k.length,gi])}}
 if(!hits.length)return txt;hits.sort((a,b)=>a[0]-b[0]);let out="",last=0;
 for(const [a,b,gi] of hits){const s=mp[a],e=b<mp.length?mp[b]:txt.length;out+=txt.slice(last,s)+`<span class="term" onclick="gloss(${gi})">${txt.slice(s,e)}</span>`;last=e}
 return out+txt.slice(last)}
function gloss(i){const g=D.glossary[i];$("glb").innerHTML=`<h2>${g.t}</h2><p>${g.d}</p><div class="ex" style="font-weight:normal">مِثَال: ${g.e}</div><button class="btn" onclick="$('gl').classList.remove('on')">تمام</button>`;$("gl").classList.add("on")}
function glossary(){const G=D.glossary||[];
 set("قَامُوسُ نَدَى",`<input type="text" id="gq" placeholder="ابْحَثْ عَنْ مُصْطَلَحٍ" oninput="gfilter()"><div id="gl2"></div>`);gfilter()}
function gfilter(){const q=strip(($("gq")||{value:""}).value.trim());$("gl2").innerHTML=(D.glossary||[]).map((g,i)=>[g,i]).filter(([g])=>!q||strip(g.t).includes(q)).map(([g,i])=>`<button class="card" onclick="gloss(${i})"><span class="tx">${g.t}<div class="sub">${g.d.slice(0,60)}…</div></span></button>`).join("")||"<p>لا نَتَائِجَ.</p>"}
/* ---- ركن الهدوء ---- */
let bt=null;
function calm(on){if(!on){clearInterval(bt);bt=null;$("cm").classList.remove("on");return}
 $("cmb").innerHTML=`<h2>🌿 رُكْنُ الهُدُوءِ</h2><p class="sub">نَصَائِحُ بَسِيطَةٌ لِلْهُدُوءِ قَبْلَ الِامْتِحَانِ، وَلَيْسَتْ عِلَاجًا.</p>
 <div class="circ" id="cc">اِسْتَعِدَّ</div><div style="text-align:center" id="ct">شَهِيقٌ ٤ ثَوَانٍ · حَبْسٌ ٤ · زَفِيرٌ ٦</div>
 <div style="text-align:center"><button class="btn" id="cbtn" onclick="breathe()">ابْدَأِ التَّنَفُّسَ</button></div>
 <h2>تَمْرِينُ الحَوَاسِّ (٥-٤-٣-٢-١)</h2><p>سَمِّ بِصَوْتٍ هَادِئٍ: ٥ أَشْيَاءَ تَرَاهَا، ٤ أَشْيَاءَ تَلْمِسُهَا، ٣ أَصْوَاتٍ تَسْمَعُهَا، شَيْئَيْنِ تَشُمُّهُمَا، وَشَيْئًا وَاحِدًا تَتَذَوَّقُهُ.</p>
 <h2>نَصَائِحُ قَصِيرَةٌ</h2><p>• اشْرَبْ كُوبَ مَاءٍ، وَأَرِحْ عَيْنَيْكَ دَقِيقَةً.<br>• قَسِّمِ المُذَاكَرَةَ إِلَى أَجْزَاءٍ صَغِيرَةٍ، وَخُذْ فَاصِلًا بَيْنَهَا.<br>• نَمْ كِفَايَتَكَ قَبْلَ الِامْتِحَانِ.<br>• القَلَقُ قَبْلَ الِامْتِحَانِ شُعُورٌ يَمُرُّ بِهِ كَثِيرٌ مِنَ الطُّلَّابِ.</p>
 <div class="note">إِذَا شَعَرْتَ أَنَّ القَلَقَ ثَقِيلٌ عَلَيْكَ أَوْ يَسْتَمِرُّ مَعَكَ، تَحَدَّثْ مَعَ أَهْلِكَ أَوْ مَعَ طَبِيبٍ.</div>
 <button class="btn g" onclick="calm(0)">إِغْلَاق</button>`;$("cm").classList.add("on")}
function breathe(){if(bt){clearInterval(bt);bt=null;$("cbtn").textContent="ابْدَأِ التَّنَفُّسَ";$("cc").textContent="اِسْتَعِدَّ";$("cc").style.transform="scale(1)";return}
 $("cbtn").textContent="إِيقَاف";let t=0;const ph=()=>{const x=t%14,c=$("cc");if(!c)return;
  if(x==0){c.textContent="شَهِيقٌ";c.style.transition="transform 4s ease-in-out";c.style.transform="scale(1.5)"}
  else if(x==4){c.textContent="حَبْسٌ"}
  else if(x==8){c.textContent="زَفِيرٌ";c.style.transition="transform 6s ease-in-out";c.style.transform="scale(1)"}
  t++};ph();bt=setInterval(ph,1000)}

/* ---- المشاركة ---- */
/* ---- icons: no emoji anywhere (they render as empty boxes on some devices) ---- */
var EICONS={arrowL:'<path d="M15 5l-7 7 7 7"/>',arrowR:'<path d="M9 5l7 7-7 7"/>',back:'<path d="M9 5l7 7-7 7"/>',leaf:'<path d="M20 4C10 4 4 9 4 19c9 0 14-5 14-13"/><path d="M4 19c3-6 7-9 11-11"/>',bulb:'<path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z"/>',star:'<path d="M12 3.2l2.7 5.5 6 .9-4.4 4.3 1 6-5.3-2.8-5.3 2.8 1-6L3.3 9.6l6-.9z"/>',medal:'<circle cx="12" cy="15" r="5"/><path d="M8 3l3 6"/><path d="M16 3l-3 6"/>',pen:'<path d="M4 20l4.5-1.2L20 7.3 16.7 4 5.2 15.5z"/><path d="M14.5 6.2l3.3 3.3"/>',books:'<path d="M4 5h5v14H4z"/><path d="M11 5h5v14h-5z"/><path d="M18 4.5l3 .8-3 12.7-2.9-.7z"/>',target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>',bolt:'<path d="M13 2L5 13h5l-1 9 8-11h-5z"/>',timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2"/><path d="M9 2h6"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',coffee:'<path d="M4 8h12v5a6 6 0 0 1-12 0z"/><path d="M16 9h2a2.5 2.5 0 0 1 0 5h-2"/><path d="M4 21h14"/>',calc:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8"/><path d="M8 12h2M14 12h2M8 16h2M14 16h2"/>',chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',play:'<path d="M7 4l13 8-13 8z"/>',pause:'<path d="M8 4v16M16 4v16"/>',restart:'<path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M3 4v5h5"/>',sound:'<path d="M4 10v4h3l4 4V6L7 10z"/><path d="M15 9a4 4 0 0 1 0 6"/><path d="M18 6a8 8 0 0 1 0 12"/>',read:'<path d="M4 5h6a3 3 0 0 1 3 3v11a3 3 0 0 0-3-3H4z"/><path d="M20 5h-6a3 3 0 0 0-3 3v11a3 3 0 0 1 3-3h6z"/>',check:'<path d="M5 13l4 4L19 7"/>',cross:'<path d="M6 6l12 12M18 6L6 18"/>',refresh:'<path d="M4 12a8 8 0 0 1 14-5"/><path d="M20 12a8 8 0 0 1-14 5"/><path d="M18 3v5h-5M6 21v-5h5"/>',flame:'<path d="M12 3c4 4 6 7 6 10a6 6 0 0 1-12 0c0-2 1-4 3-6 0 3 1 4 2 4 0-4 1-6 1-8z"/>',clap:'<path d="M12 3l1.7 4.6L18 9l-4.3 1.4L12 15l-1.7-4.6L6 9l4.3-1.4z"/><path d="M18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z"/>',thought:'<path d="M6 18a4 4 0 0 1 .6-7.9 4.5 4.5 0 0 1 8.4-1.6A4 4 0 0 1 18 18z"/>',mountain:'<path d="M3 19l6-11 4 7 3-4 5 8z"/>',eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',atom:'<circle cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-60 12 12)"/>',rock:'<path d="M4 17l4-8 5 2 3-4 4 10z"/>',dna:'<path d="M8 3c0 6 8 6 8 12s-8 6-8 6"/><path d="M16 3c0 6-8 6-8 12s8 6 8 6"/><path d="M9 7h6M9 17h6"/>',bank:'<path d="M3 10l9-6 9 6"/><path d="M5 10v9M19 10v9M9 19v-6M15 19v-6M3 21h18"/>',flask:'<path d="M9 3h6"/><path d="M10 3v6L5 19a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 19l-5-10V3"/><path d="M7.5 15h9"/>',links:'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'};
var FOOT='<div class="foot"><a class="flink" href="https://sami-links.pages.dev" target="_blank" rel="noopener" aria-label="كل روابطي" title="كل روابطي">'+ic("links")+'<span>كل روابطي</span></a></div>';
function cntPaint(){var r=document.getElementById('hcnt');if(!r)return;var L=(window.NadaStats&&window.NadaStats.last)||{};var any=false;
 ['downloads','visitors'].forEach(function(n){var el=r.querySelector('[data-nx="'+n+'"]');if(!el)return;var v=L[n];var cell=el.parentNode;
  if(v===null||v===undefined||isNaN(v)){el.textContent='—';if(cell)cell.style.display='none';return}
  el.textContent=(window.nadaLang&&window.nadaLang()==='en')?String(v):ar(v);if(cell)cell.style.display='';any=true;if(n==='downloads'&&cell){var sp=cell.querySelector('span:last-child');if(sp&&window.nadaLang&&window.nadaLang()==='en')sp.textContent=(Number(v)===1)?'download':'downloads'}});
 r.classList.toggle('on',any)}
function ic(n){return '<svg class="ei" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(EICONS[n]||'')+'</svg>'}
var EEMAP={'🌿':'leaf','💡':'bulb','⭐':'star','🏅':'medal','🖋':'pen','📚':'books','🎯':'target','⚡':'bolt','⏱':'timer','🗓':'calendar','☕':'coffee','🧮':'calc','📊':'chart','▶':'play','⏸':'pause','↺':'restart','🔊':'sound','📖':'read','✅':'check','✔':'check','✘':'cross','✕':'cross','🔁':'refresh','🔥':'flame','👏':'clap','💭':'thought','🏔':'mountain','👁':'eye','☢':'atom','🪨':'rock','🧬':'dna','🏛':'bank','⚗':'flask','📘':'read'};
var ERE=/[\u{1F000}-\u{1FAFF}\u2B00-\u2BFF\u2600-\u27BF\u23E9-\u23FF\u25B6\u25C0\u21BA\uFE0F]/gu;
function glueOps(h){return h.replace(/ ([\u00D7\u00F7]) /g,'\u00A0$1\u00A0')}
function deEmoji(h){h=glueOps(h);return h.replace(ERE,function(ch){var n=EEMAP[ch];return n?ic(n):(ch==='\uFE0F'?'':ch)})}
(function(){var d=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
 Object.defineProperty(Element.prototype,'innerHTML',{configurable:true,get:function(){return d.get.call(this)},set:function(v){d.set.call(this,deEmoji(String(v)))}})})();
var SHARE_URL="";
var SHARE_TXT="ندى — مدرّسك الخاص للثانوية العامة: شرح مبسّط لكل درس، وأسئلة اختيار من متعدد بتفسير لكل إجابة، ويشتغل من غير إنترنت.";
var SHARE_WA="https://wa.me/?text="+encodeURIComponent(SHARE_TXT+"\n"+SHARE_URL);
function shareFull(){return SHARE_TXT+"\n"+SHARE_URL}
function shareOpen(){return;
 /* تطبيق خاص: المشاركة موقوفة */
var old=document.getElementById("shm");if(old)old.parentNode.removeChild(old);
 var u=encodeURIComponent(SHARE_URL),t=encodeURIComponent(SHARE_TXT);
 var tg="https://t.me/share/url?url="+u+"&text="+t;
 var fb="https://www.facebook.com/sharer/sharer.php?u="+u;
 var xx="https://twitter.com/intent/tweet?url="+u+"&text="+t;
 var h='<h2>شَارِكْ نَدَى</h2><p class="sub">'+((window.nadaLang&&window.nadaLang()==='en')?'Send the app to your friends':'ابْعَثِ التَّطْبِيقَ لِصَحْبِكَ')+'</p>'
  +'<div class="shbox">'+SHARE_TXT+'</div>'
  +'<div class="shurl">'+SHARE_URL+'</div>'
  +'<div class="shgrid">'
  +'<a class="shb wa" href="'+SHARE_WA+'" target="_blank" rel="noopener">واتساب</a>'
  +'<a class="shb tg" href="'+tg+'" target="_blank" rel="noopener">تليجرام</a>'
  +'<a class="shb fb" href="'+fb+'" target="_blank" rel="noopener">فيسبوك</a>'
  +'<a class="shb x" href="'+xx+'" target="_blank" rel="noopener">إكس</a>'
  +'</div>'
  +'<button class="btn" onclick="shareCopy()">نَسْخُ الرَّابِطِ</button>'
  +'<button class="btn g" onclick="shareClose()">إِغْلَاق</button>';
 if(navigator.share){h='<button class="btn" onclick="shareSys()">مُشَارَكَة</button>'+h}
 var d=document.createElement("div");d.id="shm";d.className="shm";d.innerHTML='<div class="shc">'+h+'</div>';document.body.appendChild(d)}

function shareThis(kind){var t,u,x;
 if(kind=="q"&&cur&&cur.items){var it=cur.items[cur.i],q=it.q,L=["أ","ب","ج","د"];
  var lid=(it.l&&it.l.id)||cur.lid||"";u=SHARE_URL+"web/"+(lid?"#q/"+lid:"");
  x="سُؤَالٌ مِنْ تَطْبِيقِ نَدَى:\n"+q.t.replace(/<[^>]+>/g,"")+"\n"+q.o.map(function(o,k){return L[k]+") "+o[0].replace(/<[^>]+>/g,"")}).join("\n");t="سُؤَالٌ مِنْ نَدَى"}
 else{var id=location.hash.slice(1).split("/")[1];var fl=findL(id);var l=fl&&fl[1];u=SHARE_URL+"web/#l/"+id;t=l?l.title:"ندى";x="دَرْسٌ فِى تَطْبِيقِ نَدَى: "+t}
 if(navigator.share){navigator.share({title:t,text:x,url:u}).catch(function(){});return}
 var s=x+"\n"+u;
 function done(){toastMsg("اتْنَسَخَ")}
 function legacy(){var ta=document.createElement("textarea");ta.value=s;ta.setAttribute("readonly","");ta.style.cssText="position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;border:0";document.body.appendChild(ta);ta.select();try{document.execCommand("copy");done()}catch(e){}document.body.removeChild(ta)}
 if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(s).then(done,legacy)}else legacy()}
function shareClose(){var d=document.getElementById("shm");if(d)d.parentNode.removeChild(d)}
function shareSys(){if(!navigator.share)return;navigator.share({title:"ندى",text:SHARE_TXT,url:SHARE_URL}).then(function(){shareClose()},function(){})}
function selUrl(){var el=document.querySelector(".shurl");if(!el||!window.getSelection)return;var r=document.createRange();r.selectNodeContents(el);var g=window.getSelection();g.removeAllRanges();g.addRange(r)}
function shareCopy(){var s=shareFull();
 function done(){toastMsg("تَمَّ نَسْخُ الرَّابِطِ")}
 function legacy(){var ta=document.createElement("textarea");ta.value=s;ta.setAttribute("readonly","");ta.style.position="fixed";ta.style.left="0";ta.style.top="0";ta.style.width="1px";ta.style.height="1px";ta.style.opacity="0";ta.style.border="0";document.body.appendChild(ta);ta.focus();try{ta.setSelectionRange(0,s.length)}catch(e){}var ok=false;try{ok=document.execCommand("copy")}catch(e){ok=false}document.body.removeChild(ta);if(ok){done()}else{selUrl();toastMsg("اضْغَطْ مَطْوِلًا عَلَى الرَّابِطِ لِتَنْسَخَهُ")}}
 if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(s).then(done,legacy)}else legacy()}
function toastMsg(m){var t=document.getElementById("tst");if(t)t.parentNode.removeChild(t);t=document.createElement("div");t.id="tst";t.className="tst";t.textContent=m;document.body.appendChild(t);setTimeout(function(){if(t.parentNode)t.parentNode.removeChild(t)},2300)}

/* ---- المسارات ---- */
let cur,timer=null;

/* ===== روابط المنهج: فيديوهات من قنوات موثوقة (بيانات في links.js) ===== */
var LK=(window.NADA_LINKS&&window.NADA_LINKS.subjects)||[];
function lkEsc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}
function lkSub(sid){for(var i=0;i<LK.length;i++){if(LK[i].id===sid)return LK[i]}return null}
function lkLess(id){for(var i=0;i<LK.length;i++){var s=LK[i];for(var j=0;j<s.chapters.length;j++){var c=s.chapters[j];for(var k=0;k<c.lessons.length;k++){if(c.lessons[k].id===id)return {s:s,c:c,l:c.lessons[k]}}}}return null}
function lkStats(){var links=0,lessons=0,chs=0;for(var i=0;i<LK.length;i++){for(var j=0;j<LK[i].chapters.length;j++){chs++;for(var k=0;k<LK[i].chapters[j].lessons.length;k++){var L=LK[i].chapters[j].lessons[k];if(L.links&&L.links.length){lessons++;links+=L.links.length}}}}return {links:links,lessons:lessons,chapters:chs,subjects:LK.length}}
function lkVid(url){var m=/[?&]v=([A-Za-z0-9_-]{11})/.exec(url||"");return m?m[1]:""}
function lkPlay(btn,url){
 try{
  var v=lkVid(url);
  if(!v){window.open(url,"_blank","noopener");return}
  var w=document.createElement("div");w.className="lkframe";
  var f=document.createElement("iframe");
  f.src="https://www.youtube-nocookie.com/embed/"+v+"?rel=0";
  f.setAttribute("allowfullscreen","");f.setAttribute("loading","lazy");
  f.setAttribute("referrerpolicy","strict-origin-when-cross-origin");
  f.setAttribute("allow","accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture");
  w.appendChild(f);
  var host=btn;while(host&&host.className&&host.className.indexOf("lkrow")<0)host=host.parentNode;
  if(!host)host=btn.parentNode;
  host.innerHTML="";host.appendChild(w);
 }catch(e){}
}
function lkRow(x){
 var en=isEN(),v=lkVid(x.url);
 var t=(x.title||"").trim()||x.channel;
 var head='<div class="lkt">'+lkEsc(t)+'</div><div class="lkc">'+lkEsc(x.channel)+'</div>';
 if(x.embed&&v){
  return '<div class="lkrow">'+head+'<div class="lkbtns"><button type="button" class="lkb" data-u="'+lkEsc(x.url)+'" onclick="lkPlay(this,this.getAttribute(\'data-u\'))">'+(en?"Play here":"شَغِّلْ هُنَا")+'</button><a class="lkb g" href="'+lkEsc(x.url)+'" target="_blank" rel="noopener">'+(en?"YouTube":"يُوتْيُوب")+'</a></div></div>';
 }
 return '<div class="lkrow">'+head+'<div class="lkbtns"><a class="lkb" href="'+lkEsc(x.url)+'" target="_blank" rel="noopener">'+(en?"Opens on YouTube":"يَتَفَتَّحُ عَلَى يُوتْيُوب")+'</a></div></div>';
}
function lkPls(c,en){
 var out=[];
 (c.playlists||[]).forEach(function(p){
  var meta=[];
  if(p.videos)meta.push(ar(p.videos)+(en?" videos":" فِيدْيُو"));
  out.push('<a class="lkpl" href="'+lkEsc(p.url)+'" target="_blank" rel="noopener"><b>'+lkEsc(p.channel)+'</b>'+(meta.length?' · '+meta.join(" · "):'')+(p.note?'<span class="lkn">'+lkEsc(p.note)+'</span>':'')+'</a>');
 });
 return out.length?'<div class="lkpls"><div class="lkplh">'+(en?"Full chapter playlists":"بلاي ليست الفصل كامل")+'</div>'+out.join("")+'</div>':'';
}
function lkChapter(s,c,open){
 var en=isEN(),rows=[],have={},n=0;
 (c.lessons||[]).forEach(function(l){
  if(!l.links||!l.links.length)return;
  have[l.id]=1;n+=l.links.length;
  rows.push('<div class="lklesson"><div class="lkl">'+lkEsc(l.title||l.id)+'</div>'+l.links.map(lkRow).join("")+'</div>');
 });
 var miss=[];
 var r=findU(s.id,c.id);
 if(r){r.u.lessons.forEach(function(l){if(!have[l.id])miss.push(l.title)})}
 var body=lkPls(c,en)+(rows.length?rows.join(""):'<div class="lkmiss">'+(en?"No lesson videos for this chapter. Use the playlists above.":"مَفِيشْ فِيدْيُوهَاتُ دُرُوسٍ لِلْفَصْلِ دَهْ. اِسْتَخْدِمْ بلاي ليست اللي فَوْق.")+'</div>')
   +(miss.length?'<div class="lkmiss">'+(en?"Lessons without their own video ("+ar(miss.length)+"): ":"دُرُوسٌ لَيْسَ لَهَا فِيدْيُو خَاصّ ("+ar(miss.length)+"): ")+lkEsc(miss.join(" · "))+'</div>':'');
 return '<details class="lkch" id="lkch-'+lkEsc(s.id)+'-'+lkEsc(c.id)+'"'+(open?' open':'')+'><summary><span>'+lkEsc(c.name)+'</span><span class="lkmeta">'+ar((c.lessons||[]).filter(function(l){return l.links&&l.links.length}).length)+'/'+ar((c.lessons||[]).length)+(en?" lessons · ":" دَرْسًا · ")+ar(n)+(en?" links":" رَابِط")+'</span></summary><div class="lkbody">'+body+'</div></details>';
}
function lkSites(s,en){
 var all=(s.sites||[]).concat(s.general||[]);
 if(!all.length)return "";
 return '<div class="lksites">'+all.map(function(x){
  return '<a class="lksite" href="'+lkEsc(x.url)+'" target="_blank" rel="noopener"><b>'+lkEsc(x.name)+'</b>'+(x.note?'<span>'+lkEsc(x.note)+'</span>':'')+'</a>';
 }).join("")+'</div>';
}
function lkNorm(s){return String(s==null?"":s).replace(/[\u064B-\u0652\u0670\u0640]/g,"").replace(/[\u0623\u0625\u0622\u0671]/g,"\u0627").replace(/\u0649/g,"\u064A").replace(/\u0629/g,"\u0647").replace(/\s+/g," ").trim().toLowerCase()}
function lkJump(id){
 var el=document.getElementById(id);if(!el)return;
 el.open=true;
 function lkOff(){try{var h=document.querySelector(".hdwrap");var b=h?h.getBoundingClientRect().bottom:0;return Math.max(b,90)+10}catch(e){return 120}}
 try{
  var r=el.getBoundingClientRect();
  var y=r.top+(window.pageYOffset||document.documentElement.scrollTop||0)-lkOff();
  window.scrollTo(0,y>0?y:0);
 }catch(e){try{el.scrollIntoView()}catch(x){}}
 setTimeout(function(){try{var o=lkOff();var r2=el.getBoundingClientRect();if(r2.top<o-6||r2.top>o+80){window.scrollTo(0,r2.top+(window.pageYOffset||0)-o)}}catch(x){}},250);
 var js=document.querySelectorAll(".lkj");
 for(var i=0;i<js.length;i++){if(js[i].getAttribute("data-t")===id)js[i].className="lkj s";else js[i].className="lkj"}
}
function lkFind(q){
 var n=lkNorm(q),en=isEN(),chs=document.querySelectorAll(".lkch"),tot=0;
 for(var i=0;i<chs.length;i++){
  var ch=chs[i],ls=ch.querySelectorAll(".lklesson"),hit=0;
  for(var j=0;j<ls.length;j++){
   var el=ls[j].querySelector(".lkl");
   var t=lkNorm(el?el.textContent:"");
   var ok=(!n)||t.indexOf(n)>=0;
   ls[j].style.display=ok?"":"none";
   if(ok)hit++;
  }
  if(!n){ch.style.display="";tot+=hit}
  else{ch.style.display=hit?"":"none";if(hit)ch.open=true;tot+=hit}
 }
 var c=document.getElementById("lkcount");
 if(c)c.textContent=n?(ar(tot)+(en?" lessons found":" دَرْسًا فِيهْ نَتِيجَة")):"";
}
function linksRoute(){
 /* [25 Dec 2026] links.js (١٤٤ كيلوبايت) بيتحمّل عند فتح القسم بس، مش مع كل فتحة للتطبيق */
 if(!window.NADA_LINKS&&!window._lkLoading){
  window._lkLoading=1;
  var sc=document.createElement("script");
  sc.src="links.js?v=1.54.112";
  sc.onload=function(){window._lkLoading=0;LK=(window.NADA_LINKS&&window.NADA_LINKS.subjects)||[];linksRoute()};
  sc.onerror=function(){window._lkLoading=0;set(document.getElementById("ttl").textContent,"<div class=\"note\">تَعَذَّرَ تَحْمِيلُ رَوَابِطِ المَنْهَجِ.</div>")};
  document.head.appendChild(sc);
  set("روابط المنهج",'<div class="note" style="text-align:center;padding:24px 12px">… جَارٍ تَحْمِيلُ رَوَابِطِ المَنْهَجِ …</div>');
  return;
 }
 var en=isEN(),st=lkStats();
 var h='<div class="hero"><div class="kick">'+(en?"VERIFIED VIDEOS, MATCHED LESSON BY LESSON":"فِيدْيُوهَاتٌ مُرَاجَعَةٌ، دَرْسٌ بِدَرْسٍ")+'</div><h1>'+(en?"CURRICULUM LINKS":"رَوَابِطُ المَنْهَجِ")+'</h1><div class="pills"><span class="pill">'+ar(st.links)+(en?" links":" رَابِطًا")+'</span><span class="pill">'+ar(st.lessons)+(en?" lessons":" دَرْسًا")+'</span><span class="pill">'+ar(st.subjects)+(en?" subjects":" مَوَادّ")+'</span></div></div>';
 var opts='';
 LK.forEach(function(s){
  var app=lkSub(s.id);
  opts+='<optgroup label="'+lkEsc(app?app.name:s.name)+'">';
  (s.chapters||[]).forEach(function(c){
   var nm=String(c.name||"").split(":")[0]||c.name;
   if(nm.length>34)nm=nm.slice(0,34)+"…";
   opts+='<option value="lkch-'+lkEsc(s.id)+'-'+lkEsc(c.id)+'">'+lkEsc(nm)+'</option>';
  });
  opts+='</optgroup>';
 });
 h+='<div class="lktools"><input id="lkq" class="lkq" type="search" autocomplete="off" placeholder="'+(en?"Search a lesson by name...":"ابْحَثْ عَنْ دَرْسٍ بِالاِسْمِ...")+'" oninput="lkFind(this.value)"><div class="lkcount" id="lkcount"></div><select class="lksel" id="lksel" aria-label="'+(en?"Jump to a chapter":"اِنْتَقِلْ لِفَصْلٍ")+'" onchange="if(this.value){lkJump(this.value);this.selectedIndex=0}"><option value="">'+(en?"Jump to a chapter…":"اِنْتَقِلْ لِفَصْلٍ…")+'</option>'+opts+'</select></div>';
 h+='<div class="note">'+(en?"Every link was opened and checked. A video that its owner blocks from embedding says so and opens on YouTube instead. Lessons with no matching video show the chapter playlist only, with no made-up link.":"كُلُّ رَابِطٍ فُتِحَ ورُوجِعَ. الفِيدْيُو الَّذِي يَمْنَعُ صَاحِبُهُ التَّضْمِينَ مَكْتُوبٌ جِوَارَهُ أَنَّهُ يُفْتَحُ عَلَى يُوتْيُوب، والدَّرْسُ الَّذِي لَا فِيدْيُو لَهُ نَعْرِضُ لَهُ قَائِمَةَ تَشْغِيلِ الفَصْلِ فَقَطْ، مِنْ دُونِ أَيِّ رَابِطٍ مُخْتَرَع.")+'</div>';
 LK.forEach(function(s){
  var app=lkSub(s.id);
  h+='<h2 class="sect">'+lkEsc(app?app.name:s.name)+'</h2>';
  h+=lkSites(s,en);
  (s.chapters||[]).forEach(function(c,i){h+=lkChapter(s,c,i===0)});
 });
 set(en?"CURRICULUM LINKS":"رَوَابِطُ المَنْهَجِ",h);
}
function lkCard(id){
 var m=lkLess(id);
 if(!m||!m.l.links||!m.l.links.length)return "";
 var en=isEN();
 var rows=m.l.links.map(lkRow).join("");
 var pl=lkPls(m.c,en);
 return '<div class="lkcard"><div class="lkhead">'+ic("sound")+' '+(en?"Videos for this lesson":"فِيدْيُوهَاتُ الدَّرْسِ")+'</div>'+rows+pl+'<a class="lkmore" href="#v">'+(en?"All curriculum links":"كُلُّ رَوَابِطِ المَنْهَجِ")+' →</a></div>';
}

function route(){
 var _bt=document.getElementById("boot");if(_bt&&_bt.parentNode)_bt.parentNode.removeChild(_bt);
 var parts=location.hash.slice(1).split("/");var r0=parts[0],a0=parts[1];
 if(r0==="d"||r0==="w"||r0==="k"||r0==="x"){ensureAll(function(){route2()});return}
 var sid=(r0==="s"||r0==="u"||r0==="e"||r0==="paper")?a0:((r0==="l"||r0==="q")?subOfLesson(a0):null);
 if((r0==="l"||r0==="q")&&sid&&!isLoaded(sid)){
  ensureSkel(sid,function(){ensureUnit(sid,unitOfLesson(a0),function(){route2()})});return}
 if(sid&&!isLoaded(sid)){
  if(r0==="s"||r0==="u"||r0==="paper"||r0==="e"){ensureSkel(sid,function(){route2()});return}
  ensureSub(sid,function(){route2()});return}
 route2();
}
function route2(){if(timer){clearInterval(timer);timer=null}
 try{/* [25 Dec 2026] أمر الأب: كل مادة تحمّل بياناتها لوحدها عند الفتح — مفيش تحميل مسبق لكل المواد */}catch(e){}
 const [r,a]=location.hash.slice(1).split("/");
 try{document.body.setAttribute("data-route",(r===""||r==="subjects")?"home":r)}catch(e){}
 ({s:subj,u:(x)=>unit(x,location.hash.slice(1).split("/")[2]||""),l:lesson,q:()=>startLesson(a),p:prog,w:ink,x:exam,d:daily,e:examStart,t:plan,k:sixty,f:stories,c:calc,g:glossary,m:manhaj,paper:paper,subjects:subjectsRoute,v:linksRoute}[r]||home)(a)}
function dose(){const T=D.tips||[];if(!T.length)return"";const d=Math.floor(new Date(today()).getTime()/DAY);return `<div class="note"><b>💡 جُرْعَةُ اليَوْمِ</b><br>${linkTerms(T[d%T.length])}</div>`}
var _openUnit=null;
function sib(id){var r=findL(id);if(!r)return null;var ls=lessonsOf(r[0]),i=ls.findIndex(function(x){return x.id===id});
 return {s:r[0],prev:i>0?ls[i-1]:null,next:(i>-1&&i<ls.length-1)?ls[i+1]:null}}
function pager(id){var o=sib(id);if(!o)return "";
 return `<div class="pager">`
 + (o.prev?`<a class="btn g" href="#l/${o.prev.id}">${ic("arrowR")} الدَّرْسُ السَّابِقُ</a>`:`<span></span>`)
 + (o.next?`<a class="btn g" href="#l/${o.next.id}">الدَّرْسُ التَّالِى ${ic("arrowL")}</a>`:`<span></span>`)
 + `</div>`}
function nextUp(){
 var dk=dueKeys();
 for(var i=0;i<dk.length;i++){var k=findK(dk[i]);if(k&&k.l)return {l:k.l,s:k.s,why:"مُرَاجَعَةٌ مُسْتَحَقَّة"}}
 for(var a=0;a<D.subjects.length;a++){var s=D.subjects[a];if(!s.ready)continue;
  var ls=lessonsOf(s);
  for(var b=0;b<ls.length;b++){var l=ls[b],ok=true;
   for(var c=0;c<nqs(l);c++){if(((S.q[l.id+"#"+c])||{}).ok!==true){ok=false;break}}
   if(!ok)return {l:l,s:s,why:"دَرْسٌ جَدِيد"}}}
 return null}
function dayCard(){var u=nextUp();if(!u)return "";
 var l=u.l,dn=0;for(var i=0;i<nqs(l);i++){if(((S.q[l.id+"#"+i])||{}).ok===true)dn++}
 var pc=Math.round(100*dn/nqs(l));
 return `<div class="day"><div class="dtop"><span class="dkick">${ic("bolt")} دَرْسُ اليَوْمِ</span><span class="dsubj">${u.s.name}</span></div>`
 +`<div class="dtitle">${ttl(l.title)}</div>`
 +`<div class="dmeta">${qc(nqs(l))} · <span>${u.why}</span></div>`
 +`<div class="bar"><i style="width:${pc}%"></i></div>`
 +`<div class="drow"><a class="btn" href="#l/${l.id}">${ic("read")} اِبْدَأِ الدَّرْسَ</a><a class="btn g" href="#q/${l.id}">${ic("pen")} اِخْتَبِرْ</a></div></div>`}
function getName(){try{var v=localStorage.getItem('nada-name');return (v===null)?null:v}catch(e){return null}}
function setName(v){try{localStorage.setItem('nada-name',v)}catch(e){}}
function greetText(){var n=getName(),en=(window.nadaLang&&window.nadaLang()==='en');if(n)return en?('Hi '+n):('أَهْلًا يَا '+n);return en?'Welcome':'أَهْلًا بِكَ'}
function greetBoard(){return greetText()}
function closeName(){var d=document.getElementById('nmov');if(d&&d.parentNode)d.parentNode.removeChild(d);if(typeof route==='function')route()}
function askName(){if(document.getElementById('nmov'))return;
 var cur=getName()||'';
 var d=document.createElement('div');d.id='nmov';d.className='nmov';
 d.innerHTML='<div class="nmcard"><h2>ما اسمك؟</h2><p class="sub">نستخدمه في الترحيب فقط، ويُحفظ على جهازك.</p><input id="nmIn" type="text" maxlength="20" dir="auto" autocomplete="off" placeholder="اكتب اسمك هنا"><div class="nmrow"><button class="btn" id="nmOk">حفظ</button><button class="btn g" id="nmSkip">تجاوز</button></div></div>';
 document.body.appendChild(d);
 var inp=d.querySelector('#nmIn');inp.value=cur;
 setTimeout(function(){try{inp.focus();inp.select()}catch(e){}},60);
 d.querySelector('#nmOk').onclick=function(){var v=(inp.value||'').trim().slice(0,20);setName(v);closeName()};
 d.querySelector('#nmSkip').onclick=function(){setName('');closeName()};
 inp.onkeydown=function(e){if(e.key==='Enter'||e.keyCode===13){e.preventDefault();d.querySelector('#nmOk').click()}};
 if(window.nadaApplyLang)nadaApplyLang();
}
function maybeAskName(){if(getName()===null)askName()}
function subjectsRoute(){home();setTimeout(function(){try{var el=document.querySelector(".hB");if(el&&el.scrollIntoView)el.scrollIntoView({behavior:"smooth",block:"start"})}catch(e){}},80)}
function home(){const n=dueKeys().length,ri=rankIdx();
 var tot=0,dn=0;D.subjects.filter(s=>s.ready).forEach(s=>{var a=allQ(s);tot+=a.length;dn+=a.filter(x=>(S.q[x.key]||{}).ok===true).length});
 var pc=tot?Math.round(100*dn/tot):0;
 set("ندى",
  `<div class="hgrid"><div class="hA">`
  +`<div class="hero2"><div class="hrow"><span class="hk"><span class="hkick">${greetText()}</span><button class="hname" onclick="askName(1)" aria-label="تغيير الاسم">${ic("pen")}</button></span><span class="hrank">${RANKS[ri][1]}</span></div>`
  +`<div class="hstats"><span class="hs">${ic("star")} ${ar(totalStars())}</span><span class="hs">${ic("flame")} ${ar(streak())}</span><span class="hs">إِتْقَان ${pz(pc)}٪</span></div>`
  +`<div class="bar"><i style="width:${pc}%"></i></div>`
  +`</div>`
  +dayCard()
  +`</div><div class="hC"><h2 class="sect">أَدَوَاتُكَ</h2><div class="tiles">`
  +`<button class="tile" onclick="location.hash='m'"><span class="ic">${ic("books")}</span><span>المَنْهَجُ<span class="sub">كُلُّ الدُّرُوسِ</span></span></button>`
  +`<button class="tile" onclick="location.hash='d'"><span class="ic">${ic("target")}</span><span>تَحَدِّى اليَوْمِ<span class="sub">٥ أَسْئِلَةٍ${n?` · ${ar(n)} <span>مُسْتَحَقَّة</span>`:""}</span></span></button>`
  +`<button class="tile" onclick="location.hash='w'"><span class="ic">${ic("pen")}</span><span>سِرُّ الحِبْرِ<span class="sub">${qc(wrongKeys().length)} <span>لِلْمُرَاجَعَةِ</span></span></span></button>`
  +`<button class="tile" onclick="location.hash='x'"><span class="ic">${ic("timer")}</span><span>وَضْعُ الِامْتِحَانِ<span class="sub">دَرَجَةٌ مِنْ ١٠٠</span></span></button>`
  +`<button class="tile" onclick="location.hash='t'"><span class="ic">${ic("calendar")}</span><span>جَدْوَلُ المُذَاكَرَةِ<span class="sub">يُوَزِّعُ الدُّرُوسَ</span></span></button>`
  +`<button class="tile" onclick="location.hash='g'"><span class="ic">${ic("books")}</span><span>قَامُوسُ نَدَى<span class="sub">${ar((D.glossary||[]).length)} مُصْطَلَحًا</span></span></button>`
  +`<button class="tile" onclick="location.hash='k'"><span class="ic">${ic("bolt")}</span><span>٦٠ ثَانِيَةً<span class="sub">٣ أَسْئِلَةٍ سَرِيعَةٍ</span></span></button>`
  +`<button class="tile" onclick="location.hash='p'"><span class="ic">${ic("chart")}</span><span>تَقَدُّمِى<span class="sub">سِلْسِلَةُ ${ar(streak())} يَوْمًا</span></span></button>`
  +`<button class="tile" onclick="location.hash='f'"><span class="ic">${ic("coffee")}</span><span>فُكَّ رِيقَكَ<span class="sub">قِصَصٌ قَصِيرَةٌ</span></span></button>`
  +`<button class="tile" onclick="location.hash='c'"><span class="ic">${ic("calc")}</span><span>حَاسِبَةُ الدَّرَجَاتِ<span class="sub">احْسِبْ مَجْمُوعَكَ</span></span></button>`
  +`</div></div><div class="hB">`
  +`<h2 class="sect">مَوَادُّكَ</h2>`
  +(()=>{if(window.NADA_TRACKS)window.NADA_TRACKS.apply(D);var card=function(s){return `<button class="card ${s.ready?"":"dim"}" onclick="location.hash='s/${s.id}'"><span class="ic">${s.icon}</span><span class="tx">${s.name}${s.note?`<div class="sub" style="opacity:.9">${s.note}</div>`:""}<div class="sub">${s.ready?(isEN()?`${drEN(lessonsOf(s).length)} · ${qcEN(allQ(s).length)} · Mastery <b dir="ltr">${pz(pct(s))}%</b>`:`${dr(lessonsOf(s).length)} · ${qc(allQ(s).length)} · إِتْقَان <b dir="ltr">${pz(pct(s))}٪</b>`):(isEN()?"COMING SOON":"قَرِيبًا")}</div>${s.ready?`<div class="bar" style="margin-top:8px"><i style="width:${pct(s)}%"></i></div>`:""}</span></button>`};
  var G=[["sci","شعبة علمي","SCIENCE TRACK"],["lit","شعبة أدبي","LITERARY TRACK"],["extra","مواد إضافية","MORE SUBJECTS"]];
  return G.map(function(g){var list=D.subjects.filter(function(s){var b=s.branch||"extra";return b===g[0]||(b==="both"&&g[0]!=="extra")});if(!list.length)return"";return `<h3 class="sect" style="margin-top:16px">${isEN()?g[2]:g[1]}</h3>`+list.map(card).join("");}).join("");})()
  +`</div></div>`
  +dose())}
var BD=null,BDS=[],BI=0,BSPEAK=false,BMAN=null,BAU=null,BID=null,BVER=1,BVOICE=null,BMODE="",BMAP=null,BTOTAL=0,BNAUD=0;
var BEN2=0,BNMAN=null,BNMAP=null,BNSPK=0,BNI=0,BNVER=1;
var LSEN=0,LSAUD=null,LSOK=0;
var WB_T={"nawasikh":[0.3,1.88,9.1,20.77,25.28,29.82,35.17,43.48,47.2,53.28,58.87,63.95,72.23,74.23,78.11,81.86,85.92,93.44,101.06,104.27,107.3,116.31,125.26,133.2,138.46,143.0,146.8,152.14,161.05,164.83,173.12,181.66,183.68,188.87,193.18,201.28,204.99,205.97,208.28,211.25,218.83,227.09],"mamnu":[0.28,11.52,15.02,21.54,33.98,36.32,51.1,63.08,69.34,76.03,83.37,88.33,96.01,108.33,113.56,117.27,126.8,128.92,140.19,149.75,161.18],"fil":[0.25,3.14,5.47,12.58,22.55,24.39,27.2,35.02,39.71,46.47,49.78,57.78,63.42,64.87,72.53,79.5,88.64,90.52,91.67,98.83,109.85,115.92,124.24,126.07,130.22,134.7,139.17,143.15,144.9,150.7,158.4,165.89],"adawat":[0.28,5.57,13.26,15.9,23.48,25.72,29.23,43.36,50.11,58.98,66.55,76.46,78.52,80.47,89.29,90.54,97.6,105.56,108.76,116.48,126.01,128.55,136.15,140.56,150.23,158.07,161.4,162.34,164.8,170.14,177.84,187.61,190.18,198.59,201.46,210.54,213.95,218.18,222.6],"ism":[0.29,1.89,10.46,11.28,12.47,17.6,21.86,25.94,33.84,35.97,38.01,40.9,43.98,46.02,48.94,52.06,58.69,62.49,71.56,76.61,83.3,87.12],"hamza":[0.22,7.56,9.15,15.17,24.44,28.48,36.47,41.67,49.92,55.14,61.42,63.86,66.07,73.96,80.56,89.66,94.93,96.76,106.28,109.41,117.76],"abniya1":[0.2,1.69,11.06,15.72,25.61,27.94,38.49,42.93,48.46,51.8,61.09,72.33,73.38,81.97,86.26,89.38,98.08,101.37,107.7,116.23,123.59,127.87,131.47,136.42,144.57,146.37,157.13,158.24,170.94,176.79,184.26,193.07],"abniya2":[0.22,4.13,11.39,22.0,28.39,37.45,38.83,48.67,54.96,62.39,66.27,71.61,80.6,90.18,101.96,103.81,105.32,112.65,124.02,134.97,138.51,147.75,155.12,164.7]};
function ttl(t){var s=String(t||"");var seg=s.split(/\s+\u2014\s+/);
 if(seg.length===2){var A=/[\u0621-\u064A]/,L=/[A-Za-z]/,a=seg[0],b=seg[1];
  if(A.test(a)&&!L.test(a)&&L.test(b)&&!A.test(b)){
   return '<span style="display:block">'+a+'</span><span style="display:block;direction:ltr;text-align:center">'+b+'</span>'}}
 return isoT(s)}
function isoT(t){return String(t||"").replace(/([A-Za-z\u00C0-\u024F][A-Za-z0-9\u00C0-\u024F .,'’\-_&\/:;!?()\[\]]*[A-Za-z0-9\u00C0-\u024F.!?)])/g,"<bdi>$1</bdi>")}
function bdLtr(s){return /[A-Za-z\u0621-\u064A\u066E-\u06D3\u06FA-\u06FF]/.test(s||"")}
function bdSentences(l){var out=[];(l.body||[]).forEach(function(b){var k=b[0],t=b[1];var _bv=(l.bdv||1);
 if(k=="goals")return;
 if(k=="h"){out.push({h:1,t:t,hid:bdLtr(t)?0:1});return}
 if(k=="note")t="▪ "+t;
 var parts;
 if(!l.bdold&&/<[a-zA-Z\/]/.test(t)){parts=[];t.split(/<br\s*\/?>/i).forEach(function(s){s=s.replace(/<[^>]*>/g," ").replace(/&nbsp;/gi," ").replace(/\s+/g," ").trim();if(s)parts.push(s)})}
 else{var _t=String(t),_bv=(l.bdv||1);if(_bv>=2)_t=_t.replace(_bv>=3?/([0-9\u0660-\u0669\u06F0-\u06F9])\.([0-9\u0660-\u0669\u06F0-\u06F9])/g:/(\d)\.(\d)/g,"$1\u0001$2");if(_bv>=8)_t=_t.replace(/([\u0621-\u064A])\.(?=[A-Za-z\u0621-\u064A])/g,"$1\u0001");if(_bv>=9){_t=_t.replace(/\b(Dr|Mr|Mrs|Ms|Prof|St|vs|etc|Jr|Sr|[a-hA-H])\.(?=\s)/g,"$1\u0001");_t=_t.replace(/\.{2,}/g,function(mm){return mm.replace(/\./g,"\u0001")})}parts=(_t.match(/[^.!؟…]+[.!؟…]*/g)||[_t]);if(_bv>=2)parts=parts.map(function(z){return z.split("\u0001").join(".")})}
 parts.forEach(function(x){x=(x||"").trim();if(!x)return;
  var pv2=out.length?out[out.length-1]:null;
  if(!l.bdold&&!/[0-9A-Za-z\u0621-\u064A\u0660-\u0669\u06F0-\u06F9]/.test(x)&&pv2&&!pv2.h){var _sp=(_bv>=9&&/^["'”»\)\]]/.test(x))?"":" ";pv2.t=(pv2.t+_sp+x).trim();pv2.hid=bdLtr(pv2.t)?0:1;return}
  if(_bv>=7&&!l.bdold&&pv2&&!pv2.h&&/^[A-Za-z][\s،,]/.test(x)&&/(^|[\s.])[A-Za-z][.]$/.test(String(pv2.t).replace(/<[^>]*>/g,"").trim())){pv2.t=String(pv2.t).trim()+x;pv2.hid=bdLtr(pv2.t)?0:1;return}
  if(_bv>=6&&!l.bdold&&pv2&&!pv2.h&&/^[A-Za-z]{1,3}(\.[A-Za-z]{1,3})*[.]$/.test(x)&&/[A-Za-z][.]$/.test(String(pv2.t).replace(/<[^>]*>/g,"").trim())){pv2.t=String(pv2.t).trim()+x;pv2.hid=bdLtr(pv2.t)?0:1;return}
  if(_bv>=5&&!l.bdold&&pv2&&!pv2.h&&/^[A-Za-z]{1,3}[.]$/.test(x)&&/^[A-Za-z]{1,3}[.]$/.test(String(pv2.t).replace(/<[^>]*>/g,"").trim())){pv2.t=String(pv2.t).trim()+x;pv2.hid=bdLtr(pv2.t)?0:1;return}
  if(_bv>=4&&!l.bdold&&pv2&&!pv2.h&&/^[A-Za-z0-9().\/]{1,4}$/.test(x)&&/[A-Za-z]/.test(x)&&/[.!؟]$/.test(pv2.t)&&(/[\u0621-\u064A\u06FA-\u06FF]/.test(pv2.t)||pv2.t.length>12)){pv2.t=(pv2.t+" "+x).trim();pv2.hid=bdLtr(pv2.t)?0:1;return}
  if(_bv>=4&&!l.bdold&&pv2&&!pv2.h&&!/[0-9\u0660-\u0669\u06F0-\u06F9]/.test(x)&&/^[\u0621-\u064A\u066E-\u06D3]{1,4}[.!؟]?$/.test(x.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,""))&&/[0-9\u0660-\u0669\u06F0-\u06F9]/.test(pv2.t)&&/[.!؟]$/.test(pv2.t)){pv2.t=(pv2.t+" "+x).trim();pv2.hid=bdLtr(pv2.t)?0:1;return}
  out.push({h:0,t:x,hid:bdLtr(x)?0:1})})});
 for(var _q=1;_q<out.length;_q++){var _p=out[_q-1],_c=out[_q];if(_p.h||_c.h)continue;var _pt=String(_p.t),_ct=String(_c.t);if(_ct.charAt(0)==='\u00bb'&&_ct.replace(/^\u00bb\s*/,'').length>2&&(_pt.split('\u00ab').length-1)>(_pt.split('\u00bb').length-1)){_p.t=_pt+'\u00bb';_c.t=_ct.replace(/^\u00bb\s*/,'').replace(/^\u060c\s*/,'')}}
 return out}
var AUDIO_BASE="";
var ABASES={},ABASE_P=null;
function _abaseFill(){
  /* روابط الصوت بتيجي من audio-base.js (window.NADA_AUDIO_BASE) — مفيش أي رابط ثابت هنا */
  var m=(typeof window!=="undefined"&&window.NADA_AUDIO_BASE)||{};
  for(var k in m){ if(m[k])ABASES[k]=String(m[k]).replace(/\/+$/,""); }
  if(!AUDIO_BASE && typeof window!=="undefined" && window.NADA_AUDIO_DEFAULT) AUDIO_BASE=String(window.NADA_AUDIO_DEFAULT).replace(/\/+$/,"");
  return ABASES;
}
function abase(){return Promise.resolve(_abaseFill())}
function aroot(id){
  /* المفتاح من أول حروف المعرّف: hist1-1 → hist · geog1-0 → geog · ism → arabic */
  _abaseFill();
  var s=String(id||""), keys=Object.keys(ABASES).sort(function(a,b){return b.length-a.length}), i, k;
  for(i=0;i<keys.length;i++){ k=keys[i]; if(s===k||s.indexOf(k)===0) return ABASES[k]; }
  return ABASES[s]||AUDIO_BASE||"";
}
function au(p){var i=p.indexOf("/");var id=i<0?p:p.slice(0,i);return aroot(id)+"/audio/"+p}
function afetch(p,o){return Promise.resolve({ok:false,status:0,json:function(){return Promise.resolve(null)}})}
function bdSW(){try{if(!navigator.serviceWorker)return;navigator.serviceWorker.register("sw.js",{scope:"./"}).catch(function(){})}catch(e){}}
function bdReady(){var st=$("bdst");if(!st||BSPEAK)return;
 st.textContent=isEN()?("Ready — "+(BMAP?(BMAP.length+" sentences"):(BMAN?BMAN.count+" sentences":"..."))):("جاهِز — "+(BMAP?bdN(BMAP.length)+" جُملَة مَسموعَة":(BMAN?BMAN.count+" جُملَة":"...")))}
function bdBidi(t){t=String(t).replace(/\s*([=\u00f7\u00d7\/])\s*/g,'\u00A0$1\u00A0');return String(t).split(/(<[^>]*>)/).map(function(s){if(/^</.test(s))return s;return s.replace(/(\([A-Za-z0-9][^()\u0621-\u064A]{0,40}\)|[A-Za-z0-9][A-Za-z0-9 .,:;!?'\"\/&%+=\u00d7\u00f7\-]{0,60}[A-Za-z0-9)]?)/g,function(m){return '\u200E<span dir="ltr"'+((m.length<=24&&/[=\u00f7\u00d7\/\u221a\u03bb%]/.test(m))?' class="ltrn"':'')+'>'+m+'</span>\u200E'});}).join('')}
function bdInit(id){var r=findL(id);if(!r)return;var l=r[1];var prev=window._BID;window._BID=id;BDS=bdSentences(l);BID=id;BMAP=null;BTOTAL=0;BNAUD=0;BEN2=l.enaudio?1:0;bnReset();LSEN=l.lsen?1:0;lsReset();
 var FXOFF=0;if(FX[id]){BDS.unshift({h:1,t:FX[id]});FXOFF=1}
 var bd=$("bdlines");if(!bd)return;
 bd.innerHTML=BDS.map(function(p,i){
  var hx=p.hid?" bdhide":"";
  var _pt2=String(p.t).replace(/<[^>]*>/g,"");var _fm=_pt2.match(/[A-Za-z\u0621-\u064A\u066E-\u06D3\u06FA-\u06FF]/);var _fl=!!_fm&&/[A-Za-z]/.test(_fm[0]);var dr=(!BDAR.test(_pt2))?' dir="ltr" style="text-align:right"':'';
  return p.h?'<div class="bdh'+hx+'" data-i="'+i+'"'+dr+'>'+bdBidi(p.t)+'</div>':'<div class="bds'+hx+'" data-i="'+i+'"'+dr+'>'+bdBidi(p.t)+'</div>'}).join("");
 var keep=!!(prev&&prev===id&&window._BDAU&&!window._BDAU.paused);
 BD={id:id,n:BDS.length};if(!keep)BI=0;
 if(keep){BAU=window._BDAU}else{BMAN=null;BAU=null}
 bdHi(keep?BI:-1);
 if(BEN2)bnMount();
 if(LSEN)lsMount();
 afetch(id+"/map.json",{cache:"no-cache"}).then(function(r){return r.ok?r.json():null}).then(function(m){
  if(!m||!m.spoken||!m.spoken.length)return;
  var mm=[],q,v;
  for(q=0;q<m.spoken.length;q++){v=(m.spoken[q]|0)-1;if(v<0||v>=BDS.length-FXOFF)return;mm.push(v+FXOFF)}
  BMAP=mm;BTOTAL=(m.total||(BDS.length-FXOFF));
  var els=$("bdlines").children,sp={},k;
  for(k=0;k<mm.length;k++)sp[mm[k]]=1;
  for(k=0;k<els.length;k++){els[k].classList.remove("bdhide");els[k].classList.remove("bdmute");if(!BEN2&&!sp[k]){var _mt=String((BDS[k]&&BDS[k].t)||"").replace(/<[^>]*>/g,"");if(/[\u0621-\u064A\u066E-\u06D3\u06FA-\u06FF]{2,}/.test(_mt))els[k].classList.add("bdmute")}}
  if(!BSPEAK){bdHi(mm[0]);bdReady()}
 }).catch(function(){});
 afetch(id+"/index.json",{cache:"no-cache"}).then(function(r){return r.ok?r.json():null}).then(function(j){
  if(!j||!j.files||!j.files.length){bdNoAudio();return}
  BMAN=j;BVER=(j.v||1);var a=document.createElement("audio");a.preload="auto";a.id="bdau";
  a.addEventListener("ended",function(){if(!BSPEAK)return;BI++;setTimeout(bdPlayIdx,0)});
  a.addEventListener("error",function(){if(!BSPEAK)return;BI++;bdPlayIdx()});
  a.addEventListener("timeupdate",function(){var _b=document.getElementById("bdbar");if(!_b)return;if(a.duration>0){_b.style.width=(100*a.currentTime/a.duration).toFixed(1)+"%"}else{_b.style.width="0%"}});
  document.body.appendChild(a);BAU=a;
  bdReady();
 }).catch(function(){bdNoAudio()})}
function bdFit(){var bd=$("bdlines");if(!bd)return;var els=bd.children;if(!els.length)return;
 var cs=getComputedStyle(bd);
 var budget=parseFloat(bd.getAttribute("data-bud"))||0;
 if(!budget){var b0=Math.max(parseFloat(cs.height)||0,parseFloat(cs.maxHeight)||0,bd.clientHeight||0);if(!b0||b0<150)return;budget=b0;bd.setAttribute("data-bud",budget)}
 var k;
 for(k=0;k<els.length;k++){if(els[k].style.marginBottom)els[k].style.marginBottom=""}
 var st=bd.scrollTop,top=0,best=1e9;
 for(k=0;k<els.length;k++){var d=Math.abs(els[k].offsetTop-st);if(d<best){best=d;top=k}}
 function oh(e){return e.offsetHeight+(parseFloat(getComputedStyle(e).marginBottom)||0)}
 var h=0,j=top,cnt=0;
 for(;j<els.length;j++){var o=oh(els[j]);if(h>0&&h+o>budget+0.5)break;h+=o;cnt++}
 while(top>0&&h<budget-0.5){var o2=oh(els[top-1]);if(h+o2>budget+0.5)break;h+=o2;top--;cnt++}
 if(h<=0)h=budget;
 if(h<budget-1&&cnt>=2){var extra=(budget-h)/(cnt-1);for(k=top;k<top+cnt-1;k++){var mb=parseFloat(getComputedStyle(els[k]).marginBottom)||0;els[k].style.marginBottom=(mb+extra).toFixed(2)+"px"}h=budget}
 bd.style.height=h+"px";bd.style.maxHeight=h+"px";bd.style.minHeight="0px";
 bd.scrollTop=els[top].offsetTop}
function bdHi(i){var bd=$("bdlines");if(!bd)return;
 var els=bd.children,hid=false;
 for(var k=0;k<els.length;k++){els[k].classList.toggle("cur",k===i);if(k===i&&els[k].classList.contains("bdhide"))hid=true}
 if(i>=0&&els[i]&&!hid){var el=els[i];bd.scrollTop=(el.offsetHeight<=bd.clientHeight)?Math.max(0,el.offsetTop-bd.clientHeight/2+el.offsetHeight/2):Math.max(0,el.offsetTop-10)}
 bdFit();
 var st=$("bdst");if(st&&i>=0){if(BMAP){st.textContent=isEN()?((BI+1)+" of "+BMAP.length+" spoken · "+BTOTAL+" lines"):(bdN(BI+1)+" من "+bdN(BMAP.length)+" مَسموع · "+bdN(BTOTAL)+" سطر")}else{st.textContent=(i+1)+" / "+BDS.length}}}
document.addEventListener("scrollend",function(e){if(e&&e.target&&e.target.id==="bdlines")bdFit()},true);
function bdUrl(f){return au(BID+"/"+f.f)+"?v="+BVER}
function bdAhead(){if(!BMAN||!BMAN.files)return;
 for(var k=BI+1;k<=BI+5&&k<BMAN.files.length;k++){
  (function(u){try{fetch(u,{cache:"force-cache"}).catch(function(){})}catch(e){}})(bdUrl(BMAN.files[k]))
 }}
function bdPlayIdx(){if(!BMAN||!BAU)return;
 if(BMAP&&BI>=BMAP.length){bdStop();return}
 if(BI>=BMAN.files.length){bdStop();return}
 bdHi(BMAP?BMAP[BI]:BI);
 var f=BMAN.files[BI];
 BAU.src=bdUrl(f);
 var pr=BAU.play();if(pr&&pr.catch)pr.catch(function(e){var n=(e&&e.name)||"";if(n==="NotAllowedError")bdStop()});
 bdAhead();
}
function bdPick(v){
 /* الأفضلية: صوت عربي رجالي بالاسم، ثم أي صوت عربي مصري، ثم أي صوت عربي موجود */
 var ar=[],i;for(i=0;i<v.length;i++){if((v[i].lang||"").toLowerCase().indexOf("ar")===0)ar.push(v[i])}
 if(!ar.length)return null;
 var male=/maged|naayf|hamed|majed|karim|omar|male|رجل|ذكوري|ذكر/i;
 for(i=0;i<ar.length;i++){if(male.test(ar[i].name||""))return ar[i]}
 for(i=0;i<ar.length;i++){if(/^ar[-_]?eg/i.test(ar[i].lang||""))return ar[i]}
 return ar[0];
}
function bdVoiceGet(cb){
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return cb(null);
 var v=[];try{v=speechSynthesis.getVoices()||[]}catch(e){}
 if(v.length)return cb(bdPick(v));
 var done=false;
 function fire(){if(done)return;done=true;try{speechSynthesis.onvoiceschanged=null}catch(e){}
  var w=[];try{w=speechSynthesis.getVoices()||[]}catch(e){};cb(bdPick(w))}
 try{speechSynthesis.onvoiceschanged=fire}catch(e){}
 setTimeout(fire,1500)}
function bdNoAudio(){BNAUD=1;var b=$("bdpp");if(b){b.disabled=true;b.style.background="rgba(255,255,255,.14)";b.style.color="#f2ecc9";b.style.border="1px solid rgba(255,255,255,.28)";b.style.boxShadow="none";b.textContent=isEN()?"Audio is still being recorded":"الصَّوْتُ قَيْدُ التَّسْجِيل"}var st=$("bdst");if(st)st.textContent=isEN()?"Audio coming soon":"قَيْدُ التَّسْجِيل"}
function bdPlay(){if(!BD)return;
 if(BNAUD)return;
 if(BNSPK)bnStop();
 if(BSPEAK){bdStop();return}
 var st=$("bdst");
 if(BMAN&&BMAN.files&&BMAN.files.length){bdFilePlay(st);return}
 bdVoiceGet(function(v){
  if(BSPEAK)return;
  if(v){BVOICE=v;BMODE="voice";BSPEAK=true;bdSetBtn();BI=0;bdSpeakNext();return}
  BVOICE=null;if(bdRecOk()){BMODE="rec";bdRecPlay();return}
  bdFilePlay(st)})}
function bdSpeakNext(){if(!BSPEAK)return;
 if(BI>=BDS.length){bdStop();return}
 var p=BDS[BI],k=BI,lit=false;
 var u=new SpeechSynthesisUtterance(p.t);u.lang="ar-EG";u.rate=0.9;
 u.onstart=function(){lit=true;bdHi(k)};
 u.onend=function(){if(!BSPEAK)return;BI++;bdSpeakNext()};
 u.onerror=function(){if(!BSPEAK)return;BI++;bdSpeakNext()};
 window._BSU=u;
 setTimeout(function(){
  if(lit||!BSPEAK||window._BSU!==u)return;
  var spk=false;try{spk=speechSynthesis.speaking}catch(e){}
  if(spk)return;
  BSPEAK=false;try{speechSynthesis.cancel()}catch(e){}
  if(bdRecOk()){BMODE="rec";bdRecPlay()}else bdFilePlay($("bdst"))},2200);
 try{speechSynthesis.speak(u)}catch(e){
  BSPEAK=false;if(bdRecOk()){BMODE="rec";bdRecPlay()}else bdFilePlay($("bdst"))}}
function bdRecOk(){return !!(WB_T[BID]&&WB_T[BID].length)}
function bdRecPlay(){
 if(!BAU){var a=document.createElement("audio");a.id="bdau";a.preload="auto";document.body.appendChild(a);BAU=a;
  a.addEventListener("timeupdate",function(){bdSyncRec(a.currentTime)});
  a.addEventListener("ended",function(){bdStop()});
  a.addEventListener("error",function(){if(BMODE==="rec"){BMODE="";bdFilePlay($("bdst"))}})}
 BSPEAK=true;bdSetBtn();BMODE="rec";BI=0;bdHi(0);
 window._BDAU=BAU;
 if(!window._BDT)window._BDT=setInterval(function(){try{var el=window._BDAU;if(BSPEAK&&BMODE==="rec"&&el&&el.duration)bdSyncRec(el.currentTime)}catch(e){}},300);
 try{BAU.src=au(BID+".mp3");var pr=BAU.play();if(pr&&pr.catch)pr.catch(function(){BMODE="";bdFilePlay($("bdst"))})}catch(e){BMODE="";bdFilePlay($("bdst"))}}
function bdSyncRec(t){var ts=WB_T[BID];if(!ts)return;var k=0;
 for(var i=0;i<ts.length;i++){if(t>=ts[i])k=i;else break}
 if(k!==BI){BI=k;bdHi(k)}}
function bdFilePlay(st){
 if(!BMAN||!BAU){if(st)st.textContent=isEN()?"The audio for this lesson is not ready yet — the written explanation is below":"الصَّوْتُ لَمْ يُجَهَّزْ لِهَذَا الدَّرْسِ بَعْدُ — الشَّرْحُ مَكْتُوبٌ تَحْتَ";bdHi(0);return}
 BMODE="file";BSPEAK=true;bdSetBtn();if(BI>=BMAN.files.length)BI=0;bdPlayIdx()}
function bnUrl(f){return au(BID+"/en/"+f.f)+"?v="+BNVER}
function bnReset(){BNMAN=null;BNMAP=null;BNI=0;BNVER=1;BNSPK=0;try{if(window._BNU){window._BNU.pause();window._BNU.removeAttribute("src")}}catch(e){}}
function lsReset(){LSOK=0;try{if(LSAUD){LSAUD.pause();LSAUD.removeAttribute("src")}}catch(e){}LSAUD=null;var b=document.getElementById("lspp");if(b&&b.parentNode)b.parentNode.removeChild(b)}
function lsMount(){var c=document.querySelector(".bdctl");if(!c||document.getElementById("lspp"))return;
 var b=document.createElement("button");b.id="lspp";b.type="button";b.onclick=lsPlay;b.disabled=true;
 b.innerHTML=isEN()?"▶ Listening passage":"▶ اسْمَعْ مَقْطَعَ الاسْتِمَاع";c.appendChild(b);
 afetch(BID+"/listen.json",{cache:"no-cache"}).then(function(r){return r.ok?r.json():null}).then(function(j){
  var bb=document.getElementById("lspp");if(!bb)return;
  if(!j||!j.d){bb.innerHTML=isEN()?"Listening passage is still being recorded":"مَقْطَعُ الاسْتِمَاعِ لِسَهْ بَيِتْسَجَّلْ";return}
  LSOK=1;bb.disabled=false;LSEN=1})}
function lsPlay(){if(!LSOK)return;
 if(LSAUD&&!LSAUD.paused){LSAUD.pause();var b=document.getElementById("lspp");if(b)b.innerHTML=isEN()?"▶ Listening passage":"▶ اسْمَعْ مَقْطَعَ الاسْتِمَاع";return}
 try{bdStop()}catch(e){}try{if(BNAUD)bdNoAudio()}catch(e){}try{if(BNSPK)bnStop()}catch(e){}
 if(!LSAUD){LSAUD=document.createElement("audio");LSAUD.preload="auto";LSAUD.id="lsau";
  LSAUD.addEventListener("ended",function(){var b=document.getElementById("lspp");if(b)b.innerHTML=isEN()?"▶ Listening passage":"▶ اسْمَعْ مَقْطَعَ الاسْتِمَاع"});
  document.body.appendChild(LSAUD);LSAUD.src=au(BID+"/listen.mp3")}
 var b2=document.getElementById("lspp");if(b2)b2.innerHTML=isEN()?"⏸ Stop":"⏸ إِيقَاف";
 var pr=LSAUD.play();if(pr&&pr.catch)pr.catch(function(){});
 var st=document.getElementById("bdst");if(st)st.textContent=isEN()?"Listening passage playing":"بَيِشْغَلْ مَقْطَعُ الاسْتِمَاع"}
function bnMount(){var c=document.querySelector(".bdctl");if(!c||$("bnpp"))return;
 var b=document.createElement("button");b.id="bnpp";b.type="button";b.onclick=bnPlay;
 c.insertBefore(b,c.children[1]||null);bdSetBtn();bnLoad()}
function bnLoad(){afetch(BID+"/en/index.json",{cache:"no-cache"}).then(function(r){return r.ok?r.json():null}).then(function(j){
 var b=$("bnpp");if(!b)return;
 if(!j||!j.files||!j.files.length){b.disabled=true;b.textContent=isEN()?"Pronunciation is still being recorded":"النُّطْقُ لِسَهْ بَيِتْسَجَّلْ";return}
 BNMAN=j;BNVER=(j.v||1);b.disabled=false;b.innerHTML=isEN()?"▶ English pronunciation":"▶ اسْمَعْ النُّطْق الإِنْجِلِيزِيّ";
 return afetch(BID+"/en/map.json",{cache:"no-cache"}).then(function(r){return r.ok?r.json():null}).then(function(m){
  if(!m||!m.spoken||!m.spoken.length)return;var mm=[],q,v;
  for(q=0;q<m.spoken.length;q++){v=(m.spoken[q]|0)-1;if(v<0||v>=BDS.length)return;mm.push(v)}BNMAP=mm})}).catch(function(){})}
function bnHi(i){var bd=$("bdlines");if(!bd)return;var els=bd.children,k;
 for(k=0;k<els.length;k++)els[k].classList.toggle("cur",k===i);
 if(i>=0&&els[i]){var _el=els[i];bd.scrollTop=(_el.offsetHeight<=bd.clientHeight)?Math.max(0,_el.offsetTop-bd.clientHeight/2+_el.offsetHeight/2):Math.max(0,_el.offsetTop-10)}
 var st=$("bdst");if(st&&i>=0)st.textContent=isEN()?("Pronunciation "+(BNI+1)+" of "+(BNMAP?BNMAP.length:0)):(bdN(BNI+1)+" من "+bdN(BNMAP?BNMAP.length:0)+" سطر نُطق")}
function bnStop(){BNSPK=0;try{if(window._BNU)window._BNU.pause()}catch(e){}
 var b=$("bnpp");if(b&&!b.disabled)b.innerHTML=isEN()?"▶ English pronunciation":"▶ اسْمَعْ النُّطْق الإِنْجِلِيزِيّ";bdSetBtn()}
function bnPlay(){if(!BD||!BNMAN||!BNMAN.files||!BNMAN.files.length)return;
 if(BNSPK){bnStop();return}
 bdStop();BNSPK=1;BNI=0;var b=$("bnpp");if(b)b.innerHTML=isEN()?"⏸ Stop":"⏸ إِيقَاف";bnIdx()}
function bnIdx(){if(!BNSPK)return;
 if(!BNMAN||BNI>=BNMAN.files.length){bnStop();return}
 if(BNMAP&&BNI>=BNMAP.length){bnStop();return}
 bnHi(BNMAP?BNMAP[BNI]:BNI);
 var a=window._BNU;
 if(!a){a=document.createElement("audio");a.id="bdau2";a.preload="auto";
  a.addEventListener("ended",function(){if(!BNSPK)return;BNI++;setTimeout(bnIdx,0)});
  a.addEventListener("error",function(){if(!BNSPK)return;BNI++;bnIdx()});
  document.body.appendChild(a);window._BNU=a}
 a.src=bnUrl(BNMAN.files[BNI]);var pr=a.play();if(pr&&pr.catch)pr.catch(function(){bnStop()})}
function bdStop(){BSPEAK=false;try{if(window._BDT){clearInterval(window._BDT);window._BDT=null}}catch(e){}try{if(window.speechSynthesis)speechSynthesis.cancel()}catch(e){}try{if(BAU){BAU.pause()}}catch(e){}BMODE="";bdSetBtn()}
function bdSetBtn(){var b=$("bdpp");if(!b)return;b.setAttribute("aria-label",isEN()?(BSPEAK?"Stop":"Play lesson audio"):(BSPEAK?"إيقاف":"تشغيل صوت الدرس"));b.title=b.getAttribute("aria-label");b.innerHTML=BSPEAK?"⏸":"▶"}
function bdSync(){}

function wire(){}
function manhaj(){_openUnit=(function(){try{var u=nextUp();return u&&u.l?u.l.id:null}catch(e){return null}})();const subs=D.subjects,open=subs.filter(s=>s.ready);
 const tl=open.reduce((a,s)=>a+lessonsOf(s).length,0),tq=open.reduce((a,s)=>a+allQ(s).length,0);
 let h=`<div class="hero"><div class="kick">كُلُّ المُقَرَّرِ فِى مَكَانٍ وَاحِدٍ</div><h1>المَنْهَجُ</h1><div class="pills"><span class="pill">${ar(open.length)} مَادَّةٌ مُتَاحَة</span><span class="pill">${dr(tl)}</span><span class="pill">${qc(tq)}</span></div></div>`;
 subs.forEach(s=>{
  h+=`<h2 class="sect">${s.name}${s.ready?`<span class="sub" style="font-weight:400"> · ${unitsMeta(s)}</span>`:`<span class="sub" style="font-weight:400"> · قَرِيبًا</span>`}</h2>`;
  if(!s.ready){h+=`<div class="card dim"><span class="ic">${ic("timer")}</span><span class="tx">قَيْدُ الإِعْدَادِ<div class="sub">لَمْ تُضَفْ هَذِهِ المَادَّةُ بَعْدُ</div></span></div>`;return}
  h+=paperLink(s)+'<div class="ustack">'+s.units.map((u,i)=>unitCard(s,u,i)).join("")+'</div>';
  if(s.id==="arabic")h+=`<div class="note">العَرَبِيَّةُ كَامِلَةٌ عَلَى كِتَابِ الوِزَارَةِ 2026/2027: النَّحْوُ وَالقِرَاءَةُ وَالأَدَبُ وَالبَلَاغَةُ وَالنَّثْرُ.</div>`;
 });
 set("المَنْهَجُ",h)}

function findU(sid,uid){var s=D.subjects.find(x=>x.id==sid);if(!s)return null;var u=s.units.find(x=>x.id==uid);return u?{s:s,u:u}:null}
function lstat(l){var p=P[l.id]||{},n=nqs(l),ok=0;for(var i=0;i<n;i++){if(((S.q[l.id+"#"+i])||{}).ok===true)ok++}
 var _en=uiEN();
 if(p.done)return {k:"done",t:_en?"Completed":"مُكْتَمِل"};
 if(ok>0||p.best!=null)return {k:"doing",t:_en?"In progress":"جَارٍ"};
 return {k:"new",t:_en?"Not started":"لَمْ يَبْدَأ"}}
function unitCard(s,u,i){var n=u.lessons.length,tq=u.lessons.reduce((a,l)=>a+nqs(l),0),pc=upct(u),dn=u.lessons.filter(l=>P[l.id]&&P[l.id].done).length;
 var op=(typeof _openUnit!=="undefined"&&_openUnit&&u.lessons.some(l=>l.id===_openUnit))?" open":"";
 return `<details class="ucard"${op}><summary><div class="utop"><span class="unum">${ar(i+1)}</span><span class="uname">${u.name}<div class="umeta"><span>${dr(n)}</span><span>${qc(tq)}</span><span><span dir="ltr">${ar(dn)}/${ar(n)}</span><span class="gsp">&#160;</span>مُكْتَمِل</span></div></span><span class="uchev">${ic("arrowL")}</span></div><div class="uprog"><div class="bar"><i style="width:${pc}%"></i></div><b>${pz(pc)}٪</b></div></summary><div class="uless"><div class="lgrid">${u.lessons.map((l,k)=>lessonRow(l,k)).join("")}</div><a class="btn g" style="margin-top:12px" href="#u/${s.id}/${u.id}">${ic("books")} صَفْحَةُ البَاب</a></div></details>`}
function lessonRow(l,i){var st=lstat(l),p=P[l.id]||{},n=nqs(l);
 return `<button class="card" onclick="location.hash='l/${l.id}'"><span class="ic num">${ar(i+1)}</span><span class="tx">${isoT(l.title)}<div class="sub" style="margin-top:7px"><span class="st ${st.k}">${st.t}</span> · ${qc(n)}${p.best!=null?` · أَفْضَلُ نَتِيجَةٍ <span dir="ltr">${ar(p.best)}/${ar(n)}</span>`:""}</div></span></button>`}

/* ===== الترمين (٢٥ ديسمبر) — المادة اللي ليها term بتتعرض بالترم، والافتراضي الترم التاني ===== */
var _termSel={};
function subjTerms(s){var t={};(s.units||[]).forEach(function(u){if(u.term)t[String(u.term)]=1});return Object.keys(t).sort()}
function curTerm(s){var ts=subjTerms(s);if(!ts.length)return null;var sel=_termSel[s.id];if(sel&&ts.indexOf(String(sel))>=0)return String(sel);return ts.indexOf("2")>=0?"2":ts[ts.length-1]}
function shownUnits(s){var t=curTerm(s);if(!t)return s.units;return s.units.filter(function(u){return !u.term||String(u.term)===t})}
function termBar(s){var ts=subjTerms(s);if(!ts.length)return "";var sel=curTerm(s);
 var nm={"1":"التَّرْمُ الأَوَّلُ (مُرَاجَعَة)","2":"التَّرْمُ الثَّانِى"};
 return '<div class="termbar">'+ts.map(function(t){
  return '<button class="tbtn'+(t===sel?' on':'')+'" onclick="setTerm(\''+s.id+'\',\''+t+'\')">'+(isEN()?("Term "+t):(nm[t]||t))+'</button>'
 }).join("")+'</div>'}
function setTerm(sid,t){_termSel[sid]=String(t);route2()}
function subj(id){_openUnit=(function(){try{var u=nextUp();return u&&u.l?u.l.id:null}catch(e){return null}})();const s=D.subjects.find(x=>x.id==id);if(!s){location.hash="";return home()}if(!s.ready)return set(s.name,'<div class="note">هَذِهِ المَادَّةُ قَيْدُ الإِعْدَادِ.</div>');
 const dn=lessonsOf(s).filter(l=>P[l.id]&&P[l.id].done).length;
 set(s.name,`<div class="hero" style="padding:16px 18px"><div class="kick">المَادَّةُ</div><h1 style="margin:4px 0 10px">${s.name}</h1>${s.book?`<div style="margin:-2px 0 10px;font-size:15px;color:#e9e1ff">${isEN()?s.book.en:s.book.ar}</div>`:""}<div class="pills"><span class="pill">${ar(s.units.length)} ${uword(s)}</span><span class="pill">${dr(lessonsOf(s).length)}</span><span class="pill">${qc(allQ(s).length)}</span><span class="pill">إِتْقَان <b dir="ltr">${pz(pct(s))}٪</b></div><div class="bar"><i style="width:${pct(s)}%"></i></div></div>`
 +`<h2 class="sect">${uword(s)} المَادَّة<span class="sub" style="font-weight:400"> · <span dir="ltr">${ar(dn)}/${ar(lessonsOf(s).length)}</span><span class="gsp">&#160;</span>مُكْتَمِل</span></h2>`
 +termBar(s)+'<div class="ustack">'+shownUnits(s).map((u,i)=>unitCard(s,u,i)).join("")+'</div>')
}
function unit(sid,uid){const r=findU(sid,uid);if(!r){location.hash='s/'+sid;return}
 const s=r.s,u=r.u,pc=upct(u),dn=u.lessons.filter(l=>P[l.id]&&P[l.id].done).length,tq=u.lessons.reduce((a,l)=>a+nqs(l),0);
 set(u.name,`<div class="hero" style="padding:16px 18px"><div class="kick"><a href="#s/${s.id}" style="color:#fff;text-decoration:none;opacity:.92">${s.name}</a></div><h1 style="margin:4px 0 10px">${u.name}</h1><div class="pills"><span class="pill">${dr(u.lessons.length)}</span><span class="pill">${qc(tq)}</span><span class="pill"><span dir="ltr">${ar(dn)}/${ar(u.lessons.length)}</span><span class="gsp">&#160;</span>مُكْتَمِل</span><span class="pill">إِتْقَان <b dir="ltr">${pz(pc)}٪</b></div><div class="bar"><i style="width:${pc}%"></i></div></div>`
 +`<h2 class="sect">دُرُوسُ البَاب<span class="sub" style="font-weight:400"> · ${lessonsMeta(u)}</span></h2>`
 +'<div class="lgrid">'+u.lessons.map((l,i)=>lessonRow(l,i)).join("")+'</div>'
 +`<a class="btn g" href="#s/${s.id}">${ic("books")} كُلُّ ${uword(s,1)} المَادَّةِ</a>`)}

function vlineHTML(){try{if(location.search.indexOf("dev=")<0)return ""}catch(e){return ""}return '<div class="vline">'+(isEN()?"Version":"\u0627\u0644\u0646\u0633\u062e\u0629")+' <b dir="ltr">'+appVer()+'</b></div>'}
function appVer(){try{var ss=document.querySelectorAll('script[src*="app.js"]');for(var i=0;i<ss.length;i++){var m=(ss[i].src||"").match(/v=([0-9.]+)/);if(m)return m[1]}}catch(e){}return ""}
function lesson(id){const r0=findL(id);if(!r0){location.hash="";return home()}const s=r0[0],l=r0[1];mark();save();if(window.NadaTeacher)NadaTeacher.setLesson(l,s.id);
 set(s.name,
  `${vlineHTML()}${(window.NadaTeacher?NadaTeacher.cardHTML(l,s.name):"")}`
  +`<div class="hero heroL"><div class="kick">${s.name}</div><h1>${ttl(l.title)}</h1><div class="pills"><span class="pill">${qc(nqs(l))}</span><span class="pill">${ic("sound")+(isEN()?"Audio + written":" شَرْحٌ صَوْتِىٌّ وَمَكْتُوبٌ")}</span></div></div>`
    +(l.obj?`<div class="life"><b>${ic("bulb")} نَاتِجُ التَّعَلُّم${l.objKind==="unit"?' <span class="own">نَاتِجُ البَابِ الرَّسْمِى</span>':l.objKind==="derived"?' <span class="own">غَيْرُ رَسْمِى — مُسْتَنْتَجٌ مِنْ مَحْتَوَى الفَصْل</span>':""}</b><div class="tx">${l.obj}</div></div>`:"")
    +(l.intro?`<div class="life"><b>${ic("bulb")} مِنْ حَيَاتِنَا اليَوْمِيَّةِ <span class="own">مِنْ عِنْدِنَا</span></b><div class="tx">${linkTerms(l.intro)}</div></div>`:"")
  +`<div class="paper">`+(function(){var bh=(l.body||[]).map(([k,t])=>k=="h"?`<h2 dir="auto">${t}</h2>`:k=="ex"?`<div class="ex" dir="rtl">${t}</div>`:k=="note"?`<div class="note" dir="auto">${linkTerms(t)}</div>`:k=="goals"?`<div class="goals"><div class="gt">الأهداف :</div>${linkTerms(t)}</div>`:`<p dir="auto">${linkTerms(t)}</p>`).join("");if(l.src){var sh=`<div class="src"><span>المَصدَرُ</span>: ${(window.nadaLang&&window.nadaLang()==="en")?srcFix(srcEn(l.src)):srcFix(l.src)}</div>`;var idx=-1,re=/<h2>[^<]*<\/h2>/g,mm;while((mm=re.exec(bh))){var tt=mm[0].replace(/[\u064B-\u0652\u0670\u0640]/g,"");if(tt.indexOf("أسئلة")>=0||tt.indexOf("Our questions")>=0)idx=mm.index;}if(idx<0){var m=bh.match(/<h2>[^<]*<\/h2>$/);idx=m?bh.length-m[0].length:-1;}bh=idx>=0?bh.slice(0,idx)+sh+bh.slice(idx):bh+sh;}return bh;})()+`</div>`
  +wordBlock(l.id)
  +lkCard(id)
  +`<button class="btn w" onclick="location.hash='q/${id}'">${ic("pen")} <span>ابْدَأِ الِاخْتِبَارَ</span> (${qc(nqs(l))} مِنْ أَسْئِلَتِنَا)</button>`
  +pager(id));
 bdSW();bdInit(l.id)}


/* ===== اقرأ معي: مدرّس مصوّر يقرأ أول جمل الدرس كلمة كلمة ===== */
var NFCTL=null,NFLINES=[];
function nfStrip(t){return String(t||"").replace(/[\u064B-\u0652\u0670\u0640]/g,"")}
function nfTitle(t){
 var x=String(t||"").split(/\s+\u2014\s+/)[0].trim();
 if(x.length<=34)return x;
 var c=x.slice(0,34),k=c.lastIndexOf(" ");
 if(k>18)c=c.slice(0,k);
 return c+"\u2026";
}
var NFSTOP={};
("من في على إلى عن أن إن ما لا هو هي هذا هذه ذلك التي الذي مع قد كل بعد قبل بين حتى ثم أو كان تكون عند كما لكن حين دون غير مثل نحو حول ضد منذ خلال عبر أي أية الدرس الوحدة الفصل الباب الجزء الدرسَ الوحدةَ").split(" ").forEach(function(w){NFSTOP[w]=1});
function nfWordOk(w){
 if(!w||w.length<4||w.length>22)return false;
 if(NFSTOP[w])return false;
 if(/^[\u0621-\u064A]/.test(w)&&!/^ال/.test(w)){
  var c=w.charAt(0);
  if(c==="\u064A"||c==="\u062A"||c==="\u0646"||c==="\u0623"||c==="\u0625")return false; /* فعل مضارع */
 }
 return true;
}
function nfKey(txt,l){
 var t=nfStrip(txt),cands=[];
 /* 1) مصطلح من سطور الدرس: «المصطلح: تعريف» */
 ((l&&l.body)||[]).forEach(function(b){
  var m=String(b[1]||"").match(/^([^:\uFF1A]{3,40})[:\uFF1A]/);
  if(m){var s=nfStrip(m[1]).trim();if(s&&s.split(/\s+/).length<=4&&!/^(الدرس|الوحدة|الفصل|الباب)(\s|$)/.test(s))cands.push({t:s,r:0})}
 });
 /* 2) كلمة من عنوان الدرس */
 nfStrip(String((l&&l.title)||"")).replace(/[^\u0621-\u064A\s]/g," ").split(/\s+/).forEach(function(w){
  if(w.length>=4&&!NFSTOP[w]&&!/^ال/.test(w))cands.push({t:w,r:1});
  if(w.length>=4&&!NFSTOP[w])cands.push({t:w,r:1});
 });
 /* 3) عبارة اسمية في الجملة: كلمة معرّفة طويلة */
 var best=null;
 for(var i=0;i<cands.length;i++){
  var c=cands[i],p=t.indexOf(c.t);
  if(p<0)continue;
  var sc=(c.r===0?1000:500)+c.t.length;
  if(!best||sc>best.sc)best={s:p,e:p+c.t.length,sc:sc};
 }
 if(!best){
  var re=/[\u0621-\u064A]{4,18}/g,m,bs=-1;
  while((m=re.exec(t))){var w=m[0];
   if(NFSTOP[w])continue;
   var w2=w.replace(/^[\u0648\u0641]/,"");
   if(w2.length>=4&&/^[\u064A\u062A\u0646\u0623\u0625\u0627\u0623\u0625]/.test(w2)&&!/^\u0627\u0644/.test(w2))continue;
   var sc=0;if(/^\u0627\u0644/.test(w))sc+=6;if(/\u0629$/.test(w))sc+=3;sc+=w.length;
   if(sc>bs){bs=sc;best={s:m.index,e:m.index+w.length}}
  }
 }
 if(!best)return null;
 /* لو الكلمة اسم مفعول/صفة (مبدوءة بميم غير معرّفة) خُذ أقرب اسم قبلها */
 var w=t.slice(best.s,best.e);
 if(/^\u0645[\u0621-\u064A]{4,}/.test(w)&&!/^\u0645\u0627\u0644/.test(w)){
  var pre=t.slice(0,best.s).match(/([\u0621-\u064A]{3,})[\s\u060C,]*$/);
  if(pre){var pw=pre[1];
   if(!NFSTOP[pw]&&!/^[\u064A\u062A\u0646\u0623\u0625]/.test(pw)){
    var ps=best.s-pre[0].length+pre[0].indexOf(pw);
    best={s:ps,e:ps+pw.length};
   }
  }
 }
 return [best.s,best.e];
}
function nfSentences(l){
 var out=[],src=(l.body||[]).filter(function(b){return b[0]==="ex"||b[0]==="p"});
 for(var i=0;i<src.length&&out.length<4;i++){
  var parts=String(src[i][1]).split(/(?<=[.؟!])\s+/);
  for(var j=0;j<parts.length&&out.length<4;j++){
   var t=parts[j].replace(/\s+/g," ").trim();
   if(t.length<24||t.length>150)continue;
   if(/[A-Za-z]{4,}/.test(t)&&!/[\u0621-\u064A]/.test(t))continue;
   out.push(t);
  }
 }
 return out;
}
function nfSentencesEN(l){
 var out=[],src=(l.body||[]).filter(function(b){return b[0]==="ex"||b[0]==="p"});
 for(var i=0;i<src.length&&out.length<4;i++){
  var parts=String(src[i][1]).split(/(?<=[.?!])\s+/);
  for(var j=0;j<parts.length&&out.length<4;j++){
   var t=parts[j].replace(/\s+/g," ").trim();
   if(t.length<25||t.length>200)continue;
   if(!/[A-Za-z]/.test(t))continue;
   var lat=t.replace(/[^A-Za-z]/g,"").length;
   if(lat/Math.max(1,t.replace(/\s/g,"").length)<0.6)continue;
   out.push(t);
  }
 }
 return out;
}
function nfTitleEN(t){
 var s=String(t||""),parts=s.split(/\s+\u2014\s+/);
 var en=parts.filter(function(x){return /[A-Za-z]{3,}/.test(x)&&!/[\u0621-\u064A]/.test(x)});
 var pick=en.length?en[0]:s;
 pick=pick.trim();
 return pick.length<=38?pick:pick.slice(0,38)+"…";
}
function nfKeyEN(t){
 var STOP={"the":1,"and":1,"that":1,"with":1,"this":1,"have":1,"from":1,"they":1,"their":1,"there":1,"what":1,"when":1,"which":1,"would":1,"could":1,"about":1,"into":1,"your":1,"because":1,"been":1,"were":1,"will":1,"more":1,"than":1,"them":1,"then":1,"some":1,"such":1,"only":1,"also":1,"does":1,"just":1,"like":1,"make":1,"made":1,"very":1,"much":1,"many":1,"after":1,"before":1,"while":1,"where":1,"other":1,"each":1,"most":1,"must":1};
 var re=/[A-Za-z][A-Za-z'\-]{4,}/g,m,best=null;
 while((m=re.exec(t))){var w=m[0];if(STOP[w.toLowerCase()])continue;if(!best||w.length>best[0].length)best=[w,m.index]}
 if(!best)return null;
 return [best[1],best[1]+best[0].length];
}
function nfInit(l,sid){
 var box=$("nfcard");if(!box)return;
 if(!window.NadaFig){box.parentNode.removeChild(box);return}
 var LAT=isEN();
 var S=LAT?nfSentencesEN(l):nfSentences(l);
 if(S.length<2){box.parentNode.removeChild(box);return}
 var key={bio:"bio",chem:"chem",physics:"phys",hist:"hist",english:"def"}[sid]||"def";
 NFCTL=NadaFig.mount($("nfhost"),key,LAT);
 NFLINES=S.map(function(t){
  var k=LAT?nfKeyEN(t):nfKey(t,l),marked=t;
  if(k)marked=t.slice(0,k[0])+"[["+t.slice(k[0],k[1])+"]]"+t.slice(k[1]);
  return {title:LAT?nfTitleEN(l.title):nfTitle(l.title),text:marked};
 });
 var b=$("nfbtn");if(b){b.textContent="▶ اِبْدَأِ القِرَاءَة";b.disabled=false}
 var p0=$("nfpill"),t0=$("nftxt");
 if(p0&&t0&&NFLINES[0]){p0.textContent=NFLINES[0].title;var b0=NadaFig.build(NFLINES[0].text);t0.innerHTML=b0.html;
  Array.prototype.forEach.call(t0.querySelectorAll(".nf-w"),function(e){e.classList.add("on")})}
}
function nfPlay(){
 if(!NFCTL)return;
 var b=$("nfbtn");
 if(b&&b.getAttribute("data-on")==="1"){NFCTL.stop();b.removeAttribute("data-on");b.textContent="▶ اِبْدَأِ القِرَاءَة";return}
 if(b){b.setAttribute("data-on","1");b.textContent="■ إِيقَاف"}
 NFCTL.play(NFLINES,function(){var c=$("nfbtn");if(c){c.removeAttribute("data-on");c.textContent="▶ اِبْدَأِ القِرَاءَة"}});
}

const WORD={"hamza":[
 {k:"short",t:"عَرِّفْ هَمْزَةَ الوَصْلِ كَمَا فِي الدَّرْسِ.",a:"هِيَ الَّتِي تَثْبُتُ نُطْقًا فِي الِابْتِدَاءِ وَتَسْقُطُ فِي الوَصْلِ."},
 {k:"short",t:"اذْكُرْ ثَلَاثَةً مِنَ الأَسْمَاءِ الَّتِي تَبْدَأُ بِهَمْزَةِ وَصْلٍ.",a:"ابْن - ابْنَة - اسْم (وَمِثْلُهَا: امْرُؤ - امْرَأَة - اثْنَان - اثْنَتَان)."},
 {k:"fill",t:"........... هِيَ الَّتِي تَثْبُتُ فِي الِابْتِدَاءِ وَالوَصْلِ.",a:"هَمْزَةُ القَطْعِ."},
 {k:"fill",t:"أَمْرُ الفِعْلِ الثُّلَاثِيِّ يَبْدَأُ بِهَمْزَةِ ........... مِثْلُ: اكْتُبْ - افْهَمْ.",a:"وَصْلٍ."},
 {k:"short",t:"لِمَاذَا لَا تُوضَعُ الهَمْزَةُ فَوْقَ أَلِفِ الوَصْلِ وَلَا تَحْتَهَا؟",a:"فَرْقًا بَيْنَهَا وَبَيْنَ هَمْزَةِ القَطْعِ الوَاجِبَةِ الإِثْبَاتِ."},
 {k:"fix",t:"صَحِّحِ الخَطَأَ: «اسْتَخْرَجَ» هَمْزَتُهَا هَمْزَةُ قَطْعٍ.",a:"الصَّوَابُ: هَمْزَتُهَا هَمْزَةُ وَصْلٍ؛ لِأَنَّهَا مَاضِي فِعْلٍ سُدَاسِيٍّ (اسْتَخْرَجَ - اسْتَخْرِجْ - اسْتِخْرَاجًا)."},
 {k:"short",t:"اذْكُرْ مَوْضِعَيْنِ تَدْخُلُ فِيهِمَا هَمْزَةُ الوَصْلِ فِي الأَفْعَالِ.",a:"أَمْرُ الثُّلَاثِيِّ، وَمَاضِي الخُمَاسِيِّ وَالسُّدَاسِيِّ وَأَمْرُهُمَا وَمَصْدَرُهُمَا."},
 {k:"fill",t:"تُكْتَبُ هَمْزَةُ القَطْعِ ........... الأَلِفِ إِذَا كَانَتْ مَكْسُورَةً، نَحْوُ: إِيمَان.",a:"تَحْتَ."},
 {k:"short",t:"«أَحْسَنَ - إِحْسَانًا»: مَا نَوْعُ الهَمْزَةِ فِيهِمَا؟ وَلِمَاذَا اخْتَلَفَتْ كِتَابَتُهَا؟",a:"هَمْزَةُ قَطْعٍ فِي الِاثْنَيْنِ؛ كُتِبَتْ فَوْقَ الأَلِفِ فِي «أَحْسَنَ» لِأَنَّهَا مَفْتُوحَةٌ، وَتَحْتَهَا فِي «إِحْسَانًا» لِأَنَّهَا مَكْسُورَةٌ."},
 {k:"fix",t:"صَحِّحِ الخَطَأَ: «ابْن» تُكْتَبُ هَمْزَتُهَا هَمْزَةَ قَطْعٍ.",a:"الصَّوَابُ: هَمْزَةُ وَصْلٍ؛ لِأَنَّ «ابْن» مِنَ الأَسْمَاءِ الَّتِي تَبْدَأُ بِهَمْزَةِ وَصْلٍ."}
], "current":[
 {k:"short",t:"عَرِّفْ شِدَّةَ التَّيَّارِ الكَهْرَبِىِّ، وَاذْكُرْ وَحْدَةَ قِيَاسِهَا.",a:"هِيَ كَمِّيَّةُ الشُّحْنَةِ الَّتِى تَعْبُرُ نُقْطَةً فِى السِّلْكِ فِى الثَّانِيَةِ، وَوَحْدَتُهَا الأَمْبِير."},
 {k:"fill",t:"المُقَاوَمَةُ هِىَ ........... المُوَصِّلِ لِمُرُورِ التَّيَّارِ، وَوَحْدَةُ قِيَاسِهَا ...........",a:"مُعَارَضَة - الأُوم."},
 {k:"fill",t:"نَصُّ قَانُونِ أَوْم: تَتَنَاسَبُ شِدَّةُ التَّيَّارِ المَارِّ فِى المُوَصِّلِ طَرْدِيًّا مَعَ ........... بَيْنَ طَرَفَيْهِ عِنْدَ ثُبُوتِ دَرَجَةِ الحَرَارَةِ.",a:"فَرْقِ الجَهْدِ."},
 {k:"short",t:"اكْتُبِ الصِّيغَةَ الرِّيَاضِيَّةَ لِقَانُونِ أَوْم، وَاذْكُرْ رَمْزَ كُلِّ كَمِّيَّةٍ.",a:"V = I R (V فَرْقُ الجَهْدِ بِالفُولْت، I شِدَّةُ التَّيَّارِ بِالأَمْبِير، R المُقَاوَمَةُ بِالأُوم)."},
 {k:"why",t:"عَلِّلْ: فِى التَّوْصِيلِ عَلَى التَّوَازِى يَمُرُّ الجُزْءُ الأَكْبَرُ مِنَ التَّيَّارِ فِى المُقَاوَمَةِ الأَصْغَرِ.",a:"لِأَنَّ فَرْقَ الجَهْدِ وَاحِدٌ عَلَى كُلِّ مُقَاوَمَةٍ، وَالتَّيَّارُ يَتَنَاسَبُ عَكْسِيًّا مَعَ المُقَاوَمَةِ، فَالأَصْغَرُ مُقَاوَمَةً يَمُرُّ بِهَا تَيَّارٌ أَكْبَرُ."},
 {k:"fill",t:"فِى التَّوْصِيلِ عَلَى التَّوَازِى يَكُونُ ........... وَاحِدًا عَلَى كُلِّ مُقَاوَمَةٍ.",a:"فَرْقُ الجَهْدِ."},
 {k:"ext",t:"مُقَاوَمَتَانِ 6 أُوم وَ3 أُوم: احْسُبِ المُقَاوَمَةَ المُكَافِئَةَ لَهُمَا عَلَى التَّوَالِى، ثُمَّ عَلَى التَّوَازِى.",a:"عَلَى التَّوَالِى: 6 + 3 = 9 أُوم. وَعَلَى التَّوَازِى: (6 × 3) ÷ (6 + 3) = 18 ÷ 9 = 2 أُوم."},
 {k:"ext",t:"سِلْكٌ يَمُرُّ بِهِ تَيَّارٌ شِدَّتُهُ 0.5 أَمْبِير لِمُدَّةِ دَقِيقَتَيْنِ: احْسُبْ كَمِّيَّةَ الشُّحْنَةِ التِى عَبَرَتْ مَقْطَعَ السِّلْكِ.",a:"نُحَوِّلُ الزَّمَنَ إِلَى ثَوَانٍ: 2 × 60 = 120 ثَانِيَةً، وَالشُّحْنَةُ Q = I × t = 0.5 × 120 = 60 كُولُوم."},
 {k:"ext",t:"مُقَاوَمَةٌ 20 أُوم مَوْصُولَةٌ بِبَطَّارِيَّةٍ فَرْقُ جَهْدِهَا 6 فُولْت: احْسُبْ شِدَّةَ التَّيَّارِ وَالقُدْرَةَ المُسْتَهْلَكَةَ فِيهَا.",a:"I = V ÷ R = 6 ÷ 20 = 0.3 أَمْبِير، وَالقُدْرَةُ P = V × I = 6 × 0.3 = 1.8 وَات."},
 {k:"why",t:"عَلِّلْ: لَمْبَتَانِ مَوْصُولَتَانِ عَلَى التَّوَالِى تُضِيئَانِ أَضْعَفَ مِنْ لَمْبَةٍ وَاحِدَةٍ.",a:"لِأَنَّ المُقَاوَمَةَ الكُلِّيَّةَ تَزِيدُ فِى التَّوَالِى، فَيَقِلُّ التَّيَّارُ المَارُّ فِى الدَّائِرَةِ عِنْدَ ثُبُوتِ فَرْقِ الجَهْدِ، فَتَقِلُّ القُدْرَةُ المُسْتَهْلَكَةُ فِى كُلِّ لَمْبَةٍ."}
],
 "nawasikh":[
 {k:"short",t:"اذْكُرْ ثَلَاثَةً مِنْ أَخَوَاتِ «كَانَ»، وَمَا عَمَلُهَا فِى الجُمْلَةِ؟",a:"مِثْلُ: أَصْبَحَ - أَمْسَى - ظَلَّ (وَمِنْهَا: بَاتَ - صَارَ - لَيْسَ)، وَهِيَ تَرْفَعُ المُبْتَدَأَ وَتَنْصِبُ الخَبَرَ."},
 {k:"fill",t:"أَفْعَالُ المُقَارَبَةِ هِيَ: ........... وَ........... وَ...........",a:"كَادَ - كَرَبَ - أَوْشَكَ."},
 {k:"fill",t:"أَفْعَالُ الرَّجَاءِ هِيَ: ........... وَ........... وَ...........",a:"عَسَى - حَرَى - اخْلَوْلَقَ."},
 {k:"ext",t:"اسْتَخْرِجْ مِنْ قَوْلِهِ تَعَالَى: ﴿وَكَانَ حَقًّا عَلَيْنَا نَصْرُ المُؤْمِنِينَ﴾ اسْمَ «كَانَ» وَخَبَرَهَا.",a:"«حَقًّا»: خَبَرُ كَانَ مُقَدَّمٌ مَنْصُوبٌ. «نَصْرُ»: اسْمُ كَانَ مُؤَخَّرٌ مَرْفُوعٌ."},
 {k:"why",t:"عَلِّلْ: يَجُوزُ أَنْ يَتَقَدَّمَ خَبَرُ «كَانَ» عَلَى اسْمِهَا.",a:"لِأَنَّ الخَبَرَ يَجُوزُ تَقْدِيمُهُ عَلَى الِاسْمِ، كَمَا فِى ﴿وَكَانَ حَقًّا عَلَيْنَا نَصْرُ المُؤْمِنِينَ﴾."},
 {k:"short",t:"مَاذَا تَفْعَلُ «إِنَّ» وَأَخَوَاتُهَا بِالجُمْلَةِ الِاسْمِيَّةِ؟",a:"تَنْصِبُ المُبْتَدَأَ وَيُسَمَّى اسْمَهَا، وَتَرْفَعُ الخَبَرَ وَيُسَمَّى خَبَرَهَا."},
 {k:"fill",t:"مِنْ أَخَوَاتِ «إِنَّ»: ........... وَ........... وَ...........",a:"أَنَّ - كَأَنَّ - لَكِنَّ (وَمَعَهَا: لَيْتَ - لَعَلَّ)."},
 {k:"ext",t:"اسْتَخْرِجْ اسْمَ «إِنَّ» فِيمَا يَأْتِى: «إِنَّ هُنَاكَ مُشْكِلَةً، وَإِنَّ ثَمَّةَ حَلًّا لَهَا».",a:"«مُشْكِلَةً» اسْمُ إِنَّ مَنْصُوبٌ، وَ«حَلًّا» اسْمُ إِنَّ مَنْصُوبٌ، وَالظَّرْفُ (هُنَاكَ - ثَمَّةَ) خَبَرُهَا المُقَدَّمُ."},
 {k:"why",t:"عَلِّلْ: كُسِرَتْ هَمْزَةُ «إِنَّ» فِى: «قَالُوا: إِنَّ الحَرْبَ انْدَلَعَتْ».",a:"لِأَنَّهَا وَقَعَتْ بَعْدَ القَوْلِ، وَمِنْ مَوَاضِعِ كَسْرِ هَمْزَةِ «إِنَّ» وُقُوعُهَا بَعْدَ القَوْلِ."},
 {k:"fill",t:"تُفْتَحُ هَمْزَةُ «أَنَّ» إِذَا أَمْكَنَ تَأْوِيلُهَا هِىَ وَاسْمُهَا وَخَبَرُهَا بِمَصْدَرٍ يُعْرَبُ ...........",a:"بِحَسَبِ مَوْقِعِهِ فِى الجُمْلَةِ (عَلِمْتُ أَنَّكَ نَاجِحٌ = عَلِمْتُ نَجَاحَكَ)."}
],
 "abniya1":[
 {k:"short",t:"عَرِّفْ اسْمَ الفَاعِلِ، وَاذْكُرْ وَزْنَهُ مِنَ الثُّلَاثِيِّ.",a:"هُوَ مَا يَدُلُّ عَلَى مَنْ فَعَلَ الفِعْلَ، وَيَكُونُ مِنَ الثُّلَاثِيِّ عَلَى وَزْنِ «فَاعِل»: نَاصِر - كَاتِب - قَارِئ."},
 {k:"fill",t:"مِنْ صِيَغِ المُبَالَغَةِ: ........... وَ........... وَ...........",a:"فَعَّال - مِفْعَال - فَعُول (وَمِثْلُهَا: فَعِيل - فَعِل)."},
 {k:"why",t:"عَلِّلْ: جَاءَ اسْمُ المَفْعُولِ مِنْ «قَالَ» وَ«دَانَ» عَلَى مِثَالِ «مَقُول» وَ«مَدِين».",a:"لِأَنَّ الفِعْلَ أَجْوَفُ (قَالَ - دَانَ)، فَيَأْتِى اسْمُ المَفْعُولِ مِنْهُمَا عَلَى مِثَالِ: مَقُول - مَدِين."},
 {k:"fill",t:"اسْمُ الزَّمَانِ وَاسْمُ المَكَانِ مِنَ الثُّلَاثِيِّ يَكُونَانِ عَلَى وَزْنِ ........... أَوْ ...........",a:"مَفْعَل - مَفْعِل."},
 {k:"ext",t:"اسْتَخْرِجْ أَسْمَاءَ المَكَانِ وَاذْكُرْ وَزْنَهَا: (مَلْعَب - مَوْعِد - مَجْلِس - مَسْبَعَة).",a:"مَلْعَب عَلَى مَفْعَل، وَمَوْعِد وَمَجْلِس عَلَى مَفْعِل، وَمَسْبَعَة عَلَى مَفْعَلَة (لِلْمَكَانِ فَقَطْ)."},
 {k:"short",t:"مَا الفَرْقُ بَيْنَ اسْمِ المَرَّةِ وَاسْمِ الهَيْئَةِ؟",a:"اسْمُ المَرَّةِ يَدُلُّ عَلَى مَرَّةٍ وَاحِدَةٍ مِنَ الفِعْلِ، وَاسْمُ الهَيْئَةِ مَصْدَرٌ يَدُلُّ عَلَى هَيْئَةِ الفِعْلِ حِينَ وُقُوعِهِ، وَيُصَاغُ مِنَ الثُّلَاثِيِّ عَلَى وَزْنِ فِعْلَةٍ: جِلْسَة - مِشْيَة."},
 {k:"fill",t:"يُشْتَرَطُ لِصَوْغِ «أَفْعَل» التَّفْضِيلِ أَنْ يَكُونَ الفِعْلُ ثُلَاثِيًّا ........... ........... ........... مُبْنِيًّا لِلْمَعْلُومِ، لَيْسَ الوَصْفُ مِنْهُ عَلَى أَفْعَلَ الَّذِى مُؤَنَّثُهُ فَعْلَاء، قَابِلًا لِلتَّفَاوُتِ.",a:"مُتَصَرِّفًا - تَامًّا - مُثْبَتًا."},
 {k:"ext",t:"اسْتَخْرِجْ اسْمَ المَفْعُولِ مِنْ: (اسْتَخْرَجَ - اسْتِخْرَاج - مُسْتَخْرَج)، وَاذْكُرْ وَزْنَهُ.",a:"مُسْتَخْرَج، وَوَزْنُهُ مِثْلُ مُضَارِعِهِ مَعَ إِبْدَالِ حَرْفِ المُضَارَعَةِ مِيمًا مَضْمُومَةً وَفَتْحِ مَا قَبْلَ آخِرِهِ."},
 {k:"why",t:"عَلِّلْ: اسْمُ المَفْعُولِ مِنْ غَيْرِ الثُّلَاثِيِّ يُصَاغُ مِنَ المُضَارِعِ.",a:"لِأَنَّهُ يَكُونُ عَلَى وَزْنِ مُضَارِعِهِ مَعَ إِبْدَالِ حَرْفِ المُضَارَعَةِ مِيمًا مَضْمُومَةً وَفَتْحِ مَا قَبْلَ آخِرِهِ."},
 {k:"short",t:"هَاتِ مَصْدَرَ الفِعْلِ «أَقَامَ»، ثُمَّ اسْتَعْمِلْ اسْمَ المَرَّةِ مِنْهُ فِى جُمْلَةٍ.",a:"المَصْدَرُ: إِقَامَة. وَاسْمُ المَرَّةِ: أَقَمْتُ إِقَامَةً وَاحِدَةً (وَإِذَا تَشَابَهَ المَصْدَرُ الأَصْلِىُّ مَعَ اسْمِ المَرَّةِ تُوصَفُ المَرَّةُ بِكَلِمَةٍ وَاحِدَةٍ)."}
]
,"kirchhoff":[
 {k:"short",t:"عَرِّفْ نُقْطَةَ التَّفَرُّعِ (العُقْدَةَ) فِى دَائِرَةٍ كَهْرَبِيَّةٍ.",a:"نُقْطَةٌ فِى الدَّائِرَةِ يَتَقَسَّمُ عِنْدَهَا التَّيَّارُ إِلَى مَسَارَيْنِ أَوْ أَكْثَرَ."},
 {k:"short",t:"اكْتُبْ نَصَّ قَانُونِ كِيرْتْشُوفَ الأَوَّلِ (حِفْظِ الشُّحْنَةِ) وَصِيغَتَهُ الرِّيَاضِيَّةَ.",a:"مَجْمُوعُ التَّيَّارَاتِ الكَهْرَبِيَّةِ الدَّاخِلَةِ عِنْدَ نُقْطَةٍ (عُقْدَةٍ) فِى دَائِرَةٍ مُغْلَقَةٍ يُسَاوِى مَجْمُوعَ التَّيَّارَاتِ الخَارِجَةِ مِنْهَا، وَيُكْتَبُ: Σ I = 0."},
 {k:"fill",t:"عِنْدَ عُقْدَةٍ كَانَتِ التَّيَّارَاتُ الدَّاخِلَةُ 4 وَ5 وَ2 أَمْبِير، وَالخَارِجَةُ 8 أَمْبِير وَتَيَّارٌ آخَرُ I، فَإِنَّ I = ........... أَمْبِير، وَاتِّجَاهُهُ ...........",a:"3 — خَارِجٌ مِنَ العُقْدَةِ."},
 {k:"fill",t:"نَصُّ قَانُونِ كِيرْتْشُوفَ الثَّانِى: المَجْمُوعُ الجَبْرِىُّ لِلْقُوَى المُحَرِّكَةِ الكَهْرَبِيَّةِ فِى دَائِرَةٍ مُغْلَقَةٍ يُسَاوِى المَجْمُوعَ الجَبْرِىَّ لِـ ...........، وَيُكْتَبُ ...........",a:"فُرُوقِ الجَهْدِ — Σ VB = Σ I R."},
 {k:"why",t:"عَلِّلْ: تَخْضَعُ الدَّوَائِرُ الكَهْرَبِيَّةُ المُعَقَّدَةُ لِقَانُونَىْ كِيرْتْشُوفِ.",a:"لِأَنَّ قَانُونَ أَوْم وَحْدَهُ لَا يَنْطَبِقُ عَلَيْهَا."},
 {k:"ext",t:"مِنَ المِثَالِ المَحْلُولِ (ص١٥): بَطَّارِيَّةٌ VB = 6 فُولْت، وَمُقَاوَمَةٌ 2 أُوم، وَالتَّيَّارُ I1 = 1.226 أَمْبِير: احْسُبْ فَرْقَ الجَهْدِ بَيْنَ نُقْطَتَىْ a وَ b.",a:"V = VB − I1 R = 6 − 1.226 × 2 = 3.55 فُولْت."},
 {k:"fill",t:"إِذَا كَانَتْ قِيمَةُ التَّيَّارِ فِى فَرْعٍ سَالِبَةً، فَإِنَّ التَّيَّارَ يَمُرُّ ........... الِاتِّجَاهِ المُحَدَّدِ عَلَى الفَرْعِ.",a:"عَكْسَ."},
 {k:"short",t:"مَتَى تَكُونُ قِيمَةُ القُوَّةِ الدَّافِعَةِ الكَهْرَبِيَّةِ مُوجَبَةً فِى المَسَارِ المُغْلَقِ؟",a:"إِذَا كَانَ الِاتِّجَاهُ المَفْرُوضُ لِلْمَسَارِ يَمُرُّ دَاخِلَ البِطَارِيَّةِ مِنْ قُطْبِهَا السَّالِبِ إِلَى قُطْبِهَا المُوجَبِ، وَتَكُونُ سَالِبَةً إِذَا مَرَّ مِنَ المُوجَبِ إِلَى السَّالِبِ."},
 {k:"ext",t:"عَمُودٌ قُوَّتُهُ الدَّافِعَةُ 2 فُولْت، وَمُقَاوَمَتُهُ الدَّاخِلِيَّةُ 0.1 أُوم، وَالمُقَاوَمَةُ الخَارِجِيَّةُ 3.9 أُوم: احْسُبْ شِدَّةَ التَّيَّارِ الكُلِّىِّ.",a:"I = VB ÷ (R′ + r) = 2 ÷ (3.9 + 0.1) = 0.5 أَمْبِير."},
 {k:"why",t:"عَلِّلْ: فِى مِثَالِ بَطَّارِيَّةٍ 12 فُولْت مَوْصُولَةٍ بِمُقَاوَمَتَيْنِ 4 وَ2 أُوم كَانَ مَجْمُوعُ فُرُوقِ الجَهْدِ 8 + 4 = 12 فُولْت.",a:"لِأَنَّ الشُّغْلَ المَبْذُولَ لِتَحْرِيكِ الشُّحْنَاتِ عَبْرَ الدَّائِرَةِ كُلِّهَا مَرَّةً وَاحِدَةً يُسَاوِى مَجْمُوعَ الشُّغْلِ عَبْرَ أَجْزَائِهَا، وَهَذَا هُوَ قَانُونُ حِفْظِ الطَّاقَةِ."}
]
,"kirch-app":[
 {k:"short",t:"عَرِّفِ الشَّحْنَ.",a:"مَرُّورُ تَيَّارٍ فِى عَكْسِ اتِّجَاهِ القُوَّةِ الدَّافِعَةِ لِلْعَمُودِ، فَتَتَحَوَّلُ الطَّاقَةُ الكَهْرَبِيَّةُ إِلَى طَاقَةٍ كِيمْيَائِيَّةٍ."},
 {k:"fill",t:"فِى حَالَةِ التَّفْرِيغِ يَكُونُ فَرْقُ الجَهْدِ بَيْنَ قُطْبَىِ البِطَارِيَّةِ ........... مِنْ قُوَّتِهَا الدَّافِعَةِ، وَيُكْتَبُ V = ...........",a:"أَقَلَّ — VB − I r."},
 {k:"fill",t:"فِى حَالَةِ الشَّحْنِ يَدْخُلُ التَّيَّارُ البِطَارِيَّةَ مِنْ قُطْبِهَا ...........، وَيَكُونُ فَرْقُ الجَهْدِ بَيْنَ قُطْبَيْهَا ........... مِنْ قُوَّتِهَا الدَّافِعَةِ، وَيُكْتَبُ V = ...........",a:"المُوجَبِ — أَكْبَرَ — VB + I r."},
 {k:"ext",t:"شَاحِنٌ جَهْدُهُ 15 فُولْت يَشْحَنُ بَطَّارِيَّةً قُوَّتُهَا الدَّافِعَةُ 12 فُولْت وَمُقَاوَمَتُهَا الدَّاخِلِيَّةُ 1 أُوم، وَمُقَاوَمَةُ الشَّاحِنِ 2 أُوم: احْسُبْ تَيَّارَ الشَّحْنِ وَفَرْقَ الجَهْدِ بَيْنَ قُطْبَىِ البِطَارِيَّةِ.",a:"I = (15 − 12) ÷ (2 + 1) = 1 أَمْبِير، وَV = VB + I r = 12 + (1 × 1) = 13 فُولْت."},
 {k:"ext",t:"بَطَّارِيَّةٌ 12 فُولْت مُقَاوَمَتُهَا الدَّاخِلِيَّةُ 0.5 أُوم مَوْصُولَةٌ بِمُقَاوَمَةٍ خَارِجِيَّةٍ 5.5 أُوم: احْسُبْ شِدَّةَ التَّيَّارِ وَفَرْقَ الجَهْدِ بَيْنَ قُطْبَيْهَا.",a:"I = 12 ÷ (5.5 + 0.5) = 2 أَمْبِير، وَV = VB − I r = 12 − (2 × 0.5) = 11 فُولْت."},
 {k:"fix",t:"«فِى حَالَةِ الشَّحْنِ يَكُونُ فَرْقُ الجَهْدِ بَيْنَ قُطْبَىِ البِطَارِيَّةِ أَقَلَّ مِنْ قُوَّتِهَا الدَّافِعَةِ.»",a:"الخَطَأُ فِى «أَقَلَّ»، وَالصَّوَابُ: أَكْبَرُ، لِأَنَّ V = VB + I r فِى حَالَةِ الشَّحْنِ."},
 {k:"fill",t:"قَانُونُ أَوْم لِلدَّائِرَةِ المُغْلَقَةِ: I = ...........",a:"VB ÷ (R′ + r)."},
 {k:"short",t:"اكْتُبْ صِيغَتَىْ قَانُونَىْ كِيرْتْشُوفِ كَمَا فِى تَخْلِيصِ الفَصْلِ الأَوَّلِ.",a:"الأَوَّلُ: مَجْمُوعُ التَّيَّارَاتِ الدَّاخِلَةِ عِنْدَ عُقْدَةٍ يُسَاوِى مَجْمُوعَ الخَارِجَةِ، Σ I = 0. وَالثَّانِى: المَجْمُوعُ الجَبْرِىُّ لِلْقُوَى الدَّافِعَةِ يُسَاوِى المَجْمُوعَ الجَبْرِىَّ لِفُرُوقِ الجَهْدِ، Σ VB = Σ I R."},
 {k:"why",t:"عَلِّلْ: فِى حَالَةِ الشَّحْنِ تَتَحَوَّلُ الطَّاقَةُ الكَهْرَبِيَّةُ إِلَى طَاقَةٍ كِيمْيَائِيَّةٍ.",a:"لِأَنَّ التَّيَّارَ يَمُرُّ فِى عَكْسِ اتِّجَاهِ القُوَّةِ الدَّافِعَةِ لِلْعَمُودِ."},
 {k:"why",t:"عَلِّلْ: فِى المِثَالِ المُرَكَّبِ (ص١٧) كَانَ فَرْقُ الجَهْدِ بَيْنَ قُطْبَىِ البِطَارِيَّتَيْنِ 22.35 فُولْت لِكِلْتَيْهِمَا.",a:"لِأَنَّ بَطَّارِيَّةَ 20 فُولْت كَانَتْ فِى حَالَةِ شَحْنٍ فَـ V = 20 + 2.35 × 1 = 22.35 فُولْت، وَبَطَّارِيَّةَ 30 فُولْت كَانَتْ فِى حَالَةِ تَفْرِيغٍ فَـ V = 30 − 3.82 × 2 = 22.35 فُولْت، فَاخْتَلَفَتِ العَمَلِيَّتَانِ وَاتَّفَقَ فَرْقُ الجَهْدِ."}
]};
const WK={short:"مَقَالِيّ",fill:"تَكْمِلَة",fix:"صَحِّحِ الخَطَأَ",ext:"اسْتَخْرِجْ مِنَ القِطْعَةِ",why:"عَلِّلْ"};
function wordBlock(id){const a=WORD[id];if(!a)return "";
 return `<details class="wr"><summary><span class="wsum">${ic("pen")} أَسْئِلَةٌ مِنْ عِنْدِنَا — مَقَالِيَّةٌ وَتَكْمِلَةٌ <span class="own">${a.length}</span></span></summary>`
  +a.map(function(w,i){return `<div class="wq"><div class="wtag">${WK[w.k]||""}</div><div class="wt" dir="rtl">${w.t}</div>`
   +`<div class="wa" dir="rtl">${w.a}</div></div>`}).join("")
  +`</details>`}
function wToggle(b){var d=b.nextElementSibling;if(!d)return;if(d.hidden){d.hidden=false;b.textContent="أَخْفِ الإِجَابَةَ"}else{d.hidden=true;b.textContent="اعْرِضِ الإِجَابَةَ"}}
/* ---- الأسئلة ---- */
function mixQ(q){var n=q.o?q.o.length:0;if(n<2)return q;var idx=[];for(var i=0;i<n;i++)idx.push(i);for(var i=idx.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=idx[i];idx[i]=idx[j];idx[j]=t}var nq={};for(var k in q)nq[k]=q[k];nq.o=idx.map(function(x){return q.o[x]});nq.a=idx.indexOf(q.a);return nq}
function begin(mode,title,items,secs){items=items.map(function(it){return Object.assign({},it,{q:mixQ(it.q)})});cur={mode,title,items,i:0,ans:{},secs,end:secs?Date.now()+secs*1000:0};if(secs)timer=setInterval(tick,1000);qshow()}
function tick(){const left=Math.max(0,Math.round((cur.end-Date.now())/1000));const e=$("tm");if(e)e.textContent=nmb(Math.floor(left/60))+":"+nmb(String(left%60).padStart(2,"0"));if(left<=0){clearInterval(timer);timer=null;finish()}}
function startLesson(id){const r0=findL(id);if(!r0){location.hash="";return home()}const s=r0[0],l=r0[1];begin("lesson",l.title,(l.qs||[]).map((q,i)=>({q,key:l.id+"#"+i,l,s})),0);cur.lid=id}
const FB=m=>m=="lesson"||m=="daily"||m=="ink";
/* ---- عزل LTR ذكي: المعادلة كلها وحدة واحدة، وبعدها أي مقطع لاتيني ---- */
function nadaSegs(t){
  var CH="A-Za-z0-9\u2080-\u2089\u2070\u00b9\u00b2\u00b3\u2074-\u2079\u207a\u207b\u00b7\u2192\u21cc\u2194+()\/=\u2013\u2014\u00b0\u00f7\u00d7\\[\\]\u002e-";
  var RXEQ=new RegExp("["+CH+"\\s]{5,}","g");
  var RXT=new RegExp("["+CH+"]+","g");
  function okEq(s){
    var c=s.replace(/^\s+|\s+$/g,"");
    if(c.length<5)return false;
    if(!/[A-Za-z0-9\u2080-\u2089]/.test(c))return false;
    var arrow=/[\u2192\u21cc\u2194]/.test(c), eq=/=/.test(c), plus=/\+/.test(c);
    if(!(arrow||eq||plus))return false;
    if(!arrow&&!/[A-Z]/.test(c))return false;
    return true;
  }
  function okTok(s){return s.length>=3&&(/[0-9]/.test(s)||/[\u2192\u21cc\u2194]/.test(s))&&/[A-Za-z0-9\u2080-\u2089]/.test(s)}
  var out=[],i=0,buf="";
  while(i<t.length){
    RXEQ.lastIndex=i;var me=RXEQ.exec(t);
    RXT.lastIndex=i;var mt=RXT.exec(t);
    var atEq=me&&me.index===i&&okEq(me[0]);
    var atT=mt&&mt.index===i&&okTok(mt[0]);
    if(atEq){
      var m=me[0],core=m.replace(/^\s+|\s+$/g,""),lead=m.length-m.replace(/^\s+/,"").length;
      var tail="";
      while(core.length>2&&/[.,\u060c]$/.test(core.charAt(core.length-1))){tail=core.charAt(core.length-1)+tail;core=core.slice(0,-1)}
      if(lead){buf+=m.slice(0,lead)}
      if(buf){out.push({k:"t",s:buf});buf=""}
      out.push({k:"e",s:core});
      var rest=tail+m.slice(lead+core.length+tail.length);
      if(rest)buf+=rest;
      i=i+m.length;continue;
    }
    if(atT){
      if(buf){out.push({k:"t",s:buf});buf=""}
      out.push({k:"e",s:mt[0]});
      i=i+mt[0].length;continue;
    }
    buf+=t[i];i++;
  }
  if(buf)out.push({k:"t",s:buf});
  return out;
}
function fml(t){
  t=String(t==null?"":t);
  var segs=nadaSegs(t),h="";
  for(var i=0;i<segs.length;i++){
    if(segs[i].k==="e")h+='<span class="fml" dir="ltr">'+segs[i].s+'</span>';
    else h+=segs[i].s;
  }
  return h;
}
function NadaAsk(){
 var el=document.getElementById("askin"),out=document.getElementById("askout");
 if(!el||!out)return;
 var v=String(el.value||"").trim();
 if(!v){out.innerHTML='<div class="tutor-row warn">اكْتُبْ سُؤَالَكَ أَوَّلًا.</div>';return}
 var it=cur&&cur.items&&cur.items[cur.i];
 if(!it||!window.NadaTutor){out.innerHTML="";return}
 var _loc=(window.NadaTutor.answerHTML||window.NadaTutor.askHTML)(v,it.l);
 if(window.NadaAI&&window.NadaAI.enabled()){
  out.innerHTML='<div class="tutor-row">أُفَكِّرُ…</div>';
  window.NadaAI.ask(v,it.l,9000).then(function(r){out.innerHTML=window.NadaAI.render(r,it.l);try{out.scrollIntoView({behavior:"smooth",block:"nearest"})}catch(e){}})
   .catch(function(e){
     if(e&&(e.code==="busy"||e.code==="auth")){
       out.innerHTML='<div class="tutor-row warn">الْمُعَلِّمُ مَشْغُولٌ لَحْظَةً. جَرِّبْ سُؤَالَكَ بَعْدَ قَلِيلٍ، أَوِ اقْرَأْ شَرْحَ الدَّرْسِ الْمَكْتُوبَ فَوْقُ.</div>';
       return;
     }
     out.innerHTML=_loc;
   });
 } else { out.innerHTML=_loc; }
 try{out.scrollIntoView({behavior:"smooth",block:"nearest"})}catch(e){}
}
function qshow(){const {items,i,mode}=cur,it=items[i],q=it.q,ch=cur.ans[i],fb=FB(mode)&&ch!=null;
 const L=["أ","ب","ج","د"];
 set(cur.mode=="lesson"&&cur.items[0]&&cur.items[0].s?cur.items[0].s.name:cur.title,
  `<div class="qhead"><span class="qwho">سُؤَالٌ ${ar(i+1)} مِنْ ${ar(items.length)}<span class="qav"><img src="img/teacher-top.png" alt=""></span></span>${cur.secs?`<b id="tm"></b>`:""}</div>`
  +`<div class="qprog"><i style="width:${Math.round(100*(i+1)/items.length)}%"></i></div>`
  +`<p class="qtxt" dir="auto">${linkTerms(fml(q.t))}</p>`+(cur.mode!="exam"&&cur.mode!="sixty"?`<button class="shbtn" onclick="shareThis(\'q\')">شَارِكِ السُّؤَالَ</button>`:"")
  +q.o.map((o,k)=>{let c="";if(fb){if(k==q.a)c="ok";else if(k==ch)c="no"}else if(ch==k)c="sel";
   return `<button class="opt ${c}" ${fb?"disabled":""} onclick="pick(${k})"><span class="bdg">${L[k]}</span><span class="ot" dir="auto">${fml(o[0])}${fb&&(k==q.a||k==ch)?`<div class="why">${fml(o[1])}</div>`:""}</span></button>`}).join("")
  +(fb?q.o.map((o,k)=>(k!=q.a&&k!=ch)?`<div class="why" style="border:0;padding:0 6px">• ${fml(o[0])}: ${o[1]}</div>`:"").join(""):"")
  +(fb&&ch!=null&&ch!=q.a&&window.NadaTutor?`<button class="btn g tutorbtn" onclick="NadaTutor.open(cur.items[cur.i].l,cur.items[cur.i].q,cur.ans[cur.i])">🎓 لِمَاذَا كَانَتْ إِجَابَتِي خَاطِئَة؟</button><div id="tutorhost"></div>`:"")
  +(cur.mode!="exam"&&cur.mode!="sixty"&&window.NadaTutor?`<div class="askbox"><div class="askh">اسْأَلْ نَدَى عَنْ أَيِّ شَيْءٍ فِي هَذَا الدَّرْس</div><div class="askrow"><input id="askin" type="text" inputmode="text" placeholder="اكْتُبْ سُؤَالَك هُنَا…" onkeydown="if(event.key==='Enter'){event.preventDefault();NadaAsk()}"><button type="button" onclick="NadaAsk()">اسْأَلْ</button></div><div id="askout"></div></div>`:"")
+((mode=="exam"||mode=="paper")
   ?`<div class="row"><button class="btn g" ${i?"":"disabled"} onclick="cur.i--;qshow()">السَّابِق</button>${i+1<items.length?`<button class="btn" onclick="cur.i++;qshow()">التَّالِي</button>`:""}</div><button class="btn w" onclick="if(confirm('تَسْلِيمُ الِامْتِحَانِ؟'))finish()">تَسْلِيمُ الِامْتِحَانِ</button>`
   :(ch!=null&&FB(mode)?`<button class="btn w" onclick="nextQ()">${i+1<items.length?"التَّالِي":"النَّتِيجَة"}</button>`:"")));
 if(cur.secs)tick()}
function pick(k){cur.ans[cur.i]=k;if(cur.mode=="sixty")nextQ();else qshow()}
function nextQ(){if(cur.i+1<cur.items.length){cur.i++;qshow()}else finish()}
function finish(){if(timer){clearInterval(timer);timer=null}const {items,mode}=cur;let sc=0;
 items.forEach((it,i)=>{const ok=cur.ans[i]==it.q.a;if(ok)sc++;record(it.key,ok)});
 cur.sc=sc;cur.n=items.length;cur.old=rankIdx();cur.stars=0;
 if(mode=="lesson"){const l=items[0].l,p=P[l.id]||{};p.done=true;p.best=Math.max(p.best||0,sc);p.last=sc;cur.stars=starsFor(sc,items.length);p.stars=Math.max(p.stars||0,cur.stars);P[l.id]=p}
 if(mode=="exam"){const s=Math.round(100*sc/items.length),k=cur.sid;cur.stars=starsFor(sc,items.length);S.exams[k]=Math.max(S.exams[k]||0,s)}
 if(mode=="daily")S.daily[today()]=sc;
 cur.nw=rankIdx();S.rank=cur.nw;save();showResult()}
function showResult(){const {items,sc,mode,n}=cur,score=Math.round(100*sc/n),st=cur.stars||0;
 const wr=items.map((it,i)=>[it,i]).filter(([it,i])=>cur.ans[i]!=it.q.a);
 set("النَّتِيجَة",((mode=="exam"||mode=="paper")?`<div class="big" style="font-size:32px">${isEN()?"Your score: "+score+" out of 100":"دَرَجَتُكَ: "+bdN(score)+" مِنْ ١٠٠"}</div>`:`<div class="big" style="font-size:28px">${isEN()?"Correct: "+sc+" out of "+n:"أَجَبْتَ صَحِيحًا: "+bdN(sc)+" مِنْ "+bdN(n)}</div>`)
 +(st?`<div class="cele">${"⭐".repeat(st)}<br>أَحْسَنْتَ!</div>`:"")
 +(cur.nw>cur.old?`<div class="cele" style="font-size:22px">🏅 ارْتَقَيْتَ إِلَى: ${RANKS[cur.nw][1]}</div>`:"")
 +`<p style="text-align:center">${sc==n?"مُمْتَاز!":mode=="paper"?"رَاجِعِ الأَخْطَاءَ ثُمَّ أَعِدِ الوَرَقَةَ":score>=50?"جَيِّد، رَاجِعِ الأَخْطَاءَ":"رَاجِعِ الدَّرْسَ ثُمَّ حَاوِلْ مَرَّةً أُخْرَى"}</p>`
 +(mode=="lesson"?`<button class="btn" onclick="location.hash='q/${cur.lid}'">أَعِدِ الِاخْتِبَارَ</button><button class="btn g" onclick="location.hash='l/${cur.lid}'">رَاجِعِ الدَّرْسَ</button><button class="btn g" onclick="location.hash='f'">☕ فُكَّ رِيقَكَ</button>`:mode=="paper"?`<button class="btn" onclick="paper('${cur.paper.sid}')">أَعِدِ الوَرَقَةَ</button><button class="btn g" onclick="location.hash='m'">المَنْهَجُ</button>`:`<button class="btn" onclick="location.hash=''">الرَّئِيسِيَّة</button>`)
 +(mode=="paper"&&cur.paper?paperTail():"")+(wr.length?`<div class="sub">أَخْطَاؤُكَ حُفِظَتْ فِي «سِرِّ الحِبْرِ».</div><h2>مُرَاجَعَةُ أَخْطَائِكَ</h2>`+wr.map(([it,i])=>qcard(it.q,cur.ans[i],it.l)).join(""):""))}
const hasLbl=function(t){return /^(صحيح|خطأ)\s*:/.test(String(t||"").replace(/[\u064B-\u0652\u0670]/g,""))};
function qcard(q,ch,l){return `<div class="card" style="display:block"><div class="sub">${l?isoT(l.title):""}</div><b>${linkTerms(fml(q.t))}</b>`+q.o.map((o,k)=>`<div class="opt ${k==q.a?"ok":k==ch?"no":""}"><span class="bdg">${["أ","ب","ج","د"][k]}</span><span class="ot" dir="auto">${fml(o[0])}<div class="why">${(k==q.a||k==ch)?(hasLbl(o[1])?"":(k==q.a?(isEN()?"Correct: ":"صَحِيح: "):(isEN()?"Wrong: ":"خَطَأ: "))):""}${fml(o[1])}</div></span></div>`).join("")+`</div>`}
/* ---- تحديات ---- */
function daily(){const t=today();if(S.daily[t]!=null&&!(cur&&cur.mode=="daily"&&cur.sc!=null&&false)){return set("تَحَدِّي اليَوْمِ",`<div class="big">${ar(S.daily[t])} / 5</div><p style="text-align:center">أَنْجَزْتَ تَحَدِّيَ اليَوْمِ. عُدْ غَدًا!</p><button class="btn" onclick="delete S.daily[today()];daily()">تَحَدٍّ جَدِيدٌ</button>`)}
 let keys=[...new Set([...dueKeys(),...wrongKeys()])];
 const rest=D.subjects.filter(s=>s.ready).flatMap(allQ).map(x=>x.key).filter(k=>!keys.includes(k));
 let seed=+t.replace(/-/g,"");const rnd=()=>(seed=(seed*9301+49297)%233280)/233280;rest.sort(()=>rnd()-.5);keys=[...keys.slice(0,5),...rest].slice(0,5);
 if(!keys.length)return set("تَحَدِّي اليَوْمِ","<p>لَا تُوجَدُ أَسْئِلَةٌ بَعْدُ.</p>");begin("daily","تَحَدِّي اليَوْمِ",keys.map(findK),0)}
function sixty(){const a=D.subjects.filter(s=>s.ready).flatMap(allQ).sort(()=>Math.random()-.5).slice(0,3);
 if(!a.length)return set("تَحَدِّي الـ٦٠ ثَانِيَةً","<p>لَا تُوجَدُ أَسْئِلَةٌ بَعْدُ.</p>");begin("sixty","تَحَدِّي الـ٦٠ ثَانِيَةً",a,60)}
/* ---- ورقة الامتحان ---- */
const PAPER={mcq:8,wr:2};
function paperLessons(s){return lessonsOf(s).filter(function(l){return WORD[l.id]&&WORD[l.id].length})}
function paperCards(){return `<h2 class="sect">وَرَقَةُ الِامْتِحَانِ</h2>`+D.subjects.filter(function(s){return s.ready}).map(function(s){
 return `<button class="card" onclick="paper('${s.id}')"><span class="ic">${ic("pen")}</span><span class="tx"><span>وَرَقَةُ الِامْتِحَانِ</span><div class="sub"><span>${s.name}</span> · <span>٨ أَسْئِلَةِ اخْتِيَارٍ</span> · <span>٢ مَقَالِى</span> · <span>٢٠ دَقِيقَةً</span></div></span></button>`}).join("")}
function paperLink(s){return `<a class="btn g" style="margin-top:12px" href="#paper/${s.id}">وَرَقَةُ الِامْتِحَانِ</a>`}
function paper(sid){const s=D.subjects.find(function(x){return x.id==sid&&x.ready})||D.subjects.find(function(x){return x.ready});
 if(!s)return set("وَرَقَةُ الِامْتِحَانِ","<p>لَا تُوجَدُ مَادَّةٌ جَاهِزَةٌ بَعْدُ.</p>");
 const mcq=allQ(s).filter(function(x){return !!x.q}).sort(function(){return Math.random()-.5}).slice(0,PAPER.mcq);
 const wr=paperLessons(s).sort(function(){return Math.random()-.5}).slice(0,PAPER.wr).map(function(l){
  const a=WORD[l.id].slice().sort(function(){return Math.random()-.5});return {lid:l.id,title:l.title,q:a[0]}});
 begin("paper","وَرَقَةُ الِامْتِحَانِ",mcq,mcq.length*60+wr.length*6*60);
 cur.paper={sid:s.id,name:s.name,wr:wr}}
function paperTail(){const p=cur.paper;
 return `<h2>الأَسْئِلَةُ المَقَالِيَّةُ</h2><div class="sub">${isEN()?"These questions are not counted in the score: solve them on paper, then show the model answer.":"هَذِهِ الأَسْئِلَةُ لَا تُحْسَبُ فِى الدَّرَجَةِ: حُلَّهَا فِى وَرَقَةٍ، ثُمَّ اعْرِضِ الإِجَابَةَ النَّمُوذَجِيَّةَ."}</div>`
 +`<div class="wr">`+p.wr.map(function(x){return `<div class="wq"><div class="wtag">${WK[x.q.k]||""}</div><div class="wt" dir="rtl">${x.q.t}</div>`
  +`<button class="btn g wqBtn" onclick="wToggle(this)">اعْرِضِ الإِجَابَةَ</button>`
  +`<div class="wa" dir="rtl" hidden>${x.q.a}</div><div class="sub">${x.title}</div></div>`}).join("")+`</div>`}
function exam(){const nw=wrongKeys().length;const tr=S.track||"sci";const trBtn=(k,t)=>`<button class="btn ${tr===k?"":"g"}" onclick="S.track='${k}';save();exam()">${t}</button>`;set("وَضْعُ الِامْتِحَانِ",`<div class="row" style="display:flex;gap:8px;margin:0 0 10px">${trBtn("sci","الشعبة العلمية")}${trBtn("lit","الشعبة الأدبية")}</div>`+(nw?`<button class="card" onclick="location.hash='w'"><span class="ic">🖋️</span><span class="tx">رَاجِعْ «سِرَّ الحِبْرِ» قَبْلَ الِامْتِحَانِ<div class="sub">${qc(nw)}</div></span></button>`:"")+D.subjects.filter(s=>s.ready&&(function(x){var b=x.branch||"extra";return b===(S.track||"sci")||b==="both"})(s)).map(s=>`<button class="card" onclick="location.hash='e/${s.id}'"><span class="ic">${s.icon}</span><span class="tx">امْتِحَانُ ${s.name}<div class="sub"><span>حتى ٢٠ سؤالًا</span> · <span>دقيقة لكل سؤال</span> · <span>بدون تصحيح حتى التسليم</span>ِ</div></span></button>`).join("")+paperCards())}
function examStart(id){const s=D.subjects.find(x=>x.id==id);if(!s){location.hash="";return home()}const N=20,a=[];let pool=s.units.map(u=>u.lessons.flatMap(l=>(l.qs||[]).map((q,i)=>({q,key:l.id+"#"+i,l})))).filter(u=>u.length);while(a.length<N&&pool.length){pool.forEach(u=>{if(a.length<N&&u.length){a.push(u.splice(Math.floor(Math.random()*u.length),1)[0])}});pool=pool.filter(u=>u.length);}begin("exam","امْتِحَانُ "+s.name,a,a.length*60);cur.sid=id}
/* ---- سر الحبر ---- */
function ink(){const ks=wrongKeys();
 set("سِرُّ الحِبْرِ",`<div class="note"><span>هذه قائمتك الخاصة. كل سؤال تخطئ فيه يحفظ هنا مع تفسيره، ويخرج منها عندما تجيب عنه صحيحا.</span> <span>العدد:</span> <b>${ar(ks.length)}</b></div>`
 +(ks.length?`<button class="btn" onclick="inkGo()">رَاجِعْهَا الآنَ كَاخْتِبَارٍ</button>`+ks.map(k=>{const x=findK(k);return qcard(x.q,-1,x.l)}).join(""):"<p>لَا تُوجَدُ أَخْطَاءٌ. 👏</p>"))}
function inkGo(){const ks=wrongKeys();begin("ink","سِرُّ الحِبْرِ",ks.map(findK),0)}
/* ---- تقدمي ---- */
function prog(){let h=`<div class="hero"><div class="kick">سِلْسِلَةُ المُذَاكَرَةِ</div><h1>${ar(streak())} يَوْمًا</h1><div class="pills"><span class="pill">${ic("star")} ${ar(totalStars())} نَجْمَة</span><span class="pill">${ar(S.days.length)} يَوْمَ مُذَاكَرَةٍ</span><span class="pill">${RANKS[rankIdx()][1]}</span></div></div>`;
 for(const s of D.subjects.filter(s=>s.ready)){
  const dns=lessonsOf(s).filter(l=>P[l.id]&&P[l.id].done).length;
  h+=`<h2 class="sect">${s.name}<span class="sub" style="font-weight:400">· <span dir="ltr">${ar(dns)}/${ar(lessonsOf(s).length)}</span><span class="gsp">&#160;</span>مُكْتَمِل · إِتْقَان <b dir="ltr">${pz(pct(s))}٪</b></span></h2>`;
  h+=`<div class="pwrap">`+s.units.map(u=>{var n=u.lessons.length,dn=u.lessons.filter(l=>P[l.id]&&P[l.id].done).length,pc=upct(u),tq=u.lessons.reduce((a,l)=>a+nqs(l),0);
   return `<div class="prow"><div class="ptop"><b>${u.name}</b><span class="ppct">${pz(pc)}٪</span></div><div class="bar"><i style="width:${pc}%"></i></div><div class="pmeta"><span dir="ltr">${ar(dn)}/${ar(n)}</span><span class="gsp">&#160;</span>مُكْتَمِل · ${qc(tq)}</div></div>`}).join("")+`</div>`}
 h+=`<div class="note">مُرَاجَعَةٌ مُتَبَاعِدَةٌ: السُّؤَالُ الخَطَأُ يَعُودُ بَعْدَ يَوْمٍ ثُمَّ ٣ أَيَّامٍ ثُمَّ أُسْبُوعٍ ثُمَّ شَهْرٍ.<br>مُسْتَحَقٌّ الآنَ: ${qc(dueKeys().length)}.</div>
 <button class="btn g w" onclick="if(confirm('مَسْحُ كُلِّ التَّقَدُّمِ؟')){P={};S={q:{},days:[],daily:{},exams:{},rank:0,calc:null,plan:null};save();prog()}">مَسْحُ التَّقَدُّم</button>`;set("تَقَدُّمِي",h)}
/* ---- جدول المذاكرة ---- */
const DN=["الأَحَد","الِاثْنَيْن","الثُّلَاثَاء","الأَرْبِعَاء","الخَمِيس","الجُمُعَة","السَّبْت"],EN_DN=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"],dnm=()=>(window.nadaLang&&window.nadaLang()==="en")?EN_DN:DN,LMIN=40,REV=5;
const getPlan=()=>S.plan=Object.assign({hours:2,days:[0,1,2,3,4,6],off:[],exams:[]},S.plan||{});
function plan(){const pl=getPlan();
 let h=`<div class="card" style="display:block"><b>كَمْ سَاعَةً تُذَاكِرُ فِي اليَوْمِ؟</b><br><select id="ph" style="font:inherit;font-size:21px">${[1,1.5,2,3,4,5,6].map(x=>`<option value="${x}" ${x==pl.hours?"selected":""}>${ar(x)}</option>`).join("")}</select>
 <p><b>أَيَّامُ المُذَاكَرَةِ:</b></p>${dnm().map((n,i)=>`<label style="display:inline-block;margin:4px 8px"><input type="checkbox" class="pd" value="${i}" ${pl.days.includes(i)?"checked":""} style="transform:scale(1.5)"> ${n}</label>`).join("")}
 <br><button class="btn" onclick="savePlan()">احْفَظِ الجَدْوَلَ</button></div>
 <div class="card" style="display:block"><b>أَيَّامُ إِجَازَةٍ (عِيدٌ، خُرُوجَةٌ...)</b><div class="row"><input type="date" id="pof"><button class="btn" onclick="addOff()">أَضِفْ</button></div>
 ${pl.off.sort().map(d=>`<span class="term" onclick="delOff('${d}')">${ar(d)} ✕</span> `).join("")||'<span class="sub">لَا أَيَّامَ إِجَازَةٍ.</span>'}</div>
 <div class="card" style="display:block"><b>مَوَاعِيدُ الِامْتِحَانَاتِ</b><div class="row"><input type="text" id="pen" placeholder="اسْمُ المَادَّةِ"><input type="date" id="ped"><button class="btn" onclick="addEx()">أَضِفْ</button></div>
 ${pl.exams.sort((a,b)=>a.d<b.d?-1:1).map((e,i)=>`<div>${e.n} · ${ar(e.d)} <span class="term" onclick="delEx(${i})">✕</span></div>`).join("")||'<span class="sub">لَا امْتِحَانَاتٍ.</span>'}
 <div class="sub">قَبْلَ أَوَّلِ امْتِحَانٍ بِـ${ar(REV)} أَيَّامِ مُذَاكَرَةٍ، يَتَحَوَّلُ الجَدْوَلُ إِلَى مُرَاجَعَةٍ بَدَلًا مِنْ دُرُوسٍ جَدِيدَةٍ.</div></div>`;
 set("جَدْوَلُ المُذَاكَرَةِ",h+schedule(pl))}
function schedule(pl){const q=D.subjects.filter(s=>s.ready).flatMap(lessonsOf).filter(l=>!(P[l.id]&&P[l.id].done));
 const cap=Math.max(1,Math.floor(pl.hours*60/LMIN)),t0=today();
 const ex=pl.exams.filter(e=>e.d>=t0).sort((a,b)=>a.d<b.d?-1:1),E=ex[0]&&ex[0].d;
 const days=[];let d=new Date();d.setHours(0,0,0,0);
 for(let k=0;k<180&&days.length<60;k++,d.setDate(d.getDate()+1)){const f=fmt(d);if(E&&f>E)break;if(pl.days.includes(d.getDay())&&!pl.off.includes(f))days.push({f,w:d.getDay(),dd:d.getDate(),mm:d.getMonth()+1})}
 let out="",warn="";
 if(!E){days.length=0;d=new Date();d.setHours(0,0,0,0);for(let k=0;k<400&&days.length<40;k++,d.setDate(d.getDate()+1)){const f=fmt(d);if(pl.days.includes(d.getDay())&&!pl.off.includes(f))days.push({f,w:d.getDay(),dd:d.getDate(),mm:d.getMonth()+1})}}
 if(!days.length)return `<div class="note">لَا تُوجَدُ أَيَّامُ مُذَاكَرَةٍ مُتَاحَةٌ قَبْلَ الِامْتِحَانِ. غَيِّرِ الأَيَّامَ.</div>`;
 const nrev=E?Math.min(REV,Math.max(0,days.length-1)):0,newDays=days.slice(0,days.length-nrev),revDays=days.slice(days.length-nrev);
 const asg=days.map(()=>[]);
 if(E){const K=newDays.length;if(q.length>K*cap)warn=`<div class="note">عَدَدُ الدُّرُوسِ المُتَبَقِّيَةِ (${ar(q.length)}) أَكْثَرُ مِمَّا يَتَّسِعُ لَهُ وَقْتُكَ حَتَّى الِامْتِحَانِ. زِدْ سَاعَاتِكَ أَوْ أَيَّامَكَ.</div>`;
  q.forEach((l,i)=>{const di=Math.min(K-1,Math.floor(i*K/q.length));asg[di].push(l)})}
 else{let di=0;q.forEach(l=>{while(asg[di]&&asg[di].length>=cap)di++;if(asg[di])asg[di].push(l)})}
 const rows=days.map((x,i)=>{const isRev=E&&i>=newDays.length;const ls=asg[i];
  if(!isRev&&!ls.length)return"";
  return `<div class="card planday" style="display:block"><b>${DN[x.w]} ${ar(x.dd)}/${ar(x.mm)}</b>${isRev?`<div>🔁 مُرَاجَعَةٌ: <a href="#w">سِرُّ الحِبْرِ</a> · <a href="#d">تَحَدِّي اليَوْمِ</a> · <a href="#x">امْتِحَانٌ تَجْرِيبِيٌّ</a></div>`:ls.map(l=>`<div><a href="#l/${l.id}">📘 ${isoT(l.title)}</a></div>`).join("")}</div>`}).filter(Boolean);
 if(!q.length&&!E)return "<p>أَنْهَيْتَ كُلَّ الدُّرُوسِ المُتَاحَةِ. 👏</p>";
 return warn+(E?`<div class="sub">${isEN()?`Next exam: ${ex[0].n} · ${E}`:`الِامْتِحَانُ القَادِمُ: ${ex[0].n} · ${ar(E)}`}</div>`:"")+rows.slice(0,14).join("")+`<div class="sub">${isEN()?`Each lesson with its quiz takes about ${LMIN} minutes. The plan redistributes automatically whenever you finish a lesson or change the days off.`:`كُلُّ دَرْسٍ مَعَ اخْتِبَارِهِ نَحْوُ ${ar(LMIN)} دَقِيقَةً. يُعَادُ التَّوْزِيعُ تِلْقَائِيًّا كُلَّمَا أَنْهَيْتَ دَرْسًا أَوْ غَيَّرْتَ الإِجَازَاتِ.`}</div>`}
function savePlan(){const days=[...document.querySelectorAll(".pd")].filter(x=>x.checked).map(x=>+x.value);if(!days.length){alert("اخْتَرْ يَوْمًا وَاحِدًا عَلَى الأَقَلِّ");return}
 const pl=getPlan();pl.hours=+$("ph").value;pl.days=days;save();plan()}
function addOff(){const v=$("pof").value;if(!v)return;const pl=getPlan();if(!pl.off.includes(v))pl.off.push(v);save();plan()}
function delOff(v){const pl=getPlan();pl.off=pl.off.filter(x=>x!=v);save();plan()}
function addEx(){const d=$("ped").value,n=$("pen").value.trim()||"امْتِحَانٌ";if(!d)return;getPlan().exams.push({n,d});save();plan()}
function delEx(i){const pl=getPlan();pl.exams.splice(i,1);save();plan()}
/* ---- فك ريقك ---- */
var STEN={"\u0643\u064e\u064a\u0652\u0641\u064e \u0642\u064e\u0627\u0633\u064e \u0627\u0644\u0628\u0650\u064a\u0631\u064f\u0648\u0646\u0650\u064a\u0651\u064f \u0627\u0644\u0623\u064e\u0631\u0652\u0636\u064e\u061f":"How did Al-Biruni measure the Earth?","\u0627\u0628\u0652\u0646\u064f \u0627\u0644\u0647\u064e\u064a\u0652\u062b\u064e\u0645\u0650 \u0648\u064e\u0633\u0650\u0631\u0651\u064f \u0627\u0644\u0631\u0651\u064f\u0624\u0652\u064a\u064e\u0629\u0650":"Ibn al-Haytham and the secret of sight","\u0645\u064e\u0627\u0631\u0650\u064a \u0643\u064f\u0648\u0631\u0650\u064a \u0648\u064e\u062c\u064e\u0627\u0626\u0650\u0632\u064e\u062a\u064e\u0627 \u0646\u064f\u0648\u0628\u0650\u0644":"Marie Curie and her two Nobel prizes","\u0623\u064e\u062d\u0652\u0645\u064e\u062f \u0632\u064f\u0648\u064e\u064a\u0652\u0644 \u0648\u064e\u0627\u0644\u0641\u0650\u064a\u0645\u0652\u062a\u064f\u0648\u062b\u064e\u0627\u0646\u0650\u064a\u064e\u0629":"Ahmed Zewail and the femtosecond","\u062d\u064e\u062c\u064e\u0631\u064f \u0631\u064e\u0634\u0650\u064a\u062f \u064a\u064e\u062a\u064e\u0643\u064e\u0644\u0651\u064e\u0645\u064f":"The Rosetta Stone speaks"};
(function(){var out={};for(var k in STEN){out[k.replace(/[\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/g,"")]=STEN[k];}STEN=out;})();
function stories(){const L=D.stories||[];set("فُكَّ رِيقَكَ",`<div class="note">خُذْ دَقِيقَتَيْنِ رَاحَةً بَيْنَ كُتْلَتَيِ المُذَاكَرَةِ.</div><button class="btn" onclick="openStory(Math.floor(Math.random()*${L.length}))">قِصَّةٌ عَشْوَائِيَّةٌ</button>`+L.map((s,i)=>`<button class="card" onclick="openStory(${i})"><span class="ic">${s.i}</span><span class="tx">${s.t}${isEN()&&STEN[s.t.replace(/[\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/g,"")]?`<span class="txen" dir="ltr">${STEN[s.t.replace(/[\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/g,"")]}</span>`:""}</span></button>`).join(""))}
function openStory(i){const s=D.stories[i];let sr=String(s.s||""),pre="";const mm=sr.match(/^\s*المصدر\s*:\s*/);if(mm){pre="<span>المصدر</span>: ";sr=sr.slice(mm[0].length);}set(s.t,`<p>${s.b}</p><div class="sub">${pre}${sr}</div><button class="btn" onclick="history.back()">رُجُوعٌ لِلمُذَاكَرَةِ</button>`)}
/* ---- حاسبة الدرجات ---- */
function calc(){if(!S.calc)S.calc=[1,2,3,4,5,6].map(i=>({n:"مَادَّةٌ "+ar(i),m:"",x:""}));
 set("حَاسِبَةُ الدَّرَجَاتِ",`<div class="note">اكْتُبْ دَرَجَتَكَ وَالدَّرَجَةَ النِّهَائِيَّةَ لِكُلِّ مَادَّةٍ (فِعْلِيَّةً أَوْ مُتَوَقَّعَةً). الدَّرَجَةُ النِّهَائِيَّةُ تَخْتَلِفُ بِحَسَبِ المَادَّةِ، فَأَدْخِلْهَا بِنَفْسِكَ.</div><div id="cl"></div><button class="btn" onclick="S.calc.push({n:'مَادَّةٌ',m:'',x:''});save();calc()">+ مَادَّةٌ</button>
 <div class="card" style="display:block" id="cr"></div>
 <div class="note">لَا يَحْتَوِي التَّطْبِيقُ عَلَى حُدُودِ القَبُولِ بِالكُلِّيَّاتِ، لِأَنَّ أَرْقَامَ التَّنْسِيقِ تَتَغَيَّرُ كُلَّ عَامٍ. لِمَعْرِفَةِ التَّنْسِيقِ الرَّسْمِيِّ: <a href="https://tansik.digital.gov.eg" target="_blank" rel="noopener">مَوْقِعُ التَّنْسِيقِ الحُكُومِيُّ (يَحْتَاجُ إِنْتَرْنِت)</a></div>`);
 $("cl").innerHTML=S.calc.map((r,i)=>`<div class="row"><input type="text" value="${r.n}" oninput="S.calc[${i}].n=this.value;save()"><input type="number" inputmode="decimal" placeholder="دَرَجَتِي" value="${r.m}" oninput="S.calc[${i}].m=this.value;cu()"><input type="number" inputmode="decimal" placeholder="النِّهَائِيَّةُ" value="${r.x}" oninput="S.calc[${i}].x=this.value;cu()"><button class="back" style="background:#c0392b" onclick="S.calc.splice(${i},1);save();calc()">✕</button></div>`).join("");cu()}
function cu(){save();let m=0,x=0,bad="";S.calc.forEach(r=>{const a=parseFloat(r.m),b=parseFloat(r.x);if(!isNaN(b)&&b>0){x+=b;if(!isNaN(a)){if(a>b)bad="دَرَجَةٌ أَكْبَرُ مِنَ النِّهَائِيَّةِ!";m+=Math.min(a,b)}}});
 $("cr").innerHTML=x?`المَجْمُوعُ: <b>${ar(m)}</b> مِنْ <b>${ar(x)}</b><div class="big">${ar((100*m/x).toFixed(2))}٪</div>${bad?`<div class="sub" style="color:#c0392b">${bad}</div>`:""}`:"أَدْخِلِ الدَّرَجَاتِ لِيَظْهَرَ المَجْمُوعُ."}
window.onhashchange=route;route();maybeAskName();window.addEventListener('nada:stats',function(){cntPaint()});

/* ---- عزل تلقائي لأي مقطع لاتيني/معادلة باتجاه LTR (المعادلة كلها وحدة) ---- */
(function(){
 function go(n){
  if(!n)return;
  if(n.nodeType===3){
   var t=n.nodeValue;if(!t||t.length<3)return;
   var p=n.parentNode;if(!p)return;
   var pn=p.nodeName;if(pn==='SCRIPT'||pn==='STYLE'||pn==='TEXTAREA'||pn==='INPUT')return;
   if(p.closest&&p.closest('.fml'))return;
   var segs=nadaSegs(t);
   if(!segs.length)return;
   var hasEq=false;for(var q=0;q<segs.length;q++)if(segs[q].k==="e")hasEq=true;
   if(!hasEq)return;
   if(!/[\u0621-\u064A\u066E-\u06D3\u06FA-\u06FF]/.test(t)){
    var sp0=document.createElement('span');sp0.className='fml';sp0.setAttribute('dir','ltr');sp0.textContent=t;
    if(n.__ar!=null)sp0.__ar=n.__ar;
    p.replaceChild(sp0,n);return;
   }
   var frag=document.createDocumentFragment(),first=null;
   for(var i=0;i<segs.length;i++){
    if(segs[i].k==="e"){var sp=document.createElement('span');sp.className='fml';sp.setAttribute('dir','ltr');sp.textContent=segs[i].s;frag.appendChild(sp);if(!first)first=sp}
    else{var tn=document.createTextNode(segs[i].s);frag.appendChild(tn);if(!first)first=tn}
   }
   if(n.__ar!=null&&first)first.__ar=n.__ar;
   p.replaceChild(frag,n);return;
  }
  if(n.nodeType!==1)return;
  var nm=n.nodeName;if(nm==='SCRIPT'||nm==='STYLE'||nm==='TEXTAREA'||nm==='INPUT')return;
  if(n.classList&&n.classList.contains('fml'))return;
  var kids=[].slice.call(n.childNodes);
  for(var i=0;i<kids.length;i++)go(kids[i]);
 }
 try{new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var m=ms[i];
   if(m.type==='characterData'){go(m.target)}
   else{for(var j=0;j<m.addedNodes.length;j++)go(m.addedNodes[j])}}})
  .observe(document.documentElement,{childList:true,subtree:true,characterData:true});}catch(e){}
 document.addEventListener('DOMContentLoaded',function(){try{go(document.body)}catch(e){}});
})();
