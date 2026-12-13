/* LittleStudy OS — Trilingual Screen-Light Audio Radio (磨耳朵电台) */
(function () {
  'use strict';

  window.LSModules = window.LSModules || {};

  var STYLE_ID = 'ls-mod-radio-style';
  var MIX_ORDER = ['yue', 'zh', 'en'];

  var CHANNELS = [
    { id: 'yue', label: '🟠 粤语磨耳朵', shortName: '粵語', colorVar: 'var(--yue, #E86A33)' },
    { id: 'zh',  label: '🟡 普通话电台', shortName: '普通话', colorVar: 'var(--zh, #D98A16)' },
    { id: 'en',  label: '🟢 英语沉浸频道', shortName: 'English', colorVar: 'var(--en, #2A8C7A)' },
    { id: 'mix', label: '🔀 三语轮播', shortName: '三语轮播', colorVar: 'var(--gold, #F2B134)' }
  ];

  var TIMERS = [
    { id: '10',     label: '10 分钟', mins: 10 },
    { id: '15',     label: '15 分钟', mins: 15 },
    { id: '30',     label: '30 分钟', mins: 30 },
    { id: 'books3', label: '播完 3 本自动停', books: 3 }
  ];

  var radioState = {
    catalogRaw: [],
    queue: [],
    queueIdx: 0,
    channel: 'yue',       // yue | zh | en | mix
    mixIdx: 0,            // 0=yue, 1=zh, 2=en
    timerMode: '15',      // 10 | 15 | 30 | books3
    remainingMs: 15 * 60000,
    sleepEndTs: 0,
    booksCompleted: 0,
    isPlaying: false,
    isLoading: false,
    nightMode: false,
    currentStory: null,
    storyCache: {},
    pageIdx: 0,
    storyStartMs: 0,
    statusText: '准备就绪，点下面开始磨耳朵',
    playbackToken: 0,
    consecutiveErrors: 0,
    audio: null,
    pageTimer: null,
    tickInterval: null,
    ctx: null,
    ui: null,
    nightOverlayEl: null
  };

  function isSafeUrl(url) {
    if (!url || typeof url !== 'string') return false;
    var trimmed = url.trim();
    if (!trimmed) return false;
    if (/^(javascript|vbscript|data):/i.test(trimmed)) return false;
    return /^(\.\/|\.\.\/|\/|https?:\/\/|[a-zA-Z0-9_\-]+\/)/.test(trimmed);
  }

  function pickText(val, lang, fallback) {
    if (!val) return fallback || '';
    if (typeof val === 'string') return val;
    return val[lang] || val.zh || val.yue || val.en || fallback || '';
  }

  function getActiveLang() {
    if (radioState.channel === 'mix') {
      return MIX_ORDER[radioState.mixIdx % MIX_ORDER.length];
    }
    return radioState.channel || 'yue';
  }

  function langDisplayName(code) {
    if (code === 'yue') return '粵語';
    if (code === 'zh') return '普通话';
    return 'English';
  }

  function formatCountdown(ms) {
    var totalSec = Math.max(0, Math.ceil(ms / 1000));
    var mins = Math.floor(totalSec / 60);
    var secs = totalSec % 60;
    return (mins < 10 ? '0' : '') + mins + ':' + (secs < 10 ? '0' : '') + secs;
  }

  function getTimerConfig(id) {
    for (var i = 0; i < TIMERS.length; i++) {
      if (TIMERS[i].id === id) return TIMERS[i];
    }
    return TIMERS[1];
  }

  function prioritizeQueue(catalog, preferredLang) {
    if (!Array.isArray(catalog)) return [];
    var indexed = [];
    for (var i = 0; i < catalog.length; i++) {
      if (catalog[i] && catalog[i].id) {
        indexed.push({ item: catalog[i], orig: i });
      }
    }
    indexed.sort(function (a, b) {
      var la = typeof a.item.level === 'number' ? a.item.level : 9;
      var lb = typeof b.item.level === 'number' ? b.item.level : 9;
      var aKid = la <= 2 ? 0 : 1;
      var bKid = lb <= 2 ? 0 : 1;
      if (aKid !== bKid) return aKid - bKid;
      if (la !== lb) return la - lb;

      var aHasAud = (a.item.audio_langs && a.item.audio_langs.indexOf(preferredLang) !== -1) ? 0 : 1;
      var bHasAud = (b.item.audio_langs && b.item.audio_langs.indexOf(preferredLang) !== -1) ? 0 : 1;
      if (aHasAud !== bHasAud) return aHasAud - bHasAud;
      return a.orig - b.orig;
    });

    var out = [];
    for (var j = 0; j < indexed.length; j++) {
      out.push(indexed[j].item);
    }
    return out;
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var css = [
      '.ls-rad-wrap { max-width: 860px; margin: 0 auto; padding: 10px 4px 36px; color: var(--ink, #2C2620); display: flex; flex-direction: column; gap: 16px; }',

      '.ls-rad-panel { background: var(--surface, #FFFFFF); border: 2px solid var(--border, #EFE5D6); border-radius: 24px; box-shadow: 0 10px 28px rgba(72,50,24,0.08); padding: 18px; display: flex; flex-direction: column; gap: 16px; }',

      '.ls-rad-sec-label { font-size: 13px; font-weight: 900; letter-spacing: 0.04em; color: var(--ink-soft, #6E6256); margin-bottom: 8px; }',
      '.ls-rad-pills { display: flex; gap: 10px; flex-wrap: wrap; }',
      '.ls-rad-pill { min-height: 48px; padding: 0 16px; border-radius: 999px; border: 2px solid var(--border, #EFE5D6); background: var(--surface-soft, #F9F2E7); color: var(--ink, #2C2620); font-size: 15px; font-weight: 800; cursor: pointer; transition: transform 0.14s ease, background 0.14s ease, border-color 0.14s ease; }',
      '.ls-rad-pill:active { transform: scale(0.96); }',
      '.ls-rad-pill.active { background: linear-gradient(135deg, var(--yue, #E86A33), var(--gold, #F2B134)); color: #FFFFFF; border-color: transparent; box-shadow: 0 6px 14px rgba(232,106,51,0.24); }',
      '.ls-rad-timer-pill { min-height: 42px; padding: 0 14px; font-size: 14px; }',
      '.ls-rad-timer-pill.active { background: #E6F6F2; color: var(--en, #2A8C7A); border-color: var(--en, #2A8C7A); box-shadow: none; }',

      /* Turntable Now Playing Card */
      '.ls-rad-stage { background: radial-gradient(circle at top, #FFF8EC 0%, #F7ECDA 100%); border: 2px solid var(--border, #EFE5D6); border-radius: 22px; padding: 22px 18px; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 14px; position: relative; }',

      '.ls-rad-top-meta { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }',
      '.ls-rad-lang-tag { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 999px; background: var(--surface, #FFFFFF); border: 2px solid var(--border, #EFE5D6); font-size: 13px; font-weight: 900; color: var(--ink, #2C2620); }',
      '.ls-rad-countdown { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 999px; background: #FFF4D6; border: 2px solid rgba(242,177,52,0.45); font-size: 13px; font-weight: 900; color: #945B00; }',

      '.ls-rad-vinyl-wrap { position: relative; width: 176px; height: 176px; display: flex; align-items: center; justify-content: center; }',
      '.ls-rad-vinyl { width: 176px; height: 176px; border-radius: 50%; background: radial-gradient(circle, #3A322B 0%, #241F1B 48%, #342C25 52%, #1E1A17 72%, #2F2822 76%, #1C1815 100%); box-shadow: 0 14px 32px rgba(44,38,32,0.24), inset 0 0 0 4px rgba(255,245,230,0.12); display: flex; align-items: center; justify-content: center; position: relative; animation: ls-radio-spin 16s linear infinite; animation-play-state: paused; }',
      '.ls-rad-vinyl.playing { animation-play-state: running; }',
      '@keyframes ls-radio-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }',

      '.ls-rad-cover-box { width: 106px; height: 106px; border-radius: 50%; overflow: hidden; border: 3px solid #FAF0DC; background: var(--surface-soft, #F9F2E7); display: flex; align-items: center; justify-content: center; font-size: 42px; position: relative; }',
      '.ls-rad-cover-img { width: 100%; height: 100%; object-fit: cover; display: block; }',
      '.ls-rad-spindle { position: absolute; width: 18px; height: 18px; border-radius: 50%; background: #FAF0DC; border: 3px solid #2C2620; box-shadow: 0 0 0 2px rgba(255,255,255,0.45); pointer-events: none; }',

      '.ls-rad-title { margin: 0; font-size: 23px; font-weight: 900; color: var(--ink, #2C2620); line-height: 1.3; }',
      '.ls-rad-subtitle { margin: -6px 0 0; font-size: 14px; font-weight: 700; color: var(--ink-soft, #6E6256); }',
      '.ls-rad-page-pill { display: inline-flex; align-items: center; gap: 8px; padding: 5px 14px; border-radius: 999px; background: var(--surface, #FFFFFF); border: 1px solid var(--border, #EFE5D6); font-size: 14px; font-weight: 800; color: var(--ink-soft, #6E6256); }',
      '.ls-rad-status { font-size: 14px; font-weight: 700; color: var(--en, #2A8C7A); min-height: 20px; }',

      '.ls-rad-controls { display: flex; align-items: center; justify-content: center; gap: 12px; flex-wrap: wrap; width: 100%; margin-top: 4px; }',
      '.ls-rad-ctrl-btn { min-height: 56px; padding: 0 18px; border-radius: 999px; border: 2px solid var(--border, #EFE5D6); background: var(--surface, #FFFFFF); color: var(--ink, #2C2620); font-size: 16px; font-weight: 900; cursor: pointer; box-shadow: 0 4px 12px rgba(72,50,24,0.08); transition: transform 0.14s ease; }',
      '.ls-rad-ctrl-btn:active { transform: scale(0.95); }',
      '.ls-rad-play-btn { min-height: 60px; padding: 0 28px; background: linear-gradient(135deg, var(--yue, #E86A33), var(--gold, #F2B134)); color: #FFFFFF; border-color: transparent; font-size: 18px; box-shadow: 0 8px 20px rgba(232,106,51,0.3); }',

      '.ls-rad-night-btn { min-height: 46px; padding: 0 18px; border-radius: 999px; border: 2px solid #2E3B63; background: #1A2340; color: #F5E7C6; font-size: 15px; font-weight: 800; cursor: pointer; transition: transform 0.14s ease; }',
      '.ls-rad-night-btn:active { transform: scale(0.96); }',

      /* Up Next Queue Strip */
      '.ls-rad-queue-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }',
      '.ls-rad-queue-title { margin: 0; font-size: 17px; font-weight: 900; color: var(--ink, #2C2620); }',
      '.ls-rad-queue-sub { font-size: 13px; font-weight: 700; color: var(--ink-soft, #6E6256); }',
      '.ls-rad-queue-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; }',
      '.ls-rad-qcard { display: flex; align-items: center; gap: 12px; text-align: left; padding: 10px; border-radius: 18px; border: 2px solid var(--border, #EFE5D6); background: var(--surface-soft, #F9F2E7); cursor: pointer; transition: transform 0.14s ease, border-color 0.14s ease; }',
      '.ls-rad-qcard:active { transform: scale(0.97); }',
      '.ls-rad-qcard:hover { border-color: var(--yue, #E86A33); }',
      '.ls-rad-qthumb { width: 54px; height: 54px; border-radius: 12px; overflow: hidden; background: var(--surface, #FFFFFF); border: 1px solid var(--border, #EFE5D6); flex-shrink: 0; display: flex; align-items: center; justify-content: center; font-size: 26px; }',
      '.ls-rad-qthumb img { width: 100%; height: 100%; object-fit: cover; display: block; }',
      '.ls-rad-qinfo { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 4px; }',
      '.ls-rad-qtitle { font-size: 15px; font-weight: 800; color: var(--ink, #2C2620); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.ls-rad-qmeta { font-size: 12px; font-weight: 700; color: var(--ink-soft, #6E6256); }',

      '.ls-rad-empty { background: var(--surface, #FFFFFF); border: 2px dashed var(--border, #EFE5D6); border-radius: 20px; padding: 36px 20px; text-align: center; font-size: 16px; font-weight: 800; color: var(--ink-soft, #6E6256); }',

      /* Starry Screen-Light Night Overlay */
      '.ls-rad-night-overlay { position: fixed; inset: 0; z-index: 300; background: radial-gradient(circle at 50% 25%, #162040 0%, #090D1C 72%, #050710 100%); color: #EFE4C8; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 28px 20px; text-align: center; gap: 20px; overflow: hidden; }',
      '.ls-rad-stars { position: absolute; inset: 0; pointer-events: none; opacity: 0.65; }',
      '.ls-rad-star-dot { position: absolute; width: 3px; height: 3px; border-radius: 50%; background: #FFF4D2; animation: ls-rad-twinkle 3.6s ease-in-out infinite; }',
      '@keyframes ls-rad-twinkle { 0%, 100% { opacity: 0.25; transform: scale(0.9); } 50% { opacity: 0.95; transform: scale(1.3); } }',
      '.ls-rad-night-moon { font-size: 62px; position: relative; z-index: 2; filter: drop-shadow(0 0 18px rgba(242,177,52,0.35)); }',
      '.ls-rad-night-title { margin: 0; font-size: 24px; font-weight: 900; color: #F7EBCE; position: relative; z-index: 2; max-width: 520px; }',
      '.ls-rad-night-meta { font-size: 15px; font-weight: 700; color: #B8C2DC; position: relative; z-index: 2; }',
      '.ls-rad-night-actions { display: flex; flex-direction: column; gap: 14px; width: 100%; max-width: 320px; position: relative; z-index: 2; margin-top: 12px; }',
      '.ls-rad-night-bigbtn { min-height: 64px; border-radius: 999px; border: 2px solid rgba(242,177,52,0.45); background: rgba(242,177,52,0.16); color: #FBF0D2; font-size: 20px; font-weight: 900; cursor: pointer; }',
      '.ls-rad-night-exitbtn { min-height: 54px; border-radius: 999px; border: 2px solid rgba(184,194,220,0.3); background: rgba(255,255,255,0.06); color: #CBD4EA; font-size: 16px; font-weight: 800; cursor: pointer; }'
    ].join('\n');

    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }

  // ==================== Playback & Timer Cleanup ====================
  function clearAudioOnly() {
    radioState.playbackToken++;
    if (radioState.pageTimer) {
      window.clearTimeout(radioState.pageTimer);
      radioState.pageTimer = null;
    }
    if (radioState.audio) {
      try {
        radioState.audio.onended = null;
        radioState.audio.onerror = null;
        radioState.audio.pause();
        radioState.audio.currentTime = 0;
      } catch (e) {}
    }
    try {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    } catch (e) {}
  }

  function clearTickInterval() {
    if (radioState.tickInterval) {
      window.clearInterval(radioState.tickInterval);
      radioState.tickInterval = null;
    }
  }

  function closeNightOverlay() {
    radioState.nightMode = false;
    if (radioState.nightOverlayEl && radioState.nightOverlayEl.parentNode) {
      radioState.nightOverlayEl.parentNode.removeChild(radioState.nightOverlayEl);
    }
    radioState.nightOverlayEl = null;
  }

  function updateMediaSession() {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || !navigator.mediaSession) {
      return;
    }
    try {
      var summary = radioState.queue[radioState.queueIdx];
      var lang = getActiveLang();
      var title = summary ? pickText(summary.title, lang, summary.id) : '磨耳朵电台';
      var album = '小书屋 · ' + langDisplayName(lang);
      var artwork = [];
      if (summary && summary.cover && isSafeUrl(summary.cover)) {
        artwork.push({ src: summary.cover, sizes: '512x512', type: 'image/jpeg' });
      }
      if (typeof MediaMetadata === 'function') {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: title,
          artist: '小书屋磨耳朵电台',
          album: album,
          artwork: artwork
        });
      }
      navigator.mediaSession.playbackState = radioState.isPlaying ? 'playing' : 'paused';
      navigator.mediaSession.setActionHandler('play', function () {
        startPlayback();
      });
      navigator.mediaSession.setActionHandler('pause', function () {
        pausePlayback();
      });
      navigator.mediaSession.setActionHandler('previoustrack', function () {
        jumpRelative(-1);
      });
      navigator.mediaSession.setActionHandler('nexttrack', function () {
        jumpRelative(1);
      });
    } catch (e) {}
  }

  function armSessionTimer(resetFull) {
    clearTickInterval();
    var cfg = getTimerConfig(radioState.timerMode);
    if (cfg.mins) {
      if (resetFull || radioState.remainingMs <= 1000) {
        radioState.remainingMs = cfg.mins * 60000;
      }
      if (radioState.isPlaying) {
        radioState.sleepEndTs = Date.now() + radioState.remainingMs;
        radioState.tickInterval = window.setInterval(function () {
          if (!radioState.isPlaying) {
            clearTickInterval();
            return;
          }
          var rem = radioState.sleepEndTs - Date.now();
          if (rem <= 0) {
            radioState.remainingMs = 0;
            finishSession('🌙 磨耳朵定时到啦，让小耳朵休息一下吧～');
          } else {
            radioState.remainingMs = rem;
            syncUI();
          }
        }, 1000);
      }
    } else {
      radioState.sleepEndTs = 0;
      if (resetFull) {
        radioState.booksCompleted = 0;
      }
    }
  }

  function finishSession(msg) {
    clearAudioOnly();
    clearTickInterval();
    radioState.isPlaying = false;
    radioState.isLoading = false;
    radioState.statusText = msg || '🌙 这一轮磨耳朵完成啦，休息一下吧～';
    updateMediaSession();
    syncUI();
    if (radioState.ctx && typeof radioState.ctx.onNaturalStopPoint === 'function') {
      radioState.ctx.onNaturalStopPoint();
    }
  }

  function pausePlayback() {
    if (radioState.isPlaying && radioState.sleepEndTs) {
      radioState.remainingMs = Math.max(1000, radioState.sleepEndTs - Date.now());
    }
    clearAudioOnly();
    clearTickInterval();
    radioState.isPlaying = false;
    radioState.isLoading = false;
    radioState.statusText = '已暂停，随时点继续听';
    updateMediaSession();
    syncUI();
  }

  function fetchStoryData(storyId, cb) {
    if (radioState.storyCache[storyId]) {
      cb(null, radioState.storyCache[storyId]);
      return;
    }
    fetch('./data/stories/' + encodeURIComponent(storyId) + '.json')
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        radioState.storyCache[storyId] = data;
        cb(null, data);
      })
      .catch(function (err) {
        cb(err || new Error('fetch_failed'), null);
      });
  }

  function speakPageFallback(text, lang, token) {
    if (token !== radioState.playbackToken || !radioState.isPlaying) return;
    if (!text) {
      scheduleNextPage(token);
      return;
    }
    try {
      if (window.speechSynthesis && typeof SpeechSynthesisUtterance === 'function') {
        window.speechSynthesis.cancel();
        var utter = new SpeechSynthesisUtterance(String(text));
        utter.lang = lang === 'en' ? 'en-US' : (lang === 'yue' ? 'zh-HK' : 'zh-CN');
        var v = window.LSSpeech && window.LSSpeech.pickVoice ? window.LSSpeech.pickVoice(lang) : null;
        if (v) utter.voice = v;
        utter.rate = 0.86;
        utter.pitch = 0.98;
        var done = false;
        var onDone = function () {
          if (done) return;
          done = true;
          scheduleNextPage(token);
        };
        utter.onend = onDone;
        utter.onerror = onDone;
        window.speechSynthesis.speak(utter);
        return;
      }
    } catch (e) {}

    var estMs = Math.max(2500, Math.min(14000, String(text).length * 200));
    radioState.pageTimer = window.setTimeout(function () {
      scheduleNextPage(token);
    }, estMs);
  }

  function advanceToNextStory(token) {
    if (token !== radioState.playbackToken || !radioState.isPlaying) return;
    if (!radioState.queue.length) {
      finishSession('暂时没有可播放的绘本');
      return;
    }
    radioState.queueIdx = (radioState.queueIdx + 1) % radioState.queue.length;
    if (radioState.channel === 'mix') {
      radioState.mixIdx = (radioState.mixIdx + 1) % MIX_ORDER.length;
    }
    radioState.currentStory = null;
    radioState.pageIdx = 0;
    loadAndPlayCurrentStory();
  }

  function onStoryFinished(token) {
    if (token !== radioState.playbackToken || !radioState.isPlaying) return;
    var story = radioState.currentStory;
    var dur = radioState.storyStartMs
      ? Math.max(5, Math.min(180, Math.round((Date.now() - radioState.storyStartMs) / 1000)))
      : 30;

    if (story && story.id && radioState.ctx && typeof radioState.ctx.track === 'function') {
      radioState.ctx.track(story.id, 'audio_complete', dur, 'book');
      radioState.ctx.track(story.id, 'story_complete', dur, 'book');
    }

    radioState.booksCompleted++;
    var cfg = getTimerConfig(radioState.timerMode);
    if (cfg.books && radioState.booksCompleted >= cfg.books) {
      finishSession('🌙 已播完 ' + cfg.books + ' 本绘本，小耳朵休息一下吧～');
      return;
    }

    radioState.statusText = '✨ 这一本听完啦，马上播下一本...';
    syncUI();
    radioState.pageTimer = window.setTimeout(function () {
      advanceToNextStory(token);
    }, 1400);
  }

  function scheduleNextPage(token) {
    if (token !== radioState.playbackToken || !radioState.isPlaying) return;
    var cfg = getTimerConfig(radioState.timerMode);
    if (cfg.mins && radioState.sleepEndTs && Date.now() >= radioState.sleepEndTs) {
      finishSession('🌙 磨耳朵定时到啦，让小耳朵休息一下吧～');
      return;
    }
    var pages = (radioState.currentStory && Array.isArray(radioState.currentStory.pages))
      ? radioState.currentStory.pages
      : [];

    if (radioState.pageIdx + 1 < pages.length) {
      radioState.pageTimer = window.setTimeout(function () {
        if (token !== radioState.playbackToken || !radioState.isPlaying) return;
        radioState.pageIdx++;
        playCurrentPage();
      }, 900);
    } else {
      onStoryFinished(token);
    }
  }

  function playCurrentPage() {
    var story = radioState.currentStory;
    var pages = (story && Array.isArray(story.pages)) ? story.pages : [];
    if (!pages.length) {
      onStoryFinished(radioState.playbackToken);
      return;
    }
    if (radioState.pageIdx < 0) radioState.pageIdx = 0;
    if (radioState.pageIdx >= pages.length) radioState.pageIdx = pages.length - 1;

    clearAudioOnly();
    radioState.isPlaying = true;
    radioState.isLoading = false;
    var token = radioState.playbackToken;
    var lang = getActiveLang();
    var pg = pages[radioState.pageIdx] || {};
    var pageText = pickText(pg.text, lang, '');

    radioState.statusText = '🎧 正在轻声播放 · ' + langDisplayName(lang);
    updateMediaSession();
    syncUI();

    var audioUrl = '';
    if (pg.audio && typeof pg.audio === 'object' && pg.audio[lang]) {
      audioUrl = pg.audio[lang];
    } else if (typeof pg.audio === 'string') {
      audioUrl = pg.audio;
    }

    if (audioUrl && isSafeUrl(audioUrl)) {
      if (!radioState.audio) {
        radioState.audio = new Audio();
      }
      var aud = radioState.audio;
      aud.src = audioUrl;
      aud.onended = function () {
        scheduleNextPage(token);
      };
      aud.onerror = function () {
        if (token !== radioState.playbackToken) return;
        speakPageFallback(pageText, lang, token);
      };
      try {
        var playPromise = aud.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(function () {
            if (token !== radioState.playbackToken) return;
            speakPageFallback(pageText, lang, token);
          });
        }
      } catch (e) {
        speakPageFallback(pageText, lang, token);
      }
    } else {
      speakPageFallback(pageText, lang, token);
    }
  }

  function loadAndPlayCurrentStory() {
    if (!radioState.queue.length) return;
    var summary = radioState.queue[radioState.queueIdx];
    if (!summary || !summary.id) return;

    clearAudioOnly();
    radioState.isPlaying = true;
    radioState.isLoading = true;
    radioState.statusText = '正在加载绘本音频...';
    var token = radioState.playbackToken;
    updateMediaSession();
    syncUI();

    fetchStoryData(summary.id, function (err, story) {
      if (token !== radioState.playbackToken || !radioState.isPlaying) return;
      if (err || !story || !Array.isArray(story.pages) || !story.pages.length) {
        radioState.consecutiveErrors++;
        if (radioState.consecutiveErrors >= Math.min(3, radioState.queue.length)) {
          radioState.isPlaying = false;
          radioState.isLoading = false;
          radioState.statusText = '暂时无法加载故事，请检查网络后再试';
          syncUI();
          return;
        }
        radioState.statusText = '这本暂时打不开，自动切到下一本...';
        syncUI();
        radioState.pageTimer = window.setTimeout(function () {
          advanceToNextStory(token);
        }, 800);
        return;
      }
      radioState.consecutiveErrors = 0;
      radioState.currentStory = story;
      if (radioState.pageIdx >= story.pages.length) {
        radioState.pageIdx = 0;
      }
      radioState.storyStartMs = Date.now();
      playCurrentPage();
    });
  }

  function startPlayback() {
    if (!radioState.queue.length) return;
    radioState.isPlaying = true;
    armSessionTimer(false);
    var summary = radioState.queue[radioState.queueIdx];
    if (radioState.currentStory && summary && radioState.currentStory.id === summary.id) {
      playCurrentPage();
    } else {
      radioState.pageIdx = 0;
      loadAndPlayCurrentStory();
    }
  }

  function jumpToQueueIndex(idx) {
    if (!radioState.queue.length) return;
    radioState.queueIdx = ((idx % radioState.queue.length) + radioState.queue.length) % radioState.queue.length;
    radioState.currentStory = null;
    radioState.pageIdx = 0;
    radioState.consecutiveErrors = 0;
    if (radioState.isPlaying) {
      loadAndPlayCurrentStory();
    } else {
      radioState.isPlaying = true;
      armSessionTimer(false);
      loadAndPlayCurrentStory();
    }
  }

  function jumpRelative(delta) {
    if (!radioState.queue.length) return;
    var nextIdx = (radioState.queueIdx + delta + radioState.queue.length) % radioState.queue.length;
    if (radioState.channel === 'mix' && delta !== 0) {
      radioState.mixIdx = (radioState.mixIdx + 1) % MIX_ORDER.length;
    }
    jumpToQueueIndex(nextIdx);
  }

  // ==================== Night Mode Overlay ====================
  function openNightOverlay() {
    closeNightOverlay();
    radioState.nightMode = true;

    var overlay = document.createElement('div');
    overlay.className = 'ls-rad-night-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    var starsWrap = document.createElement('div');
    starsWrap.className = 'ls-rad-stars';
    var seed = 42;
    for (var i = 0; i < 34; i++) {
      var st = document.createElement('span');
      st.className = 'ls-rad-star-dot';
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      st.style.left = ((seed % 96) + 2) + '%';
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      st.style.top = ((seed % 86) + 4) + '%';
      st.style.animationDelay = ((i % 9) * 0.42) + 's';
      starsWrap.appendChild(st);
    }
    overlay.appendChild(starsWrap);

    var moon = document.createElement('div');
    moon.className = 'ls-rad-night-moon';
    moon.textContent = '🌙';
    overlay.appendChild(moon);

    var nTitle = document.createElement('h2');
    nTitle.className = 'ls-rad-night-title';
    overlay.appendChild(nTitle);

    var nMeta = document.createElement('div');
    nMeta.className = 'ls-rad-night-meta';
    overlay.appendChild(nMeta);

    var nActions = document.createElement('div');
    nActions.className = 'ls-rad-night-actions';
    overlay.appendChild(nActions);

    var nPlayBtn = document.createElement('button');
    nPlayBtn.type = 'button';
    nPlayBtn.className = 'ls-rad-night-bigbtn';
    nPlayBtn.addEventListener('click', function () {
      if (radioState.isPlaying) pausePlayback();
      else startPlayback();
    });
    nActions.appendChild(nPlayBtn);

    var nExitBtn = document.createElement('button');
    nExitBtn.type = 'button';
    nExitBtn.className = 'ls-rad-night-exitbtn';
    nExitBtn.textContent = '☀️ 退出熄屏省眼模式';
    nExitBtn.addEventListener('click', function () {
      closeNightOverlay();
    });
    nActions.appendChild(nExitBtn);

    overlay._titleEl = nTitle;
    overlay._metaEl = nMeta;
    overlay._playBtn = nPlayBtn;

    document.body.appendChild(overlay);
    radioState.nightOverlayEl = overlay;
    syncUI();
  }

  // ==================== UI Sync ====================
  function getCountdownLabel() {
    var cfg = getTimerConfig(radioState.timerMode);
    if (cfg.books) {
      return '📚 已播 ' + radioState.booksCompleted + ' / ' + cfg.books + ' 本';
    }
    return '⏳ ' + formatCountdown(radioState.remainingMs);
  }

  function renderQueueStrip() {
    var ui = radioState.ui;
    if (!ui || !ui.queueGrid || !document.body.contains(ui.queueGrid)) return;

    ui.queueGrid.innerHTML = '';
    var total = radioState.queue.length;
    if (total <= 1) return;

    var count = Math.min(6, total - 1);
    var activeLang = getActiveLang();

    for (var step = 1; step <= count; step++) {
      var qIdx = (radioState.queueIdx + step) % total;
      var item = radioState.queue[qIdx];
      (function (targetIdx, storyObj) {
        var card = document.createElement('button');
        card.type = 'button';
        card.className = 'ls-rad-qcard';

        var thumb = document.createElement('div');
        thumb.className = 'ls-rad-qthumb';
        if (storyObj.cover && isSafeUrl(storyObj.cover)) {
          var img = document.createElement('img');
          img.src = storyObj.cover;
          img.alt = '';
          img.onerror = function () {
            thumb.innerHTML = '';
            thumb.textContent = '📖';
          };
          thumb.appendChild(img);
        } else {
          thumb.textContent = '📖';
        }
        card.appendChild(thumb);

        var info = document.createElement('div');
        info.className = 'ls-rad-qinfo';

        var tEl = document.createElement('div');
        tEl.className = 'ls-rad-qtitle';
        tEl.textContent = pickText(storyObj.title, activeLang, storyObj.id);
        info.appendChild(tEl);

        var hasAud = storyObj.audio_langs && storyObj.audio_langs.indexOf(activeLang) !== -1;
        var lv = storyObj.level ? ('L' + storyObj.level) : '绘本';
        var pc = storyObj.page_count ? (storyObj.page_count + ' 页') : '';
        var mEl = document.createElement('div');
        mEl.className = 'ls-rad-qmeta';
        mEl.textContent = lv + (pc ? ' · ' + pc : '') + (hasAud ? ' · 🎧 原声' : ' · 🗣️ 朗读');
        info.appendChild(mEl);

        card.appendChild(info);
        card.addEventListener('click', function () {
          jumpToQueueIndex(targetIdx);
        });
        ui.queueGrid.appendChild(card);
      })(qIdx, item);
    }
  }

  function syncUI() {
    var summary = radioState.queue[radioState.queueIdx] || null;
    var activeLang = getActiveLang();
    var titleText = summary ? pickText(summary.title, activeLang, summary.id) : '暂无绘本';
    var subLang = activeLang === 'en' ? 'zh' : 'en';
    var subText = summary ? pickText(summary.title, subLang, '') : '';
    if (subText === titleText) subText = '';

    var totalPages = (radioState.currentStory && Array.isArray(radioState.currentStory.pages))
      ? radioState.currentStory.pages.length
      : (summary && summary.page_count ? summary.page_count : 0);
    var curPageNum = totalPages > 0 ? Math.min(radioState.pageIdx + 1, totalPages) : 0;
    var pageLabel = totalPages > 0 ? ('第 ' + curPageNum + ' / ' + totalPages + ' 页') : '准备播放';

    var ui = radioState.ui;
    if (ui && ui.root && document.body.contains(ui.root)) {
      for (var c = 0; c < CHANNELS.length; c++) {
        var cid = CHANNELS[c].id;
        if (ui.channelBtns[cid]) {
          ui.channelBtns[cid].classList.toggle('active', cid === radioState.channel);
        }
      }
      for (var t = 0; t < TIMERS.length; t++) {
        var tid = TIMERS[t].id;
        if (ui.timerBtns[tid]) {
          ui.timerBtns[tid].classList.toggle('active', tid === radioState.timerMode);
        }
      }

      ui.langTag.textContent = (radioState.channel === 'mix' ? '🔀 三语轮播 · ' : '📻 ') + langDisplayName(activeLang);
      ui.countdownTag.textContent = getCountdownLabel();
      ui.vinyl.classList.toggle('playing', radioState.isPlaying);

      var coverUrl = (summary && summary.cover && isSafeUrl(summary.cover)) ? summary.cover : '';
      if (ui.lastCoverUrl !== coverUrl) {
        ui.lastCoverUrl = coverUrl;
        ui.coverBox.innerHTML = '';
        if (coverUrl) {
          var img = document.createElement('img');
          img.className = 'ls-rad-cover-img';
          img.src = coverUrl;
          img.alt = '';
          img.onerror = function () {
            ui.coverBox.innerHTML = '';
            ui.coverBox.textContent = '📻';
          };
          ui.coverBox.appendChild(img);
        } else {
          ui.coverBox.textContent = '📻';
        }
      }

      ui.titleEl.textContent = titleText;
      ui.subtitleEl.textContent = subText;
      ui.pagePill.textContent = pageLabel;
      ui.statusEl.textContent = radioState.statusText;
      ui.playBtn.textContent = radioState.isPlaying ? '⏸ 暂停' : '▶ 开始磨耳朵';

      if (ui.lastQueueIdx !== radioState.queueIdx || ui.lastQueueLang !== activeLang) {
        ui.lastQueueIdx = radioState.queueIdx;
        ui.lastQueueLang = activeLang;
        renderQueueStrip();
      }
    }

    if (radioState.nightOverlayEl) {
      radioState.nightOverlayEl._titleEl.textContent = titleText;
      radioState.nightOverlayEl._metaEl.textContent =
        langDisplayName(activeLang) + ' · ' + pageLabel + ' · ' + getCountdownLabel();
      radioState.nightOverlayEl._playBtn.textContent = radioState.isPlaying ? '⏸ 暂停播放' : '▶ 继续播放';
    }
  }

  // ==================== Public Exports ====================
  window.LSModules.stopRadio = function () {
    clearAudioOnly();
    clearTickInterval();
    closeNightOverlay();
    radioState.isPlaying = false;
    radioState.isLoading = false;
    radioState.statusText = '已停止播放';
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator && navigator.mediaSession) {
      try {
        navigator.mediaSession.playbackState = 'none';
      } catch (e) {}
    }
    syncUI();
  };

  window.LSModules.renderRadio = function (containerEl, catalog, ctx) {
    if (!containerEl) return;
    injectStyles();

    radioState.ctx = ctx || null;
    var incomingCatalog = Array.isArray(catalog) ? catalog : [];

    // Sync initial channel with app language if not currently playing
    if (!radioState.isPlaying && !radioState.queue.length && ctx && typeof ctx.getLang === 'function') {
      var appLang = ctx.getLang();
      if (appLang === 'yue' || appLang === 'zh' || appLang === 'en') {
        radioState.channel = appLang;
      }
    }

    // Build or refresh prioritized queue
    if (incomingCatalog.length && (!radioState.queue.length || radioState.catalogRaw !== incomingCatalog)) {
      var prevStoryId = radioState.queue[radioState.queueIdx] ? radioState.queue[radioState.queueIdx].id : null;
      radioState.catalogRaw = incomingCatalog;
      radioState.queue = prioritizeQueue(incomingCatalog, getActiveLang());
      radioState.queueIdx = 0;
      if (prevStoryId) {
        for (var k = 0; k < radioState.queue.length; k++) {
          if (radioState.queue[k].id === prevStoryId) {
            radioState.queueIdx = k;
            break;
          }
        }
      }
    }

    containerEl.innerHTML = '';

    var wrap = document.createElement('div');
    wrap.className = 'ls-rad-wrap';
    containerEl.appendChild(wrap);

    if (!radioState.queue.length) {
      var empty = document.createElement('div');
      empty.className = 'ls-rad-empty';
      empty.textContent = '📻 电台书单加载中，暂时还没有可播放的绘本哦～';
      wrap.appendChild(empty);
      return;
    }

    var panel = document.createElement('div');
    panel.className = 'ls-rad-panel';
    wrap.appendChild(panel);

    // Channel Selector
    var chGroup = document.createElement('div');
    var chLabel = document.createElement('div');
    chLabel.className = 'ls-rad-sec-label';
    chLabel.textContent = '选择语言频道';
    chGroup.appendChild(chLabel);

    var chPills = document.createElement('div');
    chPills.className = 'ls-rad-pills';
    var channelBtns = {};

    for (var i = 0; i < CHANNELS.length; i++) {
      (function (ch) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ls-rad-pill';
        btn.textContent = ch.label;
        btn.addEventListener('click', function () {
          if (radioState.channel === ch.id) return;
          radioState.channel = ch.id;
          if (ch.id === 'mix') radioState.mixIdx = 0;
          if (radioState.isPlaying) {
            if (radioState.currentStory) {
              playCurrentPage();
            } else {
              loadAndPlayCurrentStory();
            }
          } else {
            radioState.statusText = '已切换频道 · ' + ch.shortName;
            syncUI();
          }
        });
        channelBtns[ch.id] = btn;
        chPills.appendChild(btn);
      })(CHANNELS[i]);
    }
    chGroup.appendChild(chPills);
    panel.appendChild(chGroup);

    // Sleep / Session Timer Selector
    var tmGroup = document.createElement('div');
    var tmLabel = document.createElement('div');
    tmLabel.className = 'ls-rad-sec-label';
    tmLabel.textContent = '定时休息（保护小耳朵）';
    tmGroup.appendChild(tmLabel);

    var tmPills = document.createElement('div');
    tmPills.className = 'ls-rad-pills';
    var timerBtns = {};

    for (var t = 0; t < TIMERS.length; t++) {
      (function (tm) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ls-rad-pill ls-rad-timer-pill';
        btn.textContent = tm.label;
        btn.addEventListener('click', function () {
          radioState.timerMode = tm.id;
          armSessionTimer(true);
          syncUI();
        });
        timerBtns[tm.id] = btn;
        tmPills.appendChild(btn);
      })(TIMERS[t]);
    }
    tmGroup.appendChild(tmPills);
    panel.appendChild(tmGroup);

    // Turntable Now Playing Stage
    var stage = document.createElement('div');
    stage.className = 'ls-rad-stage';
    panel.appendChild(stage);

    var topMeta = document.createElement('div');
    topMeta.className = 'ls-rad-top-meta';
    stage.appendChild(topMeta);

    var langTag = document.createElement('div');
    langTag.className = 'ls-rad-lang-tag';
    topMeta.appendChild(langTag);

    var countdownTag = document.createElement('div');
    countdownTag.className = 'ls-rad-countdown';
    topMeta.appendChild(countdownTag);

    var vinylWrap = document.createElement('div');
    vinylWrap.className = 'ls-rad-vinyl-wrap';
    stage.appendChild(vinylWrap);

    var vinyl = document.createElement('div');
    vinyl.className = 'ls-rad-vinyl';
    vinylWrap.appendChild(vinyl);

    var coverBox = document.createElement('div');
    coverBox.className = 'ls-rad-cover-box';
    vinyl.appendChild(coverBox);

    var spindle = document.createElement('div');
    spindle.className = 'ls-rad-spindle';
    vinylWrap.appendChild(spindle);

    var titleEl = document.createElement('h2');
    titleEl.className = 'ls-rad-title';
    stage.appendChild(titleEl);

    var subtitleEl = document.createElement('div');
    subtitleEl.className = 'ls-rad-subtitle';
    stage.appendChild(subtitleEl);

    var pagePill = document.createElement('div');
    pagePill.className = 'ls-rad-page-pill';
    stage.appendChild(pagePill);

    var statusEl = document.createElement('div');
    statusEl.className = 'ls-rad-status';
    stage.appendChild(statusEl);

    var controls = document.createElement('div');
    controls.className = 'ls-rad-controls';
    stage.appendChild(controls);

    var prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'ls-rad-ctrl-btn';
    prevBtn.textContent = '⏮ 上一本';
    prevBtn.addEventListener('click', function () {
      jumpRelative(-1);
    });
    controls.appendChild(prevBtn);

    var playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'ls-rad-ctrl-btn ls-rad-play-btn';
    playBtn.addEventListener('click', function () {
      if (radioState.isPlaying) pausePlayback();
      else startPlayback();
    });
    controls.appendChild(playBtn);

    var nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'ls-rad-ctrl-btn';
    nextBtn.textContent = '⏭ 下一本';
    nextBtn.addEventListener('click', function () {
      jumpRelative(1);
    });
    controls.appendChild(nextBtn);

    var nightBtn = document.createElement('button');
    nightBtn.type = 'button';
    nightBtn.className = 'ls-rad-night-btn';
    nightBtn.textContent = '🌙 熄屏省眼模式';
    nightBtn.addEventListener('click', function () {
      openNightOverlay();
    });
    stage.appendChild(nightBtn);

    // Up Next Queue Strip
    var queuePanel = document.createElement('div');
    queuePanel.className = 'ls-rad-panel';
    wrap.appendChild(queuePanel);

    var queueHead = document.createElement('div');
    queueHead.className = 'ls-rad-queue-head';
    queuePanel.appendChild(queueHead);

    var queueTitle = document.createElement('h3');
    queueTitle.className = 'ls-rad-queue-title';
    queueTitle.textContent = '🎵 接下来播放（点选即播）';
    queueHead.appendChild(queueTitle);

    var queueSub = document.createElement('span');
    queueSub.className = 'ls-rad-queue-sub';
    queueSub.textContent = '优先推荐 L1–L2 启蒙绘本';
    queueHead.appendChild(queueSub);

    var queueGrid = document.createElement('div');
    queueGrid.className = 'ls-rad-queue-grid';
    queuePanel.appendChild(queueGrid);

    radioState.ui = {
      root: wrap,
      channelBtns: channelBtns,
      timerBtns: timerBtns,
      langTag: langTag,
      countdownTag: countdownTag,
      vinyl: vinyl,
      coverBox: coverBox,
      titleEl: titleEl,
      subtitleEl: subtitleEl,
      pagePill: pagePill,
      statusEl: statusEl,
      playBtn: playBtn,
      queueGrid: queueGrid,
      lastCoverUrl: null,
      lastQueueIdx: -1,
      lastQueueLang: null
    };

    syncUI();
  };
})();
