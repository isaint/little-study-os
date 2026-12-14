/* LittleStudy OS — One-Click Travel Offline Pack Manager (v1.13, Pure ES5) */
(function () {
  window.LSModules = window.LSModules || {};

  var MODAL_ID = 'travelOfflineModal';
  var state = {
    ctx: null,
    scope: 'all',
    langs: { yue: true, zh: true, en: true },
    running: false,
    aborted: false,
    persisted: null
  };

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatBytes(bytes) {
    if (!bytes || bytes <= 0) return '0 MB';
    if (bytes >= 1024 * 1024 * 1024) {
      return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
    }
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function toAbsUrl(rel) {
    if (!rel) return '';
    var clean = String(rel).trim();
    if (!clean) return '';
    if (clean.indexOf('http://') === 0 || clean.indexOf('https://') === 0) {
      return clean;
    }
    if (clean.charAt(0) !== '/' && clean.indexOf('./') !== 0) {
      clean = './' + clean;
    }
    try {
      return new URL(clean, window.location.href).href;
    } catch (e) {
      return clean;
    }
  }

  function pickTargetStories(ctx, scope) {
    var all = (ctx && ctx.getCatalog ? ctx.getCatalog() : []) || [];
    if (scope === 'filtered') {
      return (ctx && ctx.getFilteredStories ? ctx.getFilteredStories() : all) || [];
    }
    if (scope === 'family') {
      return all.filter(function (s) {
        return ctx && ctx.isFamilyStory ? ctx.isFamilyStory(s) : false;
      });
    }
    if (scope === 'quick10') {
      var favs = (ctx && ctx.getFavorites ? ctx.getFavorites() : {}) || {};
      var ranked = all.slice().sort(function (a, b) {
        var fa = favs[a.id] ? 1 : 0;
        var fb = favs[b.id] ? 1 : 0;
        if (fa !== fb) return fb - fa;
        var fama = (ctx && ctx.isFamilyStory && ctx.isFamilyStory(a)) ? 1 : 0;
        var famb = (ctx && ctx.isFamilyStory && ctx.isFamilyStory(b)) ? 1 : 0;
        if (fama !== famb) return famb - fama;
        var la = Number(a.level || 2);
        var lb = Number(b.level || 2);
        if (la !== lb) return la - lb;
        return 0;
      });
      return ranked.slice(0, 10);
    }
    return all;
  }

  function countCached(stories, cachedMap) {
    var n = 0;
    for (var i = 0; i < stories.length; i++) {
      if (cachedMap && cachedMap[stories[i].id]) n++;
    }
    return n;
  }

  function collectActivityAssetUrls(activities) {
    var urls = [];
    if (!Array.isArray(activities)) return urls;
    for (var i = 0; i < activities.length; i++) {
      var a = activities[i];
      if (!a) continue;
      if (a.cover) urls.push(toAbsUrl(a.cover));
      if (a.image) urls.push(toAbsUrl(a.image));
      var rounds = a.rounds || a.items || a.cards || [];
      if (Array.isArray(rounds)) {
        for (var j = 0; j < rounds.length; j++) {
          var r = rounds[j];
          if (r && r.image) urls.push(toAbsUrl(r.image));
          if (r && r.audio) {
            if (typeof r.audio === 'string') {
              urls.push(toAbsUrl(r.audio));
            } else if (typeof r.audio === 'object') {
              if (r.audio.yue) urls.push(toAbsUrl(r.audio.yue));
              if (r.audio.zh) urls.push(toAbsUrl(r.audio.zh));
              if (r.audio.en) urls.push(toAbsUrl(r.audio.en));
            }
          }
        }
      }
    }
    return urls;
  }

  function updateStorageInfo() {
    var quotaEl = document.getElementById('offStorageText');
    var persistEl = document.getElementById('offPersistBadge');
    if (navigator.storage && navigator.storage.estimate && quotaEl) {
      navigator.storage.estimate().then(function (est) {
        var used = formatBytes(est.usage || 0);
        var avail = formatBytes(Math.max(0, (est.quota || 0) - (est.usage || 0)));
        quotaEl.textContent = '💾 已用 ' + used + ' · 可用约 ' + avail;
      }).catch(function () {
        quotaEl.textContent = '💾 本地离线缓存已就绪';
      });
    } else if (quotaEl) {
      quotaEl.textContent = '💾 本地离线缓存已就绪';
    }
    if (navigator.storage && navigator.storage.persisted && persistEl) {
      navigator.storage.persisted().then(function (isPersisted) {
        state.persisted = !!isPersisted;
        persistEl.textContent = isPersisted ? '🔒 防系统清理保护：已开启' : '🔓 下载时将自动申请防清理保护';
        persistEl.classList.toggle('is-on', !!isPersisted);
      }).catch(function () {});
    }
  }

  function refreshScopeCounts() {
    var ctx = state.ctx;
    if (!ctx) return;
    var cachedMap = (ctx.getCachedStories ? ctx.getCachedStories() : {}) || {};
    var all = pickTargetStories(ctx, 'all');
    var flt = pickTargetStories(ctx, 'filtered');
    var fam = pickTargetStories(ctx, 'family');
    var q10 = pickTargetStories(ctx, 'quick10');

    var cachedAll = countCached(all, cachedMap);
    var sumEl = document.getElementById('offSummaryBadge');
    if (sumEl) {
      sumEl.textContent = '📶 已离线 ' + cachedAll + ' / ' + all.length + ' 本绘本';
    }

    var map = {
      all: all.length + ' 本绘本 + 全部互动小屋（已存 ' + cachedAll + ' 本）',
      filtered: flt.length + ' 本（已存 ' + countCached(flt, cachedMap) + ' 本）',
      family: fam.length + ' 本（已存 ' + countCached(fam, cachedMap) + ' 本）',
      quick10: q10.length + ' 本优先收藏/原创/L1（已存 ' + countCached(q10, cachedMap) + ' 本）'
    };
    ['all', 'filtered', 'family', 'quick10'].forEach(function (k) {
      var el = document.getElementById('offScopeMeta_' + k);
      if (el) el.textContent = map[k];
    });
  }

  function ensureModal() {
    var existing = document.getElementById(MODAL_ID);
    if (existing) return existing;

    var wrap = document.createElement('div');
    wrap.id = MODAL_ID;
    wrap.className = 'offline-modal-mask hidden';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', '出门一键全量离线包');
    wrap.innerHTML =
      '<div class="offline-modal-card">'
      + '<div class="offline-modal-head">'
      + '<div>'
      + '<h2 class="offline-modal-title">✈️ 出门一键离线包</h2>'
      + '<p class="offline-modal-sub">坐飞机、高铁、回老家没 Wi-Fi，也能完整听读绘本与玩互动小屋</p>'
      + '</div>'
      + '<button type="button" class="offline-close-btn" id="btnCloseOfflineModal" aria-label="关闭">✕</button>'
      + '</div>'

      + '<div class="offline-status-strip">'
      + '<span class="offline-stat-pill" id="offSummaryBadge">📶 已离线 -- / -- 本</span>'
      + '<span class="offline-stat-pill" id="offStorageText">💾 正在检测存储空间...</span>'
      + '<span class="offline-stat-pill" id="offPersistBadge">🔓 离线防清理保护</span>'
      + '</div>'

      + '<div class="offline-section-label">1. 选择要打包的内容</div>'
      + '<div class="offline-scope-grid" id="offScopeGrid">'
      + '<label class="offline-scope-card active" data-scope="all"><input type="radio" name="offScope" value="all" checked>'
      + '<div class="offline-scope-name">📦 全部绘本 + 互动活动</div>'
      + '<div class="offline-scope-meta" id="offScopeMeta_all">全部内容</div></label>'

      + '<label class="offline-scope-card" data-scope="quick10"><input type="radio" name="offScope" value="quick10">'
      + '<div class="offline-scope-name">⚡ 精选 10 本轻装出行</div>'
      + '<div class="offline-scope-meta" id="offScopeMeta_quick10">最快约 20 秒</div></label>'

      + '<label class="offline-scope-card" data-scope="filtered"><input type="radio" name="offScope" value="filtered">'
      + '<div class="offline-scope-name">📚 当前书架筛选</div>'
      + '<div class="offline-scope-meta" id="offScopeMeta_filtered">当前列表</div></label>'

      + '<label class="offline-scope-card" data-scope="family"><input type="radio" name="offScope" value="family">'
      + '<div class="offline-scope-name">✨ 家庭与宝贝原创</div>'
      + '<div class="offline-scope-meta" id="offScopeMeta_family">家庭原创绘本</div></label>'
      + '</div>'

      + '<div class="offline-section-label">2. 选择同时缓存的配音语言（插图与文字始终全量缓存）</div>'
      + '<div class="offline-lang-row">'
      + '<label class="offline-lang-chip"><input type="checkbox" id="offLangYue" checked> 🟠 粵語 MP3</label>'
      + '<label class="offline-lang-chip"><input type="checkbox" id="offLangZh" checked> 🟡 普通话 MP3</label>'
      + '<label class="offline-lang-chip"><input type="checkbox" id="offLangEn" checked> 🟢 English MP3</label>'
      + '</div>'

      + '<div class="offline-progress-panel hidden" id="offProgressPanel">'
      + '<div class="offline-progress-top">'
      + '<span id="offProgressTitle">准备打包...</span>'
      + '<span id="offProgressPct">0%</span>'
      + '</div>'
      + '<div class="offline-progress-track"><div class="offline-progress-fill" id="offProgressFill" style="width:0%"></div></div>'
      + '<div class="offline-progress-detail" id="offProgressDetail">正在整理离线清单...</div>'
      + '</div>'

      + '<div class="offline-modal-foot">'
      + '<button type="button" class="offline-btn-danger" id="btnClearOfflineCache">🧹 清空离线缓存</button>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-left:auto;">'
      + '<button type="button" class="offline-btn-ghost hidden" id="btnCancelOffline">⏸ 停止下载</button>'
      + '<button type="button" class="offline-btn-primary" id="btnStartOffline">🚀 开始一键离线打包</button>'
      + '</div>'
      + '</div>'
      + '</div>';

    document.body.appendChild(wrap);

    wrap.addEventListener('click', function (e) {
      if (e.target === wrap && !state.running) {
        closeModal();
      }
    });

    document.getElementById('btnCloseOfflineModal').addEventListener('click', function () {
      if (state.running) {
        if (!window.confirm('离线包正在下载中，确认暂停并关闭窗口吗？（已缓存的绘本会自动保留）')) return;
        state.aborted = true;
      }
      closeModal();
    });

    var scopeCards = wrap.querySelectorAll('.offline-scope-card');
    for (var i = 0; i < scopeCards.length; i++) {
      scopeCards[i].addEventListener('click', function () {
        if (state.running) return;
        var sc = this.getAttribute('data-scope');
        state.scope = sc;
        var allC = wrap.querySelectorAll('.offline-scope-card');
        for (var j = 0; j < allC.length; j++) {
          allC[j].classList.toggle('active', allC[j].getAttribute('data-scope') === sc);
        }
      });
    }

    document.getElementById('btnStartOffline').addEventListener('click', startPacking);
    document.getElementById('btnCancelOffline').addEventListener('click', function () {
      state.aborted = true;
      var detail = document.getElementById('offProgressDetail');
      if (detail) detail.textContent = '正在安全停止（已缓存的文件会保留）...';
    });
    document.getElementById('btnClearOfflineCache').addEventListener('click', clearAllOfflineCache);

    return wrap;
  }

  function closeModal() {
    var m = document.getElementById(MODAL_ID);
    if (m) m.classList.add('hidden');
  }

  function setControlsDisabled(disabled) {
    var ids = ['btnStartOffline', 'btnClearOfflineCache', 'offLangYue', 'offLangZh', 'offLangEn'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el) el.disabled = !!disabled;
    }
    var radios = document.querySelectorAll('#' + MODAL_ID + ' input[name="offScope"]');
    for (var j = 0; j < radios.length; j++) {
      radios[j].disabled = !!disabled;
    }
    var cancelBtn = document.getElementById('btnCancelOffline');
    if (cancelBtn) cancelBtn.classList.toggle('hidden', !disabled);
  }

  function setProgressUI(pct, title, detail) {
    var panel = document.getElementById('offProgressPanel');
    if (panel) panel.classList.remove('hidden');
    var fill = document.getElementById('offProgressFill');
    var pctEl = document.getElementById('offProgressPct');
    var titleEl = document.getElementById('offProgressTitle');
    var detailEl = document.getElementById('offProgressDetail');
    var safePct = Math.max(0, Math.min(100, Math.round(pct)));
    if (fill) fill.style.width = safePct + '%';
    if (pctEl) pctEl.textContent = safePct + '%';
    if (titleEl && title) titleEl.textContent = title;
    if (detailEl && detail) detailEl.textContent = detail;
  }

  function cacheUrlIfNeeded(cache, absUrl) {
    return cache.match(absUrl).then(function (hit) {
      if (hit) return 'skipped';
      return fetch(absUrl, { credentials: 'same-origin' }).then(function (res) {
        if (res && res.ok && res.status === 200) {
          return cache.put(absUrl, res).then(function () { return 'downloaded'; });
        }
        return 'failed';
      }).catch(function () {
        return 'failed';
      });
    });
  }

  function runPool(items, concurrency, workerFn) {
    var idx = 0;
    var active = 0;
    return new Promise(function (resolve) {
      function next() {
        if (state.aborted || idx >= items.length) {
          if (active === 0) resolve();
          return;
        }
        while (!state.aborted && active < concurrency && idx < items.length) {
          var item = items[idx++];
          active++;
          Promise.resolve(workerFn(item)).then(function () {
            active--;
            next();
          }, function () {
            active--;
            next();
          });
        }
      }
      if (!items.length) resolve();
      else next();
    });
  }

  function startPacking() {
    var ctx = state.ctx;
    if (!ctx || state.running) return;
    if (!('caches' in window)) {
      if (ctx.showToast) ctx.showToast('当前浏览器不支持离线缓存');
      return;
    }

    var selectedLangs = [];
    if (document.getElementById('offLangYue').checked) selectedLangs.push('yue');
    if (document.getElementById('offLangZh').checked) selectedLangs.push('zh');
    if (document.getElementById('offLangEn').checked) selectedLangs.push('en');

    var targets = pickTargetStories(ctx, state.scope);
    if (!targets.length) {
      if (ctx.showToast) ctx.showToast('当前范围内没有可打包的绘本');
      return;
    }

    state.running = true;
    state.aborted = false;
    setControlsDisabled(true);
    var startTs = Date.now();
    var cacheName = ctx.mediaCacheName || 'littlestudy-media-v1';

    setProgressUI(2, '正在申请本地防清理存储并准备清单...', '共选中 ' + targets.length + ' 本绘本');

    // Best-effort persistent storage so iPadOS/Android doesn't evict offline books mid-trip
    var persistPromise = (navigator.storage && navigator.storage.persist)
      ? navigator.storage.persist().then(function () { updateStorageInfo(); }).catch(function () {})
      : Promise.resolve();

    var downloaded = 0;
    var skipped = 0;
    var failed = 0;
    var booksDone = 0;
    var coreUrls = [
      toAbsUrl('./data/catalog.json'),
      toAbsUrl('/api/packs'),
      toAbsUrl('/api/activities'),
      toAbsUrl('/api/family/settings')
    ];

    persistPromise.then(function () {
      return caches.open(cacheName);
    }).then(function (cache) {
      // Phase 1: Cache core catalog + learning room APIs + activity media
      setProgressUI(5, '正在离线保存书架目录与 6 大互动小屋...', '同步绘本目录与学习活动数据');
      return Promise.all(coreUrls.map(function (u) {
        return fetch(u, { credentials: 'same-origin' }).then(function (res) {
          if (res && res.ok && res.status === 200) {
            var clone = res.clone();
            cache.put(u, clone);
            if (u.indexOf('/api/activities') !== -1) {
              return res.json().catch(function () { return null; });
            }
          }
          return null;
        }).catch(function () { return null; });
      })).then(function (results) {
        var actData = null;
        for (var i = 0; i < results.length; i++) {
          if (results[i] && results[i].activities) actData = results[i].activities;
        }
        var actAssets = collectActivityAssetUrls(actData);
        if (!actAssets.length) return cache;
        return runPool(actAssets, 4, function (u) {
          return cacheUrlIfNeeded(cache, u).then(function (st) {
            if (st === 'downloaded') downloaded++;
            else if (st === 'skipped') skipped++;
            else failed++;
          });
        }).then(function () { return cache; });
      });
    }).then(function (cache) {
      // Phase 2: Process books sequentially (each book's media assets in 4-way parallel)
      // so every completed book immediately gets its full JSON + images + selected MP3s
      // and lights up its offline badge on the bookshelf!
      var bookIdx = 0;

      function processNextBook() {
        if (state.aborted || bookIdx >= targets.length) {
          return Promise.resolve();
        }
        var meta = targets[bookIdx++];
        var storyTitle = (meta.title && (meta.title.zh || meta.title.yue || meta.title.en)) || meta.id;
        var storyUrl = toAbsUrl('./data/stories/' + encodeURIComponent(meta.id) + '.json');

        var pctBase = 10 + (booksDone / Math.max(1, targets.length)) * 88;
        var elapsedSec = Math.max(1, Math.round((Date.now() - startTs) / 1000));
        var etaText = '';
        if (booksDone > 0) {
          var remain = Math.max(1, Math.round((elapsedSec / booksDone) * (targets.length - booksDone)));
          etaText = ' · 约剩 ' + remain + ' 秒';
        }
        setProgressUI(
          pctBase,
          '正在打包第 ' + (booksDone + 1) + ' / ' + targets.length + ' 本：' + storyTitle,
          '新下载 ' + downloaded + ' 项 · 跳过已存 ' + skipped + ' 项' + (failed > 0 ? (' · 忽略 ' + failed + ' 项') : '') + etaText
        );

        return fetch(storyUrl, { credentials: 'same-origin' }).then(function (res) {
          if (res && res.ok && res.status === 200) {
            return res.clone().json().then(function (storyObj) {
              return cache.put(storyUrl, res).then(function () { return storyObj; });
            });
          }
          return cache.match(storyUrl).then(function (hit) {
            return hit ? hit.json() : null;
          });
        }).catch(function () {
          return cache.match(storyUrl).then(function (hit) {
            return hit ? hit.json() : null;
          });
        }).then(function (storyObj) {
          if (!storyObj || state.aborted) return;
          var seen = {};
          var assetUrls = [];
          function addAsset(rel) {
            var abs = toAbsUrl(rel);
            if (abs && !seen[abs]) {
              seen[abs] = true;
              assetUrls.push(abs);
            }
          }
          if (meta.cover) addAsset(meta.cover);
          if (storyObj.cover) addAsset(storyObj.cover);
          var pages = storyObj.pages || [];
          for (var p = 0; p < pages.length; p++) {
            var pg = pages[p];
            if (!pg) continue;
            if (pg.image) addAsset(pg.image);
            if (pg.audio) {
              for (var li = 0; li < selectedLangs.length; li++) {
                var lg = selectedLangs[li];
                if (pg.audio[lg]) addAsset(pg.audio[lg]);
              }
            }
          }
          return runPool(assetUrls, 4, function (u) {
            return cacheUrlIfNeeded(cache, u).then(function (st) {
              if (st === 'downloaded') downloaded++;
              else if (st === 'skipped') skipped++;
              else failed++;
            });
          });
        }).then(function () {
          if (!state.aborted) {
            booksDone++;
            if (booksDone % 3 === 0 && ctx.refreshCachedStories) {
              ctx.refreshCachedStories();
            }
          }
          return processNextBook();
        });
      }

      return processNextBook();
    }).then(function () {
      state.running = false;
      setControlsDisabled(false);
      if (ctx.refreshCachedStories) ctx.refreshCachedStories();
      setTimeout(function () {
        refreshScopeCounts();
        updateStorageInfo();
      }, 150);

      if (state.aborted) {
        setProgressUI(
          Math.round((booksDone / Math.max(1, targets.length)) * 100),
          '⏸ 已暂停打包（已完成 ' + booksDone + ' / ' + targets.length + ' 本）',
          '已缓存 ' + downloaded + ' 个新文件 · 跳过 ' + skipped + ' 个已存文件，随时可继续补齐'
        );
        if (ctx.showToast) ctx.showToast('已暂停离线打包，已下载的 ' + booksDone + ' 本已保存');
      } else {
        setProgressUI(
          100,
          '✅ 离线打包完成！共 ' + booksDone + ' 本绘本 + 全部互动小屋已就绪',
          '新缓存 ' + downloaded + ' 个文件 · 秒速跳过已存 ' + skipped + ' 个文件 · 现在可以开飞行模式放心出门！'
        );
        if (ctx.showToast) ctx.showToast('✈️ 出门离线包已就绪！共 ' + booksDone + ' 本断网畅读');
      }
    }).catch(function (err) {
      state.running = false;
      setControlsDisabled(false);
      setProgressUI(0, '打包遇到问题', (err && err.message) ? err.message : '请检查网络后重试');
    });
  }

  function clearAllOfflineCache() {
    var ctx = state.ctx;
    if (!ctx || state.running || !('caches' in window)) return;
    if (!window.confirm('确认清空本设备上的所有离线绘本与音频缓存吗？（不会删除云端书架或学习记录，联网后可随时重新缓存）')) {
      return;
    }
    var cacheName = ctx.mediaCacheName || 'littlestudy-media-v1';
    caches.delete(cacheName).then(function () {
      if (ctx.refreshCachedStories) ctx.refreshCachedStories();
      var panel = document.getElementById('offProgressPanel');
      if (panel) panel.classList.add('hidden');
      setTimeout(function () {
        refreshScopeCounts();
        updateStorageInfo();
      }, 150);
      if (ctx.showToast) ctx.showToast('🧹 已清空本机离线媒体缓存');
    }).catch(function () {
      if (ctx.showToast) ctx.showToast('清空缓存失败');
    });
  }

  window.LSModules.Offline = {
    open: function (ctx) {
      state.ctx = ctx;
      var modal = ensureModal();
      modal.classList.remove('hidden');
      refreshScopeCounts();
      updateStorageInfo();
    },
    close: closeModal,
    formatBadgeText: function (catalog, cachedMap) {
      var total = Array.isArray(catalog) ? catalog.length : 0;
      var cached = countCached(catalog || [], cachedMap || {});
      return cached > 0 ? ('✈️ 离线包 (' + cached + '/' + total + ')') : '✈️ 出门离线包';
    }
  };
})();
