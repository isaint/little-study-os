/* LittleStudy OS — Child-Safe Eye-Rest Stopping Point & Bedtime Audio-Only Mode */
(function () {
  'use strict';

  window.LSModules = window.LSModules || {};

  var STYLE_ID = 'ls-mod-safety-style';
  var SESSION_START_KEY = 'littlestudy_session_start_ts';

  var defaultSettings = {
    eye_rest_min: 15,
    bedtime_start: '20:30',
    bedtime_end: '07:00',
    daily_limit_min: 0
  };

  var settings = {
    eye_rest_min: defaultSettings.eye_rest_min,
    bedtime_start: defaultSettings.bedtime_start,
    bedtime_end: defaultSettings.bedtime_end,
    daily_limit_min: defaultSettings.daily_limit_min
  };

  var savedCtx = null;
  var memoryStartTs = Date.now();
  var eyeRestOverlayEl = null;

  // Bedtime mode runtime state
  var bedtimeState = {
    overlayEl: null,
    audio: null,
    story: null,
    lang: 'yue',
    ctx: null,
    pageIdx: 0,
    isPlaying: false,
    sleepMode: 'book', // 'book' | '10' | '20'
    sleepTimer: null,
    sleepEndTs: 0,
    nextPageTimer: null,
    playbackToken: 0,
    statusEl: null,
    progressEl: null,
    playBtnEl: null,
    timerPillEls: {}
  };

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var css = [
      /* Eye-Rest Warm Pastel Overlay */
      '.ls-safe-rest { position: fixed; inset: 0; z-index: 320; background: linear-gradient(160deg, #F4F9F2 0%, #FFF9EE 55%, #F6EFE2 100%); display: flex; align-items: center; justify-content: center; padding: 24px; color: var(--ink, #2C2620); }',
      '.ls-safe-rest-card { max-width: 540px; width: 100%; background: rgba(255,255,255,0.92); border: 2px solid var(--border, #EFE5D6); border-radius: 28px; box-shadow: 0 20px 50px rgba(72,50,24,0.12); padding: 32px 26px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 18px; }',
      '.ls-safe-owl { font-size: 82px; line-height: 1; animation: ls-safe-float 3.2s ease-in-out infinite; }',
      '@keyframes ls-safe-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-7px); } }',
      '.ls-safe-rest-title { margin: 0; font-size: 25px; font-weight: 900; color: #245B4B; line-height: 1.4; }',
      '.ls-safe-rest-desc { margin: 0; font-size: 18px; font-weight: 700; color: var(--ink-soft, #6E6256); line-height: 1.6; }',
      '.ls-safe-rest-btns { display: flex; flex-direction: column; gap: 12px; width: 100%; margin-top: 6px; }',
      '.ls-safe-btn-primary { min-height: 58px; width: 100%; padding: 0 22px; border-radius: 999px; background: linear-gradient(135deg, #2A8C7A, #227566); color: #FFFFFF; font-size: 18px; font-weight: 900; box-shadow: 0 6px 18px rgba(42,140,122,0.28); }',
      '.ls-safe-btn-secondary { min-height: 54px; width: 100%; padding: 0 22px; border-radius: 999px; background: var(--surface-soft, #F9F2E7); border: 2px solid var(--border, #EFE5D6); color: var(--ink, #2C2620); font-size: 16px; font-weight: 800; }',
      '.ls-safe-pin-box { width: 100%; background: var(--bg, #FFF9F0); border: 2px solid var(--border, #EFE5D6); border-radius: 18px; padding: 16px; display: flex; flex-direction: column; gap: 10px; }',
      '.ls-safe-pin-row { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }',
      '.ls-safe-pin-input { width: 160px; min-height: 52px; padding: 0 16px; border-radius: 14px; border: 2px solid var(--border, #EFE5D6); background: #FFFFFF; font-size: 22px; font-weight: 900; letter-spacing: 6px; text-align: center; color: var(--ink, #2C2620); }',
      '.ls-safe-pin-submit { min-height: 52px; padding: 0 22px; border-radius: 14px; background: var(--zh, #D98A16); color: #FFFFFF; font-size: 16px; font-weight: 800; }',
      '.ls-safe-pin-err { font-size: 14px; font-weight: 800; color: #B54A28; min-height: 20px; }',

      /* Bedtime Low-Blue-Light Starry Night Overlay */
      '.ls-bed-overlay { position: fixed; inset: 0; z-index: 330; background: radial-gradient(circle at 50% 24%, #1B2134 0%, #121622 65%, #0D1019 100%); color: #EBDCC3; display: flex; flex-direction: column; justify-content: space-between; padding: 20px 20px 28px; overflow-y: auto; }',
      '.ls-bed-top { max-width: 680px; width: 100%; margin: 0 auto; display: flex; align-items: center; justify-content: space-between; gap: 12px; }',
      '.ls-bed-badge { font-size: 14px; font-weight: 800; color: #CBB692; background: rgba(235,220,195,0.08); border: 1px solid rgba(235,220,195,0.16); padding: 8px 14px; border-radius: 999px; }',
      '.ls-bed-close { min-height: 52px; padding: 0 18px; border-radius: 999px; background: rgba(235,220,195,0.1); border: 1px solid rgba(235,220,195,0.2); color: #EBDCC3; font-size: 15px; font-weight: 800; }',

      '.ls-bed-center { max-width: 600px; width: 100%; margin: auto; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 18px; padding: 18px 0; }',
      '.ls-bed-sky { position: relative; width: 190px; height: 150px; display: flex; align-items: center; justify-content: center; }',
      '.ls-bed-moon { font-size: 78px; line-height: 1; filter: drop-shadow(0 0 22px rgba(235,198,116,0.35)); animation: ls-bed-pulse 4.8s ease-in-out infinite; }',
      '@keyframes ls-bed-pulse { 0%,100% { transform: scale(1); opacity: 0.86; } 50% { transform: scale(1.07); opacity: 1; } }',
      '.ls-bed-star { position: absolute; font-size: 16px; color: #DEC185; opacity: 0.45; animation: ls-bed-twinkle 3.8s ease-in-out infinite; }',
      '.ls-bed-star.s1 { top: 14px; left: 22px; animation-delay: 0s; }',
      '.ls-bed-star.s2 { top: 26px; right: 20px; font-size: 13px; animation-delay: 1.2s; }',
      '.ls-bed-star.s3 { bottom: 18px; left: 32px; font-size: 12px; animation-delay: 2.1s; }',
      '.ls-bed-star.s4 { bottom: 28px; right: 28px; font-size: 15px; animation-delay: 0.7s; }',
      '@keyframes ls-bed-twinkle { 0%,100% { opacity: 0.28; transform: scale(0.9); } 50% { opacity: 0.85; transform: scale(1.15); } }',

      '.ls-bed-title { margin: 0; font-size: 26px; font-weight: 900; color: #F2E4CB; line-height: 1.35; }',
      '.ls-bed-progress { font-size: 15px; font-weight: 700; color: #B9A686; }',
      '.ls-bed-status { font-size: 16px; font-weight: 700; color: #D7C29E; min-height: 26px; }',

      '.ls-bed-controls { display: flex; align-items: center; justify-content: center; gap: 18px; margin-top: 4px; }',
      '.ls-bed-ctrl { min-width: 60px; min-height: 60px; padding: 0 18px; border-radius: 50%; background: rgba(235,220,195,0.09); border: 1px solid rgba(235,220,195,0.2); color: #F2E4CB; font-size: 24px; display: inline-flex; align-items: center; justify-content: center; transition: transform 0.15s ease, background 0.15s ease; }',
      '.ls-bed-ctrl:active { transform: scale(0.94); }',
      '.ls-bed-ctrl.main { width: 82px; height: 82px; background: rgba(217,182,117,0.22); border: 2px solid rgba(217,182,117,0.55); color: #F7E8C8; font-size: 30px; }',

      '.ls-bed-timers { max-width: 560px; width: 100%; margin: 0 auto; display: flex; flex-direction: column; align-items: center; gap: 10px; }',
      '.ls-bed-timer-lbl { font-size: 13px; font-weight: 700; color: #9F8E72; }',
      '.ls-bed-timer-row { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }',
      '.ls-bed-timer-pill { min-height: 52px; padding: 0 18px; border-radius: 999px; background: rgba(235,220,195,0.06); border: 1px solid rgba(235,220,195,0.18); color: #CBB692; font-size: 15px; font-weight: 800; }',
      '.ls-bed-timer-pill.active { background: rgba(217,182,117,0.22); border-color: #D9B675; color: #F7E8C8; }'
    ].join('\n');
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }

  function getLang(ctx) {
    var c = ctx || savedCtx;
    var l = (c && typeof c.getLang === 'function') ? c.getLang() : 'yue';
    return (l === 'yue' || l === 'zh' || l === 'en') ? l : 'yue';
  }

  function pickText(obj, lang, fallback) {
    if (obj === null || obj === undefined) return fallback || '';
    if (typeof obj === 'string') return obj;
    return obj[lang] || obj.zh || obj.yue || obj.en || fallback || '';
  }

  function isSafeAudioUrl(url) {
    if (typeof url !== 'string') return false;
    var trimmed = url.trim();
    if (!trimmed) return false;
    if (/^(javascript|vbscript|file):/i.test(trimmed)) return false;
    if (/^https?:\/\//i.test(trimmed)) return false;
    return trimmed.indexOf('..') === -1;
  }

  function readSessionStartTs() {
    try {
      var raw = sessionStorage.getItem(SESSION_START_KEY);
      var parsed = raw ? parseInt(raw, 10) : 0;
      if (parsed && !isNaN(parsed)) return parsed;
      var now = Date.now();
      sessionStorage.setItem(SESSION_START_KEY, String(now));
      memoryStartTs = now;
      return now;
    } catch (e) {
      return memoryStartTs;
    }
  }

  function resetSessionStartTs() {
    var now = Date.now();
    memoryStartTs = now;
    try {
      sessionStorage.setItem(SESSION_START_KEY, String(now));
    } catch (e) {}
    return now;
  }

  function getElapsedMinutes() {
    var start = readSessionStartTs();
    return Math.max(0, (Date.now() - start) / 60000);
  }

  function parseHHMM(str) {
    if (typeof str !== 'string') return -1;
    var parts = str.trim().split(':');
    if (parts.length !== 2) return -1;
    var h = parseInt(parts[0], 10);
    var m = parseInt(parts[1], 10);
    if (isNaN(h) || isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) return -1;
    return h * 60 + m;
  }

  function applySettings(data) {
    if (!data || typeof data !== 'object') return;
    var src = (data.settings && typeof data.settings === 'object') ? data.settings : data;
    if (src.eye_rest_min !== undefined) {
      var erm = parseInt(src.eye_rest_min, 10);
      if (!isNaN(erm) && erm >= 0) settings.eye_rest_min = erm;
    }
    if (typeof src.bedtime_start === 'string' && parseHHMM(src.bedtime_start) >= 0) {
      settings.bedtime_start = src.bedtime_start.trim();
    }
    if (typeof src.bedtime_end === 'string' && parseHHMM(src.bedtime_end) >= 0) {
      settings.bedtime_end = src.bedtime_end.trim();
    }
    if (src.daily_limit_min !== undefined) {
      var dlm = parseInt(src.daily_limit_min, 10);
      if (!isNaN(dlm) && dlm >= 0) settings.daily_limit_min = dlm;
    }
  }

  /* ==================== Eye-Rest Overlay ==================== */
  function closeEyeRestOverlay() {
    if (eyeRestOverlayEl && eyeRestOverlayEl.parentNode) {
      eyeRestOverlayEl.parentNode.removeChild(eyeRestOverlayEl);
    }
    eyeRestOverlayEl = null;
  }

  function showEyeRestOverlay() {
    if (eyeRestOverlayEl) return;
    injectStyles();
    var lang = getLang(savedCtx);

    var overlay = document.createElement('div');
    overlay.className = 'ls-safe-rest';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    var card = document.createElement('div');
    card.className = 'ls-safe-rest-card';

    var owl = document.createElement('div');
    owl.className = 'ls-safe-owl';
    owl.textContent = '🦉';
    card.appendChild(owl);

    var title = document.createElement('h2');
    title.className = 'ls-safe-rest-title';
    var msgText = lang === 'en'
      ? '🦉 Time to rest little eyes! Look out the window at something green far away, or take a sip of water~'
      : (lang === 'yue'
        ? '🦉 小眼睛休息時間到啦！去望下窗外遠處嘅綠樹，或者飲一啖水啦～'
        : '🦉 小眼睛休息时间到！去看看窗外远处的绿树吧，或者喝一口水～');
    title.textContent = msgText;
    card.appendChild(title);

    var desc = document.createElement('p');
    desc.className = 'ls-safe-rest-desc';
    desc.textContent = lang === 'en'
      ? 'We waited until you finished this activity. Great stopping point!'
      : (lang === 'yue' ? '剛好完成一個小段落，讓眼睛放個小假先～' : '刚好完成这一段学习，让眼睛放松一下吧～');
    card.appendChild(desc);

    var btns = document.createElement('div');
    btns.className = 'ls-safe-rest-btns';

    var restBtn = document.createElement('button');
    restBtn.type = 'button';
    restBtn.className = 'ls-safe-btn-primary';
    restBtn.textContent = lang === 'en'
      ? '🌿 Take a Break (Reset Timer)'
      : (lang === 'yue' ? '🌿 休息一陣（重置計時）' : '🌿 休息一会儿 (重置计时)');
    restBtn.addEventListener('click', function () {
      resetSessionStartTs();
      closeEyeRestOverlay();
      if (savedCtx && typeof savedCtx.toast === 'function') {
        savedCtx.toast(lang === 'en' ? 'Eyes rested! Welcome back.' : (lang === 'yue' ? '小眼睛休息好啦，歡迎返嚟！' : '小眼睛休息好啦，欢迎回来！'));
      }
    });
    btns.appendChild(restBtn);

    var pinToggleBtn = document.createElement('button');
    pinToggleBtn.type = 'button';
    pinToggleBtn.className = 'ls-safe-btn-secondary';
    pinToggleBtn.textContent = lang === 'en'
      ? '🔑 Parent Continue (Enter PIN)'
      : (lang === 'yue' ? '🔑 家長繼續（輸入 PIN）' : '🔑 家长继续 (输入 PIN)');
    btns.appendChild(pinToggleBtn);

    var pinBox = document.createElement('div');
    pinBox.className = 'ls-safe-pin-box';
    pinBox.style.display = 'none';

    var pinRow = document.createElement('div');
    pinRow.className = 'ls-safe-pin-row';

    var pinInput = document.createElement('input');
    pinInput.type = 'password';
    pinInput.inputMode = 'numeric';
    pinInput.maxLength = 6;
    pinInput.className = 'ls-safe-pin-input';
    pinInput.placeholder = 'PIN';

    var pinSubmit = document.createElement('button');
    pinSubmit.type = 'button';
    pinSubmit.className = 'ls-safe-pin-submit';
    pinSubmit.textContent = lang === 'en' ? 'Unlock' : (lang === 'yue' ? '確認繼續' : '确认继续');

    var pinErr = document.createElement('div');
    pinErr.className = 'ls-safe-pin-err';

    pinRow.appendChild(pinInput);
    pinRow.appendChild(pinSubmit);
    pinBox.appendChild(pinRow);
    pinBox.appendChild(pinErr);
    btns.appendChild(pinBox);

    pinToggleBtn.addEventListener('click', function () {
      pinBox.style.display = pinBox.style.display === 'none' ? 'flex' : 'none';
      if (pinBox.style.display === 'flex') {
        pinInput.value = '';
        pinErr.textContent = '';
        pinInput.focus();
      }
    });

    function submitPin() {
      var val = pinInput.value.trim();
      if (!val) {
        pinErr.textContent = lang === 'en' ? 'Please enter parent PIN.' : '请输入家长 PIN 码';
        return;
      }
      pinSubmit.disabled = true;
      pinErr.textContent = '';
      fetch('/api/auth/parent-unlock', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: val })
      }).then(function (res) {
        if (!res.ok) throw new Error('PIN invalid');
        return res.json();
      }).then(function () {
        resetSessionStartTs();
        closeEyeRestOverlay();
        if (savedCtx && typeof savedCtx.toast === 'function') {
          savedCtx.toast(lang === 'en' ? 'Parent unlocked a new session window.' : '家长已确认，开启新一轮时间');
        }
      }).catch(function () {
        pinErr.textContent = lang === 'en' ? 'Incorrect parent PIN. Please try again.' : '家长 PIN 码不正确，请重试';
      }).then(function () {
        pinSubmit.disabled = false;
      });
    }

    pinSubmit.addEventListener('click', submitPin);
    pinInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') submitPin();
    });

    card.appendChild(btns);
    overlay.appendChild(card);
    document.body.appendChild(overlay);
    eyeRestOverlayEl = overlay;

    if (savedCtx && typeof savedCtx.speak === 'function') {
      savedCtx.speak(msgText.replace(/🦉\s*/g, ''), lang);
    }
  }

  /* ==================== Bedtime Audio-Only Mode ==================== */
  function stopBedtimePlaybackOnly() {
    bedtimeState.playbackToken++;
    if (bedtimeState.nextPageTimer) {
      window.clearTimeout(bedtimeState.nextPageTimer);
      bedtimeState.nextPageTimer = null;
    }
    if (bedtimeState.audio) {
      try {
        bedtimeState.audio.onended = null;
        bedtimeState.audio.onerror = null;
        bedtimeState.audio.pause();
        bedtimeState.audio.currentTime = 0;
      } catch (e) {}
    }
    try {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    } catch (e) {}
  }

  function clearBedtimeSleepTimer() {
    if (bedtimeState.sleepTimer) {
      window.clearTimeout(bedtimeState.sleepTimer);
      bedtimeState.sleepTimer = null;
    }
    bedtimeState.sleepEndTs = 0;
  }

  function updateBedtimeUI(customStatus) {
    var pages = (bedtimeState.story && Array.isArray(bedtimeState.story.pages)) ? bedtimeState.story.pages : [];
    var lang = bedtimeState.lang;
    if (bedtimeState.progressEl) {
      bedtimeState.progressEl.textContent = pages.length
        ? (lang === 'en'
          ? ('Page ' + (bedtimeState.pageIdx + 1) + ' of ' + pages.length)
          : ('第 ' + (bedtimeState.pageIdx + 1) + ' / ' + pages.length + ' 页'))
        : '';
    }
    if (bedtimeState.playBtnEl) {
      bedtimeState.playBtnEl.textContent = bedtimeState.isPlaying ? '⏸' : '▶';
      bedtimeState.playBtnEl.setAttribute('aria-label', bedtimeState.isPlaying ? 'Pause' : 'Play');
    }
    if (bedtimeState.statusEl && customStatus !== undefined) {
      bedtimeState.statusEl.textContent = customStatus;
    }
    var modes = ['book', '10', '20'];
    for (var i = 0; i < modes.length; i++) {
      var pill = bedtimeState.timerPillEls[modes[i]];
      if (pill) {
        if (bedtimeState.sleepMode === modes[i]) pill.classList.add('active');
        else pill.classList.remove('active');
      }
    }
  }

  function armSleepTimer(mode) {
    bedtimeState.sleepMode = mode;
    clearBedtimeSleepTimer();
    var lang = bedtimeState.lang;
    if (mode === '10' || mode === '20') {
      var mins = parseInt(mode, 10);
      bedtimeState.sleepEndTs = Date.now() + mins * 60000;
      bedtimeState.sleepTimer = window.setTimeout(function () {
        stopBedtimePlaybackOnly();
        bedtimeState.isPlaying = false;
        updateBedtimeUI(lang === 'en' ? '🌙 Sleep timer reached. Sweet dreams...' : (lang === 'yue' ? '🌙 定時結束啦，晚安，發個好夢...' : '🌙 定时结束啦，晚安，好梦...'));
      }, mins * 60000);
    }
    updateBedtimeUI();
  }

  function scheduleNextBedtimePage(token) {
    if (token !== bedtimeState.playbackToken || !bedtimeState.isPlaying) return;
    var pages = (bedtimeState.story && Array.isArray(bedtimeState.story.pages)) ? bedtimeState.story.pages : [];
    var lang = bedtimeState.lang;

    if (bedtimeState.sleepEndTs && Date.now() >= bedtimeState.sleepEndTs) {
      stopBedtimePlaybackOnly();
      bedtimeState.isPlaying = false;
      updateBedtimeUI(lang === 'en' ? '🌙 Sweet dreams...' : '🌙 晚安，好梦...');
      return;
    }

    if (bedtimeState.pageIdx + 1 < pages.length) {
      bedtimeState.nextPageTimer = window.setTimeout(function () {
        if (token !== bedtimeState.playbackToken || !bedtimeState.isPlaying) return;
        bedtimeState.pageIdx++;
        playBedtimePage();
      }, 950);
    } else {
      bedtimeState.isPlaying = false;
      updateBedtimeUI(lang === 'en'
        ? '🌙 Story finished. Good night, sweet dreams~'
        : (lang === 'yue' ? '🌙 故事講完啦，冚好被仔，晚安好夢～' : '🌙 故事讲完啦，盖好小被子，晚安好梦～'));
      if (bedtimeState.ctx && typeof bedtimeState.ctx.track === 'function' && bedtimeState.story && bedtimeState.story.id) {
        bedtimeState.ctx.track(bedtimeState.story.id, 'story_complete', 0, 'bedtime');
      }
    }
  }

  function speakBedtimeFallback(text, lang, token) {
    if (!text) {
      scheduleNextBedtimePage(token);
      return;
    }
    try {
      if (window.speechSynthesis && typeof SpeechSynthesisUtterance === 'function') {
        window.speechSynthesis.cancel();
        var utter = new SpeechSynthesisUtterance(String(text));
        utter.lang = lang === 'en' ? 'en-US' : (lang === 'yue' ? 'zh-HK' : 'zh-CN');
        var v = window.LSSpeech && window.LSSpeech.pickVoice ? window.LSSpeech.pickVoice(lang) : null;
        if (v) utter.voice = v;
        utter.rate = 0.84;
        utter.pitch = 0.96;
        var finished = false;
        var finish = function () {
          if (finished) return;
          finished = true;
          scheduleNextBedtimePage(token);
        };
        utter.onend = finish;
        utter.onerror = finish;
        window.speechSynthesis.speak(utter);
        return;
      }
    } catch (e) {}

    if (bedtimeState.ctx && typeof bedtimeState.ctx.speak === 'function') {
      bedtimeState.ctx.speak(String(text), lang);
    }
    var estMs = Math.max(3500, Math.min(18000, String(text).length * 220));
    bedtimeState.nextPageTimer = window.setTimeout(function () {
      scheduleNextBedtimePage(token);
    }, estMs);
  }

  function playBedtimePage() {
    var pages = (bedtimeState.story && Array.isArray(bedtimeState.story.pages)) ? bedtimeState.story.pages : [];
    var lang = bedtimeState.lang;
    if (!pages.length) {
      bedtimeState.isPlaying = false;
      updateBedtimeUI(lang === 'en' ? 'No pages in this story.' : '这本绘本暂无页面。');
      return;
    }
    if (bedtimeState.pageIdx < 0) bedtimeState.pageIdx = 0;
    if (bedtimeState.pageIdx >= pages.length) bedtimeState.pageIdx = pages.length - 1;

    stopBedtimePlaybackOnly();
    bedtimeState.isPlaying = true;
    var token = bedtimeState.playbackToken;
    var page = pages[bedtimeState.pageIdx] || {};
    var pageText = pickText(page.text, lang, '');

    updateBedtimeUI(lang === 'en'
      ? 'Softly reading aloud... close your eyes and listen'
      : (lang === 'yue' ? '輕聲朗讀緊... 合埋眼慢慢聽啦' : '正在轻声朗读... 闭上眼睛慢慢听吧'));

    var audioUrl = '';
    if (page.audio && typeof page.audio === 'object' && page.audio[lang]) {
      audioUrl = page.audio[lang];
    } else if (typeof page.audio === 'string') {
      audioUrl = page.audio;
    }

    if (audioUrl && isSafeAudioUrl(audioUrl)) {
      if (!bedtimeState.audio) {
        bedtimeState.audio = new Audio();
      }
      var audio = bedtimeState.audio;
      audio.src = audioUrl;
      audio.onended = function () {
        scheduleNextBedtimePage(token);
      };
      audio.onerror = function () {
        if (token !== bedtimeState.playbackToken) return;
        speakBedtimeFallback(pageText, lang, token);
      };
      try {
        var playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(function () {
            if (token !== bedtimeState.playbackToken) return;
            speakBedtimeFallback(pageText, lang, token);
          });
        }
      } catch (e) {
        speakBedtimeFallback(pageText, lang, token);
      }
    } else {
      speakBedtimeFallback(pageText, lang, token);
    }
  }

  function closeBedtimeMode() {
    stopBedtimePlaybackOnly();
    clearBedtimeSleepTimer();
    bedtimeState.isPlaying = false;
    if (bedtimeState.overlayEl && bedtimeState.overlayEl.parentNode) {
      bedtimeState.overlayEl.parentNode.removeChild(bedtimeState.overlayEl);
    }
    bedtimeState.overlayEl = null;
    bedtimeState.statusEl = null;
    bedtimeState.progressEl = null;
    bedtimeState.playBtnEl = null;
    bedtimeState.timerPillEls = {};
  }

  function openBedtimeMode(story, lang, ctx) {
    closeBedtimeMode();
    injectStyles();

    var useCtx = ctx || savedCtx;
    var useLang = lang || getLang(useCtx);
    bedtimeState.story = story || { title: '', pages: [] };
    bedtimeState.lang = useLang;
    bedtimeState.ctx = useCtx;
    bedtimeState.pageIdx = 0;
    bedtimeState.isPlaying = false;
    bedtimeState.sleepMode = 'book';
    bedtimeState.timerPillEls = {};

    var overlay = document.createElement('div');
    overlay.className = 'ls-bed-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    // Top Bar
    var top = document.createElement('div');
    top.className = 'ls-bed-top';

    var badge = document.createElement('span');
    badge.className = 'ls-bed-badge';
    badge.textContent = useLang === 'en' ? '🌙 Bedtime Audio Mode' : (useLang === 'yue' ? '🌙 睡前聽書模式' : '🌙 睡前听书模式');

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'ls-bed-close';
    closeBtn.textContent = useLang === 'en' ? '✕ Close' : (useLang === 'yue' ? '✕ 退出' : '✕ 退出');
    closeBtn.addEventListener('click', closeBedtimeMode);

    top.appendChild(badge);
    top.appendChild(closeBtn);
    overlay.appendChild(top);

    // Center Calm Starry Sky + Title + Audio Controls
    var center = document.createElement('div');
    center.className = 'ls-bed-center';

    var sky = document.createElement('div');
    sky.className = 'ls-bed-sky';
    sky.setAttribute('aria-hidden', 'true');
    var moon = document.createElement('div');
    moon.className = 'ls-bed-moon';
    moon.textContent = '🌙';
    sky.appendChild(moon);
    var starClasses = ['s1', 's2', 's3', 's4'];
    for (var s = 0; s < starClasses.length; s++) {
      var st = document.createElement('span');
      st.className = 'ls-bed-star ' + starClasses[s];
      st.textContent = '✦';
      sky.appendChild(st);
    }
    center.appendChild(sky);

    var titleEl = document.createElement('h2');
    titleEl.className = 'ls-bed-title';
    titleEl.textContent = pickText(bedtimeState.story.title, useLang, useLang === 'en' ? 'Bedtime Story' : '睡前故事');
    center.appendChild(titleEl);

    var progressEl = document.createElement('div');
    progressEl.className = 'ls-bed-progress';
    center.appendChild(progressEl);
    bedtimeState.progressEl = progressEl;

    var statusEl = document.createElement('div');
    statusEl.className = 'ls-bed-status';
    center.appendChild(statusEl);
    bedtimeState.statusEl = statusEl;

    var controls = document.createElement('div');
    controls.className = 'ls-bed-controls';

    var prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'ls-bed-ctrl';
    prevBtn.textContent = '⏮';
    prevBtn.setAttribute('aria-label', 'Previous page');
    prevBtn.addEventListener('click', function () {
      if (bedtimeState.pageIdx > 0) {
        bedtimeState.pageIdx--;
        playBedtimePage();
      }
    });

    var playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'ls-bed-ctrl main';
    playBtn.textContent = '⏸';
    playBtn.addEventListener('click', function () {
      if (bedtimeState.isPlaying) {
        stopBedtimePlaybackOnly();
        bedtimeState.isPlaying = false;
        updateBedtimeUI(useLang === 'en' ? 'Paused gently' : (useLang === 'yue' ? '已暫停' : '已暂停'));
      } else {
        playBedtimePage();
      }
    });
    bedtimeState.playBtnEl = playBtn;

    var nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'ls-bed-ctrl';
    nextBtn.textContent = '⏭';
    nextBtn.setAttribute('aria-label', 'Next page');
    nextBtn.addEventListener('click', function () {
      var pages = (bedtimeState.story && Array.isArray(bedtimeState.story.pages)) ? bedtimeState.story.pages : [];
      if (bedtimeState.pageIdx + 1 < pages.length) {
        bedtimeState.pageIdx++;
        playBedtimePage();
      }
    });

    controls.appendChild(prevBtn);
    controls.appendChild(playBtn);
    controls.appendChild(nextBtn);
    center.appendChild(controls);
    overlay.appendChild(center);

    // Bottom Sleep Timer Selector
    var timers = document.createElement('div');
    timers.className = 'ls-bed-timers';

    var tLbl = document.createElement('div');
    tLbl.className = 'ls-bed-timer-lbl';
    tLbl.textContent = useLang === 'en' ? 'Sleep Timer' : (useLang === 'yue' ? '睡眠定時' : '睡眠定时');
    timers.appendChild(tLbl);

    var tRow = document.createElement('div');
    tRow.className = 'ls-bed-timer-row';
    var timerChoices = [
      { id: 'book', label: useLang === 'en' ? '📖 Finish This Book' : (useLang === 'yue' ? '📖 播完呢本' : '📖 播完这本') },
      { id: '10',   label: useLang === 'en' ? '⏱ 10 min' : (useLang === 'yue' ? '⏱ 10 分鐘' : '⏱ 10 分钟') },
      { id: '20',   label: useLang === 'en' ? '⏱ 20 min' : (useLang === 'yue' ? '⏱ 20 分鐘' : '⏱ 20 分钟') }
    ];
    for (var t = 0; t < timerChoices.length; t++) {
      (function (opt) {
        var pill = document.createElement('button');
        pill.type = 'button';
        pill.className = 'ls-bed-timer-pill' + (opt.id === bedtimeState.sleepMode ? ' active' : '');
        pill.textContent = opt.label;
        pill.addEventListener('click', function () {
          armSleepTimer(opt.id);
        });
        bedtimeState.timerPillEls[opt.id] = pill;
        tRow.appendChild(pill);
      })(timerChoices[t]);
    }
    timers.appendChild(tRow);
    overlay.appendChild(timers);

    document.body.appendChild(overlay);
    bedtimeState.overlayEl = overlay;

    // Start playing automatically from page 0
    playBedtimePage();
  }

  /* ==================== PUBLIC API ==================== */
  window.LSModules.Safety = {
    init: function (ctx) {
      savedCtx = ctx || savedCtx;
      readSessionStartTs();
      return fetch('/api/family/settings', { credentials: 'same-origin' })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(function (data) {
          applySettings(data);
          return settings;
        })
        .catch(function () {
          return settings;
        });
    },

    getSettings: function () {
      return {
        eye_rest_min: settings.eye_rest_min,
        bedtime_start: settings.bedtime_start,
        bedtime_end: settings.bedtime_end,
        daily_limit_min: settings.daily_limit_min
      };
    },

    getElapsedMinutes: getElapsedMinutes,

    resetTimer: function () {
      resetSessionStartTs();
    },

    notifyActivityComplete: function () {
      if (settings.eye_rest_min > 0 && getElapsedMinutes() >= settings.eye_rest_min) {
        showEyeRestOverlay();
        return true;
      }
      return false;
    },

    isBedtimeWindow: function (nowDate) {
      var startMin = parseHHMM(settings.bedtime_start);
      var endMin = parseHHMM(settings.bedtime_end);
      if (startMin < 0 || endMin < 0 || startMin === endMin) return false;
      var d = nowDate instanceof Date ? nowDate : new Date();
      var curMin = d.getHours() * 60 + d.getMinutes();
      if (startMin < endMin) {
        return curMin >= startMin && curMin < endMin;
      }
      // Overnight window (e.g. 20:30 .. 07:00)
      return curMin >= startMin || curMin < endMin;
    },

    openBedtimeMode: openBedtimeMode,
    closeBedtimeMode: closeBedtimeMode
  };
})();
