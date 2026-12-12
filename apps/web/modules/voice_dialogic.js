/* LittleStudy OS — Dialogic Reading (Whitehurst CROWD) & On-Device Voice Echo Studio */
(function () {
  'use strict';

  window.LSModules = window.LSModules || {};

  var STYLE_ID = 'ls-mod-voice-dialogic-style';
  var DB_NAME = 'ls_voice_diary_v1';
  var DB_VERSION = 1;
  var STORE_NAME = 'recordings';
  var MAX_RECORD_SEC = 30;
  var DIARY_CHANGE_EVENT = 'ls-voice-diary-changed';

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var css = [
      '.ls-vd-card { width: 100%; max-width: 760px; margin: 16px auto 0; padding: 20px 18px; background: var(--surface, #FFFFFF); border: 2px solid var(--border, #EFE5D6); border-radius: var(--radius, 22px); box-shadow: var(--shadow, 0 10px 28px rgba(72,50,24,0.08)); color: var(--ink, #2C2620); text-align: left; }',
      '.ls-vd-section-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 12px; }',
      '.ls-vd-title { margin: 0; font-size: 19px; font-weight: 900; color: var(--ink, #2C2620); display: inline-flex; align-items: center; gap: 6px; }',
      '.ls-vd-badge { font-size: 12px; font-weight: 800; padding: 4px 10px; border-radius: 999px; background: var(--surface-soft, #F9F2E7); color: var(--ink-soft, #6E6256); border: 1px solid var(--border, #EFE5D6); }',
      '.ls-vd-badge.privacy { background: var(--en-soft, #E6F6F2); color: var(--en, #2A8C7A); border-color: rgba(42,140,122,0.25); }',

      /* Part A: CROWD Dialogic Reading Prompt Strip */
      '.ls-vd-crowd-pills { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }',
      '.ls-vd-pill { min-height: 44px; padding: 8px 14px; border-radius: 999px; background: var(--surface-soft, #F9F2E7); border: 2px solid var(--border, #EFE5D6); font-size: 14px; font-weight: 800; color: var(--ink-soft, #6E6256); display: inline-flex; align-items: center; gap: 6px; transition: transform 0.14s ease, background 0.14s ease, border-color 0.14s ease; }',
      '.ls-vd-pill:active { transform: scale(0.96); }',
      '.ls-vd-pill.active.crowd-r { background: var(--yue-soft, #FFF0E8); border-color: var(--yue, #E86A33); color: var(--yue, #E86A33); }',
      '.ls-vd-pill.active.crowd-o { background: var(--zh-soft, #FFF6E0); border-color: var(--zh, #D98A16); color: var(--zh, #D98A16); }',
      '.ls-vd-pill.active.crowd-d { background: var(--en-soft, #E6F6F2); border-color: var(--en, #2A8C7A); color: var(--en, #2A8C7A); }',

      '.ls-vd-prompt-box { background: var(--bg, #FFF9F0); border: 2px solid var(--border, #EFE5D6); border-radius: 18px; padding: 14px 16px; display: flex; flex-direction: column; gap: 12px; transition: border-color 0.18s ease, background 0.18s ease; }',
      '.ls-vd-prompt-box.speaking { border-color: var(--gold, #F2B134); background: #FFF7E4; }',
      '.ls-vd-prompt-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }',
      '.ls-vd-prompt-tag { display: inline-block; font-size: 12px; font-weight: 900; padding: 3px 10px; border-radius: 999px; margin-bottom: 6px; }',
      '.ls-vd-prompt-tag.crowd-r { background: var(--yue-soft, #FFF0E8); color: var(--yue, #E86A33); }',
      '.ls-vd-prompt-tag.crowd-o { background: var(--zh-soft, #FFF6E0); color: var(--zh, #D98A16); }',
      '.ls-vd-prompt-tag.crowd-d { background: var(--en-soft, #E6F6F2); color: var(--en, #2A8C7A); }',
      '.ls-vd-prompt-text { margin: 0; font-size: 18px; font-weight: 800; line-height: 1.55; color: var(--ink, #2C2620); }',
      '.ls-vd-prompt-actions { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }',
      '.ls-vd-speak-btn { min-height: 46px; padding: 0 18px; border-radius: 999px; background: var(--yue, #E86A33); color: #FFFFFF; font-size: 15px; font-weight: 800; display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 4px 12px rgba(232,106,51,0.22); transition: transform 0.14s ease; }',
      '.ls-vd-speak-btn.lang-zh { background: var(--zh, #D98A16); box-shadow: 0 4px 12px rgba(217,138,22,0.22); }',
      '.ls-vd-speak-btn.lang-en { background: var(--en, #2A8C7A); box-shadow: 0 4px 12px rgba(42,140,122,0.22); }',
      '.ls-vd-speak-btn:active { transform: scale(0.95); }',
      '.ls-vd-next-q-btn { min-height: 44px; padding: 0 14px; border-radius: 999px; background: var(--surface, #FFFFFF); border: 2px solid var(--border, #EFE5D6); font-size: 14px; font-weight: 800; color: var(--ink-soft, #6E6256); transition: transform 0.14s ease; }',
      '.ls-vd-next-q-btn:active { transform: scale(0.95); }',

      '.ls-vd-story-tip { margin-top: 10px; padding: 10px 14px; border-radius: 14px; background: var(--surface-soft, #F9F2E7); border: 1.5px dashed var(--border, #EFE5D6); display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; font-size: 14px; color: var(--ink-soft, #6E6256); }',
      '.ls-vd-story-tip-text { flex: 1; min-width: 180px; line-height: 1.5; }',
      '.ls-vd-mini-btn { min-height: 36px; padding: 4px 12px; border-radius: 999px; background: var(--surface, #FFFFFF); border: 1.5px solid var(--border, #EFE5D6); font-size: 13px; font-weight: 800; color: var(--ink, #2C2620); }',
      '.ls-vd-mini-btn:active { transform: scale(0.95); }',

      /* Divider */
      '.ls-vd-divider { height: 0; border: 0; border-top: 2px dashed var(--border, #EFE5D6); margin: 18px 0; }',

      /* Part B: Voice Echo Studio */
      '.ls-vd-studio { display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center; }',
      '.ls-vd-studio-sub { margin: 0; font-size: 14px; color: var(--ink-soft, #6E6256); line-height: 1.5; }',
      '.ls-vd-rec-btn { min-height: 62px; width: 100%; max-width: 420px; padding: 12px 24px; border-radius: 999px; background: linear-gradient(135deg, #FF8A4C, #E86A33); color: #FFFFFF; font-size: 18px; font-weight: 900; display: inline-flex; align-items: center; justify-content: center; gap: 10px; box-shadow: 0 8px 20px rgba(232,106,51,0.28); transition: transform 0.15s ease, box-shadow 0.15s ease; }',
      '.ls-vd-rec-btn:active { transform: scale(0.97); }',
      '.ls-vd-rec-btn.recording { background: linear-gradient(135deg, #F05252, #D93838); box-shadow: 0 0 0 6px rgba(240,82,82,0.18), 0 8px 20px rgba(217,56,56,0.28); animation: ls-vd-pulse 1.3s infinite ease-in-out; }',
      '@keyframes ls-vd-pulse { 0% { box-shadow: 0 0 0 0 rgba(240,82,82,0.34), 0 8px 20px rgba(217,56,56,0.28); } 70% { box-shadow: 0 0 0 12px rgba(240,82,82,0), 0 8px 20px rgba(217,56,56,0.28); } 100% { box-shadow: 0 0 0 0 rgba(240,82,82,0), 0 8px 20px rgba(217,56,56,0.28); } }',

      '.ls-vd-wave-badge { display: inline-flex; align-items: center; gap: 10px; padding: 8px 16px; border-radius: 999px; background: #FFF0F0; border: 2px solid #F7C2C2; color: #B82B2B; font-size: 15px; font-weight: 800; }',
      '.ls-vd-wave-bars { display: inline-flex; align-items: center; gap: 3px; height: 18px; }',
      '.ls-vd-wave-bar { width: 4px; height: 8px; border-radius: 4px; background: #E04444; animation: ls-vd-wave 0.75s infinite ease-in-out; }',
      '.ls-vd-wave-bar:nth-child(2) { animation-delay: 0.12s; }',
      '.ls-vd-wave-bar:nth-child(3) { animation-delay: 0.24s; }',
      '.ls-vd-wave-bar:nth-child(4) { animation-delay: 0.36s; }',
      '.ls-vd-wave-bar:nth-child(5) { animation-delay: 0.48s; }',
      '@keyframes ls-vd-wave { 0%, 100% { height: 5px; opacity: 0.65; } 50% { height: 18px; opacity: 1; } }',

      '.ls-vd-review { width: 100%; background: #FFF9E6; border: 2px solid var(--gold, #F2B134); border-radius: 18px; padding: 16px; display: flex; flex-direction: column; align-items: center; gap: 12px; }',
      '.ls-vd-praise { font-size: 18px; font-weight: 900; color: #5C3A00; margin: 0; }',
      '.ls-vd-review-meta { font-size: 13px; font-weight: 700; color: var(--ink-soft, #6E6256); }',
      '.ls-vd-review-actions { display: flex; align-items: center; justify-content: center; gap: 10px; flex-wrap: wrap; width: 100%; }',
      '.ls-vd-play-btn { min-height: 52px; padding: 0 22px; border-radius: 999px; background: var(--en, #2A8C7A); color: #FFFFFF; font-size: 16px; font-weight: 900; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 5px 14px rgba(42,140,122,0.25); transition: transform 0.14s ease; }',
      '.ls-vd-play-btn:active { transform: scale(0.96); }',
      '.ls-vd-save-btn { min-height: 52px; padding: 0 22px; border-radius: 999px; background: linear-gradient(135deg, #F6C549, #E8A020); color: #3D2400; font-size: 16px; font-weight: 900; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 5px 14px rgba(232,160,32,0.26); transition: transform 0.14s ease; }',
      '.ls-vd-save-btn:active { transform: scale(0.96); }',
      '.ls-vd-save-btn.saved { background: var(--en-soft, #E6F6F2); color: #1F6F5F; border: 2px solid var(--en, #2A8C7A); box-shadow: none; }',
      '.ls-vd-retry-btn { min-height: 46px; padding: 0 16px; border-radius: 999px; background: var(--surface, #FFFFFF); border: 2px solid var(--border, #EFE5D6); font-size: 14px; font-weight: 800; color: var(--ink-soft, #6E6256); }',
      '.ls-vd-retry-btn:active { transform: scale(0.96); }',

      '.ls-vd-fallback-tip { width: 100%; padding: 14px 16px; border-radius: 16px; background: var(--surface-soft, #F9F2E7); border: 2px dashed var(--border, #EFE5D6); color: var(--ink-soft, #6E6256); font-size: 15px; font-weight: 700; line-height: 1.6; text-align: center; }',

      /* Part C: Voice Diary */
      '.ls-vd-diary { width: 100%; max-width: 760px; margin: 14px auto 0; background: var(--surface, #FFFFFF); border: 2px solid var(--border, #EFE5D6); border-radius: var(--radius, 22px); box-shadow: var(--shadow-sm, 0 4px 12px rgba(72,50,24,0.06)); padding: 14px 18px; color: var(--ink, #2C2620); text-align: left; }',
      '.ls-vd-diary summary { font-size: 17px; font-weight: 900; cursor: pointer; list-style: none; display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 40px; }',
      '.ls-vd-diary summary::-webkit-details-marker { display: none; }',
      '.ls-vd-diary-list { margin-top: 12px; display: flex; flex-direction: column; gap: 10px; }',
      '.ls-vd-diary-empty { padding: 16px 12px; border-radius: 14px; background: var(--surface-soft, #F9F2E7); color: var(--ink-soft, #6E6256); font-size: 14px; font-weight: 700; text-align: center; }',
      '.ls-vd-diary-item { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; padding: 12px 14px; border-radius: 16px; background: var(--bg, #FFF9F0); border: 1.5px solid var(--border, #EFE5D6); }',
      '.ls-vd-diary-info { flex: 1; min-width: 160px; display: flex; flex-direction: column; gap: 4px; }',
      '.ls-vd-diary-name { font-size: 15px; font-weight: 800; color: var(--ink, #2C2620); }',
      '.ls-vd-diary-meta { font-size: 12px; font-weight: 700; color: var(--ink-soft, #6E6256); display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }',
      '.ls-vd-lang-tag { padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 900; }',
      '.ls-vd-lang-tag.yue { background: var(--yue-soft, #FFF0E8); color: var(--yue, #E86A33); }',
      '.ls-vd-lang-tag.zh  { background: var(--zh-soft, #FFF6E0); color: var(--zh, #D98A16); }',
      '.ls-vd-lang-tag.en  { background: var(--en-soft, #E6F6F2); color: var(--en, #2A8C7A); }',
      '.ls-vd-diary-btns { display: flex; align-items: center; gap: 8px; }',
      '.ls-vd-diary-play { min-height: 42px; padding: 0 14px; border-radius: 999px; background: var(--en-soft, #E6F6F2); border: 2px solid rgba(42,140,122,0.3); color: #1E6E5E; font-size: 14px; font-weight: 800; }',
      '.ls-vd-diary-play.playing { background: var(--en, #2A8C7A); color: #FFFFFF; border-color: var(--en, #2A8C7A); }',
      '.ls-vd-diary-del { min-height: 42px; padding: 0 12px; border-radius: 999px; background: var(--surface, #FFFFFF); border: 1.5px solid var(--border, #EFE5D6); color: var(--ink-soft, #6E6256); font-size: 13px; font-weight: 800; }',
      '.ls-vd-diary-del.armed { background: #FFF0E8; border-color: var(--yue, #E86A33); color: var(--yue, #E86A33); }',
      '@media (max-width: 560px) { .ls-vd-card { padding: 16px 14px; } .ls-vd-prompt-text { font-size: 16px; } .ls-vd-rec-btn { font-size: 16px; } }'
    ].join('\n');
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }

  function getLang(ctx) {
    var l = (ctx && typeof ctx.getLang === 'function') ? ctx.getLang() : 'yue';
    return (l === 'yue' || l === 'zh' || l === 'en') ? l : 'yue';
  }

  function getChildId(ctx) {
    if (ctx && typeof ctx.getChildId === 'function') {
      return String(ctx.getChildId() || 'kid-1');
    }
    return 'kid-1';
  }

  function pickText(ctx, obj, fallback) {
    if (obj === null || obj === undefined) return fallback || '';
    if (typeof obj === 'string') return obj;
    if (ctx && typeof ctx.t === 'function') {
      var res = ctx.t(obj, fallback || '');
      if (res) return res;
    }
    var lang = getLang(ctx);
    return obj[lang] || obj.zh || obj.yue || obj.en || fallback || '';
  }

  function doSpeak(ctx, text, lang) {
    if (!text) return;
    if (ctx && typeof ctx.speak === 'function') {
      ctx.speak(String(text), lang);
      return;
    }
    try {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(String(text));
        u.lang = lang === 'en' ? 'en-US' : (lang === 'yue' ? 'zh-HK' : 'zh-CN');
        u.rate = 0.88;
        window.speechSynthesis.speak(u);
      }
    } catch (e) {}
  }

  function formatSeconds(sec) {
    var s = Math.max(0, Math.floor(Number(sec) || 0));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ':' + (r < 10 ? '0' + r : String(r));
  }

  function formatDateTime(isoStr) {
    try {
      var d = new Date(isoStr);
      if (isNaN(d.getTime())) return '';
      var mm = d.getMonth() + 1;
      var dd = d.getDate();
      var hh = d.getHours();
      var mi = d.getMinutes();
      return mm + '/' + dd + ' ' + (hh < 10 ? '0' + hh : hh) + ':' + (mi < 10 ? '0' + mi : mi);
    } catch (e) {
      return '';
    }
  }

  function langLabel(code) {
    if (code === 'yue') return '粵語';
    if (code === 'zh') return '普通话';
    return 'EN';
  }

  function uiText(lang, key) {
    var dict = {
      crowdTitle:     { yue: '💬 親子傾吓故事', zh: '💬 亲子聊聊故事', en: '💬 Story Chat (CROWD)' },
      pagesUnit:      { yue: '頁', zh: '页', en: 'pages' },
      readAloud:      { yue: '🔊 讀畀寶貝聽', zh: '🔊 读给宝贝听', en: '🔊 Read Aloud' },
      nextPrompt:     { yue: '換一題 ➡', zh: '换一题 ➡', en: 'Next Question ➡' },
      tipPrefix:      { yue: '📖 本書共讀小靈感：', zh: '📖 本书共读小灵感：', en: '📖 Story Page Tip: ' },
      nextTip:        { yue: '換一條', zh: '换一条', en: 'Another' },
      studioTitle:    { yue: '🎙️ 小主播複述 / 跟讀錄音', zh: '🎙️ 小主播复述 / 跟读录音', en: '🎙️ Little Storyteller Mic' },
      privacyBadge:   { yue: '🔒 淨係存喺本機', zh: '🔒 仅存本机 · 不上传', en: '🔒 On-Device Only' },
      studioSub:      { yue: '講返剛剛嘅故事或者讀一句你最鍾意嘅說話（最長 30 秒）', zh: '用自己的话讲讲刚才的故事，或跟读一句喜欢的话（最长 30 秒）', en: 'Retell the story or read a favorite line in your own voice (up to 30s).' },
      startRec:       { yue: '🎙️ 撳一下開始講故事', zh: '🎙️ 按一下开始讲故事', en: '🎙️ Tap to Tell the Story' },
      recLabelPre:    { yue: '🔴 正在錄音 ', zh: '🔴 正在录音 ', en: '🔴 Recording ' },
      recLabelPost:   { yue: ' · 撳一下停止', zh: ' · 点一下停止', en: ' · Tap to Stop' },
      maxReached:     { yue: '已經錄滿 30 秒啦，好叻呀！', zh: '已经录满 30 秒啦，真棒！', en: 'Reached 30 seconds — great storytelling!' },
      praiseVoice:    { yue: '嘩！小主播講得好清楚呀！🌟', zh: '哇！小主播讲得真清楚！🌟', en: 'Wow! What a clear little storyteller! 🌟' },
      playMine:       { yue: '▶ 聽聽我嘅聲音！', zh: '▶ 听听我的声音！', en: '▶ Hear My Voice!' },
      stopMine:       { yue: '⏹ 停止播放', zh: '⏹ 停止播放', en: '⏹ Stop' },
      saveDiary:      { yue: '💾 存入本機成長語音日記', zh: '💾 存入本机成长语音日记', en: '💾 Save to Voice Diary' },
      savedDiary:     { yue: '✅ 已存入本機語音日記', zh: '✅ 已存入本机语音日记', en: '✅ Saved to Voice Diary' },
      savedToast:     { yue: '🌟 已經將小主播嘅聲音存入本機日記啦！', zh: '🌟 已将小主播的声音存入本机成长语音日记！', en: '🌟 Saved to your private on-device Voice Diary!' },
      saveFail:       { yue: '本機儲存暫時唔可用，但可以繼續聽返啱啱嘅錄音呀！', zh: '本机存储暂时不可用，但可以继续回听刚才的录音哦！', en: 'Local storage is unavailable right now, but you can still replay above.' },
      recordAgain:    { yue: '🎙️ 再錄一次', zh: '🎙️ 再录一次', en: '🎙️ Record Again' },
      micFallback:    { yue: '呢部裝置暫時未開啟咪高峰權限，可以直接同爸爸媽媽口頭傾吓上面嘅小問題呀！', zh: '当前设备暂未开启麦克风权限，可以直接和爸爸妈妈口头聊聊上面的小问题哦！', en: 'Microphone is not enabled on this device right now — you can chat about the story questions above with Mom or Dad!' },
      diaryTitle:     { yue: '🎙️ 本機成長語音日記', zh: '🎙️ 本机成长语音日记', en: '🎙️ My On-Device Voice Diary' },
      diaryCountUnit: { yue: '條錄音', zh: '条录音', en: 'clips' },
      diaryEmpty:     { yue: '暫時未有錄音記錄。讀完一本繪本後，試吓做小主播錄低你嘅聲音啦！', zh: '还没有录音记录哦。读完绘本后，试试当小主播录下自己的声音吧！', en: 'No recordings yet. Finish a story and record your own voice!' },
      diaryPlay:      { yue: '▶ 播放', zh: '▶ 播放', en: '▶ Play' },
      diaryStop:      { yue: '⏹ 停止', zh: '⏹ 停止', en: '⏹ Stop' },
      diaryDel:       { yue: '🗑 刪除', zh: '🗑 删除', en: '🗑 Delete' },
      diaryDelConf:   { yue: '確認刪除？', zh: '确认删除？', en: 'Confirm?' },
      diaryDeleted:   { yue: '已刪除該條語音記錄', zh: '已删除该条语音记录', en: 'Recording deleted.' },
      defaultStory:   { yue: '呢個故事', zh: '这个故事', en: 'this story' }
    };
    var row = dict[key];
    return row ? (row[lang] || row.zh) : '';
  }

  // ==================== IndexedDB (ls_voice_diary_v1) ====================
  function openDiaryDB(callback) {
    var idb = window.indexedDB;
    if (!idb) {
      callback(new Error('IndexedDB unavailable'), null);
      return;
    }
    try {
      var req = idb.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = function (ev) {
        var db = ev.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          var store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('child_id', 'child_id', { unique: false });
          store.createIndex('created_at', 'created_at', { unique: false });
        }
      };
      req.onsuccess = function (ev) {
        callback(null, ev.target.result);
      };
      req.onerror = function () {
        callback(req.error || new Error('IndexedDB open failed'), null);
      };
    } catch (e) {
      callback(e, null);
    }
  }

  function idbSaveRecord(record, callback) {
    openDiaryDB(function (err, db) {
      if (err || !db) {
        callback(err || new Error('No DB'));
        return;
      }
      try {
        var tx = db.transaction([STORE_NAME], 'readwrite');
        var store = tx.objectStore(STORE_NAME);
        store.put(record);
        tx.oncomplete = function () {
          try { db.close(); } catch (e) {}
          callback(null, record);
        };
        tx.onerror = function () {
          try { db.close(); } catch (e) {}
          callback(tx.error || new Error('Save failed'));
        };
      } catch (e) {
        try { db.close(); } catch (err2) {}
        callback(e);
      }
    });
  }

  function idbListByChild(childId, callback) {
    openDiaryDB(function (err, db) {
      if (err || !db) {
        callback(err || new Error('No DB'), []);
        return;
      }
      try {
        var tx = db.transaction([STORE_NAME], 'readonly');
        var store = tx.objectStore(STORE_NAME);
        var items = [];
        var req;
        if (store.indexNames && store.indexNames.contains('child_id')) {
          req = store.index('child_id').openCursor(IDBKeyRange.only(String(childId || 'kid-1')));
        } else {
          req = store.openCursor();
        }
        req.onsuccess = function (ev) {
          var cursor = ev.target.result;
          if (cursor) {
            var val = cursor.value;
            if (val && (!childId || val.child_id === String(childId))) {
              items.push(val);
            }
            cursor.continue();
          } else {
            items.sort(function (a, b) {
              var ta = a && a.created_at ? String(a.created_at) : '';
              var tb = b && b.created_at ? String(b.created_at) : '';
              if (ta < tb) return 1;
              if (ta > tb) return -1;
              return 0;
            });
            try { db.close(); } catch (e) {}
            callback(null, items);
          }
        };
        req.onerror = function () {
          try { db.close(); } catch (e) {}
          callback(req.error || new Error('Read failed'), []);
        };
      } catch (e) {
        try { db.close(); } catch (err2) {}
        callback(e, []);
      }
    });
  }

  function idbDeleteRecord(id, callback) {
    openDiaryDB(function (err, db) {
      if (err || !db) {
        callback(err || new Error('No DB'));
        return;
      }
      try {
        var tx = db.transaction([STORE_NAME], 'readwrite');
        var store = tx.objectStore(STORE_NAME);
        store.delete(id);
        tx.oncomplete = function () {
          try { db.close(); } catch (e) {}
          callback(null);
        };
        tx.onerror = function () {
          try { db.close(); } catch (e) {}
          callback(tx.error || new Error('Delete failed'));
        };
      } catch (e) {
        try { db.close(); } catch (err2) {}
        callback(e);
      }
    });
  }

  function emitDiaryChanged() {
    try {
      if (typeof window.CustomEvent === 'function') {
        window.dispatchEvent(new CustomEvent(DIARY_CHANGE_EVENT));
      } else if (document.createEvent) {
        var ev = document.createEvent('Event');
        ev.initEvent(DIARY_CHANGE_EVENT, true, true);
        window.dispatchEvent(ev);
      }
    } catch (e) {}
  }

  // ==================== CROWD Prompt Builder ====================
  function extractPageTips(storyObj, ctx) {
    var tips = [];
    if (!storyObj || !Array.isArray(storyObj.pages)) return tips;
    var seen = {};
    for (var i = 0; i < storyObj.pages.length; i++) {
      var pg = storyObj.pages[i];
      if (pg && pg.parent_tip) {
        var txt = pickText(ctx, pg.parent_tip, '');
        if (txt && !seen[txt]) {
          seen[txt] = true;
          tips.push(txt);
        }
      }
    }
    return tips;
  }

  function buildCrowdPrompts(storyObj, ctx, lang) {
    var fallbackTitle = uiText(lang, 'defaultStory');
    var title = storyObj ? pickText(ctx, storyObj.title, fallbackTitle) : fallbackTitle;
    if (!title) title = fallbackTitle;
    var pageCount = (storyObj && Array.isArray(storyObj.pages)) ? storyObj.pages.length : 0;

    var recallText = {
      yue: '啱啱故事入面，邊個最令你開心？發生咗咩事呀？',
      zh: '刚刚故事里，谁最让你开心？发生了什么呀？',
      en: 'In "' + title + '", who made you happiest? What happened in the story?'
    };
    var openText = {
      yue: '如果故事仲有下一頁，你估跟住落嚟會發生咩事呢？',
      zh: '如果故事还有下一页，你猜接下来会发生什么？',
      en: pageCount > 0
        ? ('If there were one more page after these ' + pageCount + ' pages, what do you think would happen next?')
        : 'If this story had one more page, what do you think would happen next?'
    };
    var distanceText = {
      yue: '喺我哋嘅生活入面，你有冇遇過同《' + title + '》一樣嘅事呢？',
      zh: '在我们的生活里，你有没有遇到过和《' + title + '》一样的事呢？',
      en: 'In our own life, have you ever seen or done something like "' + title + '"?'
    };

    return [
      {
        id: 'recall',
        cls: 'crowd-r',
        pillLabel: lang === 'en' ? '1. Recall' : (lang === 'yue' ? '1. 回憶' : '1. 回忆'),
        tagLabel: lang === 'en' ? 'R · Recall' : (lang === 'yue' ? 'R · 回憶小故事' : 'R · 回忆小故事'),
        text: recallText[lang] || recallText.zh
      },
      {
        id: 'open',
        cls: 'crowd-o',
        pillLabel: lang === 'en' ? '2. Imagine' : (lang === 'yue' ? '2. 想像' : '2. 想象'),
        tagLabel: lang === 'en' ? 'O · Open-ended' : (lang === 'yue' ? 'O · 想像下一頁' : 'O · 想象下一页'),
        text: openText[lang] || openText.zh
      },
      {
        id: 'distancing',
        cls: 'crowd-d',
        pillLabel: lang === 'en' ? '3. Real Life' : (lang === 'yue' ? '3. 聯繫生活' : '3. 联系生活'),
        tagLabel: lang === 'en' ? 'D · Distancing' : (lang === 'yue' ? 'D · 聯繫生活' : 'D · 联系生活'),
        text: distanceText[lang] || distanceText.zh
      }
    ];
  }

  function pickRecorderMimeType() {
    if (typeof window.MediaRecorder !== 'function' || typeof window.MediaRecorder.isTypeSupported !== 'function') {
      return '';
    }
    var candidates = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/ogg;codecs=opus'
    ];
    for (var i = 0; i < candidates.length; i++) {
      try {
        if (window.MediaRecorder.isTypeSupported(candidates[i])) {
          return candidates[i];
        }
      } catch (e) {}
    }
    return '';
  }

  // ==================== Part A + Part B: renderDialogicCard ====================
  window.LSModules.renderDialogicCard = function (containerEl, storyObj, ctx) {
    if (!containerEl) return;
    injectStyles();

    var lang = getLang(ctx);
    var story = storyObj || {};
    var storyId = story.id ? String(story.id) : 'free-talk';
    var storyTitle = pickText(ctx, story.title, uiText(lang, 'defaultStory'));
    var pageCount = Array.isArray(story.pages) ? story.pages.length : 0;
    var prompts = buildCrowdPrompts(story, ctx, lang);
    var pageTips = extractPageTips(story, ctx);

    containerEl.innerHTML = '';
    var card = document.createElement('div');
    card.className = 'ls-vd-card';
    containerEl.appendChild(card);

    // ----- Part A: Dialogic Reading CROWD Prompt Strip -----
    var crowdHead = document.createElement('div');
    crowdHead.className = 'ls-vd-section-head';

    var crowdTitle = document.createElement('h3');
    crowdTitle.className = 'ls-vd-title';
    crowdTitle.textContent = uiText(lang, 'crowdTitle');
    crowdHead.appendChild(crowdTitle);

    var storyBadge = document.createElement('span');
    storyBadge.className = 'ls-vd-badge';
    storyBadge.textContent = pageCount > 0
      ? (storyTitle + ' · ' + pageCount + ' ' + uiText(lang, 'pagesUnit'))
      : storyTitle;
    crowdHead.appendChild(storyBadge);
    card.appendChild(crowdHead);

    var activePromptIdx = 0;
    var activeTipIdx = 0;

    var pillsWrap = document.createElement('div');
    pillsWrap.className = 'ls-vd-crowd-pills';
    card.appendChild(pillsWrap);

    var promptBox = document.createElement('div');
    promptBox.className = 'ls-vd-prompt-box';
    card.appendChild(promptBox);

    function renderCrowdArea() {
      pillsWrap.innerHTML = '';
      for (var i = 0; i < prompts.length; i++) {
        (function (idx) {
          var p = prompts[idx];
          var pill = document.createElement('button');
          pill.type = 'button';
          pill.className = 'ls-vd-pill ' + p.cls + (idx === activePromptIdx ? ' active' : '');
          pill.textContent = p.pillLabel;
          pill.addEventListener('click', function () {
            activePromptIdx = idx;
            renderCrowdArea();
          });
          pillsWrap.appendChild(pill);
        })(i);
      }

      var cur = prompts[activePromptIdx] || prompts[0];
      promptBox.innerHTML = '';

      var top = document.createElement('div');
      top.className = 'ls-vd-prompt-top';
      var textWrap = document.createElement('div');

      var tag = document.createElement('span');
      tag.className = 'ls-vd-prompt-tag ' + cur.cls;
      tag.textContent = cur.tagLabel;
      textWrap.appendChild(tag);

      var qText = document.createElement('p');
      qText.className = 'ls-vd-prompt-text';
      qText.textContent = cur.text;
      textWrap.appendChild(qText);

      top.appendChild(textWrap);
      promptBox.appendChild(top);

      var actions = document.createElement('div');
      actions.className = 'ls-vd-prompt-actions';

      var speakBtn = document.createElement('button');
      speakBtn.type = 'button';
      speakBtn.className = 'ls-vd-speak-btn lang-' + lang;
      speakBtn.textContent = uiText(lang, 'readAloud');
      speakBtn.addEventListener('click', function () {
        promptBox.classList.add('speaking');
        doSpeak(ctx, cur.text, lang);
        window.setTimeout(function () {
          promptBox.classList.remove('speaking');
        }, 700);
      });
      actions.appendChild(speakBtn);

      var nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'ls-vd-next-q-btn';
      nextBtn.textContent = uiText(lang, 'nextPrompt');
      nextBtn.addEventListener('click', function () {
        activePromptIdx = (activePromptIdx + 1) % prompts.length;
        renderCrowdArea();
      });
      actions.appendChild(nextBtn);

      promptBox.appendChild(actions);
    }

    renderCrowdArea();

    // Optional story-specific tip extracted from storyObj.pages parent_tip
    if (pageTips.length) {
      var tipRow = document.createElement('div');
      tipRow.className = 'ls-vd-story-tip';

      var tipTextEl = document.createElement('div');
      tipTextEl.className = 'ls-vd-story-tip-text';
      tipRow.appendChild(tipTextEl);

      var tipBtnGroup = document.createElement('div');
      tipBtnGroup.style.display = 'flex';
      tipBtnGroup.style.gap = '6px';

      var tipSpeakBtn = document.createElement('button');
      tipSpeakBtn.type = 'button';
      tipSpeakBtn.className = 'ls-vd-mini-btn';
      tipSpeakBtn.textContent = '🔊';
      tipSpeakBtn.setAttribute('aria-label', uiText(lang, 'readAloud'));
      tipSpeakBtn.addEventListener('click', function () {
        doSpeak(ctx, pageTips[activeTipIdx], lang);
      });
      tipBtnGroup.appendChild(tipSpeakBtn);

      if (pageTips.length > 1) {
        var tipNextBtn = document.createElement('button');
        tipNextBtn.type = 'button';
        tipNextBtn.className = 'ls-vd-mini-btn';
        tipNextBtn.textContent = uiText(lang, 'nextTip');
        tipNextBtn.addEventListener('click', function () {
          activeTipIdx = (activeTipIdx + 1) % pageTips.length;
          tipTextEl.textContent = uiText(lang, 'tipPrefix') + pageTips[activeTipIdx];
        });
        tipBtnGroup.appendChild(tipNextBtn);
      }

      tipTextEl.textContent = uiText(lang, 'tipPrefix') + pageTips[activeTipIdx];
      tipRow.appendChild(tipBtnGroup);
      card.appendChild(tipRow);
    }

    // Divider
    var divider = document.createElement('hr');
    divider.className = 'ls-vd-divider';
    card.appendChild(divider);

    // ----- Part B: Local On-Device Voice Echo Studio -----
    var studioHead = document.createElement('div');
    studioHead.className = 'ls-vd-section-head';

    var studioTitle = document.createElement('h3');
    studioTitle.className = 'ls-vd-title';
    studioTitle.textContent = uiText(lang, 'studioTitle');
    studioHead.appendChild(studioTitle);

    var privacyBadge = document.createElement('span');
    privacyBadge.className = 'ls-vd-badge privacy';
    privacyBadge.textContent = uiText(lang, 'privacyBadge');
    studioHead.appendChild(privacyBadge);
    card.appendChild(studioHead);

    var studioBody = document.createElement('div');
    studioBody.className = 'ls-vd-studio';
    card.appendChild(studioBody);

    var recState = {
      status: 'idle', // idle | recording | ready | unavailable
      seconds: 0,
      durationSec: 0,
      startMs: 0,
      timerId: null,
      mediaStream: null,
      recorder: null,
      chunks: [],
      blob: null,
      blobUrl: null,
      audioEl: null,
      isPlaying: false,
      saved: false
    };

    var hasMicApi = !!(
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function' &&
      typeof window.MediaRecorder === 'function'
    );
    if (!hasMicApi) {
      recState.status = 'unavailable';
    }

    function stopTracks() {
      if (recState.mediaStream) {
        try {
          var tracks = recState.mediaStream.getTracks();
          for (var i = 0; i < tracks.length; i++) {
            tracks[i].stop();
          }
        } catch (e) {}
        recState.mediaStream = null;
      }
    }

    function clearRecTimer() {
      if (recState.timerId) {
        window.clearInterval(recState.timerId);
        recState.timerId = null;
      }
    }

    function stopPreviewAudio() {
      if (recState.audioEl) {
        try {
          recState.audioEl.pause();
          recState.audioEl.currentTime = 0;
        } catch (e) {}
      }
      recState.isPlaying = false;
    }

    function revokePreviewUrl() {
      if (recState.blobUrl) {
        try { URL.revokeObjectURL(recState.blobUrl); } catch (e) {}
        recState.blobUrl = null;
      }
    }

    function stopRecording() {
      clearRecTimer();
      if (recState.recorder && recState.recorder.state === 'recording') {
        try {
          recState.recorder.stop();
        } catch (e) {
          stopTracks();
          recState.status = 'idle';
          renderStudio();
        }
      } else {
        stopTracks();
        recState.status = 'idle';
        renderStudio();
      }
    }

    function startRecording() {
      if (!hasMicApi) {
        recState.status = 'unavailable';
        renderStudio();
        return;
      }
      stopPreviewAudio();
      revokePreviewUrl();
      recState.blob = null;
      recState.saved = false;
      recState.chunks = [];
      recState.seconds = 0;

      var promise;
      try {
        promise = navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (e) {
        recState.status = 'unavailable';
        renderStudio();
        return;
      }

      if (!promise || typeof promise.then !== 'function') {
        recState.status = 'unavailable';
        renderStudio();
        return;
      }

      promise.then(function (stream) {
        if (!document.body.contains(card)) {
          try {
            var ts = stream.getTracks();
            for (var k = 0; k < ts.length; k++) ts[k].stop();
          } catch (e) {}
          return;
        }
        recState.mediaStream = stream;
        var mimeType = pickRecorderMimeType();
        var recorder;
        try {
          recorder = mimeType ? new window.MediaRecorder(stream, { mimeType: mimeType }) : new window.MediaRecorder(stream);
        } catch (e) {
          try {
            recorder = new window.MediaRecorder(stream);
          } catch (e2) {
            stopTracks();
            recState.status = 'unavailable';
            renderStudio();
            return;
          }
        }

        recState.recorder = recorder;
        recState.chunks = [];
        recState.startMs = Date.now();
        recState.seconds = 0;
        recState.status = 'recording';

        recorder.ondataavailable = function (ev) {
          if (ev && ev.data && ev.data.size > 0) {
            recState.chunks.push(ev.data);
          }
        };

        recorder.onerror = function () {
          clearRecTimer();
          stopTracks();
          recState.status = 'unavailable';
          renderStudio();
        };

        recorder.onstop = function () {
          clearRecTimer();
          stopTracks();
          var finalType = (recorder && recorder.mimeType) || mimeType || 'audio/webm';
          var blob = null;
          try {
            blob = new Blob(recState.chunks, { type: finalType });
          } catch (e) {
            blob = null;
          }
          recState.recorder = null;
          recState.chunks = [];

          if (blob && blob.size > 0) {
            recState.blob = blob;
            recState.blobUrl = URL.createObjectURL(blob);
            recState.durationSec = Math.max(1, Math.min(MAX_RECORD_SEC, Math.round((Date.now() - recState.startMs) / 1000)));
            recState.status = 'ready';
          } else {
            recState.status = 'idle';
          }
          renderStudio();
        };

        try {
          recorder.start(250);
        } catch (e) {
          try {
            recorder.start();
          } catch (e2) {
            stopTracks();
            recState.status = 'unavailable';
            renderStudio();
            return;
          }
        }

        renderStudio();

        clearRecTimer();
        recState.timerId = window.setInterval(function () {
          if (!document.body.contains(card)) {
            stopRecording();
            return;
          }
          recState.seconds = Math.min(MAX_RECORD_SEC, Math.floor((Date.now() - recState.startMs) / 1000));
          var labelStr = uiText(lang, 'recLabelPre') + formatSeconds(recState.seconds) + uiText(lang, 'recLabelPost');
          var timerSpan = studioBody.querySelector('.ls-vd-timer-text');
          if (timerSpan) {
            timerSpan.textContent = labelStr;
          }
          var stopBtnEl = studioBody.querySelector('.ls-vd-rec-btn.recording');
          if (stopBtnEl) {
            stopBtnEl.textContent = labelStr;
          }
          if (recState.seconds >= MAX_RECORD_SEC) {
            if (ctx && typeof ctx.toast === 'function') {
              ctx.toast(uiText(lang, 'maxReached'));
            }
            stopRecording();
          }
        }, 500);
      }).catch(function () {
        stopTracks();
        recState.status = 'unavailable';
        renderStudio();
      });
    }

    function renderStudio() {
      studioBody.innerHTML = '';

      if (recState.status === 'unavailable') {
        var fb = document.createElement('div');
        fb.className = 'ls-vd-fallback-tip';
        fb.textContent = uiText(lang, 'micFallback');
        studioBody.appendChild(fb);
        return;
      }

      var sub = document.createElement('p');
      sub.className = 'ls-vd-studio-sub';
      sub.textContent = uiText(lang, 'studioSub');
      studioBody.appendChild(sub);

      if (recState.status === 'idle') {
        var startBtn = document.createElement('button');
        startBtn.type = 'button';
        startBtn.className = 'ls-vd-rec-btn';
        startBtn.textContent = uiText(lang, 'startRec');
        startBtn.addEventListener('click', startRecording);
        studioBody.appendChild(startBtn);
        return;
      }

      if (recState.status === 'recording') {
        var waveBadge = document.createElement('div');
        waveBadge.className = 'ls-vd-wave-badge';

        var bars = document.createElement('span');
        bars.className = 'ls-vd-wave-bars';
        for (var b = 0; b < 5; b++) {
          var bar = document.createElement('span');
          bar.className = 'ls-vd-wave-bar';
          bars.appendChild(bar);
        }
        waveBadge.appendChild(bars);

        var timerTxt = document.createElement('span');
        timerTxt.className = 'ls-vd-timer-text';
        timerTxt.textContent = uiText(lang, 'recLabelPre') + formatSeconds(recState.seconds) + uiText(lang, 'recLabelPost');
        waveBadge.appendChild(timerTxt);
        studioBody.appendChild(waveBadge);

        var stopBtn = document.createElement('button');
        stopBtn.type = 'button';
        stopBtn.className = 'ls-vd-rec-btn recording';
        stopBtn.textContent = uiText(lang, 'recLabelPre') + formatSeconds(recState.seconds) + uiText(lang, 'recLabelPost');
        stopBtn.addEventListener('click', stopRecording);
        studioBody.appendChild(stopBtn);
        return;
      }

      if (recState.status === 'ready') {
        var review = document.createElement('div');
        review.className = 'ls-vd-review';

        var praise = document.createElement('p');
        praise.className = 'ls-vd-praise';
        praise.textContent = uiText(lang, 'praiseVoice');
        review.appendChild(praise);

        var meta = document.createElement('div');
        meta.className = 'ls-vd-review-meta';
        meta.textContent = storyTitle + ' · ' + formatSeconds(recState.durationSec);
        review.appendChild(meta);

        var actions = document.createElement('div');
        actions.className = 'ls-vd-review-actions';

        var playBtn = document.createElement('button');
        playBtn.type = 'button';
        playBtn.className = 'ls-vd-play-btn';
        playBtn.textContent = recState.isPlaying ? uiText(lang, 'stopMine') : uiText(lang, 'playMine');
        playBtn.addEventListener('click', function () {
          if (recState.isPlaying) {
            stopPreviewAudio();
            renderStudio();
            return;
          }
          if (!recState.blobUrl) return;
          stopPreviewAudio();
          var aud = new Audio(recState.blobUrl);
          recState.audioEl = aud;
          recState.isPlaying = true;
          renderStudio();
          aud.onended = function () {
            recState.isPlaying = false;
            renderStudio();
          };
          aud.onerror = function () {
            recState.isPlaying = false;
            renderStudio();
          };
          var p = aud.play();
          if (p && typeof p.catch === 'function') {
            p.catch(function () {
              recState.isPlaying = false;
              renderStudio();
            });
          }
        });
        actions.appendChild(playBtn);

        var saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.className = 'ls-vd-save-btn' + (recState.saved ? ' saved' : '');
        saveBtn.disabled = !!recState.saved;
        saveBtn.textContent = recState.saved ? uiText(lang, 'savedDiary') : uiText(lang, 'saveDiary');
        saveBtn.addEventListener('click', function () {
          if (recState.saved || !recState.blob) return;
          var record = {
            id: 'vd-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8),
            child_id: getChildId(ctx),
            story_id: storyId,
            story_title: storyTitle,
            lang: lang,
            duration_sec: recState.durationSec || 1,
            created_at: new Date().toISOString(),
            blob: recState.blob
          };
          idbSaveRecord(record, function (err) {
            if (err) {
              if (ctx && typeof ctx.toast === 'function') {
                ctx.toast(uiText(lang, 'saveFail'));
              }
              return;
            }
            recState.saved = true;
            if (ctx && typeof ctx.track === 'function') {
              ctx.track(storyId, 'activity_complete', recState.durationSec || 1, 'book');
            }
            if (ctx && typeof ctx.toast === 'function') {
              ctx.toast(uiText(lang, 'savedToast'));
            }
            emitDiaryChanged();
            renderStudio();
          });
        });
        actions.appendChild(saveBtn);

        var retryBtn = document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.className = 'ls-vd-retry-btn';
        retryBtn.textContent = uiText(lang, 'recordAgain');
        retryBtn.addEventListener('click', function () {
          stopPreviewAudio();
          revokePreviewUrl();
          recState.blob = null;
          recState.saved = false;
          recState.status = 'idle';
          renderStudio();
        });
        actions.appendChild(retryBtn);

        review.appendChild(actions);
        studioBody.appendChild(review);
      }
    }

    renderStudio();
  };

  // ==================== Part C: renderVoiceDiary ====================
  window.LSModules.renderVoiceDiary = function (containerEl, ctx) {
    if (!containerEl) return;
    injectStyles();

    var lang = getLang(ctx);
    var childId = getChildId(ctx);

    containerEl.innerHTML = '';
    var details = document.createElement('details');
    details.className = 'ls-vd-diary';
    containerEl.appendChild(details);

    var summary = document.createElement('summary');
    var sumTitle = document.createElement('span');
    sumTitle.textContent = uiText(lang, 'diaryTitle');
    var sumCount = document.createElement('span');
    sumCount.className = 'ls-vd-badge';
    sumCount.textContent = '0 ' + uiText(lang, 'diaryCountUnit');
    summary.appendChild(sumTitle);
    summary.appendChild(sumCount);
    details.appendChild(summary);

    var listWrap = document.createElement('div');
    listWrap.className = 'ls-vd-diary-list';
    details.appendChild(listWrap);

    var diaryState = {
      items: [],
      playingId: null,
      audioEl: null,
      playingUrl: null,
      deleteArmedId: null
    };

    function stopDiaryAudio() {
      if (diaryState.audioEl) {
        try {
          diaryState.audioEl.pause();
          diaryState.audioEl.currentTime = 0;
        } catch (e) {}
        diaryState.audioEl = null;
      }
      if (diaryState.playingUrl) {
        try { URL.revokeObjectURL(diaryState.playingUrl); } catch (e) {}
        diaryState.playingUrl = null;
      }
      diaryState.playingId = null;
    }

    function renderItems() {
      var curLang = getLang(ctx);
      sumTitle.textContent = uiText(curLang, 'diaryTitle');
      sumCount.textContent = diaryState.items.length + ' ' + uiText(curLang, 'diaryCountUnit');
      listWrap.innerHTML = '';

      if (!diaryState.items.length) {
        var empty = document.createElement('div');
        empty.className = 'ls-vd-diary-empty';
        empty.textContent = uiText(curLang, 'diaryEmpty');
        listWrap.appendChild(empty);
        return;
      }

      for (var i = 0; i < diaryState.items.length; i++) {
        (function (item) {
          var row = document.createElement('div');
          row.className = 'ls-vd-diary-item';

          var info = document.createElement('div');
          info.className = 'ls-vd-diary-info';

          var nameEl = document.createElement('div');
          nameEl.className = 'ls-vd-diary-name';
          nameEl.textContent = item.story_title || item.story_id || uiText(curLang, 'defaultStory');
          info.appendChild(nameEl);

          var metaEl = document.createElement('div');
          metaEl.className = 'ls-vd-diary-meta';

          var itemLang = (item.lang === 'yue' || item.lang === 'zh' || item.lang === 'en') ? item.lang : 'zh';
          var lTag = document.createElement('span');
          lTag.className = 'ls-vd-lang-tag ' + itemLang;
          lTag.textContent = langLabel(itemLang);
          metaEl.appendChild(lTag);

          var durSpan = document.createElement('span');
          durSpan.textContent = '⏱ ' + formatSeconds(item.duration_sec);
          metaEl.appendChild(durSpan);

          var dateText = formatDateTime(item.created_at);
          if (dateText) {
            var dtSpan = document.createElement('span');
            dtSpan.textContent = dateText;
            metaEl.appendChild(dtSpan);
          }

          info.appendChild(metaEl);
          row.appendChild(info);

          var btns = document.createElement('div');
          btns.className = 'ls-vd-diary-btns';

          var isPlaying = diaryState.playingId === item.id;
          var playBtn = document.createElement('button');
          playBtn.type = 'button';
          playBtn.className = 'ls-vd-diary-play' + (isPlaying ? ' playing' : '');
          playBtn.textContent = isPlaying ? uiText(curLang, 'diaryStop') : uiText(curLang, 'diaryPlay');
          playBtn.addEventListener('click', function () {
            if (diaryState.playingId === item.id) {
              stopDiaryAudio();
              renderItems();
              return;
            }
            stopDiaryAudio();
            if (!item.blob) return;
            try {
              var url = URL.createObjectURL(item.blob);
              var aud = new Audio(url);
              diaryState.playingUrl = url;
              diaryState.audioEl = aud;
              diaryState.playingId = item.id;
              renderItems();
              aud.onended = function () {
                stopDiaryAudio();
                renderItems();
              };
              aud.onerror = function () {
                stopDiaryAudio();
                renderItems();
              };
              var p = aud.play();
              if (p && typeof p.catch === 'function') {
                p.catch(function () {
                  stopDiaryAudio();
                  renderItems();
                });
              }
            } catch (e) {
              stopDiaryAudio();
              renderItems();
            }
          });
          btns.appendChild(playBtn);

          var isArmed = diaryState.deleteArmedId === item.id;
          var delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'ls-vd-diary-del' + (isArmed ? ' armed' : '');
          delBtn.textContent = isArmed ? uiText(curLang, 'diaryDelConf') : uiText(curLang, 'diaryDel');
          delBtn.addEventListener('click', function () {
            if (diaryState.deleteArmedId !== item.id) {
              diaryState.deleteArmedId = item.id;
              renderItems();
              return;
            }
            if (diaryState.playingId === item.id) {
              stopDiaryAudio();
            }
            diaryState.deleteArmedId = null;
            idbDeleteRecord(item.id, function () {
              if (ctx && typeof ctx.toast === 'function') {
                ctx.toast(uiText(curLang, 'diaryDeleted'));
              }
              loadDiary();
            });
          });
          btns.appendChild(delBtn);

          row.appendChild(btns);
          listWrap.appendChild(row);
        })(diaryState.items[i]);
      }
    }

    function loadDiary() {
      childId = getChildId(ctx);
      idbListByChild(childId, function (err, items) {
        diaryState.items = Array.isArray(items) ? items : [];
        if (diaryState.items.length > 0 && !details.hasAttribute('data-user-toggled')) {
          details.open = false;
        }
        renderItems();
      });
    }

    summary.addEventListener('click', function () {
      details.setAttribute('data-user-toggled', '1');
    });

    function onDiaryChanged() {
      if (!document.body.contains(details)) {
        window.removeEventListener(DIARY_CHANGE_EVENT, onDiaryChanged);
        return;
      }
      loadDiary();
    }
    window.addEventListener(DIARY_CHANGE_EVENT, onDiaryChanged);

    loadDiary();
  };
})();
