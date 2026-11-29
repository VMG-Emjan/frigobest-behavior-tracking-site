/**
 * FrigoBest Kullanıcı Davranış Takip Sistemi
 * Topladığı veriler: tıklamalar, sekme süreleri, reklam etkileşimleri, scroll, sayfa görünürlüğü
 */
(function () {
  'use strict';

  // ---- YARDIMCI FONKSİYONLAR ----

  function now() { return Date.now(); }
  function iso() { return new Date().toISOString(); }
  function uuid() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      const r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
  }

  // ---- OTURUM BAŞLATMA ----

  let session = JSON.parse(localStorage.getItem('fgb_session') || 'null');
  if (!session) {
    session = {
      id: uuid(),
      startTime: iso(),
      userAgent: navigator.userAgent,
      screenW: screen.width,
      screenH: screen.height,
      language: navigator.language,
      referrer: document.referrer || 'direct',
      pageViews: 1
    };
  } else {
    session.pageViews = (session.pageViews || 0) + 1;
    session.lastSeen = iso();
  }
  localStorage.setItem('fgb_session', JSON.stringify(session));

  // ---- VERİ DEPOLAMA ----

  function getData(key) {
    return JSON.parse(localStorage.getItem(key) || '[]');
  }
  function saveData(key, arr) {
    localStorage.setItem(key, JSON.stringify(arr));
  }
  function pushEvent(key, event) {
    const arr = getData(key);
    arr.push({ ...event, sessionId: session.id, ts: iso() });
    // son 5000 kayıt sakla
    if (arr.length > 5000) arr.splice(0, arr.length - 5000);
    saveData(key, arr);
  }

  // ---- 1. TIKLAMALAR ----

  document.addEventListener('click', function (e) {
    const el = e.target.closest('[data-track-click]') || e.target;
    const trackId = el.dataset && el.dataset.trackClick;
    const tagName = el.tagName.toLowerCase();
    const text = el.innerText ? el.innerText.slice(0, 60) : '';
    const product = el.dataset && el.dataset.product;

    pushEvent('fgb_clicks', {
      type: 'click',
      trackId: trackId || null,
      product: product || null,
      tag: tagName,
      text: text,
      x: e.clientX,
      y: e.clientY,
      path: buildPath(el)
    });
  });

  function buildPath(el) {
    const parts = [];
    let cur = el;
    let depth = 0;
    while (cur && cur !== document.body && depth < 4) {
      let desc = cur.tagName.toLowerCase();
      if (cur.id) desc += '#' + cur.id;
      else if (cur.className && typeof cur.className === 'string') {
        desc += '.' + cur.className.trim().split(/\s+/)[0];
      }
      parts.unshift(desc);
      cur = cur.parentElement;
      depth++;
    }
    return parts.join(' > ');
  }

  // ---- 2. REKLAM TIKLAMA ----

  document.addEventListener('click', function (e) {
    // data-track-ad butonları
    const adBtn = e.target.closest('[data-track-ad]');
    if (adBtn) {
      const adId = adBtn.dataset.trackAd;
      const adBanner = adBtn.closest('[data-ad-id]');
      pushEvent('fgb_ads', {
        type: 'ad_click',
        adId: adId,
        adName: adBanner ? adBanner.dataset.adName : adId,
        btnText: adBtn.innerText
      });
    }

    // reklam bannerine tıklama (butona değil banner'a)
    const adBanner = e.target.closest('[data-ad-id]');
    if (adBanner && !adBtn) {
      pushEvent('fgb_ads', {
        type: 'ad_banner_click',
        adId: adBanner.dataset.adId,
        adName: adBanner.dataset.adName
      });
    }
  });

  // Reklam görünürlük takibi (ekrana girdiğinde)
  const adObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        pushEvent('fgb_ads', {
          type: 'ad_impression',
          adId: entry.target.dataset.adId,
          adName: entry.target.dataset.adName,
          ratio: Math.round(entry.intersectionRatio * 100)
        });
      }
    });
  }, { threshold: 0.5 });

  document.querySelectorAll('[data-ad-id]').forEach(function (el) {
    adObserver.observe(el);
  });

  // ---- 3. SEKME / BÖLÜM ZAMAN TAKİBİ ----

  const sectionTimers = {};    // hangi bölümde ne zaman girildi
  const sectionTotals = JSON.parse(localStorage.getItem('fgb_section_totals') || '{}');

  const sectionObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      const sectionId = entry.target.dataset.section;
      if (!sectionId) return;

      if (entry.isIntersecting) {
        sectionTimers[sectionId] = now();
        pushEvent('fgb_sections', {
          type: 'section_enter',
          section: sectionId
        });
      } else {
        if (sectionTimers[sectionId]) {
          const elapsed = now() - sectionTimers[sectionId];
          sectionTotals[sectionId] = (sectionTotals[sectionId] || 0) + elapsed;
          localStorage.setItem('fgb_section_totals', JSON.stringify(sectionTotals));
          pushEvent('fgb_sections', {
            type: 'section_leave',
            section: sectionId,
            durationMs: elapsed
          });
          delete sectionTimers[sectionId];
        }
      }
    });
  }, { threshold: 0.3 });

  document.querySelectorAll('[data-section]').forEach(function (el) {
    sectionObserver.observe(el);
  });

  // ---- 4. SAYFA GÖRÜNÜRLÜKLERİ (SEKME DEĞİŞTİRME) ----

  let hiddenAt = null;

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      hiddenAt = now();
      pushEvent('fgb_visibility', {
        type: 'tab_hidden',
        url: location.href
      });
    } else {
      const awayMs = hiddenAt ? now() - hiddenAt : 0;
      pushEvent('fgb_visibility', {
        type: 'tab_visible',
        awayMs: awayMs,
        url: location.href
      });
      hiddenAt = null;
    }
  });

  // ---- 5. SCROLL TAKİBİ ----

  let maxScroll = 0;
  let scrollSamples = [];
  let scrollTimer = null;

  window.addEventListener('scroll', function () {
    const scrollPct = Math.round((window.scrollY / (document.body.scrollHeight - window.innerHeight)) * 100);
    if (scrollPct > maxScroll) maxScroll = scrollPct;
    scrollSamples.push(scrollPct);

    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(function () {
      pushEvent('fgb_scroll', {
        type: 'scroll_depth',
        maxPct: maxScroll,
        avgPct: Math.round(scrollSamples.reduce((a, b) => a + b, 0) / scrollSamples.length),
        samples: scrollSamples.length
      });
      scrollSamples = [];
    }, 1000);
  });

  // ---- 6. SAYFA YÜKLEME & PERFORMANS ----

  window.addEventListener('load', function () {
    const perf = performance.timing;
    const loadMs = perf.loadEventEnd - perf.navigationStart;
    pushEvent('fgb_perf', {
      type: 'page_load',
      loadMs: loadMs,
      domMs: perf.domInteractive - perf.navigationStart,
      url: location.href
    });
  });

  // ---- 7. OTURUM BİTİŞİ ----

  window.addEventListener('beforeunload', function () {
    // açık bölümlerin sürelerini kaydet
    Object.keys(sectionTimers).forEach(function (sectionId) {
      const elapsed = now() - sectionTimers[sectionId];
      sectionTotals[sectionId] = (sectionTotals[sectionId] || 0) + elapsed;
    });
    localStorage.setItem('fgb_section_totals', JSON.stringify(sectionTotals));

    // session kapanış
    const stored = JSON.parse(localStorage.getItem('fgb_session') || '{}');
    stored.lastSeen = iso();
    stored.totalSessionMs = (stored.totalSessionMs || 0) + (now() - (session._startMs || now()));
    localStorage.setItem('fgb_session', JSON.stringify(stored));
  });

  session._startMs = now();

  // ---- 8. NAV LİNK TAKİBİ ----

  document.querySelectorAll('.nav-link').forEach(function (link) {
    link.addEventListener('click', function () {
      pushEvent('fgb_nav', {
        type: 'nav_click',
        tab: link.dataset.tab,
        text: link.innerText
      });
      // aktif class güncelle
      document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
      link.classList.add('active');
    });
  });

  // ---- PUBLIC API ----
  window.FGBTracker = {
    getSession: function () { return session; },
    getClicks: function () { return getData('fgb_clicks'); },
    getAds: function () { return getData('fgb_ads'); },
    getSections: function () { return getData('fgb_sections'); },
    getSectionTotals: function () { return JSON.parse(localStorage.getItem('fgb_section_totals') || '{}'); },
    getVisibility: function () { return getData('fgb_visibility'); },
    getScroll: function () { return getData('fgb_scroll'); },
    getEcom: function () { return getData('fgb_ecommerce'); },

    // E-ticaret olaylarını kaydet (app.js bu metodu çağırır)
    pushEcom: function (eventName, data) {
      pushEvent('fgb_ecommerce', { event: eventName, ...data });
    },

    getAll: function () {
      return {
        session: session,
        clicks: getData('fgb_clicks'),
        ads: getData('fgb_ads'),
        sections: getData('fgb_sections'),
        sectionTotals: JSON.parse(localStorage.getItem('fgb_section_totals') || '{}'),
        visibility: getData('fgb_visibility'),
        scroll: getData('fgb_scroll'),
        perf: getData('fgb_perf'),
        nav: getData('fgb_nav'),
        ecommerce: getData('fgb_ecommerce'),
        exportedAt: iso()
      };
    },
    exportJSON: function () {
      const data = JSON.stringify(window.FGBTracker.getAll(), null, 2);
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'fgb_analytics_' + new Date().toISOString().slice(0, 10) + '.json';
      a.click();
      URL.revokeObjectURL(url);
    },
    clearAll: function () {
      ['fgb_clicks','fgb_ads','fgb_sections','fgb_section_totals','fgb_visibility','fgb_scroll','fgb_perf','fgb_nav','fgb_session','fgb_ecommerce'].forEach(function(k){ localStorage.removeItem(k); });
      console.log('[FGBTracker] Tüm veriler silindi.');
    }
  };

  console.log('[FGBTracker] Başlatıldı. Session:', session.id);
})();
