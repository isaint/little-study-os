/* LittleStudy OS — Phonics & Trilingual Vocabulary Deck (phonics_cards) */
(function () {
  'use strict';

  window.LSModules = window.LSModules || {};

  var STYLE_ID = 'ls-mod-phonics-style';

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var css = [
      '.ls-ph-wrap { max-width: 820px; margin: 0 auto; padding: 12px 4px 28px; color: var(--ink, #2C2620); }',
      '.ls-ph-tabs { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 16px; }',
      '.ls-ph-tab { min-height: 52px; padding: 10px 18px; border-radius: 999px; background: var(--surface, #FFFFFF); border: 2px solid var(--border, #EFE5D6); font-size: 16px; font-weight: 800; color: var(--ink-soft, #6E6256); box-shadow: var(--shadow-sm, 0 4px 12px rgba(72,50,24,0.06)); transition: transform 0.15s ease, background 0.15s ease, border-color 0.15s ease; }',
      '.ls-ph-tab:active { transform: scale(0.97); }',
      '.ls-ph-tab.active { background: var(--yue-soft, #FFF0E8); border-color: var(--yue, #E86A33); color: var(--yue, #E86A33); }',

      '.ls-ph-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; }',
      '.ls-ph-title { margin: 0; font-size: 20px; font-weight: 800; color: var(--ink, #2C2620); }',
      '.ls-ph-dots { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }',
      '.ls-ph-dot { width: 32px; height: 32px; border-radius: 50%; border: 2px solid var(--border, #EFE5D6); background: var(--surface, #FFFFFF); font-size: 13px; font-weight: 800; color: var(--ink-soft, #6E6256); display: inline-flex; align-items: center; justify-content: center; transition: all 0.18s ease; }',
      '.ls-ph-dot.current { border-color: var(--yue, #E86A33); background: var(--yue, #E86A33); color: #FFFFFF; transform: scale(1.1); }',
      '.ls-ph-dot.done { border-color: var(--gold, #F2B134); background: #FFF5D6; color: #8A5A00; }',
      '.ls-ph-dot.current.done { border-color: var(--yue, #E86A33); background: var(--yue, #E86A33); color: #FFFFFF; }',

      '.ls-ph-card { background: var(--surface, #FFFFFF); border: 2px solid var(--border, #EFE5D6); border-radius: var(--radius, 22px); box-shadow: var(--shadow, 0 10px 28px rgba(72,50,24,0.08)); padding: 22px 20px 20px; display: flex; flex-direction: column; align-items: center; gap: 16px; position: relative; overflow: hidden; }',
      '.ls-ph-card.celebrate { animation: ls-ph-pop 0.45s ease; }',
      '@keyframes ls-ph-pop { 0% { transform: scale(1); } 40% { transform: scale(1.018); } 100% { transform: scale(1); } }',

      '.ls-ph-visual { width: 100%; max-width: 340px; min-height: 170px; border-radius: 18px; background: var(--surface-soft, #F9F2E7); border: 2px solid var(--border, #EFE5D6); display: flex; align-items: center; justify-content: center; overflow: hidden; padding: 12px; cursor: pointer; transition: transform 0.16s ease; }',
      '.ls-ph-visual:active { transform: scale(0.98); }',
      '.ls-ph-visual img { max-width: 100%; max-height: 200px; object-fit: contain; display: block; border-radius: 12px; }',
      '.ls-ph-emoji { font-size: 92px; line-height: 1.1; user-select: none; }',

      '.ls-ph-word-row { display: flex; align-items: center; justify-content: center; gap: 14px; flex-wrap: wrap; }',
      '.ls-ph-word-btn { min-height: 60px; padding: 8px 20px; border-radius: 18px; background: transparent; font-size: 40px; font-weight: 900; letter-spacing: 1px; color: var(--ink, #2C2620); line-height: 1.2; transition: transform 0.15s ease, background 0.15s ease; }',
      '.ls-ph-word-btn:hover { background: var(--surface-soft, #F9F2E7); }',
      '.ls-ph-word-btn:active, .ls-ph-word-btn.speaking { transform: scale(1.05); background: var(--zh-soft, #FFF6E0); }',

      '.ls-ph-listen-btn { min-height: 52px; padding: 0 20px; border-radius: 999px; background: var(--yue, #E86A33); color: #FFFFFF; font-size: 17px; font-weight: 800; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 4px 12px rgba(232,106,51,0.26); transition: transform 0.15s ease, opacity 0.15s ease; }',
      '.ls-ph-listen-btn.lang-zh { background: var(--zh, #D98A16); box-shadow: 0 4px 12px rgba(217,138,22,0.26); }',
      '.ls-ph-listen-btn.lang-en { background: var(--en, #2A8C7A); box-shadow: 0 4px 12px rgba(42,140,122,0.26); }',
      '.ls-ph-listen-btn:active { transform: scale(0.95); }',

      '.ls-ph-phonetic { font-size: 20px; font-weight: 700; padding: 6px 16px; border-radius: 999px; background: var(--surface-soft, #F9F2E7); color: var(--ink-soft, #6E6256); letter-spacing: 0.6px; }',
      '.ls-ph-phonetic.lang-yue { background: var(--yue-soft, #FFF0E8); color: var(--yue, #E86A33); }',
      '.ls-ph-phonetic.lang-zh  { background: var(--zh-soft, #FFF6E0); color: var(--zh, #D98A16); }',
      '.ls-ph-phonetic.lang-en  { background: var(--en-soft, #E6F6F2); color: var(--en, #2A8C7A); }',

      '.ls-ph-syllables-wrap { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 8px; }',
      '.ls-ph-syllables-hint { font-size: 13px; font-weight: 700; color: var(--ink-soft, #6E6256); }',
      '.ls-ph-syllables { display: flex; align-items: center; justify-content: center; gap: 12px; flex-wrap: wrap; }',
      '.ls-ph-chip { min-width: 60px; min-height: 56px; padding: 10px 20px; border-radius: 16px; background: var(--bg, #FFF9F0); border: 2px solid var(--border, #EFE5D6); font-size: 24px; font-weight: 800; color: var(--ink, #2C2620); box-shadow: var(--shadow-sm, 0 4px 12px rgba(72,50,24,0.06)); transition: transform 0.16s ease, background 0.16s ease, border-color 0.16s ease; }',
      '.ls-ph-chip:active { transform: scale(0.95); }',
      '.ls-ph-chip.active { background: #FFF2CC; border-color: var(--gold, #F2B134); color: #5C3A00; transform: translateY(-3px) scale(1.06); box-shadow: 0 8px 18px rgba(242,177,52,0.28); }',

      '.ls-ph-sentence { width: 100%; max-width: 640px; min-height: 56px; padding: 14px 18px; border-radius: 16px; background: var(--surface-soft, #F9F2E7); border: 2px solid var(--border, #EFE5D6); display: flex; align-items: center; justify-content: center; gap: 10px; font-size: 19px; font-weight: 700; color: var(--ink, #2C2620); text-align: center; line-height: 1.5; transition: transform 0.15s ease, border-color 0.15s ease; }',
      '.ls-ph-sentence:active, .ls-ph-sentence.speaking { transform: scale(0.99); border-color: var(--gold, #F2B134); background: #FFF7E4; }',

      '.ls-ph-trilingual { width: 100%; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; padding-top: 6px; border-top: 2px dashed var(--border, #EFE5D6); }',
      '.ls-ph-lang-pill { min-height: 56px; padding: 8px 10px; border-radius: 14px; border: 2px solid transparent; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; transition: transform 0.15s ease, box-shadow 0.15s ease; }',
      '.ls-ph-lang-pill:active { transform: scale(0.96); }',
      '.ls-ph-lang-pill.yue { background: var(--yue-soft, #FFF0E8); color: var(--yue, #E86A33); border-color: rgba(232,106,51,0.22); }',
      '.ls-ph-lang-pill.zh  { background: var(--zh-soft, #FFF6E0); color: var(--zh, #D98A16); border-color: rgba(217,138,22,0.22); }',
      '.ls-ph-lang-pill.en  { background: var(--en-soft, #E6F6F2); color: var(--en, #2A8C7A); border-color: rgba(42,140,122,0.22); }',
      '.ls-ph-lang-pill.pulse { transform: scale(1.04); box-shadow: var(--shadow-sm, 0 4px 12px rgba(72,50,24,0.08)); }',
      '.ls-ph-lang-badge { font-size: 12px; font-weight: 900; letter-spacing: 0.5px; opacity: 0.9; }',
      '.ls-ph-lang-word { font-size: 16px; font-weight: 800; color: var(--ink, #2C2620); word-break: break-word; }',

      '.ls-ph-nav { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 16px; flex-wrap: wrap; }',
      '.ls-ph-nav-btn { min-height: 56px; padding: 0 22px; border-radius: 999px; background: var(--surface, #FFFFFF); border: 2px solid var(--border, #EFE5D6); font-size: 17px; font-weight: 800; color: var(--ink, #2C2620); box-shadow: var(--shadow-sm, 0 4px 12px rgba(72,50,24,0.06)); display: inline-flex; align-items: center; justify-content: center; gap: 6px; transition: transform 0.15s ease, opacity 0.15s ease; }',
      '.ls-ph-nav-btn:disabled { opacity: 0.42; cursor: default; }',
      '.ls-ph-nav-btn:not(:disabled):active { transform: scale(0.96); }',
      '.ls-ph-done-btn { min-height: 58px; padding: 0 26px; border-radius: 999px; background: linear-gradient(135deg, #F6C549, #E8A020); color: #3D2400; font-size: 18px; font-weight: 900; box-shadow: 0 6px 16px rgba(232,160,32,0.28); display: inline-flex; align-items: center; justify-content: center; gap: 8px; flex: 1; min-width: 170px; max-width: 280px; transition: transform 0.16s ease; }',
      '.ls-ph-done-btn:active { transform: scale(0.96); }',
      '.ls-ph-done-btn.learned { background: #E6F6F2; color: #1F6F5F; border: 2px solid #2A8C7A; box-shadow: none; }',

      '.ls-ph-banner { width: 100%; margin-top: 14px; padding: 14px 18px; border-radius: 16px; background: #FFF5D6; border: 2px solid var(--gold, #F2B134); color: #5C3A00; font-size: 17px; font-weight: 800; text-align: center; }',

      '.ls-ph-tip { margin-top: 16px; background: var(--surface-soft, #F9F2E7); border: 2px solid var(--border, #EFE5D6); border-radius: 16px; padding: 12px 16px; }',
      '.ls-ph-tip summary { font-size: 15px; font-weight: 800; color: var(--ink-soft, #6E6256); cursor: pointer; list-style: none; display: flex; align-items: center; gap: 6px; }',
      '.ls-ph-tip summary::-webkit-details-marker { display: none; }',
      '.ls-ph-tip-body { margin: 8px 0 0; font-size: 15px; color: var(--ink, #2C2620); line-height: 1.6; }',

      '.ls-ph-empty { background: var(--surface, #FFFFFF); border: 2px dashed var(--border, #EFE5D6); border-radius: var(--radius, 22px); padding: 40px 20px; text-align: center; color: var(--ink-soft, #6E6256); font-size: 17px; font-weight: 700; }',

      /* Mode Switch Pill Bar */
      '.ls-ph-modes { display: inline-flex; align-items: center; gap: 8px; padding: 6px; border-radius: 999px; background: var(--surface-soft, #F9F2E7); border: 2px solid var(--border, #EFE5D6); margin-bottom: 16px; flex-wrap: wrap; }',
      '.ls-ph-mode-btn { min-height: 46px; padding: 8px 20px; border-radius: 999px; font-size: 16px; font-weight: 900; color: var(--ink-soft, #6E6256); transition: transform 0.14s ease, background 0.16s ease, color 0.16s ease, box-shadow 0.16s ease; }',
      '.ls-ph-mode-btn:active { transform: scale(0.96); }',
      '.ls-ph-mode-btn.active { background: var(--surface, #FFFFFF); color: var(--yue, #E86A33); box-shadow: 0 4px 12px rgba(72,50,24,0.10); }',

      /* Listen & Find Game Mode */
      '.ls-ph-quiz-card { background: var(--surface, #FFFFFF); border: 2px solid var(--border, #EFE5D6); border-radius: var(--radius, 22px); box-shadow: var(--shadow, 0 10px 28px rgba(72,50,24,0.08)); padding: 22px 20px; display: flex; flex-direction: column; align-items: center; gap: 16px; }',
      '.ls-ph-quiz-top { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }',
      '.ls-ph-quiz-progress { padding: 6px 14px; border-radius: 999px; background: var(--surface-soft, #F9F2E7); border: 1.5px solid var(--border, #EFE5D6); font-size: 15px; font-weight: 900; color: var(--ink, #2C2620); }',
      '.ls-ph-quiz-stars { padding: 6px 14px; border-radius: 999px; background: #FFF5D6; border: 1.5px solid var(--gold, #F2B134); font-size: 15px; font-weight: 900; color: #7A4F00; }',
      '.ls-ph-quiz-prompt { margin: 0; font-size: 18px; font-weight: 800; color: var(--ink-soft, #6E6256); text-align: center; }',
      '.ls-ph-quiz-controls { display: flex; align-items: center; justify-content: center; gap: 12px; flex-wrap: wrap; }',
      '.ls-ph-quiz-speaker { min-height: 64px; padding: 0 30px; border-radius: 999px; background: linear-gradient(135deg, #FF8A4C, #E86A33); color: #FFFFFF; font-size: 21px; font-weight: 900; display: inline-flex; align-items: center; justify-content: center; gap: 10px; box-shadow: 0 8px 20px rgba(232,106,51,0.28); transition: transform 0.15s ease; }',
      '.ls-ph-quiz-speaker.lang-zh { background: linear-gradient(135deg, #F0A92E, #D98A16); box-shadow: 0 8px 20px rgba(217,138,22,0.28); }',
      '.ls-ph-quiz-speaker.lang-en { background: linear-gradient(135deg, #37A893, #2A8C7A); box-shadow: 0 8px 20px rgba(42,140,122,0.28); }',
      '.ls-ph-quiz-speaker:active, .ls-ph-quiz-speaker.speaking { transform: scale(1.05); }',
      '.ls-ph-quiz-cue-btn { min-height: 48px; padding: 0 16px; border-radius: 999px; background: var(--surface-soft, #F9F2E7); border: 2px solid var(--border, #EFE5D6); font-size: 14px; font-weight: 800; color: var(--ink-soft, #6E6256); }',
      '.ls-ph-quiz-cue-btn:active { transform: scale(0.96); }',
      '.ls-ph-quiz-cue-box { padding: 8px 18px; border-radius: 999px; background: var(--zh-soft, #FFF6E0); border: 2px dashed rgba(217,138,22,0.35); font-size: 20px; font-weight: 800; color: #7A4F00; letter-spacing: 0.8px; }',

      '.ls-ph-quiz-feedback { width: 100%; max-width: 560px; min-height: 44px; padding: 10px 16px; border-radius: 16px; background: var(--surface-soft, #F9F2E7); border: 2px solid var(--border, #EFE5D6); font-size: 16px; font-weight: 800; color: var(--ink, #2C2620); text-align: center; display: flex; align-items: center; justify-content: center; gap: 8px; }',
      '.ls-ph-quiz-feedback.success { background: #FFF5D6; border-color: var(--gold, #F2B134); color: #5C3A00; }',
      '.ls-ph-quiz-feedback.gentle { background: var(--bg, #FFF9F0); border-color: var(--border, #EFE5D6); color: var(--ink-soft, #6E6256); }',

      '.ls-ph-quiz-grid { width: 100%; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }',
      '.ls-ph-opt-card { min-height: 200px; padding: 14px 12px 16px; border-radius: 20px; background: var(--bg, #FFF9F0); border: 3px solid var(--border, #EFE5D6); box-shadow: var(--shadow-sm, 0 4px 12px rgba(72,50,24,0.06)); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; position: relative; transition: transform 0.16s ease, border-color 0.18s ease, background 0.18s ease, opacity 0.18s ease, box-shadow 0.18s ease; }',
      '.ls-ph-opt-card:hover { transform: translateY(-2px); }',
      '.ls-ph-opt-card:active { transform: scale(0.96); }',
      '.ls-ph-opt-card.correct { background: #FFF7D6; border-color: var(--gold, #F2B134); box-shadow: 0 10px 24px rgba(242,177,52,0.34); animation: ls-ph-gold-pop 0.48s ease; }',
      '.ls-ph-opt-card.wiggle { animation: ls-ph-wiggle 0.44s ease; }',
      '.ls-ph-opt-card.explored { opacity: 0.72; background: var(--surface-soft, #F9F2E7); }',
      '.ls-ph-opt-star { position: absolute; top: 8px; right: 10px; font-size: 26px; line-height: 1; }',
      '.ls-ph-opt-visual { width: 100%; height: 118px; border-radius: 14px; background: var(--surface, #FFFFFF); border: 1.5px solid var(--border, #EFE5D6); display: flex; align-items: center; justify-content: center; overflow: hidden; padding: 6px; }',
      '.ls-ph-opt-visual img { max-width: 100%; max-height: 106px; object-fit: contain; display: block; border-radius: 10px; }',
      '.ls-ph-opt-emoji { font-size: 62px; line-height: 1.1; user-select: none; }',
      '.ls-ph-opt-word { font-size: 22px; font-weight: 900; color: var(--ink, #2C2620); text-align: center; word-break: break-word; }',

      '@keyframes ls-ph-gold-pop { 0% { transform: scale(1); } 35% { transform: scale(1.07); } 70% { transform: scale(0.98); } 100% { transform: scale(1.02); } }',
      '@keyframes ls-ph-wiggle { 0%, 100% { transform: translateX(0); } 22% { transform: translateX(-7px) rotate(-1.5deg); } 50% { transform: translateX(7px) rotate(1.5deg); } 78% { transform: translateX(-4px) rotate(-0.8deg); } }',

      '.ls-ph-trophy-card { width: 100%; background: linear-gradient(180deg, #FFFDF5 0%, #FFF5D6 100%); border: 3px solid var(--gold, #F2B134); border-radius: var(--radius, 22px); box-shadow: var(--shadow, 0 10px 28px rgba(72,50,24,0.10)); padding: 30px 22px; display: flex; flex-direction: column; align-items: center; gap: 14px; text-align: center; }',
      '.ls-ph-trophy-icon { font-size: 74px; line-height: 1.1; animation: ls-ph-gold-pop 0.6s ease; }',
      '.ls-ph-trophy-title { margin: 0; font-size: 24px; font-weight: 900; color: #5C3A00; }',
      '.ls-ph-trophy-sub { margin: 0; font-size: 16px; font-weight: 700; color: var(--ink-soft, #6E6256); }',
      '.ls-ph-trophy-stars { font-size: 22px; font-weight: 900; padding: 8px 20px; border-radius: 999px; background: var(--surface, #FFFFFF); border: 2px solid var(--gold, #F2B134); color: #8A5A00; }',
      '.ls-ph-trophy-actions { display: flex; align-items: center; justify-content: center; gap: 12px; flex-wrap: wrap; margin-top: 6px; }',
      '.ls-ph-replay-btn { min-height: 56px; padding: 0 28px; border-radius: 999px; background: linear-gradient(135deg, #F6C549, #E8A020); color: #3D2400; font-size: 18px; font-weight: 900; box-shadow: 0 6px 16px rgba(232,160,32,0.28); }',
      '.ls-ph-replay-btn:active { transform: scale(0.96); }',

      '@media (max-width: 560px) { .ls-ph-word-btn { font-size: 32px; } .ls-ph-emoji { font-size: 74px; } .ls-ph-trilingual { grid-template-columns: 1fr; } .ls-ph-quiz-grid { grid-template-columns: 1fr; } .ls-ph-opt-card { min-height: 150px; flex-direction: row; justify-content: flex-start; padding: 12px 16px; } .ls-ph-opt-visual { width: 96px; height: 96px; flex-shrink: 0; } .ls-ph-opt-emoji { font-size: 48px; } }'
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

  function pickForLang(obj, lang, fallback) {
    if (obj === null || obj === undefined) return fallback || '';
    if (typeof obj === 'string') return obj;
    return obj[lang] || obj.zh || obj.yue || obj.en || fallback || '';
  }

  function pickArrayForLang(obj, lang) {
    if (!obj) return [];
    if (Array.isArray(obj)) return obj;
    if (Array.isArray(obj[lang])) return obj[lang];
    if (Array.isArray(obj.zh)) return obj.zh;
    if (Array.isArray(obj.yue)) return obj.yue;
    if (Array.isArray(obj.en)) return obj.en;
    return [];
  }

  function isSafeAssetUrl(url) {
    if (typeof url !== 'string') return false;
    var trimmed = url.trim();
    if (!trimmed) return false;
    if (/^(javascript|vbscript|file):/i.test(trimmed)) return false;
    if (/^https?:\/\//i.test(trimmed)) return false;
    if (/^data:image\/(png|jpeg|jpg|gif|webp|svg\+xml);/i.test(trimmed)) return true;
    return trimmed.indexOf('..') === -1;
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

  function uiText(lang, key) {
    var dict = {
      listen:       { yue: '🔊 聽讀', zh: '🔊 听读', en: '🔊 Listen' },
      tapChips:     { yue: '點一點音節跟住讀：', zh: '点一点音节跟着读：', en: 'Tap each sound to blend:' },
      prev:         { yue: '⬅ 上一張', zh: '⬅ 上一张', en: '⬅ Prev' },
      next:         { yue: '下一張 ➡', zh: '下一张 ➡', en: 'Next ➡' },
      canRead:      { yue: '⭐ 我會讀啦', zh: '⭐ 我会读了', en: '⭐ I Can Read It' },
      learned:      { yue: '🌟 已經識讀啦', zh: '🌟 已经学会啦', en: '🌟 Learned!' },
      praiseCard:   { yue: '好叻呀！讀得好清楚！', zh: '真棒！读得很清楚！', en: 'Wonderful reading!' },
      praiseAll:    { yue: '🎉 太叻啦！呢一組詞語你全部都會讀啦！', zh: '🎉 太棒了！这一组词语你全部都会读啦！', en: '🎉 Amazing! You read every card in this deck!' },
      parentTip:    { yue: '💡 親子提示', zh: '💡 亲子提示', en: '💡 Parent Tip' },
      empty:        { yue: '暫時未有拼讀詞卡，遲啲再嚟玩啦～', zh: '暂时还没有拼读词卡哦～', en: 'No phonics cards available yet.' },
      modeCards:    { yue: '🃏 點讀卡片', zh: '🃏 点读卡片', en: '🃏 Flashcards' },
      modeQuiz:     { yue: '🎧 聽音搵詞', zh: '🎧 听音找词', en: '🎧 Listen & Find' },
      quizPrompt:   { yue: '聽一聽，點出啱嘅卡片！', zh: '听一听，点出对应的卡片！', en: 'Listen and tap the matching card!' },
      listenAgain:  { yue: '🔊 再聽一次', zh: '🔊 再听一次', en: '🔊 Listen Again' },
      showCue:      { yue: '💡 顯示音標提示', zh: '💡 显示音标提示', en: '💡 Show Sound Clue' },
      hideCue:      { yue: '🙈 隱藏音標提示', zh: '🙈 隐藏音标提示', en: '🙈 Hide Sound Clue' },
      quizRight:    { yue: '🌟 搵啱啦！好叻呀！', zh: '🌟 找对啦！真棒！', en: '🌟 You found it! Wonderful!' },
      trophyTitle:  { yue: '太叻啦！全部聽音挑戰過關！', zh: '太棒啦！全部听音挑战通关！', en: 'Amazing! Listen & Find Complete!' },
      trophySub:    { yue: '你嘅小耳仔真係好靈敏呀！', zh: '你的小耳朵真是太灵敏啦！', en: 'What super listening ears you have!' },
      trophyToast:  { yue: '🏆 聽音找詞全過關！收穫滿滿星星！', zh: '🏆 听音找词全通关！收获满满星星！', en: '🏆 Listen & Find mastered! Stars earned!' },
      playAgain:    { yue: '🔁 再玩一輪', zh: '🔁 再玩一轮', en: '🔁 Play Again' },
      backToCards:  { yue: '🃏 返回點讀卡片', zh: '🃏 返回点读卡片', en: '🃏 Back to Flashcards' }
    };
    var row = dict[key];
    return row ? (row[lang] || row.zh) : '';
  }

  function shuffleArray(arr) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function buildGentleTryMsg(lang, wrongWord) {
    var w = wrongWord || '';
    if (lang === 'en') {
      return 'That\'s ' + w + '! Let\'s listen again!';
    }
    if (lang === 'yue') {
      return '呢個係' + w + '呀，再聽聽我哋要搵邊個？';
    }
    return '这是' + w + '呀，再听听我们要找谁？';
  }

  window.LSModules.renderPhonics = function (containerEl, activities, ctx) {
    if (!containerEl) return;
    injectStyles();

    var list = Array.isArray(activities) ? activities.filter(function (a) {
      return a && (!a.activity_type || a.activity_type === 'phonics_cards');
    }) : [];
    if (!list.length && Array.isArray(activities) && activities.length) {
      list = activities.slice();
    }

    containerEl.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'ls-ph-wrap';
    containerEl.appendChild(wrap);

    if (!list.length) {
      var empty = document.createElement('div');
      empty.className = 'ls-ph-empty';
      empty.textContent = uiText(getLang(ctx), 'empty');
      wrap.appendChild(empty);
      return;
    }

    var state = {
      mode: 'cards', // 'cards' | 'quiz'
      activityIdx: 0,
      roundIdx: 0,
      learnedMap: {},
      completedActivities: {},
      startMs: Date.now(),
      quiz: {
        actKey: null,
        queue: [],
        stepIdx: 0,
        stars: 0,
        options: [],
        showCue: false,
        solved: false,
        finished: false,
        feedbackText: '',
        feedbackKind: '',
        exploredMap: {},
        spokenStepKey: null,
        trackedRun: false
      },
      quizTimers: []
    };

    function clearQuizTimers() {
      for (var i = 0; i < state.quizTimers.length; i++) {
        window.clearTimeout(state.quizTimers[i]);
      }
      state.quizTimers = [];
    }

    function scheduleQuizTimer(fn, ms) {
      var id = window.setTimeout(function () {
        if (!document.body.contains(wrap)) return;
        fn();
      }, ms);
      state.quizTimers.push(id);
      return id;
    }

    function buildQuizOptions(activity, rounds, targetRoundIdx) {
      var target = rounds[targetRoundIdx];
      var opts = [{ round: target, isTarget: true, optId: 't-' + targetRoundIdx }];
      var pool = [];
      for (var i = 0; i < rounds.length; i++) {
        if (i !== targetRoundIdx && rounds[i]) {
          pool.push({ round: rounds[i], isTarget: false, optId: 'd-' + i });
        }
      }
      if (pool.length < 2) {
        for (var a = 0; a < list.length; a++) {
          if (a === state.activityIdx) continue;
          var extraRounds = (list[a] && Array.isArray(list[a].rounds)) ? list[a].rounds : [];
          for (var r = 0; r < extraRounds.length; r++) {
            if (extraRounds[r]) {
              pool.push({ round: extraRounds[r], isTarget: false, optId: 'x-' + a + '-' + r });
            }
          }
        }
      }
      var shuffledPool = shuffleArray(pool);
      for (var p = 0; p < shuffledPool.length && opts.length < 3; p++) {
        opts.push(shuffledPool[p]);
      }
      return shuffleArray(opts);
    }

    function initQuizForActivity(activity, rounds) {
      clearQuizTimers();
      var actKey = activity.id || ('ph-' + state.activityIdx);
      var indices = [];
      for (var i = 0; i < rounds.length; i++) indices.push(i);
      var queue = shuffleArray(indices);
      state.quiz = {
        actKey: actKey,
        queue: queue,
        stepIdx: 0,
        stars: 0,
        options: queue.length ? buildQuizOptions(activity, rounds, queue[0]) : [],
        showCue: false,
        solved: false,
        finished: false,
        feedbackText: '',
        feedbackKind: '',
        exploredMap: {},
        spokenStepKey: null,
        trackedRun: false
      };
    }

    function pulseEl(el, cls, ms) {
      if (!el) return;
      el.classList.add(cls);
      window.setTimeout(function () {
        el.classList.remove(cls);
      }, ms || 520);
    }

    function renderQuizMode(activity, rounds, lang) {
      var actKey = activity.id || ('ph-' + state.activityIdx);
      if (state.quiz.actKey !== actKey || (!state.quiz.queue.length && rounds.length)) {
        initQuizForActivity(activity, rounds);
      }

      var q = state.quiz;
      var total = q.queue.length;

      // Header with deck title
      var header = document.createElement('div');
      header.className = 'ls-ph-header';
      var titleEl = document.createElement('h2');
      titleEl.className = 'ls-ph-title';
      titleEl.textContent = pickText(ctx, activity.title, 'Phonics');
      header.appendChild(titleEl);
      wrap.appendChild(header);

      // Trophy completion screen
      if (q.finished) {
        var trophy = document.createElement('div');
        trophy.className = 'ls-ph-trophy-card';

        var icon = document.createElement('div');
        icon.className = 'ls-ph-trophy-icon';
        icon.textContent = '🏆';
        trophy.appendChild(icon);

        var tTitle = document.createElement('h3');
        tTitle.className = 'ls-ph-trophy-title';
        tTitle.textContent = uiText(lang, 'trophyTitle');
        trophy.appendChild(tTitle);

        var tSub = document.createElement('p');
        tSub.className = 'ls-ph-trophy-sub';
        tSub.textContent = uiText(lang, 'trophySub');
        trophy.appendChild(tSub);

        var tStars = document.createElement('div');
        tStars.className = 'ls-ph-trophy-stars';
        tStars.textContent = '⭐ ' + q.stars + ' / ' + total;
        trophy.appendChild(tStars);

        var tActions = document.createElement('div');
        tActions.className = 'ls-ph-trophy-actions';

        var replayBtn = document.createElement('button');
        replayBtn.type = 'button';
        replayBtn.className = 'ls-ph-replay-btn';
        replayBtn.textContent = uiText(lang, 'playAgain');
        replayBtn.addEventListener('click', function () {
          initQuizForActivity(activity, rounds);
          render();
        });
        tActions.appendChild(replayBtn);

        var backBtn = document.createElement('button');
        backBtn.type = 'button';
        backBtn.className = 'ls-ph-nav-btn';
        backBtn.textContent = uiText(lang, 'backToCards');
        backBtn.addEventListener('click', function () {
          clearQuizTimers();
          state.mode = 'cards';
          render();
        });
        tActions.appendChild(backBtn);

        trophy.appendChild(tActions);
        wrap.appendChild(trophy);
        return;
      }

      var targetIdx = q.queue[q.stepIdx];
      var targetRound = rounds[targetIdx];
      var targetWord = pickForLang(targetRound.word, lang, '');
      var targetPhonetic = pickForLang(targetRound.phonetic, lang, '');
      var targetSyllables = pickArrayForLang(targetRound.syllables, lang);
      var targetSentence = pickForLang(targetRound.sentence, lang, '');
      var cueDisplay = targetPhonetic || (targetSyllables.length ? targetSyllables.join(' · ') : '');

      var quizCard = document.createElement('div');
      quizCard.className = 'ls-ph-quiz-card';

      // Top progress & stars
      var topRow = document.createElement('div');
      topRow.className = 'ls-ph-quiz-top';

      var progEl = document.createElement('div');
      progEl.className = 'ls-ph-quiz-progress';
      progEl.textContent = (q.stepIdx + 1) + ' / ' + total;
      topRow.appendChild(progEl);

      var starsEl = document.createElement('div');
      starsEl.className = 'ls-ph-quiz-stars';
      starsEl.textContent = '⭐ ' + q.stars;
      topRow.appendChild(starsEl);
      quizCard.appendChild(topRow);

      var promptEl = document.createElement('p');
      promptEl.className = 'ls-ph-quiz-prompt';
      promptEl.textContent = uiText(lang, 'quizPrompt');
      quizCard.appendChild(promptEl);

      // Giant Speaker Button + Phonetic Cue Toggle
      var ctrlRow = document.createElement('div');
      ctrlRow.className = 'ls-ph-quiz-controls';

      var speakerBtn = document.createElement('button');
      speakerBtn.type = 'button';
      speakerBtn.className = 'ls-ph-quiz-speaker lang-' + lang;
      speakerBtn.textContent = uiText(lang, 'listenAgain');
      speakerBtn.addEventListener('click', function () {
        pulseEl(speakerBtn, 'speaking', 520);
        doSpeak(ctx, targetWord, lang);
      });
      ctrlRow.appendChild(speakerBtn);

      if (cueDisplay) {
        var cueBtn = document.createElement('button');
        cueBtn.type = 'button';
        cueBtn.className = 'ls-ph-quiz-cue-btn';
        cueBtn.textContent = q.showCue ? uiText(lang, 'hideCue') : uiText(lang, 'showCue');
        cueBtn.addEventListener('click', function () {
          q.showCue = !q.showCue;
          render();
        });
        ctrlRow.appendChild(cueBtn);
      }
      quizCard.appendChild(ctrlRow);

      if (q.showCue && cueDisplay) {
        var cueBox = document.createElement('div');
        cueBox.className = 'ls-ph-quiz-cue-box';
        cueBox.textContent = cueDisplay;
        quizCard.appendChild(cueBox);
      }

      // Friendly Zero-Fail Feedback Strip
      if (q.feedbackText) {
        var fbEl = document.createElement('div');
        fbEl.className = 'ls-ph-quiz-feedback' + (q.feedbackKind ? (' ' + q.feedbackKind) : '');
        fbEl.textContent = q.feedbackText;
        quizCard.appendChild(fbEl);
      }

      // 3 Tactile Illustrated Option Cards
      var grid = document.createElement('div');
      grid.className = 'ls-ph-quiz-grid';

      for (var o = 0; o < q.options.length; o++) {
        (function (opt) {
          var rObj = opt.round;
          var optWord = pickForLang(rObj.word, lang, '');
          var isExplored = !!q.exploredMap[opt.optId];
          var isCorrectShown = q.solved && opt.isTarget;

          var optBtn = document.createElement('button');
          optBtn.type = 'button';
          optBtn.className = 'ls-ph-opt-card'
            + (isCorrectShown ? ' correct' : '')
            + (!q.solved && isExplored ? ' explored' : '');

          if (isCorrectShown) {
            var starBadge = document.createElement('span');
            starBadge.className = 'ls-ph-opt-star';
            starBadge.textContent = '⭐';
            optBtn.appendChild(starBadge);
          }

          var optVisual = document.createElement('div');
          optVisual.className = 'ls-ph-opt-visual';

          function showOptEmoji() {
            optVisual.innerHTML = '';
            var em = document.createElement('div');
            em.className = 'ls-ph-opt-emoji';
            em.textContent = rObj.emoji || '📖';
            optVisual.appendChild(em);
          }

          if (rObj.image && isSafeAssetUrl(rObj.image)) {
            var img = document.createElement('img');
            img.src = rObj.image;
            img.alt = optWord || '';
            img.onerror = showOptEmoji;
            optVisual.appendChild(img);
          } else {
            showOptEmoji();
          }
          optBtn.appendChild(optVisual);

          var optWordEl = document.createElement('div');
          optWordEl.className = 'ls-ph-opt-word';
          optWordEl.textContent = optWord || '—';
          optBtn.appendChild(optWordEl);

          optBtn.addEventListener('click', function () {
            if (q.solved) return;

            if (opt.isTarget) {
              q.solved = true;
              q.stars += 1;
              q.feedbackText = uiText(lang, 'quizRight') + (targetSentence ? (' ' + targetSentence) : '');
              q.feedbackKind = 'success';

              var speakLine = targetWord + (targetSentence ? ((lang === 'en' ? '! ' : '！') + targetSentence) : '');
              doSpeak(ctx, speakLine, lang);
              render();

              scheduleQuizTimer(function () {
                if (q.stepIdx + 1 >= q.queue.length) {
                  q.finished = true;
                  if (!q.trackedRun) {
                    q.trackedRun = true;
                    if (ctx && typeof ctx.track === 'function') {
                      ctx.track(actKey + '-quiz', 'activity_complete', 40, 'phonics');
                    }
                    if (ctx && typeof ctx.toast === 'function') {
                      ctx.toast(uiText(lang, 'trophyToast'));
                    }
                    doSpeak(ctx, uiText(lang, 'trophyTitle'), lang);
                    if (ctx && typeof ctx.onNaturalStopPoint === 'function') {
                      ctx.onNaturalStopPoint();
                    }
                  }
                  render();
                } else {
                  q.stepIdx += 1;
                  q.solved = false;
                  q.showCue = false;
                  q.feedbackText = '';
                  q.feedbackKind = '';
                  q.exploredMap = {};
                  q.options = buildQuizOptions(activity, rounds, q.queue[q.stepIdx]);
                  render();
                }
              }, 1700);
            } else {
              // Zero-fail Montessori self-correction
              q.exploredMap[opt.optId] = true;
              var gentleMsg = buildGentleTryMsg(lang, optWord);
              q.feedbackText = gentleMsg;
              q.feedbackKind = 'gentle';
              optBtn.classList.remove('wiggle');
              void optBtn.offsetWidth;
              optBtn.classList.add('wiggle');
              optBtn.classList.add('explored');
              doSpeak(ctx, gentleMsg, lang);

              var existingFb = quizCard.querySelector('.ls-ph-quiz-feedback');
              if (existingFb) {
                existingFb.className = 'ls-ph-quiz-feedback gentle';
                existingFb.textContent = gentleMsg;
              } else {
                var newFb = document.createElement('div');
                newFb.className = 'ls-ph-quiz-feedback gentle';
                newFb.textContent = gentleMsg;
                quizCard.insertBefore(newFb, grid);
              }
            }
          });

          grid.appendChild(optBtn);
        })(q.options[o]);
      }

      quizCard.appendChild(grid);
      wrap.appendChild(quizCard);

      // Auto-play target word once per step
      var stepKey = actKey + ':' + q.stepIdx + ':' + lang;
      if (q.spokenStepKey !== stepKey && !q.solved) {
        q.spokenStepKey = stepKey;
        scheduleQuizTimer(function () {
          pulseEl(speakerBtn, 'speaking', 520);
          doSpeak(ctx, targetWord, lang);
        }, 220);
      }
    }

    function render() {
      wrap.innerHTML = '';
      var lang = getLang(ctx);
      var activity = list[state.activityIdx] || list[0];
      var rounds = Array.isArray(activity.rounds) ? activity.rounds : [];
      if (state.roundIdx >= rounds.length) state.roundIdx = 0;

      // Mode Switch Pill Bar (Flashcards vs Listen & Find)
      var modeBar = document.createElement('div');
      modeBar.className = 'ls-ph-modes';

      var btnModeCards = document.createElement('button');
      btnModeCards.type = 'button';
      btnModeCards.className = 'ls-ph-mode-btn' + (state.mode === 'cards' ? ' active' : '');
      btnModeCards.textContent = uiText(lang, 'modeCards');
      btnModeCards.addEventListener('click', function () {
        if (state.mode === 'cards') return;
        clearQuizTimers();
        state.mode = 'cards';
        render();
      });
      modeBar.appendChild(btnModeCards);

      var btnModeQuiz = document.createElement('button');
      btnModeQuiz.type = 'button';
      btnModeQuiz.className = 'ls-ph-mode-btn' + (state.mode === 'quiz' ? ' active' : '');
      btnModeQuiz.textContent = uiText(lang, 'modeQuiz');
      btnModeQuiz.addEventListener('click', function () {
        if (state.mode === 'quiz') return;
        state.mode = 'quiz';
        initQuizForActivity(activity, rounds);
        render();
      });
      modeBar.appendChild(btnModeQuiz);
      wrap.appendChild(modeBar);

      // Activity selector if multiple activities exist
      if (list.length > 1) {
        var tabs = document.createElement('div');
        tabs.className = 'ls-ph-tabs';
        for (var i = 0; i < list.length; i++) {
          (function (idx) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'ls-ph-tab' + (idx === state.activityIdx ? ' active' : '');
            btn.textContent = '🔤 ' + pickText(ctx, list[idx].title, list[idx].id || ('Deck ' + (idx + 1)));
            btn.addEventListener('click', function () {
              clearQuizTimers();
              state.activityIdx = idx;
              state.roundIdx = 0;
              state.startMs = Date.now();
              if (state.mode === 'quiz') {
                var nextAct = list[idx] || list[0];
                var nextRounds = Array.isArray(nextAct.rounds) ? nextAct.rounds : [];
                initQuizForActivity(nextAct, nextRounds);
              }
              render();
            });
            tabs.appendChild(btn);
          })(i);
        }
        wrap.appendChild(tabs);
      }

      if (!rounds.length) {
        var noRounds = document.createElement('div');
        noRounds.className = 'ls-ph-empty';
        noRounds.textContent = uiText(lang, 'empty');
        wrap.appendChild(noRounds);
        return;
      }

      if (state.mode === 'quiz') {
        renderQuizMode(activity, rounds, lang);
        return;
      }

      var round = rounds[state.roundIdx];
      var actKey = activity.id || ('ph-' + state.activityIdx);
      var cardKey = actKey + ':' + state.roundIdx;
      var isLearned = !!state.learnedMap[cardKey];

      // Header with title and tappable round dots
      var header = document.createElement('div');
      header.className = 'ls-ph-header';

      var titleEl = document.createElement('h2');
      titleEl.className = 'ls-ph-title';
      titleEl.textContent = pickText(ctx, activity.title, 'Phonics');
      header.appendChild(titleEl);

      var dots = document.createElement('div');
      dots.className = 'ls-ph-dots';
      for (var d = 0; d < rounds.length; d++) {
        (function (rIdx) {
          var dot = document.createElement('button');
          dot.type = 'button';
          var done = !!state.learnedMap[actKey + ':' + rIdx];
          dot.className = 'ls-ph-dot' + (rIdx === state.roundIdx ? ' current' : '') + (done ? ' done' : '');
          dot.textContent = done ? '★' : String(rIdx + 1);
          dot.setAttribute('aria-label', 'Card ' + (rIdx + 1));
          dot.addEventListener('click', function () {
            state.roundIdx = rIdx;
            render();
          });
          dots.appendChild(dot);
        })(d);
      }
      header.appendChild(dots);
      wrap.appendChild(header);

      // Main Illustrated Card
      var card = document.createElement('div');
      card.className = 'ls-ph-card';

      var wordText = pickForLang(round.word, lang, '');
      var phoneticText = pickForLang(round.phonetic, lang, '');
      var syllables = pickArrayForLang(round.syllables, lang);
      var sentenceText = pickForLang(round.sentence, lang, '');

      // Visual (image with emoji fallback)
      var visual = document.createElement('div');
      visual.className = 'ls-ph-visual';
      visual.setAttribute('role', 'button');
      visual.setAttribute('tabindex', '0');

      function showEmojiFallback() {
        visual.innerHTML = '';
        var em = document.createElement('div');
        em.className = 'ls-ph-emoji';
        em.textContent = round.emoji || '📖';
        visual.appendChild(em);
      }

      if (round.image && isSafeAssetUrl(round.image)) {
        var img = document.createElement('img');
        img.src = round.image;
        img.alt = wordText || '';
        img.onerror = showEmojiFallback;
        visual.appendChild(img);
      } else {
        showEmojiFallback();
      }
      visual.addEventListener('click', function () {
        doSpeak(ctx, wordText, lang);
      });
      card.appendChild(visual);

      // Big word + Listen button
      var wordRow = document.createElement('div');
      wordRow.className = 'ls-ph-word-row';

      var wordBtn = document.createElement('button');
      wordBtn.type = 'button';
      wordBtn.className = 'ls-ph-word-btn';
      wordBtn.textContent = wordText || '—';
      wordBtn.addEventListener('click', function () {
        pulseEl(wordBtn, 'speaking', 500);
        doSpeak(ctx, wordText, lang);
      });
      wordRow.appendChild(wordBtn);

      var listenBtn = document.createElement('button');
      listenBtn.type = 'button';
      listenBtn.className = 'ls-ph-listen-btn lang-' + lang;
      listenBtn.textContent = uiText(lang, 'listen');
      listenBtn.addEventListener('click', function () {
        pulseEl(wordBtn, 'speaking', 500);
        doSpeak(ctx, wordText, lang);
      });
      wordRow.appendChild(listenBtn);
      card.appendChild(wordRow);

      // Phonetic guide
      if (phoneticText) {
        var phEl = document.createElement('div');
        phEl.className = 'ls-ph-phonetic lang-' + lang;
        phEl.textContent = phoneticText;
        card.appendChild(phEl);
      }

      // Tappable Syllable / Phoneme Chips
      if (syllables.length) {
        var sylWrap = document.createElement('div');
        sylWrap.className = 'ls-ph-syllables-wrap';

        var sylHint = document.createElement('div');
        sylHint.className = 'ls-ph-syllables-hint';
        sylHint.textContent = uiText(lang, 'tapChips');
        sylWrap.appendChild(sylHint);

        var sylRow = document.createElement('div');
        sylRow.className = 'ls-ph-syllables';

        for (var s = 0; s < syllables.length; s++) {
          (function (chipVal) {
            var chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'ls-ph-chip';
            chip.textContent = String(chipVal);
            chip.addEventListener('click', function () {
              var all = sylRow.querySelectorAll('.ls-ph-chip');
              for (var k = 0; k < all.length; k++) all[k].classList.remove('active');
              chip.classList.add('active');
              doSpeak(ctx, String(chipVal), lang);
              window.setTimeout(function () {
                chip.classList.remove('active');
              }, 750);
            });
            sylRow.appendChild(chip);
          })(syllables[s]);
        }

        sylWrap.appendChild(sylRow);
        card.appendChild(sylWrap);
      }

      // Example Sentence (tappable to speak)
      if (sentenceText) {
        var sentBtn = document.createElement('button');
        sentBtn.type = 'button';
        sentBtn.className = 'ls-ph-sentence';
        var sentIcon = document.createElement('span');
        sentIcon.textContent = '🔊';
        var sentSpan = document.createElement('span');
        sentSpan.textContent = sentenceText;
        sentBtn.appendChild(sentIcon);
        sentBtn.appendChild(sentSpan);
        sentBtn.addEventListener('click', function () {
          pulseEl(sentBtn, 'speaking', 700);
          doSpeak(ctx, sentenceText, lang);
        });
        card.appendChild(sentBtn);
      }

      // Trilingual Mini-Strip (粵 / 普 / EN)
      var triStrip = document.createElement('div');
      triStrip.className = 'ls-ph-trilingual';
      var triLangs = [
        { code: 'yue', badge: '粵 · 粵語' },
        { code: 'zh',  badge: '普 · 普通话' },
        { code: 'en',  badge: 'EN · English' }
      ];
      for (var tIdx = 0; tIdx < triLangs.length; tIdx++) {
        (function (meta) {
          var w = pickForLang(round.word, meta.code, '');
          var pill = document.createElement('button');
          pill.type = 'button';
          pill.className = 'ls-ph-lang-pill ' + meta.code;
          var bEl = document.createElement('span');
          bEl.className = 'ls-ph-lang-badge';
          bEl.textContent = '🔊 ' + meta.badge;
          var wEl = document.createElement('span');
          wEl.className = 'ls-ph-lang-word';
          wEl.textContent = w || '—';
          pill.appendChild(bEl);
          pill.appendChild(wEl);
          pill.addEventListener('click', function () {
            pulseEl(pill, 'pulse', 450);
            if (w) doSpeak(ctx, w, meta.code);
          });
          triStrip.appendChild(pill);
        })(triLangs[tIdx]);
      }
      card.appendChild(triStrip);

      wrap.appendChild(card);

      // Navigation & Completion Controls
      var nav = document.createElement('div');
      nav.className = 'ls-ph-nav';

      var prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'ls-ph-nav-btn';
      prevBtn.textContent = uiText(lang, 'prev');
      prevBtn.disabled = state.roundIdx <= 0;
      prevBtn.addEventListener('click', function () {
        if (state.roundIdx > 0) {
          state.roundIdx--;
          render();
        }
      });
      nav.appendChild(prevBtn);

      var doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.className = 'ls-ph-done-btn' + (isLearned ? ' learned' : '');
      doneBtn.textContent = isLearned ? uiText(lang, 'learned') : uiText(lang, 'canRead');
      doneBtn.addEventListener('click', function () {
        state.learnedMap[cardKey] = true;
        pulseEl(card, 'celebrate', 480);

        var isLastCard = state.roundIdx === rounds.length - 1;
        var allLearned = true;
        for (var c = 0; c < rounds.length; c++) {
          if (!state.learnedMap[actKey + ':' + c]) {
            allLearned = false;
            break;
          }
        }

        if (isLastCard || allLearned) {
          var elapsed = Math.max(1, Math.round((Date.now() - state.startMs) / 1000));
          if (!state.completedActivities[actKey]) {
            state.completedActivities[actKey] = true;
            if (ctx && typeof ctx.track === 'function') {
              ctx.track(actKey, 'activity_complete', elapsed, 'phonics');
            }
          }
          doSpeak(ctx, uiText(lang, 'praiseAll').replace(/🎉\s*/g, ''), lang);
          if (ctx && typeof ctx.toast === 'function') {
            ctx.toast(uiText(lang, 'praiseAll'));
          }
          render();
          if (ctx && typeof ctx.onNaturalStopPoint === 'function') {
            ctx.onNaturalStopPoint();
          }
        } else {
          doSpeak(ctx, uiText(lang, 'praiseCard'), lang);
          if (ctx && typeof ctx.toast === 'function') {
            ctx.toast('⭐ ' + uiText(lang, 'praiseCard'));
          }
          render();
        }
      });
      nav.appendChild(doneBtn);

      var nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'ls-ph-nav-btn';
      nextBtn.textContent = uiText(lang, 'next');
      nextBtn.disabled = state.roundIdx >= rounds.length - 1;
      nextBtn.addEventListener('click', function () {
        if (state.roundIdx < rounds.length - 1) {
          state.roundIdx++;
          render();
        }
      });
      nav.appendChild(nextBtn);

      wrap.appendChild(nav);

      if (state.completedActivities[actKey]) {
        var banner = document.createElement('div');
        banner.className = 'ls-ph-banner';
        banner.textContent = uiText(lang, 'praiseAll');
        wrap.appendChild(banner);
      }

      // Parent Tip Banner
      var tipText = pickText(ctx, round.parent_tip || activity.parent_tip, '');
      if (tipText) {
        var details = document.createElement('details');
        details.className = 'ls-ph-tip';
        details.open = true;
        var summary = document.createElement('summary');
        summary.textContent = uiText(lang, 'parentTip');
        var body = document.createElement('p');
        body.className = 'ls-ph-tip-body';
        body.textContent = tipText;
        details.appendChild(summary);
        details.appendChild(body);
        wrap.appendChild(details);
      }
    }

    render();
  };
})();
