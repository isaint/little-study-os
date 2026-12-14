/* 小书屋 · 三语绘本互动阅读器（兼容旧版 Android WebView） */
(function () {
  'use strict';

  var STORAGE_KEY = 'littlestudy_prefs_v1';
  var TRACK_QUEUE_KEY = 'littlestudy_track_queue_v1';
  var MEDIA_CACHE_NAME = 'littlestudy-media-v1';

  var state = {
    catalog: [],
    activities: [],
    activeDomain: 'home', // home | garden | book | phonics | math | science | habit | art | focus
    preferredActivityId: null,
    filter: 'all', // all | kids4 | family | fav
    searchQuery: '',
    lang: 'yue',     // yue | zh | en
    dual: false,     // 双语对照
    jyutping: true,  // 粤语页显示粤拼
    autoplay: true,  // 翻页自动播 + 读完自动翻页
    slowMode: false, // 慢速朗读（0.8x，适合 3-5 岁跟读）
    favorites: {},
    completed: {},
    lastPages: {},   // { [childId]: { [storyId]: pageIndex } }
    cachedStories: {}, // { [storyId]: true }
    children: [],
    activeChildId: 'kid-1',
    backendOnline: false,
    currentStory: null,
    pageIndex: 0,    // 0..pages.length (pages.length = 封底庆祝页)
    isPlaying: false,
    autoTimer: null,
    speechFallbackActive: false,
    pageStartMs: 0,
    pageAudioPlayed: false
  };

  var audio = new Audio();
  audio.preload = 'auto';
  var preloadImg = new Image();
  var preloadAudio = new Audio();
  preloadAudio.preload = 'auto';
  var cachedVoices = [];

  function loadVoices() {
    if (!window.speechSynthesis || !window.speechSynthesis.getVoices) return;
    try {
      var list = window.speechSynthesis.getVoices();
      if (list && list.length) cachedVoices = list;
    } catch (e) {}
  }

  function pickBestVoice(lang) {
    loadVoices();
    if (!cachedVoices.length) return null;
    var l = lang || state.lang || 'yue';
    var patterns = [];
    if (l === 'yue') {
      patterns = [
        function (v) { return /zh[-_]hk|yue/i.test(v.lang) && /hiu|sin[- ]?ji|canton|natural|neural|google/i.test(v.name); },
        function (v) { return /zh[-_]hk|yue/i.test(v.lang); },
        function (v) { return /canton|香港|粵|粤/i.test(v.name); },
        function (v) { return /zh[-_]tw/i.test(v.lang); }
      ];
    } else if (l === 'zh') {
      patterns = [
        function (v) { return /zh[-_]cn|cmn/i.test(v.lang) && /ting|xiao|yun|natural|neural|google/i.test(v.name); },
        function (v) { return /zh[-_]cn|cmn/i.test(v.lang); },
        function (v) { return /^zh/i.test(v.lang); }
      ];
    } else {
      patterns = [
        function (v) { return /en[-_](us|gb)/i.test(v.lang) && /samantha|jenny|aria|daniel|karen|natural|neural|google/i.test(v.name); },
        function (v) { return /en[-_]us/i.test(v.lang); },
        function (v) { return /^en/i.test(v.lang); }
      ];
    }
    for (var p = 0; p < patterns.length; p++) {
      for (var i = 0; i < cachedVoices.length; i++) {
        if (patterns[p](cachedVoices[i])) return cachedVoices[i];
      }
    }
    return null;
  }

  if (window.speechSynthesis) {
    loadVoices();
    try {
      if ('onvoiceschanged' in window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }
    } catch (e) {}
  }

  // ==================== 本地偏好 ====================
  function loadPrefs() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var saved = JSON.parse(raw);
      if (saved.lang) state.lang = saved.lang;
      if (typeof saved.dual === 'boolean') state.dual = saved.dual;
      if (typeof saved.jyutping === 'boolean') state.jyutping = saved.jyutping;
      if (typeof saved.autoplay === 'boolean') state.autoplay = saved.autoplay;
      if (typeof saved.slowMode === 'boolean') state.slowMode = saved.slowMode;
      if (saved.favorites) state.favorites = saved.favorites;
      if (saved.completed) state.completed = saved.completed;
      if (saved.lastPages && typeof saved.lastPages === 'object') state.lastPages = saved.lastPages;
      if (saved.activeChildId) state.activeChildId = saved.activeChildId;
    } catch (e) {
      // ignore storage errors
    }
  }

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        lang: state.lang,
        dual: state.dual,
        jyutping: state.jyutping,
        autoplay: state.autoplay,
        slowMode: state.slowMode,
        favorites: state.favorites,
        completed: state.completed,
        lastPages: state.lastPages,
        activeChildId: state.activeChildId
      }));
    } catch (e) {
      // ignore
    }
  }

  function getSavedPage(storyId) {
    var cid = state.activeChildId || 'kid-1';
    var map = state.lastPages && state.lastPages[cid];
    if (!map || typeof map[storyId] !== 'number') return 0;
    return map[storyId];
  }

  function setSavedPage(storyId, pageIdx) {
    var cid = state.activeChildId || 'kid-1';
    if (!state.lastPages || typeof state.lastPages !== 'object') state.lastPages = {};
    if (!state.lastPages[cid] || typeof state.lastPages[cid] !== 'object') state.lastPages[cid] = {};
    if (pageIdx > 0) {
      state.lastPages[cid][storyId] = pageIdx;
    } else {
      delete state.lastPages[cid][storyId];
    }
    savePrefs();
  }

  // ==================== 阅读追踪（离线队列 + 自动补传） ====================
  function genEventId() {
    return 'ev-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
  }

  function loadTrackQueue() {
    try {
      return JSON.parse(localStorage.getItem(TRACK_QUEUE_KEY) || '[]');
    } catch (e) {
      return [];
    }
  }

  function saveTrackQueue(q) {
    try {
      localStorage.setItem(TRACK_QUEUE_KEY, JSON.stringify(q.slice(-300)));
    } catch (e) {}
  }

  function enqueueTrackEvent(ev) {
    var q = loadTrackQueue();
    q.push(ev);
    saveTrackQueue(q);
    if (
      q.length >= 4 ||
      ev.event_type === 'story_complete' ||
      ev.event_type === 'activity_complete' ||
      ev.event_type === 'offline_mission_done' ||
      ev.event_type === 'creation_save'
    ) {
      flushTrackQueue(false);
    }
  }

  function flushPageDwell() {
    if (!state.currentStory || !state.pageStartMs) return;
    if (state.pageIndex >= state.currentStory.pages.length) {
      state.pageStartMs = 0;
      return;
    }
    var elapsed = (Date.now() - state.pageStartMs) / 1000;
    state.pageStartMs = 0;
    if (elapsed < 1.0 && !state.pageAudioPlayed) return;
    enqueueTrackEvent({
      event_id: genEventId(),
      child_id: state.activeChildId || 'kid-1',
      story_id: state.currentStory.id,
      page_index: state.pageIndex,
      lang: state.lang,
      event_type: 'page_view',
      duration_sec: Math.min(Math.round(elapsed * 10) / 10, 180),
      audio_played: state.pageAudioPlayed ? 1 : 0,
      ts: Math.floor(Date.now() / 1000)
    });
    state.pageAudioPlayed = false;
  }

  function markPageEnter() {
    state.pageStartMs = Date.now();
    state.pageAudioPlayed = false;
  }

  var flushingTrack = false;
  function flushTrackQueue(useKeepalive) {
    if (!state.backendOnline || flushingTrack) return;
    var q = loadTrackQueue();
    if (!q.length) return;
    var batch = q.slice(0, 50);
    flushingTrack = true;
    fetch('/api/track/batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ events: batch }),
      keepalive: !!useKeepalive
    }).then(function (r) {
      if (!r.ok) return null;
      return r.json();
    }).then(function (res) {
      if (res && res.accepted_ids && res.accepted_ids.length) {
        var doneSet = {};
        for (var i = 0; i < res.accepted_ids.length; i++) doneSet[res.accepted_ids[i]] = true;
        var rest = loadTrackQueue().filter(function (item) { return !doneSet[item.event_id]; });
        saveTrackQueue(rest);
      }
      if (res && res.rewards && res.rewards.length) {
        var lastReward = res.rewards[res.rewards.length - 1];
        if (lastReward && lastReward.newly_unlocked_sticker) {
          var st = lastReward.newly_unlocked_sticker;
          var sname = moduleCtx.t(st.name, st.id || '');
          showToast('💧 +1 水滴！解锁新贴纸 ' + (st.emoji || '⭐') + ' ' + sname + '，去「🌳 花园」看看吧！');
        } else {
          showToast('💧 收集到 1 滴成长水滴！可以去「🌳 花园」给小树浇水哦');
        }
        if (state.activeDomain === 'home') {
          renderActiveDomain();
        }
      }
    }).catch(function () {
      // keep queued offline
    }).finally(function () {
      flushingTrack = false;
    });
  }

  function renderChildChip() {
    if (!els.btnChildSwitch || !state.children.length) return;
    var cur = null;
    for (var i = 0; i < state.children.length; i++) {
      if (state.children[i].id === state.activeChildId) { cur = state.children[i]; break; }
    }
    if (!cur) {
      cur = state.children[0];
      state.activeChildId = cur.id;
    }
    els.btnChildSwitch.textContent = cur.avatar + ' ' + cur.name + (state.children.length > 1 ? ' ▾' : '');
    els.btnChildSwitch.classList.remove('hidden');
  }

  function cycleChildProfile() {
    if (state.children.length <= 1) {
      showToast('可在「📊 家长」里修改昵称或添加多个小朋友档案');
      return;
    }
    var idx = 0;
    for (var i = 0; i < state.children.length; i++) {
      if (state.children[i].id === state.activeChildId) { idx = i; break; }
    }
    var next = state.children[(idx + 1) % state.children.length];
    state.activeChildId = next.id;
    savePrefs();
    renderChildChip();
    showToast('已切换为 ' + next.avatar + ' ' + next.name);
    if (state.activeDomain === 'home' || state.activeDomain === 'garden' || state.activeDomain === 'art') {
      renderActiveDomain();
    }
  }

  // ==================== 互动模块共享上下文 ====================
  function speakText(text, lang) {
    if (!text || !window.speechSynthesis) return;
    try { window.speechSynthesis.cancel(); } catch (e) {}
    var l = lang || state.lang || 'yue';
    var utter = new SpeechSynthesisUtterance(String(text));
    utter.lang = l === 'yue' ? 'zh-HK' : (l === 'zh' ? 'zh-CN' : 'en-US');
    var voice = pickBestVoice(l);
    if (voice) utter.voice = voice;
    utter.rate = state.slowMode ? 0.72 : 0.88;
    try { window.speechSynthesis.speak(utter); } catch (e) {}
  }

  window.LSSpeech = {
    pickVoice: pickBestVoice,
    speak: speakText
  };

  var moduleCtx = {
    getLang: function () { return state.lang; },
    getChildId: function () { return state.activeChildId || 'kid-1'; },
    t: function (obj, fallback) {
      if (!obj) return fallback || '';
      if (typeof obj === 'string') return obj;
      return obj[state.lang] || obj.zh || obj.yue || obj.en || fallback || '';
    },
    speak: speakText,
    track: function (itemId, eventType, durationSec, domain) {
      enqueueTrackEvent({
        event_id: genEventId(),
        child_id: state.activeChildId || 'kid-1',
        story_id: String(itemId || 'activity'),
        page_index: 0,
        lang: state.lang,
        event_type: eventType || 'activity_complete',
        domain: domain || state.activeDomain || 'book',
        duration_sec: Math.min(Math.max(Number(durationSec) || 0, 0), 180),
        audio_played: 0,
        ts: Math.floor(Date.now() / 1000)
      });
    },
    toast: showToast,
    onNaturalStopPoint: function () {
      if (window.LSModules && window.LSModules.Safety && window.LSModules.Safety.notifyActivityComplete) {
        window.LSModules.Safety.notifyActivityComplete();
      }
    },
    navigateToDomain: function (domain, opts) {
      if (!domain) return;
      opts = opts || {};
      if (opts.lang && (opts.lang === 'yue' || opts.lang === 'zh' || opts.lang === 'en') && opts.lang !== state.lang) {
        state.lang = opts.lang;
        savePrefs();
        syncLangPills();
      }
      state.preferredActivityId = opts.activityId || null;
      switchDomain(domain);
      try { window.scrollTo(0, 0); } catch (e) {}
    },
    openBook: function (storyId, preferredLang) {
      if (!storyId) return;
      if (preferredLang && (preferredLang === 'yue' || preferredLang === 'zh' || preferredLang === 'en') && preferredLang !== state.lang) {
        state.lang = preferredLang;
        savePrefs();
        syncLangPills();
      }
      openStory(storyId);
    },
    openBedtime: function () {
      openBedtimeForStory(null);
    },
    refreshCatalog: function () {
      return fetch('./data/catalog.json?t=' + Date.now(), { credentials: 'same-origin' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          if (data && Array.isArray(data.stories)) {
            state.catalog = data.stories;
            if (state.activeDomain === 'book') {
              renderShelf();
            }
          }
          return state.catalog;
        })
        .catch(function () { return state.catalog; });
    }
  };

  function filterActivitiesByDomain(domain) {
    var list = state.activities.filter(function (a) {
      return a && a.domain === domain;
    });
    if (state.preferredActivityId && list.length > 1) {
      var pref = state.preferredActivityId;
      list.sort(function (a, b) {
        if (a.id === pref) return -1;
        if (b.id === pref) return 1;
        return 0;
      });
    }
    return list;
  }

  var SUB_ROOMS = [
    { domain: 'book',    emoji: '📚', label: { yue: '繪本館',     zh: '绘本馆',     en: 'Books' } },
    { domain: 'phonics', emoji: '🔤', label: { yue: '拼讀屋',     zh: '拼读屋',     en: 'Phonics' } },
    { domain: 'tracing', emoji: '✍️', label: { yue: '沙盤描紅',   zh: '沙盘描红',   en: 'Tracing' } },
    { domain: 'math',    emoji: '🧮', label: { yue: '數感島',     zh: '数感岛',     en: 'Math' } },
    { domain: 'science', emoji: '🔬', label: { yue: '科學角',     zh: '科学探索角', en: 'Science' } },
    { domain: 'habit',   emoji: '💛', label: { yue: '習慣屋',     zh: '情绪好习惯', en: 'Habits' } },
    { domain: 'art',     emoji: '🎨', label: { yue: '小畫室',     zh: '自由小画室', en: 'Art' } },
    { domain: 'focus',   emoji: '🧩', label: { yue: '專注林',     zh: '专注逻辑林', en: 'Focus' } }
  ];

  function isSubRoom(dom) {
    for (var i = 0; i < SUB_ROOMS.length; i++) {
      if (SUB_ROOMS[i].domain === dom) return true;
    }
    return false;
  }

  function renderRoomSubbar(dom) {
    if (!els.roomSubbar) return;
    if (!isSubRoom(dom)) {
      els.roomSubbar.classList.add('hidden');
      els.roomSubbar.innerHTML = '';
      return;
    }
    var cur = null;
    for (var i = 0; i < SUB_ROOMS.length; i++) {
      if (SUB_ROOMS[i].domain === dom) { cur = SUB_ROOMS[i]; break; }
    }
    var backLabel = state.lang === 'en' ? '❮ Playrooms' : (state.lang === 'yue' ? '❮ 探索小屋' : '❮ 探索小屋');
    var curTitle = cur ? (cur.emoji + ' ' + (cur.label[state.lang] || cur.label.zh)) : dom;
    var quickHtml = '';
    for (var j = 0; j < SUB_ROOMS.length; j++) {
      var r = SUB_ROOMS[j];
      var rTitle = r.label[state.lang] || r.label.zh;
      quickHtml += '<button type="button" class="room-q-btn' + (r.domain === dom ? ' active' : '') + '" data-switch-room="' + r.domain + '" title="' + escHtml(rTitle) + '" aria-label="' + escHtml(rTitle) + '">' + r.emoji + '</button>';
    }
    els.roomSubbar.innerHTML = ''
      + '<div class="room-subbar-left">'
      + '  <button type="button" class="room-back-btn" id="btnBackToRooms">' + escHtml(backLabel) + '</button>'
      + '  <span class="room-current-badge">' + escHtml(curTitle) + '</span>'
      + '</div>'
      + '<div class="room-quick-pills">' + quickHtml + '</div>';
    els.roomSubbar.classList.remove('hidden');

    var backBtn = document.getElementById('btnBackToRooms');
    if (backBtn) {
      backBtn.addEventListener('click', function () {
        switchDomain('rooms');
      });
    }
    var qBtns = els.roomSubbar.querySelectorAll('[data-switch-room]');
    for (var k = 0; k < qBtns.length; k++) {
      qBtns[k].addEventListener('click', function () {
        switchDomain(this.getAttribute('data-switch-room'));
      });
    }
  }

  function renderActiveDomain() {
    var dom = state.activeDomain || 'home';
    var dockTarget = isSubRoom(dom) ? 'rooms' : dom;
    var btns = document.querySelectorAll('.domain-btn');
    for (var i = 0; i < btns.length; i++) {
      var isAct = btns[i].getAttribute('data-domain') === dockTarget;
      btns[i].classList.toggle('active', isAct);
      btns[i].setAttribute('aria-selected', isAct ? 'true' : 'false');
    }

    renderRoomSubbar(dom);

    if (dom === 'book') {
      if (els.bookSection) els.bookSection.classList.remove('hidden');
      if (els.moduleStage) els.moduleStage.classList.add('hidden');
      renderShelf();
      return;
    }

    if (els.bookSection) els.bookSection.classList.add('hidden');
    if (els.moduleStage) els.moduleStage.classList.remove('hidden');

    var mods = window.LSModules || {};
    if (dom === 'home' && mods.renderHome) {
      mods.renderHome(els.moduleStage, moduleCtx);
    } else if (dom === 'rooms' && mods.renderRooms) {
      var actCounts = {};
      for (var ai = 0; ai < state.activities.length; ai++) {
        var ad = state.activities[ai] && state.activities[ai].domain;
        if (ad) actCounts[ad] = (actCounts[ad] || 0) + 1;
      }
      mods.renderRooms(els.moduleStage, { bookCount: state.catalog.length, activityCounts: actCounts }, moduleCtx);
    } else if (dom === 'garden' && mods.renderGarden) {
      mods.renderGarden(els.moduleStage, moduleCtx);
    } else if (dom === 'phonics' && mods.renderPhonics) {
      mods.renderPhonics(els.moduleStage, filterActivitiesByDomain('phonics'), moduleCtx);
    } else if (dom === 'tracing' && mods.renderTracing) {
      mods.renderTracing(els.moduleStage, moduleCtx);
    } else if (dom === 'radio' && mods.renderRadio) {
      mods.renderRadio(els.moduleStage, state.catalog, moduleCtx);
    } else if (dom === 'math' && mods.renderMath) {
      mods.renderMath(els.moduleStage, filterActivitiesByDomain('math'), moduleCtx);
    } else if ((dom === 'science' || dom === 'habit' || dom === 'focus') && mods.renderExplore) {
      mods.renderExplore(els.moduleStage, dom, filterActivitiesByDomain(dom), moduleCtx);
    } else if (dom === 'art' && mods.renderArt) {
      mods.renderArt(els.moduleStage, moduleCtx);
    } else if (els.moduleStage) {
      els.moduleStage.innerHTML = '<div style="text-align:center;padding:60px 20px;color:#6E6256;">模块加载中...</div>';
    }
  }

  function switchDomain(domain) {
    if (!domain) return;
    stopAudio();
    if (domain !== 'radio' && window.LSModules && typeof window.LSModules.stopRadio === 'function') {
      try { window.LSModules.stopRadio(); } catch (e) {}
    }
    if (domain !== state.activeDomain) {
      if (domain === 'home' || domain === 'garden' || domain === 'book' || domain === 'art' || domain === 'tracing' || domain === 'radio') {
        state.preferredActivityId = null;
      }
    }
    state.activeDomain = domain;
    renderActiveDomain();
  }

  function openBedtimeForStory(storyObj) {
    var safety = window.LSModules && window.LSModules.Safety;
    if (!safety || !safety.openBedtimeMode) {
      showToast('睡前听书模块加载中');
      return;
    }
    stopAudio();
    if (storyObj && storyObj.pages) {
      safety.openBedtimeMode(storyObj, state.lang, moduleCtx);
      return;
    }
    if (!state.catalog.length) {
      showToast('书架还没有可播放的绘本');
      return;
    }
    var firstId = state.catalog[0].id;
    fetch('./data/stories/' + encodeURIComponent(firstId) + '.json')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (story) {
        if (story) safety.openBedtimeMode(story, state.lang, moduleCtx);
      })
      .catch(function () {
        showToast('故事加载失败');
      });
  }

  // ==================== DOM 引用 ====================
  var els = {};
  function bindEls() {
    els.roomSubbar = document.getElementById('roomSubbar');
    els.bookSection = document.getElementById('bookSection');
    els.moduleStage = document.getElementById('moduleStage');
    els.bookGrid = document.getElementById('bookGrid');
    els.shelfStats = document.getElementById('shelfStats');
    els.shelfSearchInput = document.getElementById('shelfSearchInput');
    els.btnClearSearch = document.getElementById('btnClearSearch');
    els.btnTravelOffline = document.getElementById('btnTravelOffline');
    els.offlinePill = document.getElementById('offlinePill');
    els.btnBedtimeHeader = document.getElementById('btnBedtimeHeader');
    els.btnBedtimeReader = document.getElementById('btnBedtimeReader');
    els.readerOverlay = document.getElementById('readerOverlay');
    els.readerBookTitle = document.getElementById('readerBookTitle');
    els.artPane = document.getElementById('artPane');
    els.artImg = document.getElementById('artImg');
    els.artTapHint = document.getElementById('artTapHint');
    els.pageCounter = document.getElementById('pageCounter');
    els.storyTextArea = document.getElementById('storyTextArea');
    els.btnPrev = document.getElementById('btnPrev');
    els.btnNext = document.getElementById('btnNext');
    els.btnPlay = document.getElementById('btnPlay');
    els.progressDots = document.getElementById('progressDots');
    els.btnDual = document.getElementById('btnDual');
    els.btnJyutping = document.getElementById('btnJyutping');
    els.btnSpeed = document.getElementById('btnSpeed');
    els.btnAutoplay = document.getElementById('btnAutoplay');
    els.btnCacheStory = document.getElementById('btnCacheStory');
    els.btnChildSwitch = document.getElementById('btnChildSwitch');
    els.toast = document.getElementById('toast');
  }

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.remove('hidden');
    clearTimeout(els.toast._t);
    els.toast._t = setTimeout(function () {
      els.toast.classList.add('hidden');
    }, 2400);
  }

  function escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function langName(code) {
    if (code === 'yue') return '粵語';
    if (code === 'zh') return '普通话';
    return 'English';
  }

  function secondaryLang(primary) {
    if (primary === 'yue') return 'en';
    if (primary === 'en') return 'yue';
    return 'en';
  }

  // ==================== 书架渲染 ====================
  function syncLangPills() {
    var pills = document.querySelectorAll('.lang-pill');
    for (var i = 0; i < pills.length; i++) {
      var p = pills[i];
      if (p.getAttribute('data-lang') === state.lang) {
        p.classList.add('active');
      } else {
        p.classList.remove('active');
      }
    }
  }

  function isFamilyStory(s) {
    if (!s) return false;
    var isKidArt = (s.tags && s.tags.indexOf('kid-art') !== -1) || s.source_label === '宝贝画作绘本';
    return isKidArt || s.source === 'family-studio' || s.source === 'family-custom' || s.pack_id === 'family-custom';
  }

  function getFilteredStories() {
    var q = (state.searchQuery || '').trim().toLowerCase();
    return state.catalog.filter(function (s) {
      if (state.filter === 'kids4' && !(s.level <= 2)) return false;
      if (state.filter === 'family' && !isFamilyStory(s)) return false;
      if (state.filter === 'sbhk' && s.source !== 'sbhk') return false;
      if (state.filter === 'hbl' && s.source !== 'hbl') return false;
      if (state.filter === 'fav' && !state.favorites[s.id]) return false;
      if (q) {
        var hay = [
          s.id || '',
          (s.title && s.title.yue) || '',
          (s.title && s.title.zh) || '',
          (s.title && s.title.en) || '',
          s.source_label || '',
          s.pack_id || '',
          Array.isArray(s.tags) ? s.tags.join(' ') : ''
        ].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function renderShelf() {
    syncLangPills();
    var list = getFilteredStories();
    var readCount = Object.keys(state.completed).length;
    var offlineCount = Object.keys(state.cachedStories).length;
    els.shelfStats.textContent = '共 ' + list.length + ' 本绘本 · 已读完 ' + readCount + ' 本' + (offlineCount ? (' · 已离线 ' + offlineCount + ' 本') : '');

    if (!list.length) {
      var emptyMsg = state.searchQuery
        ? ('没有找到包含“' + escHtml(state.searchQuery) + '”的绘本，换个关键词试试吧！')
        : (state.filter === 'family'
          ? '还没有家庭原创绘本，去「🎨 小画室」画一幅画，或在「📊 家长 → ✨ 家庭绘本工坊」一键生成吧！'
          : '这里还没有绘本，点上面的标签看看全部故事吧！');
      els.bookGrid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:60px 20px;color:#6E6256;font-size:18px;">' + emptyMsg + '</div>';
      return;
    }

    var html = '';
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      var mainTitle = (s.title && s.title[state.lang]) || s.title.yue || s.id;
      var subLang = secondaryLang(state.lang);
      var subTitle = (s.title && s.title[subLang]) || '';
      if (subTitle === mainTitle) subTitle = s.title.zh || '';
      var isFav = !!state.favorites[s.id];
      var isDone = !!state.completed[s.id];
      var savedPg = getSavedPage(s.id);
      var isCached = !!state.cachedStories[s.id];
      var lvText = s.level === 1 ? 'L1 启蒙' : (s.level === 2 ? 'L2 进阶' : 'L' + s.level);
      var lvCls = s.level <= 2 ? 'lv' + s.level : '';

      var dots = '';
      var langs = ['yue', 'zh', 'en'];
      for (var j = 0; j < langs.length; j++) {
        var lg = langs[j];
        var hasAud = s.audio_langs && s.audio_langs.indexOf(lg) !== -1;
        var hasTxt = s.text_langs && s.text_langs.indexOf(lg) !== -1;
        if (hasAud || hasTxt) {
          var lbl = lg === 'yue' ? '粵' : (lg === 'zh' ? '普' : 'EN');
          dots += '<span class="lang-dot ' + lg + '" title="' + (hasAud ? '含真人/语音朗读' : '含对照文本') + '">' + lbl + (hasAud ? '' : '·文') + '</span>';
        }
      }

      var isKidArt = (s.tags && s.tags.indexOf('kid-art') !== -1) || s.source_label === '宝贝画作绘本';
      var isFamilyBook = isFamilyStory(s);
      var badgeLabel = isKidArt ? '🎨 宝贝画作' : (isFamilyBook ? '✨ 家庭原创' : lvText);
      var badgeCls = isFamilyBook ? 'lv-badge lv-family' : ('lv-badge ' + lvCls);

      html += ''
        + '<div class="book-card" data-story-id="' + escHtml(s.id) + '" role="button" tabindex="0">'
        + '  <div class="book-cover-box">'
        + '    <img class="book-cover" loading="lazy" src="./' + escHtml(s.cover) + '" alt="' + escHtml(mainTitle) + '">'
        + '    <div class="book-badges-top">'
        + '      <span class="' + badgeCls + '">' + badgeLabel + '</span>'
        + '      <button class="fav-btn" data-fav-id="' + escHtml(s.id) + '" aria-label="收藏">' + (isFav ? '⭐' : '☆') + '</button>'
        + '    </div>'
        + (savedPg > 0 ? ('<span class="book-resume-ribbon">📖 续读 P.' + (savedPg + 1) + '</span>') : '')
        + (isDone ? '<span class="book-done-ribbon">★ 已读</span>' : '')
        + '  </div>'
        + '  <div class="book-body">'
        + '    <h3 class="book-title">' + escHtml(mainTitle) + '</h3>'
        + '    <p class="book-subtitle">' + escHtml(subTitle) + '</p>'
        + '    <div class="book-meta-row">'
        + '      <span class="source-tag">' + escHtml(s.source_label || s.pack_id || 'LittleStudy') + ' · ' + s.page_count + '页</span>'
        + (isCached ? '<span class="book-offline-pill" title="已缓存在本地，断网可看">📶 离线</span>' : '')
        + '      <div class="lang-dots">' + dots + '</div>'
        + '    </div>'
        + '  </div>'
        + '</div>';
    }
    els.bookGrid.innerHTML = html;
  }

  // ==================== 阅读器控制 ====================
  function stopAudio() {
    clearTimeout(state.autoTimer);
    state.autoTimer = null;
    try {
      audio.pause();
      audio.currentTime = 0;
    } catch (e) {}
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    state.isPlaying = false;
    state.speechFallbackActive = false;
    updatePlayUI();
  }

  function updatePlayUI() {
    els.artPane.classList.toggle('playing', state.isPlaying);
    var pt = document.getElementById('primaryText');
    if (pt) pt.classList.toggle('speaking', state.isPlaying);
    if (els.artTapHint) {
      els.artTapHint.textContent = state.isPlaying ? '⏸ 点图暂停' : '🔊 点图朗读';
    }

    els.btnPlay.classList.remove('lang-yue', 'lang-zh', 'lang-en');
    els.btnPlay.classList.add('lang-' + state.lang);
    els.btnPlay.textContent = state.isPlaying ? '⏸ 暂停' : '▶ 朗读';
  }

  function preloadNextPage() {
    var st = state.currentStory;
    if (!st || !st.pages) return;
    var nextIdx = state.pageIndex + 1;
    if (nextIdx >= st.pages.length) return;
    var nextPg = st.pages[nextIdx];
    if (nextPg && nextPg.image) {
      preloadImg.src = './' + nextPg.image;
    }
    var nextMp3 = nextPg && nextPg.audio && nextPg.audio[state.lang];
    if (nextMp3) {
      var target = './' + nextMp3;
      if (preloadAudio.getAttribute('data-src') !== target) {
        preloadAudio.setAttribute('data-src', target);
        preloadAudio.src = target;
      }
    }
  }

  function syncSpeedUI() {
    if (!els.btnSpeed) return;
    els.btnSpeed.classList.toggle('active', state.slowMode);
    els.btnSpeed.textContent = state.slowMode ? '🐢 慢速' : '🐇 常速';
  }

  function syncCacheBtnUI(storyId) {
    if (!els.btnCacheStory) return;
    var isCached = !!(storyId && state.cachedStories[storyId]);
    els.btnCacheStory.classList.toggle('cached', isCached);
    els.btnCacheStory.textContent = isCached ? '✅ 已离线' : '离线存';
  }

  function openStory(storyId) {
    stopAudio();
    if (window.LSModules && typeof window.LSModules.stopRadio === 'function') {
      try { window.LSModules.stopRadio(); } catch (e) {}
    }
    fetch('./data/stories/' + encodeURIComponent(storyId) + '.json')
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (story) {
        state.currentStory = story;
        var savedPg = getSavedPage(story.id);
        if (savedPg > 0 && story.pages && savedPg < story.pages.length) {
          state.pageIndex = savedPg;
          var hasCov = !!(story.pages[0] && story.pages[0].is_cover);
          var dispNum = hasCov ? savedPg : (savedPg + 1);
          showToast('📖 已为你接着读第 ' + dispNum + ' 页（点第一个圆点可重读）');
        } else {
          state.pageIndex = 0;
        }
        els.readerOverlay.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
        renderReader();
        if (state.autoplay) {
          playCurrentPage();
        }
      })
      .catch(function (err) {
        showToast('故事加载失败：' + err.message);
      });
  }

  function closeReader() {
    flushPageDwell();
    flushTrackQueue(false);
    stopAudio();
    state.currentStory = null;
    els.readerOverlay.classList.add('hidden');
    document.body.style.overflow = '';
    if (state.activeDomain === 'book') {
      renderShelf();
    } else if (state.activeDomain === 'home' || state.activeDomain === 'garden') {
      renderActiveDomain();
    }
  }

  function renderJyutpingHtml(tokens) {
    var out = '';
    for (var i = 0; i < tokens.length; i++) {
      var tk = tokens[i];
      if (tk.jp) {
        out += '<ruby>' + escHtml(tk.t) + '<rt>' + escHtml(tk.jp) + '</rt></ruby>';
      } else {
        out += escHtml(tk.t);
      }
    }
    return out;
  }

  function renderWordsHtml(words) {
    var out = '';
    for (var i = 0; i < words.length; i++) {
      if (words[i].start < 0) {
        out += escHtml(words[i].t);
      } else {
        out += '<span class="word-span" data-wi="' + i + '">' + escHtml(words[i].t) + '</span>';
      }
    }
    return out;
  }

  function renderReader() {
    var st = state.currentStory;
    if (!st) return;

    syncLangPills();
    els.btnDual.classList.toggle('active', state.dual);
    els.btnJyutping.classList.toggle('active', state.jyutping);
    els.btnJyutping.classList.toggle('hidden', state.lang !== 'yue');
    syncSpeedUI();
    syncCacheBtnUI(st.id);
    els.btnAutoplay.classList.toggle('active', state.autoplay);

    var title = (st.title && st.title[state.lang]) || st.title.yue;
    els.readerBookTitle.textContent = title;

    var totalPages = st.pages.length;
    var isEndPage = state.pageIndex >= totalPages;

    // 进度小圆点
    var dotsHtml = '';
    for (var i = 0; i <= totalPages; i++) {
      dotsHtml += '<button class="p-dot' + (i === state.pageIndex ? ' active' : '') + '" data-goto="' + i + '" aria-label="第' + (i + 1) + '页"></button>';
    }
    els.progressDots.innerHTML = dotsHtml;

    els.btnPrev.disabled = state.pageIndex <= 0;
    els.btnNext.disabled = isEndPage;
    els.btnNext.textContent = (state.pageIndex === totalPages - 1) ? '读完啦 ★' : '下一页 ❯';

    if (isEndPage) {
      state.completed[st.id] = true;
      setSavedPage(st.id, 0);
      if (els.artTapHint) els.artTapHint.classList.add('hidden');
      enqueueTrackEvent({
        event_id: genEventId(),
        child_id: state.activeChildId || 'kid-1',
        story_id: st.id,
        page_index: totalPages - 1,
        lang: state.lang,
        event_type: 'story_complete',
        duration_sec: 0,
        audio_played: 1,
        ts: Math.floor(Date.now() / 1000)
      });
      els.artImg.src = './' + st.cover;
      els.pageCounter.textContent = '封底 · 读完啦';
      els.btnPlay.disabled = true;

      var cr = st.credits || {};
      var creditLines = [];
      if (cr.source_name) creditLines.push('来源：' + cr.source_name);
      if (cr.author) creditLines.push('作者：' + cr.author);
      if (cr.illustrator) creditLines.push('插图：' + cr.illustrator);
      if (cr.reader_yue) creditLines.push('粤语配音：' + cr.reader_yue);
      if (cr.license) creditLines.push('开源协议：' + cr.license);

      els.storyTextArea.innerHTML = ''
        + '<div class="end-card">'
        + '  <div class="end-star">🌟🎉🌟</div>'
        + '  <div class="end-heading">太棒啦！读完一本故事！</div>'
        + '  <div style="color:#6E6256;font-size:16px;">换一种语言再听一遍，或当小主播复述一下吧</div>'
        + '  <div id="dialogicMount" style="text-align:left;margin:14px 0;"></div>'
        + '  <div class="end-actions">'
        + '    <button class="btn-primary-big" id="btnReplayStory">🔁 再读一遍</button>'
        + '    <button class="btn-secondary-big" id="btnBackShelfEnd">📚 回书架选下一本</button>'
        + '  </div>'
        + '  <div class="credits-box">' + creditLines.map(escHtml).join('<br>') + '</div>'
        + '</div>';

      var dMount = document.getElementById('dialogicMount');
      if (dMount && window.LSModules && typeof window.LSModules.renderDialogicCard === 'function') {
        try { window.LSModules.renderDialogicCard(dMount, st, moduleCtx); } catch (e) {}
      }

      document.getElementById('btnReplayStory').addEventListener('click', function () {
        state.pageIndex = 0;
        renderReader();
        if (state.autoplay) playCurrentPage();
      });
      document.getElementById('btnBackShelfEnd').addEventListener('click', closeReader);
      moduleCtx.onNaturalStopPoint();
      return;
    }

    els.btnPlay.disabled = false;
    if (els.artTapHint) els.artTapHint.classList.remove('hidden');
    markPageEnter();
    setSavedPage(st.id, state.pageIndex);
    var pg = st.pages[state.pageIndex];
    els.artImg.src = './' + pg.image;
    var hasCoverPage = !!(st.pages[0] && st.pages[0].is_cover);
    if (pg.is_cover) {
      els.pageCounter.textContent = '封面';
    } else if (hasCoverPage) {
      els.pageCounter.textContent = '第 ' + state.pageIndex + ' / ' + (totalPages - 1) + ' 页';
    } else {
      els.pageCounter.textContent = '第 ' + (state.pageIndex + 1) + ' / ' + totalPages + ' 页';
    }
    preloadNextPage();

    var primaryText = (pg.text && pg.text[state.lang]) || '';
    var fallbackNote = '';
    if (!primaryText) {
      primaryText = (pg.text && pg.text.yue) || '';
      fallbackNote = '此页暂未补充' + langName(state.lang) + '翻译，当前显示粤语原文。';
    }

    var primaryInner = '';
    var words = pg.words && pg.words[state.lang];
    if (words && words.length && !(state.lang === 'yue' && state.jyutping)) {
      primaryInner = renderWordsHtml(words);
    } else if (state.lang === 'yue' && state.jyutping && pg.jyutping && pg.jyutping.length) {
      primaryInner = renderJyutpingHtml(pg.jyutping);
    } else {
      primaryInner = escHtml(primaryText);
    }

    var subHtml = '';
    if (state.dual) {
      var sLang = secondaryLang(state.lang);
      var sText = (pg.text && pg.text[sLang]) || '';
      if (sText && sText !== primaryText) {
        subHtml = '<div class="secondary-text"><strong>' + langName(sLang) + '：</strong>' + escHtml(sText) + '</div>';
      }
    }

    var hasMp3 = !!(pg.audio && pg.audio[state.lang]);
    if (!hasMp3 && !fallbackNote && primaryText) {
      fallbackNote = '当前使用浏览器语音朗读；可在内容包中配置预制语音或使用 studio/ 生成神经语音。';
    }
    var tipHtml = '';
    if (pg.parent_tip) {
      var tipText = pg.parent_tip[state.lang] || pg.parent_tip.zh || pg.parent_tip.en || '';
      if (tipText) {
        tipHtml = '<div class="audio-note" style="color:#6E6256;">👨‍👩‍👧 亲子共读提示：' + escHtml(tipText) + '</div>';
      }
    }

    els.storyTextArea.innerHTML = ''
      + '<div class="primary-text" id="primaryText">' + primaryInner + '</div>'
      + subHtml
      + tipHtml
      + (fallbackNote ? '<div class="audio-note">💡 ' + escHtml(fallbackNote) + '</div>' : '');

    // 点击文字直接朗读
    document.getElementById('primaryText').addEventListener('click', function () {
      if (state.isPlaying) {
        stopAudio();
      } else {
        playCurrentPage();
      }
    });

    updatePlayUI();
  }

  function onPageAudioEnded() {
    state.isPlaying = false;
    state.speechFallbackActive = false;
    updatePlayUI();
    clearWordHighlight();

    if (state.currentStory && state.pageIndex < state.currentStory.pages.length) {
      var dur = (audio && isFinite(audio.duration) && audio.duration > 0) ? Math.min(Math.round(audio.duration * 10) / 10, 180) : 0;
      state.pageAudioPlayed = true;
      enqueueTrackEvent({
        event_id: genEventId(),
        child_id: state.activeChildId || 'kid-1',
        story_id: state.currentStory.id,
        page_index: state.pageIndex,
        lang: state.lang,
        event_type: 'audio_complete',
        duration_sec: dur,
        audio_played: 1,
        ts: Math.floor(Date.now() / 1000)
      });
      state.pageStartMs = Date.now();
    }

    if (state.autoplay && state.currentStory) {
      var nextIdx = state.pageIndex + 1;
      if (nextIdx <= state.currentStory.pages.length) {
        state.autoTimer = setTimeout(function () {
          flushPageDwell();
          state.pageIndex = nextIdx;
          renderReader();
          if (nextIdx < state.currentStory.pages.length) {
            playCurrentPage();
          }
        }, 1200);
      }
    }
  }

  function clearWordHighlight() {
    var active = document.querySelectorAll('.word-span.word-active');
    for (var i = 0; i < active.length; i++) {
      active[i].classList.remove('word-active');
    }
  }

  audio.addEventListener('timeupdate', function () {
    if (!state.currentStory || state.pageIndex >= state.currentStory.pages.length) return;
    var pg = state.currentStory.pages[state.pageIndex];
    var words = pg.words && pg.words[state.lang];
    if (!words || !words.length) return;
    var ms = audio.currentTime * 1000;
    var spans = document.querySelectorAll('.word-span');
    for (var i = 0; i < spans.length; i++) {
      var wi = parseInt(spans[i].getAttribute('data-wi'), 10);
      var w = words[wi];
      var hit = !!(w && w.start >= 0 && ms >= w.start && ms <= w.end);
      spans[i].classList.toggle('word-active', hit);
    }
  });

  audio.addEventListener('ended', onPageAudioEnded);
  audio.addEventListener('error', function () {
    state.isPlaying = false;
    updatePlayUI();
  });

  function playCurrentPage() {
    stopAudio();
    var st = state.currentStory;
    if (!st || state.pageIndex >= st.pages.length) return;
    var pg = st.pages[state.pageIndex];
    var mp3 = pg.audio && pg.audio[state.lang];

    if (mp3) {
      audio.src = './' + mp3;
      try {
        audio.preservesPitch = true;
        audio.mozPreservesPitch = true;
        audio.webkitPreservesPitch = true;
        audio.playbackRate = state.slowMode ? 0.8 : 1.0;
      } catch (e) {}
      state.isPlaying = true;
      state.pageAudioPlayed = true;
      updatePlayUI();
      var p = audio.play();
      if (p && p.catch) {
        p.catch(function () {
          // 自动播放被浏览器策略拦截时，静默恢复为待点击状态
          state.isPlaying = false;
          updatePlayUI();
        });
      }
      return;
    }

    // 浏览器 Web Speech API 降级试读（智能选择最佳语种音色 + 支持慢速）
    var txt = (pg.text && pg.text[state.lang]) || '';
    if (txt && window.speechSynthesis) {
      var utter = new SpeechSynthesisUtterance(txt);
      utter.lang = state.lang === 'yue' ? 'zh-HK' : (state.lang === 'zh' ? 'zh-CN' : 'en-US');
      var bestVoice = pickBestVoice(state.lang);
      if (bestVoice) utter.voice = bestVoice;
      utter.rate = state.slowMode ? 0.72 : 0.88;
      utter.onend = onPageAudioEnded;
      utter.onerror = function () {
        state.isPlaying = false;
        updatePlayUI();
      };
      state.isPlaying = true;
      state.speechFallbackActive = true;
      updatePlayUI();
      window.speechSynthesis.speak(utter);
    } else {
      showToast('此页暂无该语言音频，可切换粤语收听');
    }
  }

  function goPage(delta) {
    if (!state.currentStory) return;
    var next = state.pageIndex + delta;
    if (next < 0 || next > state.currentStory.pages.length) return;
    flushPageDwell();
    stopAudio();
    state.pageIndex = next;
    renderReader();
    if (state.autoplay && next < state.currentStory.pages.length) {
      playCurrentPage();
    }
  }

  function setLang(lang) {
    if (state.lang === lang) return;
    if (state.currentStory) flushPageDwell();
    state.lang = lang;
    savePrefs();
    syncLangPills();
    if (state.currentStory) {
      var wasPlaying = state.isPlaying || state.autoplay;
      stopAudio();
      renderReader();
      if (wasPlaying && state.pageIndex < state.currentStory.pages.length) {
        playCurrentPage();
      }
    } else if (state.activeDomain !== 'book') {
      renderActiveDomain();
    } else {
      renderShelf();
    }
  }

  // 扫描本地已离线缓存的绘本清单
  function refreshCachedStories() {
    if (!('caches' in window)) return;
    caches.open(MEDIA_CACHE_NAME).then(function (cache) {
      return cache.keys();
    }).then(function (reqs) {
      var map = {};
      for (var i = 0; i < reqs.length; i++) {
        var u = reqs[i].url || '';
        var m = u.match(/\/data\/stories\/([^/?#]+)\.json/i);
        if (m && m[1]) {
          try {
            map[decodeURIComponent(m[1])] = true;
          } catch (e) {
            map[m[1]] = true;
          }
        }
      }
      state.cachedStories = map;
      updateTravelOfflineBtn();
      if (state.currentStory) syncCacheBtnUI(state.currentStory.id);
      if (state.activeDomain === 'book') renderShelf();
    }).catch(function () {});
  }

  function updateTravelOfflineBtn() {
    if (!els.btnTravelOffline) return;
    if (window.LSModules && window.LSModules.Offline && window.LSModules.Offline.formatBadgeText) {
      els.btnTravelOffline.textContent = window.LSModules.Offline.formatBadgeText(state.catalog, state.cachedStories);
    }
  }

  function openTravelOfflineModal() {
    var mod = window.LSModules && window.LSModules.Offline;
    if (!mod || !mod.open) {
      showToast('离线打包模块加载中');
      return;
    }
    mod.open({
      mediaCacheName: MEDIA_CACHE_NAME,
      getCatalog: function () { return state.catalog; },
      getFilteredStories: function () { return getFilteredStories(); },
      isFamilyStory: isFamilyStory,
      getFavorites: function () { return state.favorites; },
      getCachedStories: function () { return state.cachedStories; },
      refreshCachedStories: refreshCachedStories,
      showToast: showToast
    });
  }

  function updateOnlineStatus() {
    if (!els.offlinePill) return;
    var offline = (typeof navigator.onLine === 'boolean') && !navigator.onLine;
    els.offlinePill.classList.toggle('hidden', !offline);
  }

  // 一键离线缓存当前绘本（所有图片与三语 MP3）
  function cacheCurrentStoryOffline() {
    var st = state.currentStory;
    if (!st || !('caches' in window)) {
      showToast('当前浏览器不支持离线缓存');
      return;
    }
    var urls = ['./data/stories/' + encodeURIComponent(st.id) + '.json'];
    for (var i = 0; i < st.pages.length; i++) {
      var pg = st.pages[i];
      if (pg.image) urls.push('./' + pg.image);
      if (pg.audio) {
        if (pg.audio.yue) urls.push('./' + pg.audio.yue);
        if (pg.audio.zh) urls.push('./' + pg.audio.zh);
        if (pg.audio.en) urls.push('./' + pg.audio.en);
      }
    }
    showToast('正在缓存本绘本离线资源（' + urls.length + ' 项）...');
    caches.open(MEDIA_CACHE_NAME).then(function (cache) {
      return Promise.all(urls.map(function (u) {
        return cache.add(u).catch(function () {});
      }));
    }).then(function () {
      state.cachedStories[st.id] = true;
      updateTravelOfflineBtn();
      syncCacheBtnUI(st.id);
      showToast('✅ 已缓存离线！断网也能看这本绘本');
    });
  }

  // ==================== 事件绑定 ====================
  function bindEvents() {
    // 顶部 & 阅读器内三语切换按钮
    document.addEventListener('click', function (e) {
      var langBtn = e.target.closest('.lang-pill');
      if (langBtn) {
        setLang(langBtn.getAttribute('data-lang'));
        return;
      }

      var domBtn = e.target.closest('.domain-btn');
      if (domBtn) {
        switchDomain(domBtn.getAttribute('data-domain'));
        return;
      }

      var tabBtn = e.target.closest('.filter-tab');
      if (tabBtn) {
        state.filter = tabBtn.getAttribute('data-filter');
        var allTabs = document.querySelectorAll('.filter-tab');
        for (var i = 0; i < allTabs.length; i++) {
          allTabs[i].classList.toggle('active', allTabs[i] === tabBtn);
        }
        renderShelf();
        return;
      }

      var favBtn = e.target.closest('.fav-btn');
      if (favBtn) {
        e.stopPropagation();
        var fid = favBtn.getAttribute('data-fav-id');
        if (state.favorites[fid]) {
          delete state.favorites[fid];
        } else {
          state.favorites[fid] = true;
        }
        savePrefs();
        renderShelf();
        return;
      }

      var card = e.target.closest('.book-card');
      if (card) {
        openStory(card.getAttribute('data-story-id'));
        return;
      }

      var dot = e.target.closest('.p-dot');
      if (dot && state.currentStory) {
        var target = parseInt(dot.getAttribute('data-goto'), 10);
        flushPageDwell();
        stopAudio();
        state.pageIndex = target;
        renderReader();
        if (state.autoplay && target < state.currentStory.pages.length) {
          playCurrentPage();
        }
      }
    });

    if (els.btnChildSwitch) {
      els.btnChildSwitch.addEventListener('click', cycleChildProfile);
    }
    if (els.btnBedtimeHeader) {
      els.btnBedtimeHeader.addEventListener('click', function () { openBedtimeForStory(null); });
    }
    if (els.btnBedtimeReader) {
      els.btnBedtimeReader.addEventListener('click', function () {
        if (state.currentStory) openBedtimeForStory(state.currentStory);
      });
    }
    if (els.btnTravelOffline) {
      els.btnTravelOffline.addEventListener('click', openTravelOfflineModal);
    }

    document.getElementById('btnCloseReader').addEventListener('click', closeReader);
    els.btnPrev.addEventListener('click', function () { goPage(-1); });
    els.btnNext.addEventListener('click', function () { goPage(1); });
    els.btnPlay.addEventListener('click', function () {
      if (state.isPlaying) {
        stopAudio();
      } else {
        playCurrentPage();
      }
    });

    if (els.shelfSearchInput) {
      els.shelfSearchInput.addEventListener('input', function () {
        state.searchQuery = els.shelfSearchInput.value || '';
        if (els.btnClearSearch) {
          els.btnClearSearch.classList.toggle('hidden', !state.searchQuery.trim());
        }
        renderShelf();
      });
    }
    if (els.btnClearSearch) {
      els.btnClearSearch.addEventListener('click', function () {
        state.searchQuery = '';
        if (els.shelfSearchInput) {
          els.shelfSearchInput.value = '';
          els.shelfSearchInput.focus();
        }
        els.btnClearSearch.classList.add('hidden');
        renderShelf();
      });
    }

    els.btnDual.addEventListener('click', function () {
      state.dual = !state.dual;
      savePrefs();
      renderReader();
    });

    els.btnJyutping.addEventListener('click', function () {
      state.jyutping = !state.jyutping;
      savePrefs();
      renderReader();
    });

    if (els.btnSpeed) {
      els.btnSpeed.addEventListener('click', function () {
        state.slowMode = !state.slowMode;
        savePrefs();
        syncSpeedUI();
        try { audio.playbackRate = state.slowMode ? 0.8 : 1.0; } catch (e) {}
        if (state.isPlaying && state.speechFallbackActive) {
          playCurrentPage();
        }
        showToast(state.slowMode ? '🐢 已切换为慢速跟读（0.8×）' : '🐇 已恢复正常朗读语速');
      });
    }

    els.btnAutoplay.addEventListener('click', function () {
      state.autoplay = !state.autoplay;
      savePrefs();
      renderReader();
      showToast(state.autoplay ? '已开启自动连播模式' : '已切换为手动翻页');
    });

    els.btnCacheStory.addEventListener('click', cacheCurrentStoryOffline);

    // 触屏左右滑动翻页（带垂直滚动保护）+ 点插图直接朗读
    var touchX = 0;
    var touchY = 0;
    var lastSwipeAt = 0;
    els.readerOverlay.addEventListener('touchstart', function (e) {
      if (e.touches && e.touches.length === 1) {
        touchX = e.touches[0].clientX;
        touchY = e.touches[0].clientY;
      }
    }, { passive: true });

    els.readerOverlay.addEventListener('touchend', function (e) {
      if (!e.changedTouches || !e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - touchX;
      var dy = e.changedTouches[0].clientY - touchY;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        lastSwipeAt = Date.now();
        if (dx < 0) goPage(1);
        else goPage(-1);
      }
    }, { passive: true });

    if (els.artPane) {
      els.artPane.addEventListener('click', function () {
        if (Date.now() - lastSwipeAt < 350) return;
        if (!state.currentStory || state.pageIndex >= state.currentStory.pages.length) return;
        els.artPane.classList.add('tap-pulse');
        setTimeout(function () { els.artPane.classList.remove('tap-pulse'); }, 220);
        if (state.isPlaying) {
          stopAudio();
        } else {
          playCurrentPage();
        }
      });
    }

    // 键盘翻页与空格播放
    document.addEventListener('keydown', function (e) {
      if (!state.currentStory) return;
      if (e.key === 'ArrowRight') goPage(1);
      else if (e.key === 'ArrowLeft') goPage(-1);
      else if (e.key === 'Escape') closeReader();
      else if (e.key === ' ') {
        e.preventDefault();
        if (state.isPlaying) stopAudio();
        else playCurrentPage();
      }
    });
  }

  // ==================== 启动 ====================
  function init() {
    loadPrefs();
    bindEls();
    bindEvents();

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    }

    // 拉取家庭账号与小朋友档案（若纯静态离线运行则静默降级）
    fetch('/api/auth/status')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (st) {
        if (!st) return;
        if (!st.authenticated) {
          window.location.href = '/login';
          return;
        }
        state.backendOnline = true;
        state.children = st.children || [];
        renderChildChip();
        flushTrackQueue(false);
        renderActiveDomain();
        if (window.LSModules && window.LSModules.Safety) {
          Promise.resolve(window.LSModules.Safety.init(moduleCtx)).then(function () {
            if (els.btnBedtimeHeader && window.LSModules.Safety.isBedtimeWindow && window.LSModules.Safety.isBedtimeWindow()) {
              els.btnBedtimeHeader.classList.add('bedtime-active');
            }
          });
        }
        fetch('/api/activities')
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (d) {
            if (d && d.activities) {
              state.activities = d.activities;
              if (state.activeDomain !== 'book' && state.activeDomain !== 'home' && state.activeDomain !== 'garden') {
                renderActiveDomain();
              }
            }
          })
          .catch(function () {});
      })
      .catch(function () {
        state.activeDomain = 'book';
        renderActiveDomain();
        // 离线飞行模式下尝试从 Service Worker 缓存加载互动小屋活动
        fetch('/api/activities')
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (d) {
            if (d && d.activities) state.activities = d.activities;
          })
          .catch(function () {});
      });

    setInterval(function () { flushTrackQueue(false); }, 15000);
    updateOnlineStatus();
    refreshCachedStories();
    window.addEventListener('online', function () {
      updateOnlineStatus();
      flushTrackQueue(false);
    });
    window.addEventListener('offline', function () {
      updateOnlineStatus();
      showToast('📶 当前已离线，已缓存的绘本仍可流畅阅读');
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        flushPageDwell();
        flushTrackQueue(true);
      } else if (state.currentStory && state.pageIndex < state.currentStory.pages.length) {
        markPageEnter();
      }
    });
    window.addEventListener('pagehide', function () {
      flushPageDwell();
      flushTrackQueue(true);
    });

    fetch('./data/catalog.json')
      .then(function (r) { return r.json(); })
      .then(function (data) {
        state.catalog = data.stories || [];
        updateTravelOfflineBtn();
        if (state.activeDomain === 'book') renderShelf();
        if (window.location.search && window.location.search.indexOf('open_offline=1') !== -1) {
          switchDomain('book');
          openTravelOfflineModal();
          if (window.history && window.history.replaceState) {
            try { window.history.replaceState(null, '', window.location.pathname); } catch (e) {}
          }
        }
      })
      .catch(function (err) {
        els.bookGrid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:60px 20px;color:#B03020;">无法读取 catalog.json，请通过本地 HTTP 服务打开（不要用 file:// 直接双击）：' + escHtml(err.message) + '</div>';
      });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
