/* جَنَّة — محرك البحث.
   يقرأ الفهرس المقسم من index/: manifest.json (الخرائط) + post/ (الفهارس) + docs/ (المستندات)
   + facets.json (الأنواع والأقسام والكتب) + docmap.json.
   لا يُحمَّل شيء قبل أول بحث. */

var CACHE = { manifest: null, facets: null, post: {}, docs: {} };

var DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

export function normalize(text) {
  return String(text == null ? '' : text)
    .replace(DIACRITICS, '')
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .replace(/\u0624/g, '\u0648')
    .replace(/\u0626/g, '\u064A')
    .replace(/[\u060C\u061B\u061F\u066B\u066C.,;:!?"'()\[\]{}<>«»\-\u2013\u2014\/\\|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenize(text) {
  var n = normalize(text);
  if (!n) { return []; }
  return n.split(' ').filter(function (t) { return t.length > 0; });
}

function getJSON(url) {
  return fetch(url, { credentials: 'same-origin' }).then(function (r) {
    if (!r.ok) { throw new Error('HTTP ' + r.status + ' ' + url); }
    return r.json();
  });
}

/* فك ترميز قائمة المستندات: LEB128، وكل قيمة (فرق المستند << 2) | بتات إضافية. */
export function decodePostings(b64) {
  var bin = atob(b64);
  var out = [];
  var i = 0;
  var doc = 0;
  while (i < bin.length) {
    var v = 0;
    var shift = 0;
    for (;;) {
      var b = bin.charCodeAt(i++);
      v += (b & 0x7f) * Math.pow(2, shift);
      if (!(b & 0x80)) { break; }
      shift += 7;
      if (i >= bin.length) { break; }
    }
    doc += Math.floor(v / 4);
    out.push(doc);
  }
  return out;
}

/* أطول مفتاح في post_shards يكون بادئة للكلمة. */
function shardFor(manifest, term) {
  var keys = manifest.post_shards;
  for (var len = Math.min(4, term.length); len >= 1; len--) {
    var k = term.slice(0, len);
    if (keys[k]) { return k; }
  }
  return null;
}

function loadPost(base, manifest, term) {
  var shard = shardFor(manifest, term);
  if (!shard) { return Promise.resolve(null); }
  if (!CACHE.post[shard]) {
    CACHE.post[shard] = getJSON(base + 'post/' + encodeURIComponent(shard) + '.json')
      .then(function (j) { return j.terms || {}; })
      .catch(function () { return {}; });
  }
  return CACHE.post[shard].then(function (terms) { return { shard: shard, terms: terms }; });
}

function distance1(a, b) {
  if (a === b) { return true; }
  var la = a.length, lb = b.length;
  if (Math.abs(la - lb) > 1) { return false; }
  var i = 0, j = 0, diff = 0;
  while (i < la && j < lb) {
    if (a.charAt(i) === b.charAt(j)) { i++; j++; continue; }
    if (++diff > 1) { return false; }
    if (la > lb) { i++; }
    else if (lb > la) { j++; }
    else { i++; j++; }
  }
  return diff + (la - i) + (lb - j) <= 1;
}

function postingsFor(base, manifest, term) {
  return loadPost(base, manifest, term).then(function (res) {
    if (!res) { return []; }
    var hit = res.terms[term];
    if (hit) { return decodePostings(hit[1]); }
    /* خطأ حرف واحد: ندوّر في نفس الشريحة على أقرب كلمة */
    var best = null;
    for (var k in res.terms) {
      if (!Object.prototype.hasOwnProperty.call(res.terms, k)) { continue; }
      if (distance1(term, k)) { best = k; break; }
    }
    if (!best) { return []; }
    return decodePostings(res.terms[best][1]);
  });
}

function intersect(lists) {
  if (!lists.length) { return []; }
  var sorted = lists.slice().sort(function (a, b) { return a.length - b.length; });
  var out = sorted[0];
  for (var i = 1; i < sorted.length; i++) {
    var set = {};
    for (var j = 0; j < sorted[i].length; j++) { set[sorted[i][j]] = 1; }
    out = out.filter(function (d) { return set[d] === 1; });
    if (!out.length) { break; }
  }
  return out;
}

function union(lists) {
  var set = {};
  for (var i = 0; i < lists.length; i++) {
    for (var j = 0; j < lists[i].length; j++) { set[lists[i][j]] = 1; }
  }
  return Object.keys(set).map(Number).sort(function (a, b) { return a - b; });
}

function docFor(base, manifest, id) {
  var per = manifest.docs_per_shard || 16;
  var shard = Math.floor(id / per);
  if (!CACHE.docs[shard]) {
    CACHE.docs[shard] = getJSON(base + 'docs/' + shard + '.json').catch(function () { return []; });
  }
  return CACHE.docs[shard].then(function (arr) { return arr[id - shard * per] || null; });
}

var TYPE_LABEL = ['آية', 'حديث', 'قسم', 'كتاب'];

function hrefFor(doc, facets) {
  if (!doc) { return null; }
  var t = doc[0];
  if (t === 0) { return '/quran/' + doc[1] + '.html#a' + doc[2]; }
  if (t === 1) {
    var b = facets.books[doc[1]];
    return b ? b.href : null;
  }
  if (t === 2) {
    var s = facets.sections[doc[1]];
    return s ? s.href : null;
  }
  if (t === 3) {
    var k = facets.books[doc[1]];
    return k ? k.href : null;
  }
  return null;
}

function subtitle(doc, facets) {
  if (!doc) { return ''; }
  var t = doc[0];
  if (t === 0) {
    var s = facets.surahs[doc[1] - 1];
    return 'سورة ' + (s ? s.name : doc[1]) + ' — الآية ' + doc[2];
  }
  if (t === 1) {
    var b = facets.books[doc[1]];
    return (b ? b.t : 'حديث') + ' — الحديث ' + doc[2];
  }
  return '';
}

function title(doc, facets) {
  if (!doc) { return ''; }
  if (doc[0] === 0) { return 'آية'; }
  var text = String(doc[3] || '');
  var cut = text.split(' — ')[0];
  return cut.length > 90 ? cut.slice(0, 90) + '…' : cut;
}

function body(doc) {
  if (!doc) { return ''; }
  if (doc[0] === 0) { return String(doc[3] || ''); }
  var parts = String(doc[3] || '').split(' — ');
  return parts.length > 1 ? parts.slice(1).join(' — ') : String(doc[3] || '');
}

function highlight(text, terms) {
  var frag = document.createDocumentFragment();
  var norm = normalize(text);
  var marks = [];
  for (var i = 0; i < terms.length; i++) {
    var t = terms[i];
    if (!t) { continue; }
    var from = 0, at;
    while ((at = norm.indexOf(t, from)) !== -1) {
      marks.push([at, at + t.length]);
      from = at + t.length;
    }
  }
  if (!marks.length) { frag.appendChild(document.createTextNode(text)); return frag; }
  marks.sort(function (a, b) { return a[0] - b[0]; });
  var merged = [marks[0]];
  for (var j = 1; j < marks.length; j++) {
    var last = merged[merged.length - 1];
    if (marks[j][0] <= last[1]) { last[1] = Math.max(last[1], marks[j][1]); }
    else { merged.push(marks[j]); }
  }
  var pos = 0;
  for (var k = 0; k < merged.length; k++) {
    var a = merged[k][0], b = merged[k][1];
    if (a > pos) { frag.appendChild(document.createTextNode(text.slice(pos, a))); }
    var m = document.createElement('mark');
    m.textContent = text.slice(a, b);
    frag.appendChild(m);
    pos = b;
  }
  if (pos < text.length) { frag.appendChild(document.createTextNode(text.slice(pos))); }
  return frag;
}

export function mountSearch(host, options) {
  var opts = options || {};
  var base = opts.base || 'index/';
  if (base.charAt(base.length - 1) !== '/') { base += '/'; }
  var pageSize = opts.pageSize || 12;

  host.innerHTML = '';
  var box = document.createElement('div');
  box.className = 'jn-search';

  var input = document.createElement('input');
  input.type = 'search';
  input.className = 'jn-input';
  input.setAttribute('placeholder', 'اكتب كلمة… مثل: الصلاة · صبر · موسى');
  input.setAttribute('aria-label', 'بحث');

  var status = document.createElement('p');
  status.className = 'jn-status';
  status.textContent = 'اكتب كلمة للبحث في الآيات والأحاديث والأقسام والكتب.';

  var list = document.createElement('div');
  list.className = 'jn-results';

  var more = document.createElement('button');
  more.type = 'button';
  more.className = 'jn-more';
  more.hidden = true;
  more.textContent = 'المزيد';

  box.appendChild(input);
  box.appendChild(status);
  box.appendChild(list);
  box.appendChild(more);
  host.appendChild(box);

  var state = { shown: [], total: 0, page: 0, terms: [], seq: 0 };

  function ready() {
    if (CACHE.manifest && CACHE.facets) { return Promise.resolve(); }
    return Promise.all([
      CACHE.manifest ? Promise.resolve(CACHE.manifest) : getJSON(base + 'manifest.json'),
      CACHE.facets ? Promise.resolve(CACHE.facets) : getJSON(base + 'facets.json')
    ]).then(function (res) {
      CACHE.manifest = res[0];
      CACHE.facets = res[1];
    });
  }

  function renderPage() {
    var from = state.page * pageSize;
    var slice = state.shown.slice(from, from + pageSize);
    if (!slice.length) { return Promise.resolve(); }
    return Promise.all(slice.map(function (id) { return docFor(base, CACHE.manifest, id); }))
      .then(function (docs) {
        for (var i = 0; i < docs.length; i++) {
          var doc = docs[i];
          if (!doc) { continue; }
          var href = hrefFor(doc, CACHE.facets);
          var card = document.createElement(href ? 'a' : 'div');
          card.className = 'jn-card';
          if (href) { card.setAttribute('href', href); }
          var head = document.createElement('div');
          head.className = 'jn-card-head';
          var tag = document.createElement('span');
          tag.className = 'jn-tag jn-tag-' + doc[0];
          tag.textContent = TYPE_LABEL[doc[0]] || '';
          head.appendChild(tag);
          var sub = document.createElement('span');
          sub.className = 'jn-sub';
          sub.textContent = subtitle(doc, CACHE.facets);
          head.appendChild(sub);
          card.appendChild(head);
          var ttl = document.createElement('div');
          ttl.className = 'jn-title';
          ttl.appendChild(highlight(title(doc, CACHE.facets), state.terms));
          card.appendChild(ttl);
          var txt = document.createElement('p');
          txt.className = 'jn-text';
          txt.appendChild(highlight(body(doc), state.terms));
          card.appendChild(txt);
          list.appendChild(card);
        }
        state.page++;
        more.hidden = state.shown.length <= state.page * pageSize;
      });
  }

  function run(query) {
    var terms = tokenize(query);
    state.terms = terms;
    if (!terms.length) {
      list.innerHTML = '';
      more.hidden = true;
      status.textContent = 'اكتب كلمة للبحث في الآيات والأحاديث والأقسام والكتب.';
      return;
    }
    var my = ++state.seq;
    status.textContent = 'جارٍ البحث…';
    list.innerHTML = '';
    more.hidden = true;

    ready().then(function () {
      var manifest = CACHE.manifest;
      var tasks = terms.slice(0, 4).map(function (t) { return postingsFor(base, manifest, t); });
      return Promise.all(tasks).then(function (lists) {
        if (my !== state.seq) { return; }
        var ids = intersect(lists);
        if (!ids.length) { ids = union(lists); }
        ids.sort(function (a, b) { return a - b; });
        state.shown = ids;
        state.total = ids.length;
        state.page = 0;
        if (!ids.length) {
          status.textContent = 'لا نتيجة لـ«' + query + '». جرّب كلمة أقل أو جذرًا آخر.';
          return;
        }
        status.textContent = ids.length + ' نتيجة لـ«' + query + '»';
        return renderPage();
      });
    }).catch(function () {
      if (my !== state.seq) { return; }
      status.textContent = 'تعذّر قراءة فهرس البحث. تأكّد من الاتصال ثم أعد المحاولة.';
    });
  }

  var timer = null;
  input.addEventListener('input', function () {
    clearTimeout(timer);
    var v = input.value;
    timer = setTimeout(function () { run(v); }, 220);
  });
  more.addEventListener('click', function () { renderPage(); });

  if (opts.initial) {
    input.value = opts.initial;
    run(opts.initial);
  }

  return { input: input, run: run };
}
