/* جنة القرءان — Service Worker
   تحسين للشبكات الضعيفة:
   - HTML: شبكة بمهلة قصيرة ثم نسخة الكاش.
   - JS/CSS/JSON: الكاش فورًا مع تحديث بالخلفية (stale-while-revalidate).
   - الصور والخطوط: كاش أولًا مع تحديث بالخلفية.
   - مواقيت الصلاة: لا نستخدم نسخة إلا إذا كانت من اليوم نفسه.
   لا يتم تنزيل الصوت أو ملفات PDF تلقائيًا.

   اسم الكاش مربوط ببصمة النشرة: الـworkflow بيكتب مكان __BUILD__
   رقم الكوميت المنشور (SHA) قبل الرفع، فكل نشرة بتفتح كاش جديد
   والزوار بياخدوا الملفات الجديدة، والنشر بيفشل لو الاستبدال ما حصلش. */
const BUILD = '__BUILD__';
const V = 'jannat-' + (BUILD.charAt(0) === '_' ? 'v482-local' : BUILD);
const KEEP = [V, V + '-api', 'jq-audio-v1', 'jq-audio'];

/* اللي بيتخزن مقدمًا: صفحات أساسية وملفات بأسماء ثابتة بس.
   الملفات اللي اسمها فيه ?v= مش بتتخزن هنا، لأن الإصدار بيتغير مع كل نشرة
   والمفتاح بيبقى غلط؛ دي بتتخزن أول ما الصفحة تطلبها. */
const CORE = [
  './', 'index.html', 'manifest.webmanifest', 'quran.html', 'adhkar.html',
  'tafsir.html', 'tasmi3.json', 'share.js', 'app_vayah.js', 'install-app.js',
  'fonts/noto-naskh.woff2'
];

const HTML_TIMEOUT = 3500;
const ASSET_TIMEOUT = 5000;

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(V)
      .then(function (cache) {
        return Promise.all(CORE.map(function (url) {
          return cache.add(url).catch(function () { return null; });
        }));
      })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (key) {
          return KEEP.indexOf(key) < 0;
        }).map(function (key) { return caches.delete(key); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

function isHtml(request, url) {
  return request.mode === 'navigate' ||
    /\.html?$/i.test(url.pathname) ||
    url.pathname.charAt(url.pathname.length - 1) === '/';
}

function fetchWithTimeout(request, timeoutMs, options) {
  var controller = new AbortController();
  var timer = setTimeout(function () { controller.abort(); }, timeoutMs);
  var init = Object.assign({}, options || {}, { signal: controller.signal });
  /* طلبات التنقّل لازم تتطلب بالرابط: تمرير init مع كائن Request وضعُه navigate بيرمي TypeError في كروم،
     وساعتها كنا بنرجع للكاش ونعرض صفحة قديمة. */
  var target = (request && request.url) ? request.url : request;
  return fetch(target, init).then(function (response) {
    clearTimeout(timer);
    /* تنقّل والشبكة حوّلت العنوان (Pages بيحوّل /x.html إلى /x):
       إرجاع الرد النهائي مباشرة لمتصفح بيعمل ERR_FAILED، فبنرجّع التحويل
       نفسه والمتصفح يكمله. */
    if (request && request.mode === 'navigate' && response && response.redirected && response.url) {
      try { return Response.redirect(response.url, 302); } catch (e) {}
    }
    return response;
  }, function (error) {
    clearTimeout(timer);
    throw error;
  });
}

function storeIfOk(cache, request, response) {
  if (response && response.ok && response.type !== 'opaque') {
    return cache.put(request, response.clone()).catch(function () {});
  }
  return Promise.resolve();
}

function networkUpdate(cacheName, request, timeoutMs) {
  return caches.open(cacheName).then(function (cache) {
    return fetchWithTimeout(request, timeoutMs, { cache: 'no-store' }).then(function (response) {
      return storeIfOk(cache, request, response).then(function () { return response; });
    });
  });
}

function offlineHtml() {
  return new Response(
    '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>جنة القرءان</title>' +
    '<body style="font:18px sans-serif;padding:24px;line-height:1.8;background:#f6f2e8;color:#1d2a24">' +
    '<h2>تعذر الاتصال بالإنترنت</h2>' +
    '<p>لا توجد نسخة محفوظة من هذه الصفحة بعد. تحقق من الاتصال ثم أعد المحاولة.</p>' +
    '<button onclick="location.reload()" style="font:inherit;padding:12px 20px;border-radius:12px;border:1px solid #0e7490;background:#0e7490;color:#fff">إعادة المحاولة</button>' +
    '</body></html>',
    { headers: { 'Content-Type': 'text/html; charset=utf-8' }, status: 503 }
  );
}

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') return;

  var url = new URL(request.url);

  /* ملفات الزحف لا تُخزّن. */
  if (/^\/(sitemap[^\/]*\.xml|robots\.txt)$/i.test(url.pathname)) return;

  /* لا نتدخل في PDF أو البث المباشر. */
  if (/\.pdf$/i.test(url.pathname) || /stream|radio/i.test(url.pathname + url.hostname)) return;

  if (url.origin === self.location.origin) {
    /* صفحات HTML: شبكة بمهلة ٣.٥ ثانية، وبعدها النسخة المحفوظة. */
    if (isHtml(request, url)) {
      event.respondWith(
        fetchWithTimeout(request, HTML_TIMEOUT, { cache: 'no-store' })
          .then(function (response) {
            if (!response || !response.ok) return response;
            return caches.open(V)
              .then(function (cache) { return storeIfOk(cache, request, response); })
              .then(function () { return response; });
          })
          .catch(function () {
            return caches.match(request)
              .then(function (cached) { return cached || caches.match('./index.html'); })
              .then(function (cached) { return cached || caches.match('index.html'); })
              .then(function (cached) { return cached || offlineHtml(); });
          })
      );
      return;
    }

    /* JS/CSS/JSON: نرجّع المخزّن فورًا ونحدّث في الخلفية.
       waitUntil هنا قبل أي await — لو اتنادى بعد await الحدث بيخلص ويرمي InvalidStateError. */
    if (/\.(js|css|json)$/i.test(url.pathname)) {
      var assetUpdate = networkUpdate(V, request, ASSET_TIMEOUT);
      event.waitUntil(assetUpdate.catch(function () {}));
      event.respondWith(
        caches.open(V)
          .then(function (cache) { return cache.match(request); })
          .then(function (cached) {
            if (cached) return cached;
            return assetUpdate.catch(function () {
              return new Response('', { status: 504, statusText: 'Offline asset unavailable' });
            });
          })
      );
      return;
    }

    /* صور وخطوط وباقي الثابت: كاش أولًا وتحديث بالخلفية. */
    var staticUpdate = networkUpdate(V, request, ASSET_TIMEOUT);
    event.waitUntil(staticUpdate.catch(function () {}));
    event.respondWith(
      caches.open(V)
        .then(function (cache) { return cache.match(request); })
        .then(function (cached) {
          if (cached) return cached;
          return staticUpdate.catch(function () {
            return new Response('', { status: 504, statusText: 'Offline resource unavailable' });
          });
        })
    );
    return;
  }

  /* مواقيت الصلاة: الشبكة أولًا، والنسخة الاحتياطية لليوم نفسه فقط. */
  if (/aladhan/i.test(url.hostname)) {
    var today = new Date().toLocaleDateString('en-CA');
    event.respondWith(
      caches.open(V + '-api').then(function (cache) {
        return fetchWithTimeout(request, 7000)
          .then(function (response) {
            if (!response || !response.ok) return response;
            var headers = new Headers(response.headers);
            headers.set('x-cached-day', today);
            var saved = new Response(response.clone().body, {
              status: response.status,
              statusText: response.statusText,
              headers: headers
            });
            return cache.put(request, saved).catch(function () {}).then(function () { return response; });
          })
          .catch(function () {
            return cache.match(request).then(function (cached) {
              if (cached && cached.headers.get('x-cached-day') === today) return cached;
              return Response.error();
            });
          });
      })
    );
    return;
  }

  /* واجهات خارجية مساندة: الكاش فورًا مع تحديث بالخلفية. */
  if (/alquran\.cloud|jsdelivr|open-meteo|mp3quran|quranenc|github/i.test(url.hostname)) {
    var apiUpdate = caches.open(V + '-api').then(function (cache) {
      return fetchWithTimeout(request, ASSET_TIMEOUT).then(function (response) {
        return storeIfOk(cache, request, response).then(function () { return response; });
      });
    });
    event.waitUntil(apiUpdate.catch(function () {}));
    event.respondWith(
      caches.open(V + '-api')
        .then(function (cache) { return cache.match(request); })
        .then(function (cached) {
          if (cached) return cached;
          return apiUpdate.catch(function () {
            return new Response('', { status: 504, statusText: 'Offline API unavailable' });
          });
        })
    );
  }
});

/* تحميل تفسير سورة للقراءة أوفلاين بعد أن يفتح المستخدم التفسير. */
self.addEventListener('message', function (event) {
  var data = event.data || {};
  if (data.type !== 'precache-tafsir' || !data.surah) return;
  var number = ('00' + data.surah).slice(-3);
  var urls = ['tafsir/m/' + number + '.json', 'tafsir/s/' + number + '.json', 'surah/' + data.surah + '.html'];
  event.waitUntil(caches.open(V).then(function (cache) {
    return Promise.all(urls.map(function (url) {
      return cache.add(url).catch(function () { return null; });
    }));
  }));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (windows) {
    for (var i = 0; i < windows.length; i++) {
      var client = windows[i];
      if ('focus' in client) {
        if (client.navigate) client.navigate('./#adhkar').catch(function () {});
        return client.focus();
      }
    }
    return self.clients.openWindow('./#adhkar');
  }));
});
