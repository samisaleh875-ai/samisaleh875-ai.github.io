/* استئناف آخر موضع — وحدة واحدة تعمل في كل صفحة.
   الصفحة تعلن موضعها عبر <body data-resume='{"title":"..","detail":".."}'>،
   والوحدة تحفظه تلقائيًا، والرئيسية تعرض زر «متابعة من حيث توقفت». */
(function () {
  var KEY = 'jn:resume';

  function read() {
    try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
  }

  function save(item) {
    if (!item || !item.url || !item.title) return;
    var rec = { title: item.title, detail: item.detail || '', url: item.url, at: Date.now() };
    try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) { /* التخزين ممنوع */ }
    render();
  }

  function render() {
    var box = document.getElementById('jnResume');
    if (!box) return;
    var rec = read();
    if (!rec || !rec.url) { box.hidden = true; return; }
    box.hidden = false;
    var t = box.querySelector('[data-resume-title]');
    var d = box.querySelector('[data-resume-detail]');
    var a = box.querySelector('a');
    if (t) t.textContent = rec.title;
    if (d) d.textContent = rec.detail || '';
    if (a) a.href = rec.url;
  }

  function autoSave() {
    var el = document.body;
    var raw = el && el.getAttribute('data-resume');
    if (!raw) return;
    var data;
    try { data = JSON.parse(raw); } catch (e) { return; }
    data.url = location.pathname + location.hash;
    save(data);
  }

  window.JannahResume = { save: save, read: read, render: render };
  document.addEventListener('DOMContentLoaded', function () { autoSave(); render(); });
})();
