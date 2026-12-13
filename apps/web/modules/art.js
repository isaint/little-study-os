/* LittleStudy OS — Kid-Friendly Drawing Studio, Family Art Gallery & Drawing+Voice Talking Book Maker */
(function () {
  'use strict';

  window.LSModules = window.LSModules || {};

  var STYLE_ID = 'ls-mod-art-style';

  var PALETTE = [
    { id: 'coral',     hex: '#E86A33', name: { zh: '珊瑚橙', yue: '珊瑚橙', en: 'Coral' } },
    { id: 'sun',       hex: '#F2B134', name: { zh: '太阳黄', yue: '太陽黃', en: 'Sun Yellow' } },
    { id: 'leaf',      hex: '#4AA868', name: { zh: '树叶绿', yue: '樹葉綠', en: 'Leaf Green' } },
    { id: 'sky',       hex: '#3B8FD9', name: { zh: '天空蓝', yue: '天空藍', en: 'Sky Blue' } },
    { id: 'lavender',  hex: '#8C6BC8', name: { zh: '薰衣草紫', yue: '薰衣草紫', en: 'Lavender' } },
    { id: 'chocolate', hex: '#7B4B2A', name: { zh: '巧克力棕', yue: '朱古力啡', en: 'Chocolate' } },
    { id: 'charcoal',  hex: '#2C2620', name: { zh: '炭笔黑', yue: '炭筆黑', en: 'Charcoal' } },
    { id: 'eraser',    hex: '#FFFFFF', name: { zh: '橡皮擦', yue: '擦膠', en: 'Eraser' }, isEraser: true }
  ];

  var BRUSHES = [
    { id: 'sm', size: 6,  dot: 10, label: { zh: '细', yue: '幼', en: 'S' } },
    { id: 'md', size: 14, dot: 18, label: { zh: '中', yue: '中', en: 'M' } },
    { id: 'lg', size: 28, dot: 26, label: { zh: '粗', yue: '粗', en: 'L' } }
  ];

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var css = [
      '.ls-art-wrap { max-width: 920px; margin: 0 auto; padding: 12px 4px 32px; color: var(--ink, #2C2620); }',
      '.ls-art-studio { background: var(--surface, #FFFFFF); border: 2px solid var(--border, #EFE5D6); border-radius: var(--radius, 22px); box-shadow: var(--shadow, 0 10px 28px rgba(72,50,24,0.08)); padding: 18px; display: flex; flex-direction: column; gap: 14px; }',
      '.ls-art-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }',
      '.ls-art-colors { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }',
      '.ls-art-swatch { width: 50px; height: 50px; border-radius: 50%; border: 3px solid var(--border, #EFE5D6); box-shadow: var(--shadow-sm, 0 4px 10px rgba(72,50,24,0.1)); display: inline-flex; align-items: center; justify-content: center; font-size: 22px; transition: transform 0.15s ease, box-shadow 0.15s ease; }',
      '.ls-art-swatch:active { transform: scale(0.92); }',
      '.ls-art-swatch.active { transform: scale(1.1); border-color: var(--ink, #2C2620); box-shadow: 0 0 0 4px #FFF2CC; }',

      '.ls-art-tools-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }',
      '.ls-art-brush { min-width: 50px; min-height: 50px; border-radius: 16px; background: var(--surface-soft, #F9F2E7); border: 2px solid var(--border, #EFE5D6); display: inline-flex; align-items: center; justify-content: center; transition: transform 0.14s ease, border-color 0.14s ease; }',
      '.ls-art-brush.active { background: #FFF4D6; border-color: var(--gold, #F2B134); }',
      '.ls-art-brush-dot { border-radius: 50%; background: var(--ink, #2C2620); display: block; }',
      '.ls-art-act-btn { min-height: 50px; padding: 0 14px; border-radius: 16px; background: var(--surface-soft, #F9F2E7); border: 2px solid var(--border, #EFE5D6); font-size: 15px; font-weight: 800; color: var(--ink, #2C2620); transition: transform 0.14s ease; }',
      '.ls-art-act-btn:disabled { opacity: 0.42; cursor: default; }',
      '.ls-art-act-btn:not(:disabled):active { transform: scale(0.95); }',
      '.ls-art-act-btn.confirm { background: #FFF1D6; border-color: var(--yue, #E86A33); color: var(--yue, #E86A33); }',

      '.ls-art-canvas-frame { width: 100%; border-radius: 18px; border: 3px solid var(--border, #EFE5D6); background: #FFFFFF; overflow: hidden; box-shadow: inset 0 2px 8px rgba(72,50,24,0.05); }',
      '.ls-art-canvas { width: 100%; height: auto; aspect-ratio: 16 / 10; display: block; touch-action: none; cursor: crosshair; background: #FFFFFF; }',

      '.ls-art-save-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }',
      '.ls-art-input { flex: 1; min-width: 160px; min-height: 50px; padding: 10px 14px; border-radius: 16px; border: 2px solid var(--border, #EFE5D6); background: var(--bg, #FFF9F0); font-size: 15px; font-weight: 700; color: var(--ink, #2C2620); font-family: inherit; }',
      '.ls-art-input:focus { outline: none; border-color: var(--yue, #E86A33); background: #FFFFFF; }',
      '.ls-art-save-btn { min-height: 52px; padding: 0 20px; border-radius: 999px; background: linear-gradient(135deg, #E86A33, #D98A16); color: #FFFFFF; font-size: 16px; font-weight: 900; box-shadow: 0 6px 16px rgba(232,106,51,0.26); transition: transform 0.15s ease, opacity 0.15s ease; }',
      '.ls-art-save-btn:disabled { opacity: 0.6; cursor: default; }',
      '.ls-art-save-btn:not(:disabled):active { transform: scale(0.96); }',
      '.ls-art-book-cta { min-height: 52px; padding: 0 20px; border-radius: 999px; background: linear-gradient(135deg, #2A8C7A, #36A68E); color: #FFFFFF; font-size: 16px; font-weight: 900; box-shadow: 0 6px 16px rgba(42,140,122,0.24); transition: transform 0.15s ease; }',
      '.ls-art-book-cta:active { transform: scale(0.96); }',

      /* Polaroid Family Art Gallery */
      '.ls-art-gal-section { margin-top: 24px; }',
      '.ls-art-gal-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; gap: 10px; flex-wrap: wrap; }',
      '.ls-art-gal-title { margin: 0; font-size: 21px; font-weight: 900; color: var(--ink, #2C2620); }',
      '.ls-art-gal-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 18px; }',
      '.ls-art-polaroid { background: #FFFFFF; border: 2px solid var(--border, #EFE5D6); border-radius: 16px; padding: 12px 12px 14px; box-shadow: 0 8px 20px rgba(72,50,24,0.09); display: flex; flex-direction: column; gap: 10px; transition: transform 0.16s ease; }',
      '.ls-art-polaroid:hover { transform: translateY(-2px); }',
      '.ls-art-pol-img-btn { width: 100%; aspect-ratio: 16 / 10; border-radius: 10px; overflow: hidden; border: 1px solid var(--border, #EFE5D6); background: var(--surface-soft, #F9F2E7); padding: 0; display: block; }',
      '.ls-art-pol-img-btn img { width: 100%; height: 100%; object-fit: cover; display: block; }',
      '.ls-art-pol-title { margin: 0; font-size: 16px; font-weight: 800; color: var(--ink, #2C2620); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.ls-art-pol-cap { margin: 0; font-size: 13px; color: var(--ink-soft, #6E6256); line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }',
      '.ls-art-pol-meta { font-size: 12px; color: var(--ink-soft, #6E6256); }',
      '.ls-art-pol-actions { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; }',
      '.ls-art-mini-btn { min-height: 44px; padding: 0 12px; border-radius: 999px; background: var(--surface-soft, #F9F2E7); border: 2px solid var(--border, #EFE5D6); font-size: 14px; font-weight: 800; color: var(--ink, #2C2620); }',
      '.ls-art-mini-btn.speak { background: var(--en-soft, #E6F6F2); border-color: rgba(42,140,122,0.3); color: var(--en, #2A8C7A); }',
      '.ls-art-mini-btn.del-arm { background: #FFF1D6; border-color: var(--yue, #E86A33); color: var(--yue, #E86A33); }',

      '.ls-art-empty { background: var(--surface, #FFFFFF); border: 2px dashed var(--border, #EFE5D6); border-radius: 18px; padding: 30px 16px; text-align: center; color: var(--ink-soft, #6E6256); font-size: 16px; font-weight: 700; }',

      /* Lightbox & Talking Book Maker Modal */
      '.ls-art-modal { position: fixed; inset: 0; z-index: 220; background: rgba(44,38,32,0.72); display: flex; align-items: center; justify-content: center; padding: 14px; }',
      '.ls-art-modal-card { max-width: 780px; width: 100%; max-height: 92vh; overflow-y: auto; background: var(--surface, #FFFFFF); border-radius: 24px; padding: 20px; box-shadow: 0 20px 50px rgba(0,0,0,0.3); display: flex; flex-direction: column; gap: 14px; }',
      '.ls-art-modal-img { width: 100%; border-radius: 14px; border: 2px solid var(--border, #EFE5D6); background: #FFFFFF; display: block; }',
      '.ls-art-modal-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }',

      '.ls-bm-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }',
      '.ls-bm-head h3 { margin: 0; font-size: 21px; font-weight: 900; color: var(--ink, #2C2620); }',
      '.ls-bm-sub { margin: 0; font-size: 14px; color: var(--ink-soft, #6E6256); line-height: 1.5; }',
      '.ls-bm-label { font-size: 14px; font-weight: 900; color: var(--ink, #2C2620); margin: 4px 0 6px; }',
      '.ls-bm-picker { display: flex; gap: 10px; overflow-x: auto; padding: 4px 2px 8px; }',
      '.ls-bm-pick-item { position: relative; flex: 0 0 116px; border-radius: 14px; border: 2.5px solid var(--border, #EFE5D6); background: var(--surface-soft, #F9F2E7); padding: 6px; display: flex; flex-direction: column; gap: 4px; text-align: left; transition: transform 0.14s ease, border-color 0.14s ease; }',
      '.ls-bm-pick-item.selected { border-color: #E86A33; background: #FFF5EC; box-shadow: 0 4px 12px rgba(232,106,51,0.18); }',
      '.ls-bm-pick-item img { width: 100%; aspect-ratio: 16/10; object-fit: cover; border-radius: 8px; background: #FFFFFF; display: block; }',
      '.ls-bm-pick-name { font-size: 12px; font-weight: 800; color: var(--ink, #2C2620); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.ls-bm-pick-num { position: absolute; top: 4px; right: 4px; width: 24px; height: 24px; border-radius: 50%; background: #E86A33; color: #FFFFFF; font-size: 13px; font-weight: 900; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 6px rgba(0,0,0,0.2); }',

      '.ls-bm-pages { display: flex; flex-direction: column; gap: 12px; }',
      '.ls-bm-page-card { display: grid; grid-template-columns: 112px 1fr; gap: 12px; padding: 12px; border-radius: 16px; background: var(--bg, #FFF9F0); border: 2px solid var(--border, #EFE5D6); align-items: start; }',
      '@media (max-width: 560px) { .ls-bm-page-card { grid-template-columns: 1fr; } }',
      '.ls-bm-page-thumb { width: 100%; aspect-ratio: 16/10; object-fit: cover; border-radius: 10px; border: 1.5px solid var(--border, #EFE5D6); background: #FFFFFF; display: block; }',
      '.ls-bm-page-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 6px; }',
      '.ls-bm-page-badge { display: inline-block; padding: 3px 10px; border-radius: 999px; background: #FFF0E0; color: #C2531E; font-size: 12px; font-weight: 900; }',
      '.ls-bm-page-ops { display: flex; gap: 4px; }',
      '.ls-bm-op { min-width: 30px; min-height: 30px; border-radius: 10px; background: #FFFFFF; border: 1.5px solid var(--border, #EFE5D6); font-size: 13px; font-weight: 800; color: var(--ink, #2C2620); }',
      '.ls-bm-voice-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 8px; }',
      '.ls-bm-rec-btn { min-height: 42px; padding: 0 14px; border-radius: 999px; background: #FFF0E8; border: 2px solid #F2A07B; color: #C24819; font-size: 14px; font-weight: 900; }',
      '.ls-bm-rec-btn.recording { background: #D93829; border-color: #D93829; color: #FFFFFF; animation: ls-bm-pulse 1.1s infinite; }',
      '@keyframes ls-bm-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.72; } }',
      '.ls-bm-play-btn { min-height: 40px; padding: 0 12px; border-radius: 999px; background: #E6F6F2; border: 2px solid rgba(42,140,122,0.35); color: #1E7766; font-size: 13px; font-weight: 800; }',
      '.ls-bm-voice-ok { font-size: 12px; font-weight: 800; color: #2E7D32; background: #E8F5E9; padding: 4px 10px; border-radius: 999px; }',
      '.ls-bm-check { display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 700; color: var(--ink, #2C2620); background: var(--surface-soft, #F9F2E7); padding: 10px 14px; border-radius: 14px; }',
      '.ls-bm-done-box { text-align: center; padding: 18px 10px; display: flex; flex-direction: column; align-items: center; gap: 12px; }',
      '.ls-bm-done-emoji { font-size: 56px; line-height: 1; }',
      '.ls-bm-done-title { margin: 0; font-size: 22px; font-weight: 900; color: var(--ink, #2C2620); }',
      '.ls-bm-done-sub { margin: 0; font-size: 15px; color: var(--ink-soft, #6E6256); line-height: 1.5; }',
      '.ls-bm-done-btns { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; margin-top: 6px; }',

      '.ls-art-tip { margin-top: 18px; background: var(--surface-soft, #F9F2E7); border: 2px solid var(--border, #EFE5D6); border-radius: 16px; padding: 12px 16px; }',
      '.ls-art-tip summary { font-size: 15px; font-weight: 800; color: var(--ink-soft, #6E6256); cursor: pointer; list-style: none; }',
      '.ls-art-tip summary::-webkit-details-marker { display: none; }',
      '.ls-art-tip-body { margin: 8px 0 0; font-size: 15px; color: var(--ink, #2C2620); line-height: 1.6; }'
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
    return (ctx && typeof ctx.getChildId === 'function' && ctx.getChildId()) || 'kid-1';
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

  function isSafeImageSrc(url) {
    if (typeof url !== 'string') return false;
    var trimmed = url.trim();
    if (!trimmed) return false;
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) return true;
    if (/^\//.test(trimmed) && trimmed.indexOf('//') !== 0 && trimmed.indexOf('..') === -1) return true;
    return false;
  }

  function formatDate(ts) {
    if (!ts) return '';
    try {
      var ms = typeof ts === 'number' ? (ts < 1e12 ? ts * 1000 : ts) : Date.parse(ts);
      if (isNaN(ms)) return '';
      var d = new Date(ms);
      var m = String(d.getMonth() + 1);
      var day = String(d.getDate());
      return d.getFullYear() + '-' + (m.length < 2 ? '0' + m : m) + '-' + (day.length < 2 ? '0' + day : day);
    } catch (e) {
      return '';
    }
  }

  function pickAudioMime() {
    if (!window.MediaRecorder || typeof window.MediaRecorder.isTypeSupported !== 'function') return '';
    var candidates = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/ogg;codecs=opus',
      'audio/ogg'
    ];
    for (var i = 0; i < candidates.length; i++) {
      if (window.MediaRecorder.isTypeSupported(candidates[i])) return candidates[i];
    }
    return '';
  }

  function uiText(lang, key) {
    var d = {
      undo:        { yue: '↩ 撤銷', zh: '↩ 撤销', en: '↩ Undo' },
      clear:       { yue: '🧹 清空', zh: '🧹 清空', en: '🧹 Clear' },
      clearAsk:    { yue: '再點一下確認清空', zh: '再点一下确认清空', en: 'Tap again to clear' },
      titlePh:     { yue: '幫作品改個名...', zh: '给作品起个名字...', en: 'Name your artwork...' },
      captionPh:   { yue: '寫一句小故事（可選）', zh: '写一句小故事（可选）', en: 'A little story about it (optional)' },
      save:        { yue: '💾 保存到畫廊', zh: '💾 保存到画廊', en: '💾 Save Drawing' },
      makeBookBtn: { yue: '📖 做成有聲繪本', zh: '📖 做成有声绘本', en: '📖 Make Talking Book' },
      saving:      { yue: '保存緊...', zh: '正在保存...', en: 'Saving...' },
      savedOk:     { yue: '🎨 作品已經保存到家庭畫廊啦！', zh: '🎨 作品已经保存到家庭画廊啦！', en: '🎨 Saved to your Family Art Gallery!' },
      saveErr:     { yue: '暫時保存唔到，請檢查網絡後再試～', zh: '暂时无法保存，请检查网络后再试哦～', en: 'Could not save right now. Please try again.' },
      untitled:    { yue: '我嘅小畫作', zh: '我的小画作', en: 'My Drawing' },
      gallery:     { yue: '🖼️ 家庭畫廊', zh: '🖼️ 家庭画廊', en: '🖼️ Family Art Gallery' },
      emptyGal:    { yue: '畫廊仲係空嘅，快啲畫第一幅作品啦！', zh: '画廊还是空的，快来画第一幅作品吧！', en: 'Your gallery is waiting for its first masterpiece!' },
      readStory:   { yue: '🔊 讀故事', zh: '🔊 读故事', en: '🔊 Read Story' },
      useForBook:  { yue: '📖 做成繪本', zh: '📖 做成绘本', en: '📖 Make Book' },
      del:         { yue: '🗑 刪除', zh: '🗑 删除', en: '🗑 Delete' },
      delConfirm:  { yue: '確認刪除？', zh: '确认删除？', en: 'Confirm?' },
      close:       { yue: '✕ 關閉', zh: '✕ 关闭', en: '✕ Close' },
      bmTitle:     { yue: '📖 把畫作變成有聲繪本', zh: '📖 把画作变成有声绘本', en: '📖 Turn Drawings into a Talking Book' },
      bmSub:       {
        yue: '揀 1–6 幅畫作排好頁次，每一頁都可以錄下寶貝嘅原聲講故事，一鍵上架去繪本館！',
        zh: '挑选 1–6 幅画作排好顺序，每一页都可以录下宝贝的原声讲故事，一键上架到绘本馆！',
        en: 'Pick 1–6 drawings, record your own voice telling each page, and publish right to your bookshelf!'
      },
      bmPickLbl:   { yue: '① 揀畫作當書頁（最多 6 頁）', zh: '① 挑画作当书页（最多 6 页）', en: '1. Pick Drawings (up to 6 pages)' },
      bmCanvasLbl: { yue: '🎨 剛才畫嘅呢幅', zh: '🎨 刚才画的这幅', en: '🎨 Current Canvas' },
      bmBookName:  { yue: '② 幫有聲繪本改個書名', zh: '② 给有声绘本起个书名', en: '2. Book Title' },
      bmBookPh:    { yue: '例如：小恐龍搵彩虹', zh: '例如：小恐龙找彩虹', en: 'e.g. Little Dino Finds a Rainbow' },
      bmPagesLbl:  { yue: '③ 每頁故事同寶貝配音（可選錄音）', zh: '③ 每页故事与宝贝配音（可选录音）', en: '3. Page Stories & Voice Narration' },
      bmLinePh:    { yue: '寫一句呢一頁嘅小故事...', zh: '写一句这一页的小故事...', en: 'Write a short sentence for this page...' },
      bmRec:       { yue: '🎙️ 錄呢一頁聲音', zh: '🎙️ 录这一页的声音', en: '🎙️ Record Voice' },
      bmReRec:     { yue: '🔄 重錄', zh: '🔄 重录', en: '🔄 Re-record' },
      bmStop:      { yue: '⏹ 停止錄音', zh: '⏹ 停止录音', en: '⏹ Stop' },
      bmListen:    { yue: '▶ 試聽', zh: '▶ 试听', en: '▶ Play' },
      bmVoiceOk:   { yue: '✅ 已錄寶貝原聲', zh: '✅ 已录宝贝原声', en: '✅ Voice Recorded' },
      bmNoMic:     {
        yue: '目前未連麥克風也沒關係，上架後會用智能朗讀幫寶貝讀故事～',
        zh: '未连接麦克风也没关系，上架后会自动用智能朗读帮宝贝讲故事哦～',
        en: 'No mic available — your book will still publish with gentle auto-narration!'
      },
      bmAllLangs:  {
        yue: '🔊 粵語 / 普通話 / 英語都播放寶貝原聲（推薦）',
        zh: '🔊 粤语 / 普通话 / 英语都播放宝贝原声（推荐）',
        en: '🔊 Play this recorded voice across all 3 languages (Recommended)'
      },
      bmPublish:   { yue: '✨ 生成有聲繪本並上架書架！', zh: '✨ 生成有声绘本并上架书架！', en: '✨ Publish Talking Book to Shelf!' },
      bmPublishing:{ yue: '正在裝訂有聲繪本...', zh: '正在装订有声绘本...', en: 'Binding your talking book...' },
      bmNeedPage:  { yue: '先畫幾筆或揀一幅畫廊作品，就可以做繪本啦！', zh: '先在画布画几笔，或选一幅画廊作品，就能做绘本啦！', en: 'Draw a picture or select a gallery artwork first!' },
      bmDoneTitle: { yue: '🎉 寶貝嘅有聲繪本上架啦！', zh: '🎉 宝贝的有声绘本上架啦！', en: '🎉 Your Talking Picture Book is Live!' },
      bmDoneSub:   { yue: '💧 +1 成長水滴！已經放喺繪本館最前面，快啲打開聽下啦～', zh: '💧 +1 成长水滴！已经放在绘本馆最前面，快打开听听吧～', en: '💧 +1 Water Drop! Your book is right at the front of the bookshelf!' },
      bmReadNow:   { yue: '📖 馬上翻開讀我嘅書！', zh: '📖 马上翻开读我的书！', en: '📖 Read My Book Now!' },
      bmGoShelf:   { yue: '📚 去繪本館書架睇睇', zh: '📚 去绘本馆书架看看', en: '📚 View on Bookshelf' },
      parentTip:   { yue: '💡 親子提示', zh: '💡 亲子提示', en: '💡 Parent Tip' },
      tipBody:     {
        yue: '畫完之後唔使問『你畫咗咩呀？』，試下溫柔問『可以同我講下呢幅畫入面嘅故事嗎？』，再點「📖 做成有聲繪本」錄低寶貝嘅原聲，做成專屬有聲書！',
        zh: '画完后温柔地问『可以给我讲讲这幅画里的故事吗？』，再点击「📖 做成有声绘本」录下宝贝的声音，就能变成她专属的有声绘本啦！',
        en: 'Ask "Tell me the story in your picture!", then tap "Make Talking Book" to record their real voice into a keepsake picture book!'
      }
    };
    var row = d[key];
    return row ? (row[lang] || row.zh) : '';
  }

  window.LSModules.renderArt = function (containerEl, ctx) {
    if (!containerEl) return;
    injectStyles();

    var lang = getLang(ctx);
    containerEl.innerHTML = '';

    var wrap = document.createElement('div');
    wrap.className = 'ls-art-wrap';
    containerEl.appendChild(wrap);

    var studio = document.createElement('div');
    studio.className = 'ls-art-studio';
    wrap.appendChild(studio);

    var state = {
      color: PALETTE[0].hex,
      brushSize: BRUSHES[1].size,
      undoStack: [],
      hasStrokes: false,
      isDrawing: false,
      lastX: 0,
      lastY: 0,
      clearArmed: false,
      clearTimer: null,
      saving: false,
      startMs: Date.now(),
      creations: [],
      deleteArmedId: null
    };

    // ==================== Toolbar ====================
    var toolbar = document.createElement('div');
    toolbar.className = 'ls-art-toolbar';

    var colorsRow = document.createElement('div');
    colorsRow.className = 'ls-art-colors';
    var swatchEls = [];

    for (var i = 0; i < PALETTE.length; i++) {
      (function (col) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ls-art-swatch' + (col.hex === state.color ? ' active' : '');
        btn.style.background = col.hex;
        btn.title = col.name[lang] || col.name.zh;
        btn.setAttribute('aria-label', col.name[lang] || col.name.zh);
        if (col.isEraser) {
          btn.textContent = '🧽';
        }
        btn.addEventListener('click', function () {
          state.color = col.hex;
          for (var k = 0; k < swatchEls.length; k++) swatchEls[k].classList.remove('active');
          btn.classList.add('active');
        });
        swatchEls.push(btn);
        colorsRow.appendChild(btn);
      })(PALETTE[i]);
    }
    toolbar.appendChild(colorsRow);

    var rightTools = document.createElement('div');
    rightTools.className = 'ls-art-tools-right';

    var brushEls = [];
    for (var b = 0; b < BRUSHES.length; b++) {
      (function (br) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ls-art-brush' + (br.size === state.brushSize ? ' active' : '');
        btn.setAttribute('aria-label', br.label[lang] || br.label.zh);
        var dot = document.createElement('span');
        dot.className = 'ls-art-brush-dot';
        dot.style.width = br.dot + 'px';
        dot.style.height = br.dot + 'px';
        btn.appendChild(dot);
        btn.addEventListener('click', function () {
          state.brushSize = br.size;
          for (var k = 0; k < brushEls.length; k++) brushEls[k].classList.remove('active');
          btn.classList.add('active');
        });
        brushEls.push(btn);
        rightTools.appendChild(btn);
      })(BRUSHES[b]);
    }

    var undoBtn = document.createElement('button');
    undoBtn.type = 'button';
    undoBtn.className = 'ls-art-act-btn';
    undoBtn.textContent = uiText(lang, 'undo');
    undoBtn.disabled = true;
    rightTools.appendChild(undoBtn);

    var clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'ls-art-act-btn';
    clearBtn.textContent = uiText(lang, 'clear');
    rightTools.appendChild(clearBtn);

    toolbar.appendChild(rightTools);
    studio.appendChild(toolbar);

    // ==================== Canvas ====================
    var frame = document.createElement('div');
    frame.className = 'ls-art-canvas-frame';

    var canvas = document.createElement('canvas');
    canvas.className = 'ls-art-canvas';
    canvas.width = 800;
    canvas.height = 500;
    frame.appendChild(canvas);
    studio.appendChild(frame);

    var g = canvas.getContext('2d');

    function fillWhite() {
      g.save();
      g.fillStyle = '#FFFFFF';
      g.fillRect(0, 0, canvas.width, canvas.height);
      g.restore();
    }

    function pushSnapshot() {
      try {
        var snap = g.getImageData(0, 0, canvas.width, canvas.height);
        state.undoStack.push(snap);
        if (state.undoStack.length > 15) {
          state.undoStack.shift();
        }
        undoBtn.disabled = state.undoStack.length === 0;
      } catch (e) {}
    }

    fillWhite();

    undoBtn.addEventListener('click', function () {
      if (!state.undoStack.length) return;
      var prev = state.undoStack.pop();
      g.putImageData(prev, 0, 0);
      undoBtn.disabled = state.undoStack.length === 0;
      if (!state.undoStack.length) state.hasStrokes = false;
    });

    clearBtn.addEventListener('click', function () {
      if (!state.clearArmed) {
        state.clearArmed = true;
        clearBtn.classList.add('confirm');
        clearBtn.textContent = uiText(lang, 'clearAsk');
        if (state.clearTimer) window.clearTimeout(state.clearTimer);
        state.clearTimer = window.setTimeout(function () {
          state.clearArmed = false;
          clearBtn.classList.remove('confirm');
          clearBtn.textContent = uiText(lang, 'clear');
        }, 3000);
      } else {
        state.clearArmed = false;
        if (state.clearTimer) window.clearTimeout(state.clearTimer);
        clearBtn.classList.remove('confirm');
        clearBtn.textContent = uiText(lang, 'clear');
        pushSnapshot();
        fillWhite();
        state.hasStrokes = false;
      }
    });

    function getCanvasPos(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      var sx = canvas.width / (rect.width || 1);
      var sy = canvas.height / (rect.height || 1);
      return {
        x: (clientX - rect.left) * sx,
        y: (clientY - rect.top) * sy
      };
    }

    function beginStroke(clientX, clientY) {
      pushSnapshot();
      state.hasStrokes = true;
      var pos = getCanvasPos(clientX, clientY);
      state.isDrawing = true;
      state.lastX = pos.x;
      state.lastY = pos.y;

      g.save();
      g.fillStyle = state.color;
      g.beginPath();
      g.arc(pos.x, pos.y, state.brushSize / 2, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    function moveStroke(clientX, clientY) {
      if (!state.isDrawing) return;
      var pos = getCanvasPos(clientX, clientY);
      g.save();
      g.strokeStyle = state.color;
      g.lineWidth = state.brushSize;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(state.lastX, state.lastY);
      g.lineTo(pos.x, pos.y);
      g.stroke();
      g.restore();
      state.lastX = pos.x;
      state.lastY = pos.y;
    }

    function endStroke() {
      state.isDrawing = false;
    }

    if (window.PointerEvent) {
      canvas.addEventListener('pointerdown', function (e) {
        if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
        e.preventDefault();
        if (canvas.setPointerCapture) {
          try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
        }
        beginStroke(e.clientX, e.clientY);
      });
      canvas.addEventListener('pointermove', function (e) {
        if (!state.isDrawing) return;
        e.preventDefault();
        moveStroke(e.clientX, e.clientY);
      });
      canvas.addEventListener('pointerup', endStroke);
      canvas.addEventListener('pointercancel', endStroke);
    } else {
      canvas.addEventListener('mousedown', function (e) {
        e.preventDefault();
        beginStroke(e.clientX, e.clientY);
      });
      window.addEventListener('mousemove', function (e) {
        if (state.isDrawing) moveStroke(e.clientX, e.clientY);
      });
      window.addEventListener('mouseup', endStroke);

      canvas.addEventListener('touchstart', function (e) {
        if (!e.touches || !e.touches.length) return;
        e.preventDefault();
        beginStroke(e.touches[0].clientX, e.touches[0].clientY);
      }, { passive: false });
      canvas.addEventListener('touchmove', function (e) {
        if (!e.touches || !e.touches.length) return;
        e.preventDefault();
        moveStroke(e.touches[0].clientX, e.touches[0].clientY);
      }, { passive: false });
      canvas.addEventListener('touchend', endStroke);
      canvas.addEventListener('touchcancel', endStroke);
    }

    // ==================== Title / Caption / Save / Make Book ====================
    var saveRow = document.createElement('div');
    saveRow.className = 'ls-art-save-row';

    var titleInput = document.createElement('input');
    titleInput.type = 'text';
    titleInput.className = 'ls-art-input';
    titleInput.maxLength = 48;
    titleInput.placeholder = uiText(lang, 'titlePh');

    var captionInput = document.createElement('input');
    captionInput.type = 'text';
    captionInput.className = 'ls-art-input';
    captionInput.maxLength = 160;
    captionInput.placeholder = uiText(lang, 'captionPh');

    var saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'ls-art-save-btn';
    saveBtn.textContent = uiText(lang, 'save');

    var makeBookTopBtn = document.createElement('button');
    makeBookTopBtn.type = 'button';
    makeBookTopBtn.className = 'ls-art-book-cta';
    makeBookTopBtn.textContent = uiText(lang, 'makeBookBtn');
    makeBookTopBtn.addEventListener('click', function () {
      openBookMaker(null, true);
    });

    saveRow.appendChild(titleInput);
    saveRow.appendChild(captionInput);
    saveRow.appendChild(saveBtn);
    saveRow.appendChild(makeBookTopBtn);
    studio.appendChild(saveRow);

    saveBtn.addEventListener('click', function () {
      if (state.saving) return;
      state.saving = true;
      saveBtn.disabled = true;
      saveBtn.textContent = uiText(lang, 'saving');

      var curLang = getLang(ctx);
      var titleVal = titleInput.value.trim() || uiText(curLang, 'untitled');
      var capVal = captionInput.value.trim();
      var dataUrl = canvas.toDataURL('image/png');

      fetch('/api/creations', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          child_id: getChildId(ctx),
          title: titleVal,
          caption: capVal,
          lang: curLang,
          image_data_url: dataUrl
        })
      }).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      }).then(function () {
        titleInput.value = '';
        captionInput.value = '';
        if (ctx && typeof ctx.toast === 'function') {
          ctx.toast(uiText(curLang, 'savedOk'));
        }
        doSpeak(ctx, uiText(curLang, 'savedOk').replace(/🎨\s*/g, ''), curLang);
        if (ctx && typeof ctx.track === 'function') {
          var elapsed = Math.max(1, Math.round((Date.now() - state.startMs) / 1000));
          ctx.track('art-studio', 'activity_complete', elapsed, 'art');
        }
        state.startMs = Date.now();
        loadGallery();
        if (ctx && typeof ctx.onNaturalStopPoint === 'function') {
          ctx.onNaturalStopPoint();
        }
      }).catch(function () {
        if (ctx && typeof ctx.toast === 'function') {
          ctx.toast(uiText(curLang, 'saveErr'));
        }
      }).then(function () {
        state.saving = false;
        saveBtn.disabled = false;
        saveBtn.textContent = uiText(getLang(ctx), 'save');
      });
    });

    // ==================== Family Art Gallery ====================
    var galSection = document.createElement('section');
    galSection.className = 'ls-art-gal-section';

    var galHead = document.createElement('div');
    galHead.className = 'ls-art-gal-head';
    var galTitle = document.createElement('h3');
    galTitle.className = 'ls-art-gal-title';
    galTitle.textContent = uiText(lang, 'gallery');
    galHead.appendChild(galTitle);

    var galMakeBookBtn = document.createElement('button');
    galMakeBookBtn.type = 'button';
    galMakeBookBtn.className = 'ls-art-book-cta';
    galMakeBookBtn.id = 'btnArtToBook';
    galMakeBookBtn.textContent = uiText(lang, 'makeBookBtn');
    galMakeBookBtn.addEventListener('click', function () {
      openBookMaker(null, false);
    });
    galHead.appendChild(galMakeBookBtn);
    galSection.appendChild(galHead);

    var galBody = document.createElement('div');
    galSection.appendChild(galBody);
    wrap.appendChild(galSection);

    // Parent Tip
    var tipDetails = document.createElement('details');
    tipDetails.className = 'ls-art-tip';
    tipDetails.open = true;
    var tipSummary = document.createElement('summary');
    tipSummary.textContent = uiText(lang, 'parentTip');
    var tipP = document.createElement('p');
    tipP.className = 'ls-art-tip-body';
    tipP.textContent = uiText(lang, 'tipBody');
    tipDetails.appendChild(tipSummary);
    tipDetails.appendChild(tipP);
    wrap.appendChild(tipDetails);

    // ==================== Talking Picture Book Maker Modal ====================
    function openBookMaker(preselectCreationId, preferCanvas) {
      var curLang = getLang(ctx);
      var canvasDataUrl = state.hasStrokes ? canvas.toDataURL('image/png') : '';
      var candidates = [];

      if (canvasDataUrl) {
        candidates.push({
          key: '__canvas__',
          isCanvas: true,
          creation_id: null,
          thumb: canvasDataUrl,
          image_data_url: canvasDataUrl,
          title: titleInput.value.trim() || uiText(curLang, 'untitled'),
          text: captionInput.value.trim() || titleInput.value.trim() || ''
        });
      }
      for (var ci = 0; ci < state.creations.length; ci++) {
        var c = state.creations[ci];
        candidates.push({
          key: String(c.id),
          isCanvas: false,
          creation_id: String(c.id),
          thumb: c.image_url || c.image_data_url || '',
          image_data_url: null,
          title: c.title || uiText(curLang, 'untitled'),
          text: c.caption || c.title || ''
        });
      }

      if (!candidates.length) {
        if (ctx && typeof ctx.toast === 'function') {
          ctx.toast(uiText(curLang, 'bmNeedPage'));
        }
        return;
      }

      var selectedPages = [];
      function makePageEntry(cand) {
        return {
          key: cand.key,
          creation_id: cand.creation_id,
          image_data_url: cand.image_data_url,
          thumb: cand.thumb,
          title: cand.title,
          text: cand.text || cand.title || '',
          audioDataUrl: '',
          audioSec: 0
        };
      }

      if (preselectCreationId) {
        for (var p0 = 0; p0 < candidates.length; p0++) {
          if (candidates[p0].key === String(preselectCreationId)) {
            selectedPages.push(makePageEntry(candidates[p0]));
            break;
          }
        }
      } else if (preferCanvas && canvasDataUrl) {
        selectedPages.push(makePageEntry(candidates[0]));
      } else {
        var autoMax = Math.min(3, candidates.length);
        for (var p1 = 0; p1 < autoMax; p1++) {
          selectedPages.push(makePageEntry(candidates[p1]));
        }
      }

      var activeRec = null; // { key, mr, stream, chunks, timer, startMs }
      var previewAudio = null;
      var publishing = false;
      var bookTitleVal = (selectedPages[0] && selectedPages[0].title) || uiText(curLang, 'untitled');
      var useVoiceAllLangs = true;
      var micWarnText = '';

      function stopActiveRecorder(discard) {
        if (!activeRec) return;
        var rec = activeRec;
        activeRec = null;
        if (rec.timer) window.clearInterval(rec.timer);
        if (discard) rec.discard = true;
        try {
          if (rec.mr && rec.mr.state !== 'inactive') rec.mr.stop();
        } catch (e) {}
        if (rec.stream && rec.stream.getTracks) {
          var tr = rec.stream.getTracks();
          for (var t = 0; t < tr.length; t++) {
            try { tr[t].stop(); } catch (e2) {}
          }
        }
      }

      function stopPreview() {
        if (previewAudio) {
          try { previewAudio.pause(); } catch (e) {}
          previewAudio = null;
        }
      }

      var modal = document.createElement('div');
      modal.className = 'ls-art-modal';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.id = 'lsBookMakerModal';

      var card = document.createElement('div');
      card.className = 'ls-art-modal-card';
      modal.appendChild(card);

      function closeModal() {
        stopActiveRecorder(true);
        stopPreview();
        if (modal.parentNode) modal.parentNode.removeChild(modal);
      }

      modal.addEventListener('click', function (e) {
        if (e.target === modal) closeModal();
      });

      function findSelectedIndex(key) {
        for (var i = 0; i < selectedPages.length; i++) {
          if (selectedPages[i].key === key) return i;
        }
        return -1;
      }

      function startRecordingForPage(pg) {
        stopPreview();
        if (activeRec && activeRec.key === pg.key) {
          stopActiveRecorder(false);
          return;
        }
        if (activeRec) {
          stopActiveRecorder(true);
        }
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
          micWarnText = uiText(curLang, 'bmNoMic');
          renderModal();
          return;
        }
        navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
          var mime = pickAudioMime();
          var opts = mime ? { mimeType: mime } : undefined;
          var mr = new window.MediaRecorder(stream, opts);
          var recObj = {
            key: pg.key,
            mr: mr,
            stream: stream,
            chunks: [],
            startMs: Date.now(),
            sec: 0,
            discard: false,
            timer: null
          };
          activeRec = recObj;

          mr.ondataavailable = function (ev) {
            if (ev.data && ev.data.size > 0) recObj.chunks.push(ev.data);
          };
          mr.onstop = function () {
            if (recObj.timer) window.clearInterval(recObj.timer);
            if (recObj.stream && recObj.stream.getTracks) {
              var tr = recObj.stream.getTracks();
              for (var t = 0; t < tr.length; t++) {
                try { tr[t].stop(); } catch (e2) {}
              }
            }
            var durSec = Math.max(1, Math.round((Date.now() - recObj.startMs) / 1000));
            if (activeRec === recObj) activeRec = null;
            if (recObj.discard || !recObj.chunks.length) {
              renderModal();
              return;
            }
            var blobType = (mr.mimeType && mr.mimeType.indexOf('audio/') === 0) ? mr.mimeType : (mime || 'audio/webm');
            var blob = new Blob(recObj.chunks, { type: blobType });
            var reader = new FileReader();
            reader.onloadend = function () {
              if (typeof reader.result === 'string' && reader.result.indexOf('data:audio/') === 0) {
                pg.audioDataUrl = reader.result;
                pg.audioSec = durSec;
              }
              renderModal();
            };
            reader.readAsDataURL(blob);
          };

          mr.start();
          recObj.timer = window.setInterval(function () {
            recObj.sec = Math.floor((Date.now() - recObj.startMs) / 1000);
            var btnEl = card.querySelector('[data-rec-key="' + pg.key + '"]');
            if (btnEl) {
              btnEl.textContent = '🔴 0:' + (recObj.sec < 10 ? '0' + recObj.sec : recObj.sec) + ' ' + uiText(curLang, 'bmStop');
            }
            if (recObj.sec >= 30) {
              stopActiveRecorder(false);
            }
          }, 500);
          renderModal();
        }).catch(function () {
          micWarnText = uiText(curLang, 'bmNoMic');
          renderModal();
        });
      }

      function renderSuccess(res) {
        card.innerHTML = '';
        var box = document.createElement('div');
        box.className = 'ls-bm-done-box';

        var em = document.createElement('div');
        em.className = 'ls-bm-done-emoji';
        em.textContent = '🎉📖✨';
        box.appendChild(em);

        var h = document.createElement('h3');
        h.className = 'ls-bm-done-title';
        h.textContent = uiText(curLang, 'bmDoneTitle');
        box.appendChild(h);

        var p = document.createElement('p');
        p.className = 'ls-bm-done-sub';
        p.textContent = '《' + bookTitleVal + '》 · ' + uiText(curLang, 'bmDoneSub');
        box.appendChild(p);

        var btns = document.createElement('div');
        btns.className = 'ls-bm-done-btns';

        var readBtn = document.createElement('button');
        readBtn.type = 'button';
        readBtn.className = 'ls-art-save-btn';
        readBtn.textContent = uiText(curLang, 'bmReadNow');
        readBtn.addEventListener('click', function () {
          closeModal();
          if (ctx && typeof ctx.openBook === 'function') {
            ctx.openBook(res.story_id, curLang);
          }
        });
        btns.appendChild(readBtn);

        var shelfBtn = document.createElement('button');
        shelfBtn.type = 'button';
        shelfBtn.className = 'ls-art-book-cta';
        shelfBtn.textContent = uiText(curLang, 'bmGoShelf');
        shelfBtn.addEventListener('click', function () {
          closeModal();
          if (ctx && typeof ctx.navigateToDomain === 'function') {
            ctx.navigateToDomain('book');
          }
        });
        btns.appendChild(shelfBtn);

        var closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'ls-art-mini-btn';
        closeBtn.textContent = uiText(curLang, 'close');
        closeBtn.addEventListener('click', closeModal);
        btns.appendChild(closeBtn);

        box.appendChild(btns);
        card.appendChild(box);
      }

      function renderModal() {
        card.innerHTML = '';

        // Header
        var head = document.createElement('div');
        head.className = 'ls-bm-head';
        var h3 = document.createElement('h3');
        h3.textContent = uiText(curLang, 'bmTitle');
        var xBtn = document.createElement('button');
        xBtn.type = 'button';
        xBtn.className = 'ls-art-mini-btn';
        xBtn.textContent = uiText(curLang, 'close');
        xBtn.addEventListener('click', closeModal);
        head.appendChild(h3);
        head.appendChild(xBtn);
        card.appendChild(head);

        var sub = document.createElement('p');
        sub.className = 'ls-bm-sub';
        sub.textContent = uiText(curLang, 'bmSub');
        card.appendChild(sub);

        // Step 1: Picker
        var pickLbl = document.createElement('div');
        pickLbl.className = 'ls-bm-label';
        pickLbl.textContent = uiText(curLang, 'bmPickLbl');
        card.appendChild(pickLbl);

        var picker = document.createElement('div');
        picker.className = 'ls-bm-picker';
        for (var i = 0; i < candidates.length; i++) {
          (function (cand) {
            var selIdx = findSelectedIndex(cand.key);
            var itemBtn = document.createElement('button');
            itemBtn.type = 'button';
            itemBtn.className = 'ls-bm-pick-item' + (selIdx !== -1 ? ' selected' : '');
            if (isSafeImageSrc(cand.thumb)) {
              var im = document.createElement('img');
              im.src = cand.thumb;
              im.alt = cand.title;
              itemBtn.appendChild(im);
            }
            var nm = document.createElement('div');
            nm.className = 'ls-bm-pick-name';
            nm.textContent = cand.isCanvas ? uiText(curLang, 'bmCanvasLbl') : cand.title;
            itemBtn.appendChild(nm);

            if (selIdx !== -1) {
              var badge = document.createElement('span');
              badge.className = 'ls-bm-pick-num';
              badge.textContent = String(selIdx + 1);
              itemBtn.appendChild(badge);
            }
            itemBtn.addEventListener('click', function () {
              var curIdx = findSelectedIndex(cand.key);
              if (curIdx !== -1) {
                selectedPages.splice(curIdx, 1);
              } else if (selectedPages.length < 6) {
                selectedPages.push(makePageEntry(cand));
              }
              renderModal();
            });
            picker.appendChild(itemBtn);
          })(candidates[i]);
        }
        card.appendChild(picker);

        // Step 2: Book Title
        var nameLbl = document.createElement('div');
        nameLbl.className = 'ls-bm-label';
        nameLbl.textContent = uiText(curLang, 'bmBookName');
        card.appendChild(nameLbl);

        var bookTitleInput = document.createElement('input');
        bookTitleInput.type = 'text';
        bookTitleInput.id = 'lsBmTitleInput';
        bookTitleInput.className = 'ls-art-input';
        bookTitleInput.style.width = '100%';
        bookTitleInput.maxLength = 60;
        bookTitleInput.placeholder = uiText(curLang, 'bmBookPh');
        bookTitleInput.value = bookTitleVal;
        bookTitleInput.addEventListener('input', function () {
          bookTitleVal = bookTitleInput.value;
        });
        card.appendChild(bookTitleInput);

        // Step 3: Per-page story + Voice recording
        var pagesLbl = document.createElement('div');
        pagesLbl.className = 'ls-bm-label';
        pagesLbl.textContent = uiText(curLang, 'bmPagesLbl');
        card.appendChild(pagesLbl);

        if (micWarnText) {
          var mw = document.createElement('div');
          mw.style.fontSize = '13px';
          mw.style.color = '#A65B17';
          mw.style.background = '#FFF4DF';
          mw.style.padding = '8px 12px';
          mw.style.borderRadius = '12px';
          mw.textContent = micWarnText;
          card.appendChild(mw);
        }

        var pagesWrap = document.createElement('div');
        pagesWrap.className = 'ls-bm-pages';

        for (var pi = 0; pi < selectedPages.length; pi++) {
          (function (pg, pageIndex) {
            var pCard = document.createElement('div');
            pCard.className = 'ls-bm-page-card';

            if (isSafeImageSrc(pg.thumb)) {
              var th = document.createElement('img');
              th.className = 'ls-bm-page-thumb';
              th.src = pg.thumb;
              th.alt = pg.title;
              pCard.appendChild(th);
            }

            var right = document.createElement('div');

            var pTop = document.createElement('div');
            pTop.className = 'ls-bm-page-top';
            var pBadge = document.createElement('span');
            pBadge.className = 'ls-bm-page-badge';
            pBadge.textContent = '第 ' + (pageIndex + 1) + ' 页';
            pTop.appendChild(pBadge);

            var ops = document.createElement('div');
            ops.className = 'ls-bm-page-ops';
            if (pageIndex > 0) {
              var upBtn = document.createElement('button');
              upBtn.type = 'button';
              upBtn.className = 'ls-bm-op';
              upBtn.textContent = '↑';
              upBtn.addEventListener('click', function () {
                var tmp = selectedPages[pageIndex - 1];
                selectedPages[pageIndex - 1] = selectedPages[pageIndex];
                selectedPages[pageIndex] = tmp;
                renderModal();
              });
              ops.appendChild(upBtn);
            }
            if (pageIndex < selectedPages.length - 1) {
              var dnBtn = document.createElement('button');
              dnBtn.type = 'button';
              dnBtn.className = 'ls-bm-op';
              dnBtn.textContent = '↓';
              dnBtn.addEventListener('click', function () {
                var tmp = selectedPages[pageIndex + 1];
                selectedPages[pageIndex + 1] = selectedPages[pageIndex];
                selectedPages[pageIndex] = tmp;
                renderModal();
              });
              ops.appendChild(dnBtn);
            }
            var rmBtn = document.createElement('button');
            rmBtn.type = 'button';
            rmBtn.className = 'ls-bm-op';
            rmBtn.textContent = '✕';
            rmBtn.addEventListener('click', function () {
              selectedPages.splice(pageIndex, 1);
              renderModal();
            });
            ops.appendChild(rmBtn);
            pTop.appendChild(ops);
            right.appendChild(pTop);

            var lineInput = document.createElement('input');
            lineInput.type = 'text';
            lineInput.className = 'ls-art-input';
            lineInput.style.width = '100%';
            lineInput.style.minHeight = '42px';
            lineInput.maxLength = 180;
            lineInput.placeholder = uiText(curLang, 'bmLinePh');
            lineInput.value = pg.text;
            lineInput.addEventListener('input', function () {
              pg.text = lineInput.value;
            });
            right.appendChild(lineInput);

            var vRow = document.createElement('div');
            vRow.className = 'ls-bm-voice-row';

            var isThisRec = !!(activeRec && activeRec.key === pg.key);
            var recBtn = document.createElement('button');
            recBtn.type = 'button';
            recBtn.className = 'ls-bm-rec-btn' + (isThisRec ? ' recording' : '');
            recBtn.setAttribute('data-rec-key', pg.key);
            recBtn.textContent = isThisRec
              ? ('🔴 0:00 ' + uiText(curLang, 'bmStop'))
              : (pg.audioDataUrl ? uiText(curLang, 'bmReRec') : uiText(curLang, 'bmRec'));
            recBtn.addEventListener('click', function () {
              startRecordingForPage(pg);
            });
            vRow.appendChild(recBtn);

            if (pg.audioDataUrl && !isThisRec) {
              var playBtn = document.createElement('button');
              playBtn.type = 'button';
              playBtn.className = 'ls-bm-play-btn';
              playBtn.textContent = uiText(curLang, 'bmListen') + (pg.audioSec ? (' (' + pg.audioSec + 's)') : '');
              playBtn.addEventListener('click', function () {
                stopPreview();
                previewAudio = new Audio(pg.audioDataUrl);
                previewAudio.play().catch(function () {});
              });
              vRow.appendChild(playBtn);

              var clrAud = document.createElement('button');
              clrAud.type = 'button';
              clrAud.className = 'ls-bm-op';
              clrAud.title = '清除配音';
              clrAud.textContent = '🗑';
              clrAud.addEventListener('click', function () {
                pg.audioDataUrl = '';
                pg.audioSec = 0;
                renderModal();
              });
              vRow.appendChild(clrAud);

              var okTag = document.createElement('span');
              okTag.className = 'ls-bm-voice-ok';
              okTag.textContent = uiText(curLang, 'bmVoiceOk');
              vRow.appendChild(okTag);
            }

            right.appendChild(vRow);
            pCard.appendChild(right);
            pagesWrap.appendChild(pCard);
          })(selectedPages[pi], pi);
        }
        card.appendChild(pagesWrap);

        // Checkbox: apply voice across all 3 languages
        var chkLabel = document.createElement('label');
        chkLabel.className = 'ls-bm-check';
        var chk = document.createElement('input');
        chk.type = 'checkbox';
        chk.checked = useVoiceAllLangs;
        chk.addEventListener('change', function () {
          useVoiceAllLangs = chk.checked;
        });
        var chkTxt = document.createElement('span');
        chkTxt.textContent = uiText(curLang, 'bmAllLangs');
        chkLabel.appendChild(chk);
        chkLabel.appendChild(chkTxt);
        card.appendChild(chkLabel);

        // Footer Publish button
        var foot = document.createElement('div');
        foot.className = 'ls-art-modal-foot';

        var cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'ls-art-mini-btn';
        cancelBtn.textContent = uiText(curLang, 'close');
        cancelBtn.addEventListener('click', closeModal);
        foot.appendChild(cancelBtn);

        var pubBtn = document.createElement('button');
        pubBtn.type = 'button';
        pubBtn.id = 'lsBmPublishBtn';
        pubBtn.className = 'ls-art-save-btn';
        pubBtn.disabled = publishing || !selectedPages.length;
        pubBtn.textContent = publishing ? uiText(curLang, 'bmPublishing') : uiText(curLang, 'bmPublish');
        pubBtn.addEventListener('click', function () {
          if (publishing || !selectedPages.length) return;
          stopActiveRecorder(false);
          stopPreview();
          publishing = true;
          renderModal();

          var finalTitle = (bookTitleVal || '').trim() || uiText(curLang, 'untitled');
          bookTitleVal = finalTitle;
          var payloadPages = [];
          for (var j = 0; j < selectedPages.length; j++) {
            var sp = selectedPages[j];
            var line = (sp.text || '').trim() || finalTitle;
            var audioMap = {};
            if (sp.audioDataUrl) {
              if (useVoiceAllLangs) {
                audioMap.yue = sp.audioDataUrl;
                audioMap.zh = sp.audioDataUrl;
                audioMap.en = sp.audioDataUrl;
              } else {
                audioMap[curLang] = sp.audioDataUrl;
              }
            }
            var pgBody = {
              text: { yue: line, zh: line, en: line },
              audio_data_urls: audioMap
            };
            if (sp.creation_id) {
              pgBody.creation_id = sp.creation_id;
            } else if (sp.image_data_url) {
              pgBody.image_data_url = sp.image_data_url;
            }
            payloadPages.push(pgBody);
          }

          fetch('/api/family/books/from-art', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: { yue: finalTitle, zh: finalTitle, en: finalTitle },
              level: 1,
              child_id: getChildId(ctx),
              source_kind: 'kid-art',
              pages: payloadPages
            })
          }).then(function (r) {
            return r.json().then(function (d) { return { ok: r.ok, data: d }; });
          }).then(function (res) {
            publishing = false;
            if (!res.ok || !res.data || !res.data.ok) {
              if (ctx && typeof ctx.toast === 'function') {
                ctx.toast((res.data && res.data.detail) || uiText(curLang, 'saveErr'));
              }
              renderModal();
              return;
            }
            var refreshP = (ctx && typeof ctx.refreshCatalog === 'function')
              ? ctx.refreshCatalog()
              : Promise.resolve();
            refreshP.then(function () {
              doSpeak(ctx, uiText(curLang, 'bmDoneTitle').replace(/🎉\s*/g, ''), curLang);
              renderSuccess(res.data);
            });
          }).catch(function () {
            publishing = false;
            if (ctx && typeof ctx.toast === 'function') {
              ctx.toast(uiText(curLang, 'saveErr'));
            }
            renderModal();
          });
        });
        foot.appendChild(pubBtn);
        card.appendChild(foot);
      }

      renderModal();
      document.body.appendChild(modal);
    }

    function speakArtwork(item) {
      var spLang = item.lang || getLang(ctx);
      var text = (item.title || '') + (item.caption ? ('。' + item.caption) : '');
      doSpeak(ctx, text || uiText(spLang, 'untitled'), spLang);
    }

    function deleteArtwork(id, onDone) {
      fetch('/api/creations/' + encodeURIComponent(String(id)), {
        method: 'DELETE',
        credentials: 'same-origin'
      }).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        state.deleteArmedId = null;
        if (typeof onDone === 'function') onDone();
        loadGallery();
      }).catch(function () {
        if (ctx && typeof ctx.toast === 'function') {
          ctx.toast(uiText(getLang(ctx), 'saveErr'));
        }
      });
    }

    function openLightbox(item) {
      var curLang = getLang(ctx);
      var modal = document.createElement('div');
      modal.className = 'ls-art-modal';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');

      var card = document.createElement('div');
      card.className = 'ls-art-modal-card';

      var imgSrc = item.image_url || item.image_data_url || '';
      if (isSafeImageSrc(imgSrc)) {
        var im = document.createElement('img');
        im.className = 'ls-art-modal-img';
        im.src = imgSrc;
        im.alt = item.title || '';
        card.appendChild(im);
      }

      var h3 = document.createElement('h3');
      h3.style.margin = '0';
      h3.style.fontSize = '22px';
      h3.style.fontWeight = '900';
      h3.textContent = item.title || uiText(curLang, 'untitled');
      card.appendChild(h3);

      if (item.caption) {
        var cp = document.createElement('p');
        cp.style.margin = '0';
        cp.style.fontSize = '17px';
        cp.style.lineHeight = '1.6';
        cp.textContent = item.caption;
        card.appendChild(cp);
      }

      var foot = document.createElement('div');
      foot.className = 'ls-art-modal-foot';

      var spkBtn = document.createElement('button');
      spkBtn.type = 'button';
      spkBtn.className = 'ls-art-mini-btn speak';
      spkBtn.textContent = uiText(curLang, 'readStory');
      spkBtn.addEventListener('click', function () { speakArtwork(item); });

      var mkBtn = document.createElement('button');
      mkBtn.type = 'button';
      mkBtn.className = 'ls-art-mini-btn speak';
      mkBtn.textContent = uiText(curLang, 'useForBook');
      mkBtn.addEventListener('click', function () {
        if (modal.parentNode) modal.parentNode.removeChild(modal);
        openBookMaker(item.id, false);
      });

      var delArmed = false;
      var delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'ls-art-mini-btn';
      delBtn.textContent = uiText(curLang, 'del');
      delBtn.addEventListener('click', function () {
        if (!delArmed) {
          delArmed = true;
          delBtn.classList.add('del-arm');
          delBtn.textContent = uiText(curLang, 'delConfirm');
        } else {
          deleteArtwork(item.id, function () {
            if (modal.parentNode) modal.parentNode.removeChild(modal);
          });
        }
      });

      var closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'ls-art-mini-btn';
      closeBtn.textContent = uiText(curLang, 'close');
      closeBtn.addEventListener('click', function () {
        if (modal.parentNode) modal.parentNode.removeChild(modal);
      });

      foot.appendChild(spkBtn);
      foot.appendChild(mkBtn);
      foot.appendChild(delBtn);
      foot.appendChild(closeBtn);
      card.appendChild(foot);
      modal.appendChild(card);

      modal.addEventListener('click', function (e) {
        if (e.target === modal && modal.parentNode) {
          modal.parentNode.removeChild(modal);
        }
      });

      document.body.appendChild(modal);
    }

    function renderGallery() {
      galBody.innerHTML = '';
      var curLang = getLang(ctx);
      if (!state.creations.length) {
        var empty = document.createElement('div');
        empty.className = 'ls-art-empty';
        empty.textContent = uiText(curLang, 'emptyGal');
        galBody.appendChild(empty);
        return;
      }

      var grid = document.createElement('div');
      grid.className = 'ls-art-gal-grid';

      for (var idx = 0; idx < state.creations.length; idx++) {
        (function (item) {
          var pol = document.createElement('div');
          pol.className = 'ls-art-polaroid';

          var imgBtn = document.createElement('button');
          imgBtn.type = 'button';
          imgBtn.className = 'ls-art-pol-img-btn';
          var imgSrc = item.image_url || item.image_data_url || '';
          if (isSafeImageSrc(imgSrc)) {
            var im = document.createElement('img');
            im.src = imgSrc;
            im.alt = item.title || '';
            im.loading = 'lazy';
            imgBtn.appendChild(im);
          }
          imgBtn.addEventListener('click', function () { openLightbox(item); });
          pol.appendChild(imgBtn);

          var tEl = document.createElement('h4');
          tEl.className = 'ls-art-pol-title';
          tEl.textContent = item.title || uiText(curLang, 'untitled');
          pol.appendChild(tEl);

          if (item.caption) {
            var cEl = document.createElement('p');
            cEl.className = 'ls-art-pol-cap';
            cEl.textContent = item.caption;
            pol.appendChild(cEl);
          }

          var dateStr = formatDate(item.created_at || item.ts);
          if (dateStr) {
            var mEl = document.createElement('div');
            mEl.className = 'ls-art-pol-meta';
            mEl.textContent = dateStr;
            pol.appendChild(mEl);
          }

          var actRow = document.createElement('div');
          actRow.className = 'ls-art-pol-actions';

          var readBtn = document.createElement('button');
          readBtn.type = 'button';
          readBtn.className = 'ls-art-mini-btn speak';
          readBtn.textContent = uiText(curLang, 'readStory');
          readBtn.addEventListener('click', function () { speakArtwork(item); });

          var isArmed = state.deleteArmedId === item.id;
          var delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'ls-art-mini-btn' + (isArmed ? ' del-arm' : '');
          delBtn.textContent = isArmed ? uiText(curLang, 'delConfirm') : uiText(curLang, 'del');
          delBtn.addEventListener('click', function () {
            if (state.deleteArmedId !== item.id) {
              state.deleteArmedId = item.id;
              renderGallery();
            } else {
              deleteArtwork(item.id);
            }
          });

          actRow.appendChild(readBtn);
          actRow.appendChild(delBtn);
          pol.appendChild(actRow);
          grid.appendChild(pol);
        })(state.creations[idx]);
      }

      galBody.appendChild(grid);
    }

    function loadGallery() {
      var url = '/api/creations?child_id=' + encodeURIComponent(getChildId(ctx));
      fetch(url, { credentials: 'same-origin' })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(function (data) {
          var arr = Array.isArray(data) ? data : (data.creations || data.items || []);
          state.creations = Array.isArray(arr) ? arr : [];
          renderGallery();
        })
        .catch(function () {
          state.creations = [];
          renderGallery();
        });
    }

    loadGallery();
  };
})();
