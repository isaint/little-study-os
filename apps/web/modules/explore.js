/* LittleStudy OS — Explore Hub: Science Curiosity, Habit & Feelings, Calm Focus Logic */
(function () {
  'use strict';

  window.LSModules = window.LSModules || {};

  var STYLE_ID = 'ls-mod-explore-style';
  var activeCleanup = null;

  function runCleanup() {
    if (typeof activeCleanup === 'function') {
      try { activeCleanup(); } catch (e) {}
      activeCleanup = null;
    }
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var css = [
      '.ls-ex-wrap { max-width: 860px; margin: 0 auto; padding: 12px 4px 28px; color: var(--ink, #2C2620); }',
      '.ls-ex-tabs { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 16px; }',
      '.ls-ex-tab { min-height: 52px; padding: 10px 18px; border-radius: 999px; background: var(--surface, #FFFFFF); border: 2px solid var(--border, #EFE5D6); font-size: 16px; font-weight: 800; color: var(--ink-soft, #6E6256); box-shadow: var(--shadow-sm, 0 4px 12px rgba(72,50,24,0.06)); transition: transform 0.15s ease, background 0.15s ease; }',
      '.ls-ex-tab:active { transform: scale(0.97); }',
      '.ls-ex-tab.active { background: var(--en-soft, #E6F6F2); border-color: var(--en, #2A8C7A); color: #196154; }',

      '.ls-ex-card { background: var(--surface, #FFFFFF); border: 2px solid var(--border, #EFE5D6); border-radius: var(--radius, 22px); box-shadow: var(--shadow, 0 10px 28px rgba(72,50,24,0.08)); padding: 22px 20px; display: flex; flex-direction: column; gap: 16px; }',
      '.ls-ex-empty { background: var(--surface, #FFFFFF); border: 2px dashed var(--border, #EFE5D6); border-radius: var(--radius, 22px); padding: 40px 20px; text-align: center; color: var(--ink-soft, #6E6256); font-size: 17px; font-weight: 700; }',

      /* Science Wonder Grid & Stepper */
      '.ls-sci-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 16px; }',
      '.ls-sci-item { background: var(--surface, #FFFFFF); border: 2px solid var(--border, #EFE5D6); border-radius: var(--radius, 22px); box-shadow: var(--shadow-sm, 0 4px 12px rgba(72,50,24,0.06)); padding: 18px; text-align: left; display: flex; flex-direction: column; gap: 10px; transition: transform 0.16s ease, border-color 0.16s ease; }',
      '.ls-sci-item:active { transform: scale(0.98); }',
      '.ls-sci-item:hover { border-color: var(--en, #2A8C7A); }',
      '.ls-sci-thumb { width: 100%; height: 136px; border-radius: 16px; background: var(--surface-soft, #F9F2E7); display: flex; align-items: center; justify-content: center; overflow: hidden; font-size: 64px; }',
      '.ls-sci-thumb img { width: 100%; height: 100%; object-fit: cover; }',
      '.ls-sci-q { margin: 0; font-size: 18px; font-weight: 800; color: var(--ink, #2C2620); line-height: 1.4; }',
      '.ls-sci-badge { align-self: flex-start; font-size: 12px; font-weight: 800; padding: 4px 10px; border-radius: 999px; background: var(--en-soft, #E6F6F2); color: var(--en, #2A8C7A); }',
      '.ls-sci-badge.done { background: #FFF5D6; color: #7A4E00; }',

      '.ls-sci-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }',
      '.ls-ex-back-btn { min-height: 52px; padding: 0 18px; border-radius: 999px; background: var(--surface-soft, #F9F2E7); border: 2px solid var(--border, #EFE5D6); font-size: 16px; font-weight: 800; color: var(--ink, #2C2620); }',
      '.ls-sci-steps-bar { display: flex; gap: 8px; }',
      '.ls-sci-step-pill { min-width: 44px; height: 44px; padding: 0 12px; border-radius: 999px; border: 2px solid var(--border, #EFE5D6); background: var(--surface, #FFFFFF); font-size: 14px; font-weight: 800; color: var(--ink-soft, #6E6256); }',
      '.ls-sci-step-pill.active { background: var(--en, #2A8C7A); border-color: var(--en, #2A8C7A); color: #FFFFFF; }',

      '.ls-sci-hero { width: 100%; max-height: 240px; min-height: 150px; border-radius: 18px; background: var(--surface-soft, #F9F2E7); border: 2px solid var(--border, #EFE5D6); display: flex; align-items: center; justify-content: center; overflow: hidden; font-size: 84px; padding: 10px; }',
      '.ls-sci-hero img { max-width: 100%; max-height: 220px; object-fit: contain; border-radius: 12px; }',
      '.ls-sci-step-box { background: var(--bg, #FFF9F0); border: 2px solid var(--border, #EFE5D6); border-radius: 18px; padding: 18px; display: flex; flex-direction: column; gap: 12px; }',
      '.ls-sci-step-title { margin: 0; font-size: 19px; font-weight: 900; color: var(--en, #2A8C7A); }',
      '.ls-sci-step-text { margin: 0; font-size: 19px; line-height: 1.6; color: var(--ink, #2C2620); font-weight: 600; }',
      '.ls-ex-speak-btn { align-self: flex-start; min-height: 52px; padding: 0 20px; border-radius: 999px; background: var(--yue-soft, #FFF0E8); border: 2px solid rgba(232,106,51,0.35); color: var(--yue, #E86A33); font-size: 16px; font-weight: 800; }',

      '.ls-sci-mission { background: linear-gradient(135deg, #EAF7EE, #F3FBF5); border: 2px solid #88C9A1; border-radius: 20px; padding: 20px; display: flex; flex-direction: column; gap: 12px; }',
      '.ls-sci-mission-head { font-size: 18px; font-weight: 900; color: #1E6B47; }',
      '.ls-sci-mission-body { margin: 0; font-size: 18px; font-weight: 700; color: var(--ink, #2C2620); line-height: 1.55; }',
      '.ls-sci-mission-btn { align-self: flex-start; min-height: 56px; padding: 0 26px; border-radius: 999px; background: #2A8C7A; color: #FFFFFF; font-size: 18px; font-weight: 900; box-shadow: 0 6px 16px rgba(42,140,122,0.28); }',
      '.ls-sci-mission-btn.done { background: #FFF5D6; color: #6B4400; border: 2px solid var(--gold, #F2B134); box-shadow: none; }',

      '.ls-ex-nav { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }',
      '.ls-ex-nav-btn { min-height: 54px; padding: 0 22px; border-radius: 999px; background: var(--surface, #FFFFFF); border: 2px solid var(--border, #EFE5D6); font-size: 17px; font-weight: 800; color: var(--ink, #2C2620); }',
      '.ls-ex-nav-btn.primary { background: var(--zh, #D98A16); border-color: var(--zh, #D98A16); color: #FFFFFF; }',
      '.ls-ex-nav-btn:disabled { opacity: 0.4; cursor: default; }',

      /* Habit: Feelings Weather Station */
      '.ls-feel-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(126px, 1fr)); gap: 12px; }',
      '.ls-feel-btn { min-height: 112px; padding: 14px 10px; border-radius: 20px; background: var(--bg, #FFF9F0); border: 3px solid var(--border, #EFE5D6); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; transition: transform 0.16s ease, border-color 0.16s ease, background 0.16s ease; }',
      '.ls-feel-btn:active { transform: scale(0.95); }',
      '.ls-feel-btn.selected { background: #FFF5D8; border-color: var(--gold, #F2B134); transform: translateY(-3px); box-shadow: 0 8px 20px rgba(242,177,52,0.24); }',
      '.ls-feel-emoji { font-size: 46px; line-height: 1; }',
      '.ls-feel-name { font-size: 18px; font-weight: 800; color: var(--ink, #2C2620); }',
      '.ls-feel-reply { background: var(--zh-soft, #FFF6E0); border: 2px solid #ECCB82; border-radius: 18px; padding: 18px; display: flex; flex-direction: column; gap: 10px; }',
      '.ls-feel-empathy { margin: 0; font-size: 20px; font-weight: 800; color: var(--ink, #2C2620); line-height: 1.5; }',
      '.ls-feel-coreg { margin: 0; font-size: 15px; color: var(--ink-soft, #6E6256); line-height: 1.55; padding-top: 8px; border-top: 2px dashed rgba(138,90,0,0.18); }',

      /* Habit: Bubble Breathing Guide */
      '.ls-breath-stage { display: flex; flex-direction: column; align-items: center; gap: 18px; padding: 14px 0 8px; }',
      '.ls-breath-ring { width: 230px; height: 230px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, rgba(255,255,255,0.9), rgba(230,246,242,0.6)); border: 3px dashed rgba(42,140,122,0.28); display: flex; align-items: center; justify-content: center; }',
      '.ls-breath-bubble { width: 112px; height: 112px; border-radius: 50%; background: radial-gradient(circle at 32% 28%, #FFFFFF 0%, #B8EFE3 38%, #63C7B5 78%, #2A8C7A 100%); box-shadow: 0 10px 28px rgba(42,140,122,0.25), inset 0 0 18px rgba(255,255,255,0.75); display: flex; align-items: center; justify-content: center; font-size: 36px; transform: scale(1); transition: transform 4s ease-in-out; }',
      '.ls-breath-cue { font-size: 24px; font-weight: 900; color: var(--en, #2A8C7A); text-align: center; min-height: 36px; }',
      '.ls-breath-cycles { display: flex; gap: 10px; font-size: 24px; }',
      '.ls-breath-controls { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; }',

      /* Habit: Visual Routine Checklist */
      '.ls-rt-list { display: flex; flex-direction: column; gap: 12px; }',
      '.ls-rt-item { min-height: 68px; padding: 12px 18px; border-radius: 18px; background: var(--bg, #FFF9F0); border: 2px solid var(--border, #EFE5D6); display: flex; align-items: center; gap: 14px; text-align: left; transition: all 0.16s ease; }',
      '.ls-rt-item:active { transform: scale(0.99); }',
      '.ls-rt-item.checked { background: var(--en-soft, #E6F6F2); border-color: var(--en, #2A8C7A); }',
      '.ls-rt-box { width: 36px; height: 36px; border-radius: 12px; border: 3px solid #D3C3AB; background: #FFFFFF; display: inline-flex; align-items: center; justify-content: center; font-size: 22px; font-weight: 900; color: #FFFFFF; flex-shrink: 0; }',
      '.ls-rt-item.checked .ls-rt-box { background: var(--en, #2A8C7A); border-color: var(--en, #2A8C7A); }',
      '.ls-rt-emoji { font-size: 34px; flex-shrink: 0; }',
      '.ls-rt-label { font-size: 19px; font-weight: 800; color: var(--ink, #2C2620); flex: 1; }',
      '.ls-rt-item.checked .ls-rt-label { color: #196154; }',
      '.ls-rt-banner { padding: 16px; border-radius: 18px; background: #FFF5D6; border: 2px solid var(--gold, #F2B134); font-size: 19px; font-weight: 900; color: #5C3A00; text-align: center; }',

      /* Focus: Pattern, Odd-One-Out, Memory Pair */
      '.ls-fo-seq { display: flex; align-items: center; justify-content: center; gap: 10px; flex-wrap: wrap; padding: 12px; border-radius: 18px; background: var(--bg, #FFF9F0); border: 2px solid var(--border, #EFE5D6); }',
      '.ls-fo-tile { width: 66px; height: 66px; border-radius: 16px; background: var(--surface, #FFFFFF); border: 2px solid var(--border, #EFE5D6); display: inline-flex; align-items: center; justify-content: center; font-size: 36px; box-shadow: var(--shadow-sm, 0 4px 12px rgba(72,50,24,0.06)); }',
      '.ls-fo-tile.slot { border: 3px dashed var(--yue, #E86A33); background: var(--yue-soft, #FFF0E8); color: var(--yue, #E86A33); font-weight: 900; }',
      '.ls-fo-tile.slot.filled { border-style: solid; border-color: var(--en, #2A8C7A); background: var(--en-soft, #E6F6F2); animation: ls-ex-pop 0.35s ease; }',
      '@keyframes ls-ex-pop { 0% { transform: scale(0.85); } 60% { transform: scale(1.08); } 100% { transform: scale(1); } }',

      '.ls-fo-choices { display: flex; justify-content: center; gap: 14px; flex-wrap: wrap; }',
      '.ls-fo-choice { min-width: 78px; min-height: 78px; padding: 10px 18px; border-radius: 20px; background: var(--surface, #FFFFFF); border: 3px solid var(--border, #EFE5D6); font-size: 38px; box-shadow: var(--shadow-sm, 0 4px 12px rgba(72,50,24,0.07)); transition: transform 0.16s ease, border-color 0.16s ease; }',
      '.ls-fo-choice:active { transform: scale(0.94); }',
      '.ls-fo-choice.right { border-color: var(--en, #2A8C7A); background: var(--en-soft, #E6F6F2); }',
      '.ls-fo-choice.nudge { animation: ls-ex-wiggle 0.36s ease; }',
      '@keyframes ls-ex-wiggle { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }',

      '.ls-fo-odd-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; max-width: 520px; width: 100%; margin: 0 auto; }',
      '.ls-fo-odd-card { min-height: 132px; padding: 16px; border-radius: 20px; background: var(--bg, #FFF9F0); border: 3px solid var(--border, #EFE5D6); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; transition: transform 0.16s ease, border-color 0.16s ease; }',
      '.ls-fo-odd-card:active { transform: scale(0.96); }',
      '.ls-fo-odd-card.right { background: #FFF5D6; border-color: var(--gold, #F2B134); box-shadow: 0 8px 20px rgba(242,177,52,0.25); }',
      '.ls-fo-odd-card img { max-width: 90px; max-height: 82px; object-fit: contain; }',
      '.ls-fo-odd-emoji { font-size: 52px; line-height: 1; }',
      '.ls-fo-odd-label { font-size: 16px; font-weight: 800; color: var(--ink, #2C2620); }',

      /* Memory Pair 8-Card 3D Flip Board */
      '.ls-mem-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; max-width: 560px; width: 100%; margin: 0 auto; }',
      '.ls-mem-card { perspective: 700px; -webkit-perspective: 700px; aspect-ratio: 1 / 1; min-height: 76px; padding: 0; background: transparent; border: none; }',
      '.ls-mem-inner { position: relative; width: 100%; height: 100%; transform-style: preserve-3d; -webkit-transform-style: preserve-3d; transition: transform 0.42s ease; }',
      '.ls-mem-card.flipped .ls-mem-inner, .ls-mem-card.matched .ls-mem-inner { transform: rotateY(180deg); }',
      '.ls-mem-face { position: absolute; inset: 0; border-radius: 18px; backface-visibility: hidden; -webkit-backface-visibility: hidden; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; box-shadow: var(--shadow-sm, 0 4px 12px rgba(72,50,24,0.08)); }',
      '.ls-mem-back { background: linear-gradient(135deg, #FFE8C2, #F8D396); border: 3px solid #E5B973; font-size: 30px; color: #8A5A00; }',
      '.ls-mem-front { background: var(--surface, #FFFFFF); border: 3px solid var(--border, #EFE5D6); transform: rotateY(180deg); font-size: 40px; }',
      '.ls-mem-card.matched .ls-mem-front { background: #FFF7DE; border-color: var(--gold, #F2B134); }',
      '.ls-mem-front-lbl { font-size: 12px; font-weight: 800; color: var(--ink-soft, #6E6256); }',

      '.ls-ex-feedback { padding: 14px 18px; border-radius: 16px; font-size: 18px; font-weight: 800; text-align: center; line-height: 1.5; }',
      '.ls-ex-feedback.hint { background: #FFF6E0; border: 2px solid #ECCB82; color: #7A4E00; }',
      '.ls-ex-feedback.great { background: var(--en-soft, #E6F6F2); border: 2px solid var(--en, #2A8C7A); color: #196154; }',

      '.ls-ex-tip { margin-top: 16px; background: var(--surface-soft, #F9F2E7); border: 2px solid var(--border, #EFE5D6); border-radius: 16px; padding: 12px 16px; }',
      '.ls-ex-tip summary { font-size: 15px; font-weight: 800; color: var(--ink-soft, #6E6256); cursor: pointer; list-style: none; }',
      '.ls-ex-tip summary::-webkit-details-marker { display: none; }',
      '.ls-ex-tip-body { margin: 8px 0 0; font-size: 15px; color: var(--ink, #2C2620); line-height: 1.6; }',

      '@media (max-width: 520px) { .ls-mem-grid { gap: 8px; } .ls-mem-front { font-size: 32px; } .ls-fo-tile { width: 56px; height: 56px; font-size: 30px; } }'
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

  function appendParentTip(parentEl, tipText, lang) {
    if (!tipText) return;
    var details = document.createElement('details');
    details.className = 'ls-ex-tip';
    details.open = true;
    var summary = document.createElement('summary');
    summary.textContent = lang === 'en' ? '💡 Parent Tip' : (lang === 'yue' ? '💡 親子提示' : '💡 亲子提示');
    var body = document.createElement('p');
    body.className = 'ls-ex-tip-body';
    body.textContent = tipText;
    details.appendChild(summary);
    details.appendChild(body);
    parentEl.appendChild(details);
  }

  function todayStamp() {
    var d = new Date();
    var m = String(d.getMonth() + 1);
    var day = String(d.getDate());
    return d.getFullYear() + '-' + (m.length < 2 ? '0' + m : m) + '-' + (day.length < 2 ? '0' + day : day);
  }

  /* ==================== 1. SCIENCE EXPLORER ==================== */
  function renderScience(wrap, activities, ctx) {
    var lang = getLang(ctx);
    var cards = [];
    for (var i = 0; i < activities.length; i++) {
      var act = activities[i];
      if (!act) continue;
      var rounds = Array.isArray(act.rounds) ? act.rounds : [];
      for (var r = 0; r < rounds.length; r++) {
        cards.push({ activity: act, round: rounds[r], key: (act.id || ('sci-' + i)) + ':' + r });
      }
    }

    if (!cards.length) {
      var empty = document.createElement('div');
      empty.className = 'ls-ex-empty';
      empty.textContent = lang === 'en' ? 'No science curiosity cards yet.' : '暂时还没有科学小探索卡片哦～';
      wrap.appendChild(empty);
      return;
    }

    var state = {
      selectedIdx: -1,
      stepIdx: 0,
      doneMissions: {},
      startMs: Date.now()
    };

    function render() {
      wrap.innerHTML = '';
      var curLang = getLang(ctx);

      if (state.selectedIdx < 0) {
        var grid = document.createElement('div');
        grid.className = 'ls-sci-grid';

        for (var c = 0; c < cards.length; c++) {
          (function (idx) {
            var item = cards[idx];
            var rd = item.round;
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'ls-sci-item';

            var thumb = document.createElement('div');
            thumb.className = 'ls-sci-thumb';
            if (rd.image && isSafeAssetUrl(rd.image)) {
              var im = document.createElement('img');
              im.src = rd.image;
              im.alt = '';
              im.onerror = function () { thumb.textContent = rd.emoji || '🔍'; };
              thumb.appendChild(im);
            } else {
              thumb.textContent = rd.emoji || '🔍';
            }
            btn.appendChild(thumb);

            var qEl = document.createElement('h3');
            qEl.className = 'ls-sci-q';
            qEl.textContent = pickText(ctx, rd.question || rd.title || item.activity.title, 'Why?');
            btn.appendChild(qEl);

            var badge = document.createElement('span');
            var done = !!state.doneMissions[item.key];
            badge.className = 'ls-sci-badge' + (done ? ' done' : '');
            badge.textContent = done
              ? (curLang === 'en' ? '🌟 Mission Completed' : (curLang === 'yue' ? '🌟 小任務已完成' : '🌟 小任务已完成'))
              : (curLang === 'en' ? '🔬 3-Step Explorer' : (curLang === 'yue' ? '🔬 三步小探索' : '🔬 三步小探索'));
            btn.appendChild(badge);

            btn.addEventListener('click', function () {
              state.selectedIdx = idx;
              state.stepIdx = 0;
              state.startMs = Date.now();
              render();
            });
            grid.appendChild(btn);
          })(c);
        }

        wrap.appendChild(grid);
        return;
      }

      // 3-step Curiosity Explorer detail view
      var current = cards[state.selectedIdx];
      var round = current.round;
      var steps = Array.isArray(round.steps) && round.steps.length ? round.steps : [
        { title: { zh: '看一看', yue: '睇一睇', en: 'Look Closely' }, text: round.question || round.prompt || '' }
      ];
      if (state.stepIdx >= steps.length) state.stepIdx = steps.length - 1;
      var step = steps[state.stepIdx];
      var isFinalStep = state.stepIdx === steps.length - 1;

      var card = document.createElement('div');
      card.className = 'ls-ex-card';

      // Top bar: Back + Step pills
      var top = document.createElement('div');
      top.className = 'ls-sci-top';

      var backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'ls-ex-back-btn';
      backBtn.textContent = curLang === 'en' ? '⬅ All Questions' : (curLang === 'yue' ? '⬅ 返回問題列表' : '⬅ 返回问题列表');
      backBtn.addEventListener('click', function () {
        state.selectedIdx = -1;
        render();
      });
      top.appendChild(backBtn);

      var bar = document.createElement('div');
      bar.className = 'ls-sci-steps-bar';
      for (var s = 0; s < steps.length; s++) {
        (function (sIdx) {
          var pill = document.createElement('button');
          pill.type = 'button';
          pill.className = 'ls-sci-step-pill' + (sIdx === state.stepIdx ? ' active' : '');
          pill.textContent = (curLang === 'en' ? 'Step ' : '第 ') + (sIdx + 1) + (curLang === 'en' ? '' : ' 步');
          pill.addEventListener('click', function () {
            state.stepIdx = sIdx;
            render();
          });
          bar.appendChild(pill);
        })(s);
      }
      top.appendChild(bar);
      card.appendChild(top);

      // Question title
      var qTitle = document.createElement('h2');
      qTitle.style.margin = '0';
      qTitle.style.fontSize = '23px';
      qTitle.style.fontWeight = '900';
      qTitle.textContent = pickText(ctx, round.question || round.title || current.activity.title, '');
      card.appendChild(qTitle);

      // Hero illustration
      var hero = document.createElement('div');
      hero.className = 'ls-sci-hero';
      var heroImg = (step && step.image) || round.image;
      if (heroImg && isSafeAssetUrl(heroImg)) {
        var img = document.createElement('img');
        img.src = heroImg;
        img.alt = '';
        img.onerror = function () { hero.textContent = (step && step.emoji) || round.emoji || '🔍'; };
        hero.appendChild(img);
      } else {
        hero.textContent = (step && step.emoji) || round.emoji || '🔍';
      }
      card.appendChild(hero);

      // Step content box with Read Aloud
      var stepBox = document.createElement('div');
      stepBox.className = 'ls-sci-step-box';
      var stepTitleText = (typeof step === 'object' && step.title) ? pickText(ctx, step.title, '') : '';
      var stepBodyText = (typeof step === 'object') ? pickText(ctx, step.text || step.body || step.content || step, '') : String(step);

      if (stepTitleText) {
        var stEl = document.createElement('h3');
        stEl.className = 'ls-sci-step-title';
        stEl.textContent = stepTitleText;
        stepBox.appendChild(stEl);
      }
      var sbEl = document.createElement('p');
      sbEl.className = 'ls-sci-step-text';
      sbEl.textContent = stepBodyText;
      stepBox.appendChild(sbEl);

      var readBtn = document.createElement('button');
      readBtn.type = 'button';
      readBtn.className = 'ls-ex-speak-btn';
      readBtn.textContent = curLang === 'en' ? '🔊 Read Aloud' : (curLang === 'yue' ? '🔊 朗讀呢一步' : '🔊 朗读这一步');
      readBtn.addEventListener('click', function () {
        doSpeak(ctx, (stepTitleText ? stepTitleText + '。' : '') + stepBodyText, curLang);
      });
      stepBox.appendChild(readBtn);
      card.appendChild(stepBox);

      // At Step 3 (final step): Screen-to-Real Offline Mission Card
      var missionText = pickText(ctx, round.offline_mission || round.mission, '');
      if (isFinalStep && missionText) {
        var missionCard = document.createElement('div');
        missionCard.className = 'ls-sci-mission';

        var mHead = document.createElement('div');
        mHead.className = 'ls-sci-mission-head';
        mHead.textContent = curLang === 'en'
          ? '🌿 Offline Mission (Screen-to-Real)'
          : (curLang === 'yue' ? '🌿 現實小任務（離開螢幕試一試）' : '🌿 现实小任务（离开屏幕试一试）');
        missionCard.appendChild(mHead);

        var mBody = document.createElement('p');
        mBody.className = 'ls-sci-mission-body';
        mBody.textContent = missionText;
        missionCard.appendChild(mBody);

        var mRow = document.createElement('div');
        mRow.style.display = 'flex';
        mRow.style.gap = '10px';
        mRow.style.flexWrap = 'wrap';

        var mSpeak = document.createElement('button');
        mSpeak.type = 'button';
        mSpeak.className = 'ls-ex-speak-btn';
        mSpeak.textContent = curLang === 'en' ? '🔊 Hear Mission' : (curLang === 'yue' ? '🔊 聽小任務' : '🔊 听小任务');
        mSpeak.addEventListener('click', function () {
          doSpeak(ctx, missionText, curLang);
        });
        mRow.appendChild(mSpeak);

        var isMissionDone = !!state.doneMissions[current.key];
        var mDoneBtn = document.createElement('button');
        mDoneBtn.type = 'button';
        mDoneBtn.className = 'ls-sci-mission-btn' + (isMissionDone ? ' done' : '');
        mDoneBtn.textContent = isMissionDone
          ? (curLang === 'en' ? '🌟 Mission Done!' : (curLang === 'yue' ? '🌟 已經完成啦！' : '🌟 已经完成啦！'))
          : (curLang === 'en' ? '🌿 We Did It!' : (curLang === 'yue' ? '🌿 我哋完成咗！' : '🌿 我们完成了！'));
        mDoneBtn.addEventListener('click', function () {
          var already = !!state.doneMissions[current.key];
          state.doneMissions[current.key] = true;
          var praise = curLang === 'en'
            ? 'Awesome young scientist! Real-world mission complete!'
            : (curLang === 'yue' ? '小小科學家真係叻！現實小任務完成啦！' : '小小科学家真棒！现实小任务完成啦！');
          doSpeak(ctx, praise, curLang);
          if (ctx && typeof ctx.toast === 'function') ctx.toast('🌿 ' + praise);
          if (!already && ctx && typeof ctx.track === 'function') {
            var elapsed = Math.max(1, Math.round((Date.now() - state.startMs) / 1000));
            ctx.track(current.activity.id || current.key, 'offline_mission_done', elapsed, 'science');
          }
          render();
          if (ctx && typeof ctx.onNaturalStopPoint === 'function') {
            ctx.onNaturalStopPoint();
          }
        });
        mRow.appendChild(mDoneBtn);
        missionCard.appendChild(mRow);
        card.appendChild(missionCard);
      }

      // Step Navigation
      var nav = document.createElement('div');
      nav.className = 'ls-ex-nav';
      var prevStep = document.createElement('button');
      prevStep.type = 'button';
      prevStep.className = 'ls-ex-nav-btn';
      prevStep.textContent = curLang === 'en' ? '⬅ Prev Step' : (curLang === 'yue' ? '⬅ 上一步' : '⬅ 上一步');
      prevStep.disabled = state.stepIdx <= 0;
      prevStep.addEventListener('click', function () {
        if (state.stepIdx > 0) { state.stepIdx--; render(); }
      });

      var nextStep = document.createElement('button');
      nextStep.type = 'button';
      nextStep.className = 'ls-ex-nav-btn primary';
      nextStep.textContent = curLang === 'en' ? 'Next Step ➡' : (curLang === 'yue' ? '下一步 ➡' : '下一步 ➡');
      nextStep.disabled = isFinalStep;
      nextStep.addEventListener('click', function () {
        if (state.stepIdx < steps.length - 1) { state.stepIdx++; render(); }
      });

      nav.appendChild(prevStep);
      nav.appendChild(nextStep);
      card.appendChild(nav);
      wrap.appendChild(card);

      appendParentTip(wrap, pickText(ctx, round.parent_tip || current.activity.parent_tip, ''), curLang);
    }

    render();
  }

  /* ==================== 2. HABIT & FEELINGS ==================== */
  var DEFAULT_FEELINGS = [
    {
      id: 'happy', emoji: '☀️',
      label: { zh: '开心', yue: '開心', en: 'Happy' },
      response: {
        zh: '你今天像温暖的小太阳一样开心呀！把这份快乐分享给身边的人吧。',
        yue: '你今日好似暖笠笠嘅太陽公公咁開心喎！同爸爸媽媽分享下咩事咁開心啦。',
        en: 'You are shining like a warm sun today! What made you smile?'
      },
      parent_tip: {
        zh: '和孩子具体聊一聊『刚刚发生什么事让你这么开心』，帮他记住积极情绪。',
        yue: '同小朋友傾下『頭先發生咩事令你咁開心』，幫佢記住正面情緒。',
        en: 'Ask what specific moment felt good to help build emotional vocabulary.'
      }
    },
    {
      id: 'sad', emoji: '🌧️',
      label: { zh: '难过', yue: '難過', en: 'Sad' },
      response: {
        zh: '心里下起小雨也没关系，抱抱你。想哭或者想靠一靠的时候，爸爸妈妈都在这里。',
        yue: '心入面落毛毛雨都唔緊要，攬攬你。想喊或者想挨住爸爸媽媽嘅時候，我哋一直喺度。',
        en: 'It is okay to feel rainy inside. Here is a big warm hug whenever you need one.'
      },
      parent_tip: {
        zh: '先共情接纳再安抚：不说『不许哭』，而是说『我看到你现在有点难过，我陪着你』。',
        yue: '先共情接納再安撫：唔好講『唔准喊』，試下講『我見到你依家有啲唔開心，我陪住你』。',
        en: 'Validate before problem-solving: sit quietly and offer a hug.'
      }
    },
    {
      id: 'angry', emoji: '⛈️',
      label: { zh: '生气', yue: '嬲嬲', en: 'Angry' },
      response: {
        zh: '心里好像打起小雷声了！生气是正常的感觉，我们一起吹三个慢泡泡，让小雷声变轻吧。',
        yue: '心入面好似打雷咁喎！嬲係正常嘅感覺，我哋一齊吹三個慢泡泡，等雷聲慢慢變細啦。',
        en: 'Storm clouds feel big! Anger is okay—let us blow three slow bubbles together.'
      },
      parent_tip: {
        zh: '情绪激动时引导孩子切换到『泡泡呼吸』，等身体平静后再讨论刚才发生了什么。',
        yue: '情緒激動時引導小朋友去玩『泡泡呼吸』，等身體平靜落嚟再傾。',
        en: 'Invite your child to try Bubble Breathing first, then talk once calm.'
      }
    },
    {
      id: 'shy', emoji: '☁️',
      label: { zh: '害羞', yue: '怕醜', en: 'Shy' },
      response: {
        zh: '像害羞的小云朵躲在后面，也没关系哦！慢慢来，等你准备好了再打招呼。',
        yue: '好似怕醜嘅雲仔匿喺後面，都唔緊要呀！慢慢嚟，等你準備好先再揮揮手。',
        en: 'Like a soft cloud taking its time—no rush at all, say hello whenever you feel ready.'
      },
      parent_tip: {
        zh: '不要强迫孩子立刻大声打招呼，允许他先挥挥手或轻轻点头，保护安全感。',
        yue: '唔好催小朋友即刻大聲叫人，畀佢先揮揮手或者點點頭，保護安全感。',
        en: 'Allow gentle greetings like a wave or smile without pressure.'
      }
    },
    {
      id: 'proud', emoji: '🌈',
      label: { zh: '骄傲', yue: '自豪', en: 'Proud' },
      response: {
        zh: '哇！心里升起了一道漂亮的彩虹！你认真努力的样子真棒！',
        yue: '嘩！心入面出現咗一條靚靚彩虹！你咁認真努力真係好叻呀！',
        en: 'A bright rainbow! You worked so hard and can feel proud of yourself!'
      },
      parent_tip: {
        zh: '夸奖具体努力过程（如『你坚持把积木搭稳了』），比单纯夸『真聪明』更有力量。',
        yue: '讚小朋友嘅努力過程（例如『你堅持整理好玩具』），比淨係讚『聰明』更有力量。',
        en: 'Praise the effort and process rather than just the outcome.'
      }
    }
  ];

  var DEFAULT_ROUTINE_ITEMS = [
    { id: 'brush', emoji: '🪥', label: { zh: '认真刷刷小牙齿', yue: '認真刷刷小牙齒', en: 'Brush Teeth' } },
    { id: 'wash',  emoji: '🧼', label: { zh: '洗洗手和洗洗脸', yue: '洗洗手同埋洗面', en: 'Wash Hands & Face' } },
    { id: 'water', emoji: '💧', label: { zh: '喝一杯温水', yue: '飲一杯暖水', en: 'Drink Water' } },
    { id: 'toys',  emoji: '🧸', label: { zh: '把玩具送回家', yue: '送玩具返屋企', en: 'Tidy Up Toys' } },
    { id: 'book',  emoji: '📖', label: { zh: '读一本喜欢的绘本', yue: '睇一本鍾意嘅繪本', en: 'Read a Story' } }
  ];

  function renderHabit(wrap, activities, ctx) {
    // Collect rounds by kind: feelings, breathing, routine
    var entries = [];
    for (var i = 0; i < activities.length; i++) {
      var act = activities[i];
      if (!act) continue;
      var rounds = Array.isArray(act.rounds) ? act.rounds : [];
      for (var r = 0; r < rounds.length; r++) {
        var rd = rounds[r] || {};
        var kind = rd.kind || rd.round_type || rd.type || 'routine';
        entries.push({ kind: kind, activity: act, round: rd, key: (act.id || ('hab-' + i)) + ':' + r });
      }
    }

    // Ensure all 3 interactive kinds exist if activities didn't list one
    var hasKind = {};
    for (var e = 0; e < entries.length; e++) hasKind[entries[e].kind] = true;
    if (!hasKind.feelings) entries.push({ kind: 'feelings', activity: { id: 'habit-feelings' }, round: { kind: 'feelings' }, key: 'default:feelings' });
    if (!hasKind.breathing) entries.push({ kind: 'breathing', activity: { id: 'habit-breathing' }, round: { kind: 'breathing' }, key: 'default:breathing' });
    if (!hasKind.routine) entries.push({ kind: 'routine', activity: { id: 'habit-routine' }, round: { kind: 'routine' }, key: 'default:routine' });

    var state = {
      tabIdx: 0,
      selectedFeelingId: null,
      breathRunning: false,
      breathPhase: 'idle', // idle | inhale | hold | exhale | done
      breathCycle: 0,
      breathTimer: null,
      tracked: {},
      startMs: Date.now()
    };

    function stopBreathing() {
      if (state.breathTimer) {
        window.clearTimeout(state.breathTimer);
        state.breathTimer = null;
      }
      state.breathRunning = false;
    }

    activeCleanup = stopBreathing;

    function tabLabel(entry, lang) {
      var custom = pickText(ctx, entry.round.title, '');
      if (custom) return custom;
      if (entry.kind === 'feelings') return lang === 'en' ? '🌤️ Feelings Weather' : (lang === 'yue' ? '🌤️ 情緒天氣站' : '🌤️ 情绪天气站');
      if (entry.kind === 'breathing') return lang === 'en' ? '🫧 Bubble Breathing' : (lang === 'yue' ? '🫧 泡泡深呼吸' : '🫧 泡泡深呼吸');
      return lang === 'en' ? '✅ Daily Routine' : (lang === 'yue' ? '✅ 每日小習慣' : '✅ 每日小习惯');
    }

    function routineStorageKey(entry) {
      var cid = (ctx && typeof ctx.getChildId === 'function') ? ctx.getChildId() : 'kid-1';
      return 'littlestudy_routine_' + todayStamp() + '_' + cid + '_' + entry.key;
    }

    function loadRoutineChecks(entry) {
      try {
        return JSON.parse(localStorage.getItem(routineStorageKey(entry)) || '{}') || {};
      } catch (err) {
        return {};
      }
    }

    function saveRoutineChecks(entry, map) {
      try {
        localStorage.setItem(routineStorageKey(entry), JSON.stringify(map));
      } catch (err) {}
    }

    function trackHabitOnce(entry, triggerStop) {
      if (!state.tracked[entry.key]) {
        state.tracked[entry.key] = true;
        var elapsed = Math.max(1, Math.round((Date.now() - state.startMs) / 1000));
        if (ctx && typeof ctx.track === 'function') {
          ctx.track(entry.activity.id || entry.key, 'activity_complete', elapsed, 'habit');
        }
      }
      if (triggerStop && ctx && typeof ctx.onNaturalStopPoint === 'function') {
        ctx.onNaturalStopPoint();
      }
    }

    function render() {
      wrap.innerHTML = '';
      var lang = getLang(ctx);

      var tabs = document.createElement('div');
      tabs.className = 'ls-ex-tabs';
      for (var i = 0; i < entries.length; i++) {
        (function (idx) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ls-ex-tab' + (idx === state.tabIdx ? ' active' : '');
          btn.textContent = tabLabel(entries[idx], lang);
          btn.addEventListener('click', function () {
            stopBreathing();
            state.breathPhase = 'idle';
            state.breathCycle = 0;
            state.tabIdx = idx;
            state.startMs = Date.now();
            render();
          });
          tabs.appendChild(btn);
        })(i);
      }
      wrap.appendChild(tabs);

      var entry = entries[state.tabIdx] || entries[0];
      var rd = entry.round;
      var card = document.createElement('div');
      card.className = 'ls-ex-card';

      if (entry.kind === 'feelings') {
        renderFeelingsCard(card, entry, rd, lang);
      } else if (entry.kind === 'breathing') {
        renderBreathingCard(card, entry, rd, lang);
      } else {
        renderRoutineCard(card, entry, rd, lang);
      }

      wrap.appendChild(card);
      appendParentTip(wrap, pickText(ctx, rd.parent_tip || entry.activity.parent_tip, ''), lang);
    }

    function renderFeelingsCard(card, entry, rd, lang) {
      var heading = document.createElement('h2');
      heading.style.margin = '0';
      heading.style.fontSize = '22px';
      heading.style.fontWeight = '900';
      heading.textContent = pickText(ctx, rd.prompt, lang === 'en'
        ? 'How does your heart weather feel today?'
        : (lang === 'yue' ? '今日心入面係咩天氣呀？點一點話我知：' : '今天心里是什么天气呀？点一点告诉我：'));
      card.appendChild(heading);

      var options = (Array.isArray(rd.options) && rd.options.length)
        ? rd.options
        : (Array.isArray(rd.feelings) && rd.feelings.length ? rd.feelings : DEFAULT_FEELINGS);

      var grid = document.createElement('div');
      grid.className = 'ls-feel-grid';
      var chosenObj = null;

      for (var i = 0; i < options.length; i++) {
        (function (opt, idx) {
          var oid = opt.id || ('f-' + idx);
          var selected = state.selectedFeelingId === oid;
          if (selected) chosenObj = opt;

          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ls-feel-btn' + (selected ? ' selected' : '');

          var em = document.createElement('span');
          em.className = 'ls-feel-emoji';
          em.textContent = opt.emoji || '☀️';
          var nm = document.createElement('span');
          nm.className = 'ls-feel-name';
          nm.textContent = pickText(ctx, opt.label || opt.name, '');

          btn.appendChild(em);
          btn.appendChild(nm);
          btn.addEventListener('click', function () {
            state.selectedFeelingId = oid;
            var empathy = pickText(ctx, opt.response || opt.empathy, '');
            doSpeak(ctx, empathy || pickText(ctx, opt.label || opt.name, ''), lang);
            trackHabitOnce(entry, false);
            render();
          });
          grid.appendChild(btn);
        })(options[i], i);
      }
      card.appendChild(grid);

      if (chosenObj) {
        var reply = document.createElement('div');
        reply.className = 'ls-feel-reply';
        var emp = document.createElement('p');
        emp.className = 'ls-feel-empathy';
        var empText = pickText(ctx, chosenObj.response || chosenObj.empathy, '');
        emp.textContent = (chosenObj.emoji || '💛') + ' ' + empText;
        reply.appendChild(emp);

        var spk = document.createElement('button');
        spk.type = 'button';
        spk.className = 'ls-ex-speak-btn';
        spk.textContent = lang === 'en' ? '🔊 Hear Again' : (lang === 'yue' ? '🔊 再聽一次' : '🔊 再听一次');
        spk.addEventListener('click', function () {
          doSpeak(ctx, empText, lang);
        });
        reply.appendChild(spk);

        var coregText = pickText(ctx, chosenObj.parent_tip || chosenObj.coregulation_tip, '');
        if (coregText) {
          var cr = document.createElement('p');
          cr.className = 'ls-feel-coreg';
          cr.textContent = (lang === 'en' ? '💡 Parent Co-Regulation: ' : (lang === 'yue' ? '💡 家長共情提示：' : '💡 家长共情提示：')) + coregText;
          reply.appendChild(cr);
        }
        card.appendChild(reply);
      }
    }

    function renderBreathingCard(card, entry, rd, lang) {
      var totalCycles = parseInt(rd.cycles, 10) || 3;
      var inhaleSec = parseInt(rd.inhale_sec, 10) || 4;
      var holdSec = parseInt(rd.hold_sec, 10) || 2;
      var exhaleSec = parseInt(rd.exhale_sec, 10) || 4;

      var heading = document.createElement('h2');
      heading.style.margin = '0';
      heading.style.fontSize = '22px';
      heading.style.fontWeight = '900';
      heading.style.textAlign = 'center';
      heading.textContent = pickText(ctx, rd.prompt, lang === 'en'
        ? 'Bubble Breathing: Inhale slowly, pause, and blow a big calm bubble'
        : (lang === 'yue' ? '泡泡深呼吸：跟住泡泡慢慢吸氣、停一停、輕輕呼氣' : '泡泡深呼吸：跟着泡泡慢慢吸气、停一停、轻轻呼气'));
      card.appendChild(heading);

      var stage = document.createElement('div');
      stage.className = 'ls-breath-stage';

      var ring = document.createElement('div');
      ring.className = 'ls-breath-ring';
      var bubble = document.createElement('div');
      bubble.className = 'ls-breath-bubble';
      bubble.textContent = '🫧';
      ring.appendChild(bubble);
      stage.appendChild(ring);

      var cueEl = document.createElement('div');
      cueEl.className = 'ls-breath-cue';
      stage.appendChild(cueEl);

      var cyclesEl = document.createElement('div');
      cyclesEl.className = 'ls-breath-cycles';
      stage.appendChild(cyclesEl);

      function updateBreathVisual() {
        cyclesEl.innerHTML = '';
        for (var c = 0; c < totalCycles; c++) {
          var sp = document.createElement('span');
          sp.textContent = c < state.breathCycle ? '🌟' : '🫧';
          cyclesEl.appendChild(sp);
        }
        if (state.breathPhase === 'inhale') {
          bubble.style.transitionDuration = inhaleSec + 's';
          bubble.style.transform = 'scale(1.85)';
          cueEl.textContent = lang === 'en' ? 'Breathe in slowly...' : (lang === 'yue' ? '慢慢吸氣...' : '慢慢吸气...');
        } else if (state.breathPhase === 'hold') {
          bubble.style.transitionDuration = '0.3s';
          bubble.style.transform = 'scale(1.85)';
          cueEl.textContent = lang === 'en' ? 'Hold gently...' : (lang === 'yue' ? '輕輕停一停...' : '轻轻停住...');
        } else if (state.breathPhase === 'exhale') {
          bubble.style.transitionDuration = exhaleSec + 's';
          bubble.style.transform = 'scale(1)';
          cueEl.textContent = lang === 'en' ? 'Blow the bubble out...' : (lang === 'yue' ? '緩緩呼氣，吹出大泡泡...' : '缓缓呼气，吹出大泡泡...');
        } else if (state.breathPhase === 'done') {
          bubble.style.transitionDuration = '0.6s';
          bubble.style.transform = 'scale(1.15)';
          cueEl.textContent = lang === 'en' ? '🌟 Calm and peaceful!' : (lang === 'yue' ? '🌟 身體變得輕鬆又平靜啦！' : '🌟 身体变得轻松又平静啦！');
        } else {
          bubble.style.transitionDuration = '0.5s';
          bubble.style.transform = 'scale(1)';
          cueEl.textContent = lang === 'en' ? 'Tap Start to breathe together' : (lang === 'yue' ? '點一下開始，一齊吹慢泡泡' : '点一下开始，一起吹慢泡泡');
        }
      }

      function stepPhase(phase) {
        if (!state.breathRunning) return;
        state.breathPhase = phase;
        updateBreathVisual();

        if (phase === 'inhale') {
          doSpeak(ctx, lang === 'en' ? 'Breathe in slowly' : (lang === 'yue' ? '慢慢吸氣' : '慢慢吸气'), lang);
          state.breathTimer = window.setTimeout(function () { stepPhase('hold'); }, inhaleSec * 1000);
        } else if (phase === 'hold') {
          doSpeak(ctx, lang === 'en' ? 'Hold gently' : (lang === 'yue' ? '輕輕停一停' : '轻轻停住'), lang);
          state.breathTimer = window.setTimeout(function () { stepPhase('exhale'); }, holdSec * 1000);
        } else if (phase === 'exhale') {
          doSpeak(ctx, lang === 'en' ? 'Breathe out softly' : (lang === 'yue' ? '緩緩呼氣' : '缓缓呼气'), lang);
          state.breathTimer = window.setTimeout(function () {
            state.breathCycle++;
            if (state.breathCycle >= totalCycles) {
              state.breathRunning = false;
              state.breathPhase = 'done';
              updateBreathVisual();
              startBtn.textContent = lang === 'en' ? '🫧 Breathe Again' : (lang === 'yue' ? '🫧 再做一次' : '🫧 再做一次');
              var finishMsg = lang === 'en'
                ? 'Wonderful calm breathing!'
                : (lang === 'yue' ? '呼，身體變得輕鬆又平靜啦！' : '呼，身体变得轻松又平静啦！');
              doSpeak(ctx, finishMsg, lang);
              trackHabitOnce(entry, true);
            } else {
              stepPhase('inhale');
            }
          }, exhaleSec * 1000);
        }
      }

      var controls = document.createElement('div');
      controls.className = 'ls-breath-controls';

      var startBtn = document.createElement('button');
      startBtn.type = 'button';
      startBtn.className = 'ls-ex-nav-btn primary';
      startBtn.textContent = state.breathRunning
        ? (lang === 'en' ? '⏸ Pause' : (lang === 'yue' ? '⏸ 暫停' : '⏸ 暂停'))
        : (lang === 'en' ? '🫧 Start Breathing' : (lang === 'yue' ? '🫧 開始泡泡呼吸' : '🫧 开始泡泡呼吸'));

      startBtn.addEventListener('click', function () {
        if (state.breathRunning) {
          stopBreathing();
          state.breathPhase = 'idle';
          startBtn.textContent = lang === 'en' ? '🫧 Start Breathing' : (lang === 'yue' ? '🫧 開始泡泡呼吸' : '🫧 开始泡泡呼吸');
          updateBreathVisual();
        } else {
          if (state.breathPhase === 'done' || state.breathCycle >= totalCycles) {
            state.breathCycle = 0;
          }
          state.breathRunning = true;
          startBtn.textContent = lang === 'en' ? '⏸ Pause' : (lang === 'yue' ? '⏸ 暫停' : '⏸ 暂停');
          stepPhase('inhale');
        }
      });

      controls.appendChild(startBtn);
      stage.appendChild(controls);
      card.appendChild(stage);
      updateBreathVisual();
    }

    function renderRoutineCard(card, entry, rd, lang) {
      var items = (Array.isArray(rd.items) && rd.items.length)
        ? rd.items
        : (Array.isArray(rd.steps) && rd.steps.length ? rd.steps : DEFAULT_ROUTINE_ITEMS);

      var checks = loadRoutineChecks(entry);

      var heading = document.createElement('h2');
      heading.style.margin = '0';
      heading.style.fontSize = '22px';
      heading.style.fontWeight = '900';
      heading.textContent = pickText(ctx, rd.prompt, lang === 'en'
        ? 'Today\'s Little Routine Checklist'
        : (lang === 'yue' ? '今日小習慣清單（完成就打個剔！）' : '今日小习惯清单（完成就点亮小勾！）'));
      card.appendChild(heading);

      var listEl = document.createElement('div');
      listEl.className = 'ls-rt-list';

      var checkedCount = 0;
      for (var i = 0; i < items.length; i++) {
        (function (it, idx) {
          var itemId = (typeof it === 'object' && it.id) ? it.id : ('step-' + idx);
          var isChecked = !!checks[itemId];
          if (isChecked) checkedCount++;

          var row = document.createElement('button');
          row.type = 'button';
          row.className = 'ls-rt-item' + (isChecked ? ' checked' : '');

          var box = document.createElement('span');
          box.className = 'ls-rt-box';
          box.textContent = isChecked ? '✓' : '';

          var em = document.createElement('span');
          em.className = 'ls-rt-emoji';
          em.textContent = (typeof it === 'object' && it.emoji) ? it.emoji : '⭐';

          var lbl = document.createElement('span');
          lbl.className = 'ls-rt-label';
          var lblText = (typeof it === 'object') ? pickText(ctx, it.label || it.text || it.title, '') : String(it);
          lbl.textContent = lblText;

          row.appendChild(box);
          row.appendChild(em);
          row.appendChild(lbl);

          row.addEventListener('click', function () {
            var nowChecked = !checks[itemId];
            checks[itemId] = nowChecked;
            saveRoutineChecks(entry, checks);

            var allNow = true;
            for (var k = 0; k < items.length; k++) {
              var kid = (typeof items[k] === 'object' && items[k].id) ? items[k].id : ('step-' + k);
              if (!checks[kid]) { allNow = false; break; }
            }

            if (allNow) {
              var msg = lang === 'en'
                ? 'Hooray! You completed all your daily routines!'
                : (lang === 'yue' ? '好叻呀！今日嘅小習慣全部完成晒啦！' : '太棒了！今天的小习惯全部完成啦！');
              doSpeak(ctx, msg, lang);
              if (ctx && typeof ctx.toast === 'function') ctx.toast('🌟 ' + msg);
              trackHabitOnce(entry, true);
            } else if (nowChecked) {
              doSpeak(ctx, lblText, lang);
            }
            render();
          });
          listEl.appendChild(row);
        })(items[i], i);
      }

      card.appendChild(listEl);

      if (checkedCount === items.length && items.length > 0) {
        var banner = document.createElement('div');
        banner.className = 'ls-rt-banner';
        banner.textContent = lang === 'en'
          ? '🌟 Amazing! Every single habit is sparkling today!'
          : (lang === 'yue' ? '🌟 太叻啦！今日每一個小習慣都發光啦！' : '🌟 太棒了！今天每一个小习惯都闪闪发光啦！');
        card.appendChild(banner);
      }
    }

    render();
  }

  /* ==================== 3. CALM FOCUS & LOGIC ==================== */
  function shuffleCopy(arr) {
    var out = arr.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function renderFocus(wrap, activities, ctx) {
    var lang = getLang(ctx);
    var roundsList = [];
    for (var i = 0; i < activities.length; i++) {
      var act = activities[i];
      if (!act) continue;
      var rds = Array.isArray(act.rounds) ? act.rounds : [];
      for (var r = 0; r < rds.length; r++) {
        var rd = rds[r] || {};
        var kind = rd.kind || rd.puzzle_type || rd.type || 'pattern';
        roundsList.push({ kind: kind, activity: act, round: rd, key: (act.id || ('foc-' + i)) + ':' + r });
      }
    }

    if (!roundsList.length) {
      var empty = document.createElement('div');
      empty.className = 'ls-ex-empty';
      empty.textContent = lang === 'en' ? 'No focus puzzles available yet.' : '暂时还没有专注力小游戏哦～';
      wrap.appendChild(empty);
      return;
    }

    var state = {
      idx: 0,
      solved: {},
      trackedActs: {},
      feedback: null,
      patternAnswer: null,
      memDeck: null,
      memFlipped: [],
      memLocked: false,
      memTimer: null,
      startMs: Date.now()
    };

    function clearMemTimer() {
      if (state.memTimer) {
        window.clearTimeout(state.memTimer);
        state.memTimer = null;
      }
    }
    activeCleanup = clearMemTimer;

    function initMemoryDeck(rd) {
      var rawPairs = Array.isArray(rd.pairs) && rd.pairs.length ? rd.pairs : ['🐼', '🐰', '🦊', '🦉'];
      var deck = [];
      for (var i = 0; i < rawPairs.length; i++) {
        var p = rawPairs[i];
        var item = (typeof p === 'object' && p !== null)
          ? { pairId: 'p-' + i, emoji: p.emoji || '⭐', label: p.label || '' }
          : { pairId: 'p-' + i, emoji: String(p), label: '' };
        deck.push({ uid: i + '-a', pairId: item.pairId, emoji: item.emoji, label: item.label, matched: false });
        deck.push({ uid: i + '-b', pairId: item.pairId, emoji: item.emoji, label: item.label, matched: false });
      }
      state.memDeck = shuffleCopy(deck);
      state.memFlipped = [];
      state.memLocked = false;
    }

    function switchTo(newIdx) {
      clearMemTimer();
      state.idx = newIdx;
      state.feedback = null;
      state.patternAnswer = null;
      state.memDeck = null;
      var entry = roundsList[newIdx];
      if (entry && entry.kind === 'memory_pair') {
        initMemoryDeck(entry.round);
      }
      render();
    }

    function markFocusSolved(entry) {
      state.solved[entry.key] = true;
      var actId = entry.activity.id || 'focus';
      var allInAct = true;
      for (var i = 0; i < roundsList.length; i++) {
        if ((roundsList[i].activity.id || 'focus') === actId && !state.solved[roundsList[i].key]) {
          allInAct = false;
          break;
        }
      }
      var isLastOverall = state.idx === roundsList.length - 1;
      if ((allInAct || isLastOverall) && !state.trackedActs[actId]) {
        state.trackedActs[actId] = true;
        var elapsed = Math.max(1, Math.round((Date.now() - state.startMs) / 1000));
        if (ctx && typeof ctx.track === 'function') {
          ctx.track(actId, 'activity_complete', elapsed, 'focus');
        }
        if (ctx && typeof ctx.onNaturalStopPoint === 'function') {
          ctx.onNaturalStopPoint();
        }
      }
    }

    if (roundsList[0] && roundsList[0].kind === 'memory_pair') {
      initMemoryDeck(roundsList[0].round);
    }

    function puzzleTabName(entry, idx, curLang) {
      var icons = { pattern: '🧩 ', odd_one_out: '🔎 ', memory_pair: '🃏 ' };
      var custom = pickText(ctx, entry.round.title, '');
      var check = state.solved[entry.key] ? ' ✓' : '';
      if (custom) return (icons[entry.kind] || '✨ ') + custom + check;
      if (entry.kind === 'pattern') return (curLang === 'en' ? '🧩 Pattern ' : '🧩 找规律 ') + (idx + 1) + check;
      if (entry.kind === 'odd_one_out') return (curLang === 'en' ? '🔎 Odd One ' : '🔎 找不同 ') + (idx + 1) + check;
      return (curLang === 'en' ? '🃏 Memory ' : '🃏 翻翻乐 ') + (idx + 1) + check;
    }

    function render() {
      wrap.innerHTML = '';
      var curLang = getLang(ctx);

      // Puzzle switcher tabs
      if (roundsList.length > 1) {
        var tabs = document.createElement('div');
        tabs.className = 'ls-ex-tabs';
        for (var i = 0; i < roundsList.length; i++) {
          (function (rIdx) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'ls-ex-tab' + (rIdx === state.idx ? ' active' : '');
            btn.textContent = puzzleTabName(roundsList[rIdx], rIdx, curLang);
            btn.addEventListener('click', function () { switchTo(rIdx); });
            tabs.appendChild(btn);
          })(i);
        }
        wrap.appendChild(tabs);
      }

      var entry = roundsList[state.idx] || roundsList[0];
      var rd = entry.round;
      var card = document.createElement('div');
      card.className = 'ls-ex-card';

      // Prompt + Speak
      var promptText = pickText(ctx, rd.prompt || rd.title, '');
      if (promptText) {
        var headRow = document.createElement('div');
        headRow.style.display = 'flex';
        headRow.style.alignItems = 'center';
        headRow.style.justifyContent = 'space-between';
        headRow.style.gap = '10px';
        headRow.style.flexWrap = 'wrap';

        var h2 = document.createElement('h2');
        h2.style.margin = '0';
        h2.style.fontSize = '22px';
        h2.style.fontWeight = '900';
        h2.textContent = promptText;
        headRow.appendChild(h2);

        var sp = document.createElement('button');
        sp.type = 'button';
        sp.className = 'ls-ex-speak-btn';
        sp.textContent = '🔊';
        sp.addEventListener('click', function () { doSpeak(ctx, promptText, curLang); });
        headRow.appendChild(sp);
        card.appendChild(headRow);
      }

      if (entry.kind === 'odd_one_out') {
        renderOddOneOut(card, entry, rd, curLang);
      } else if (entry.kind === 'memory_pair') {
        renderMemoryPair(card, entry, rd, curLang);
      } else {
        renderPattern(card, entry, rd, curLang);
      }

      if (state.feedback) {
        var fb = document.createElement('div');
        fb.className = 'ls-ex-feedback ' + state.feedback.kind;
        fb.textContent = state.feedback.text;
        card.appendChild(fb);
      }

      // Next puzzle button when solved
      if (state.solved[entry.key] && roundsList.length > 1) {
        var nav = document.createElement('div');
        nav.className = 'ls-ex-nav';
        nav.style.justifyContent = 'center';
        var hasNext = state.idx < roundsList.length - 1;
        var nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'ls-ex-nav-btn primary';
        nextBtn.textContent = hasNext
          ? (curLang === 'en' ? 'Next Puzzle ➡' : (curLang === 'yue' ? '下一題 ➡' : '下一题 ➡'))
          : (curLang === 'en' ? '🌟 Play From Start' : (curLang === 'yue' ? '🌟 再玩一次' : '🌟 再玩一次'));
        nextBtn.addEventListener('click', function () {
          switchTo(hasNext ? state.idx + 1 : 0);
        });
        nav.appendChild(nextBtn);
        card.appendChild(nav);
      }

      wrap.appendChild(card);
      appendParentTip(wrap, pickText(ctx, rd.parent_tip || entry.activity.parent_tip, ''), curLang);
    }

    function renderPattern(card, entry, rd, curLang) {
      var seq = Array.isArray(rd.sequence) ? rd.sequence.slice() : ['🍎', '🍌', '🍎', '🍌', '🍎', '?'];
      var hasSlot = false;
      for (var s = 0; s < seq.length; s++) {
        if (seq[s] === '?' || seq[s] === null || seq[s] === '') hasSlot = true;
      }
      if (!hasSlot) seq.push('?');

      var answer = rd.answer !== undefined ? String(rd.answer) : '';
      var choices = Array.isArray(rd.choices) && rd.choices.length ? rd.choices : [answer || '🍌', '🍎', '🍇'];
      var isSolved = !!state.solved[entry.key];

      var seqRow = document.createElement('div');
      seqRow.className = 'ls-fo-seq';
      for (var i = 0; i < seq.length; i++) {
        var tile = document.createElement('div');
        var isSlot = seq[i] === '?' || seq[i] === null || seq[i] === '';
        if (isSlot) {
          tile.className = 'ls-fo-tile slot' + (isSolved ? ' filled' : '');
          tile.textContent = isSolved ? (state.patternAnswer || answer) : '?';
        } else {
          tile.className = 'ls-fo-tile';
          tile.textContent = String(seq[i]);
        }
        seqRow.appendChild(tile);
      }
      card.appendChild(seqRow);

      var chRow = document.createElement('div');
      chRow.className = 'ls-fo-choices';
      for (var c = 0; c < choices.length; c++) {
        (function (ch) {
          var str = String(ch);
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ls-fo-choice' + (isSolved && str === answer ? ' right' : '');
          btn.textContent = str;
          btn.addEventListener('click', function () {
            if (str === answer) {
              state.patternAnswer = str;
              var praise = curLang === 'en'
                ? '✨ Brilliant! You spotted the pattern!'
                : (curLang === 'yue' ? '✨ 好叻呀！你搵到排列規律啦！' : '✨ 太棒了！你发现了排列规律！');
              state.feedback = { kind: 'great', text: praise };
              doSpeak(ctx, praise.replace(/✨\s*/g, ''), curLang);
              markFocusSolved(entry);
              render();
            } else {
              var hint = curLang === 'en'
                ? 'Take your time and look at the pattern from left to right!'
                : (curLang === 'yue' ? '慢慢睇，從左到右讀一次規律試下呀～' : '慢慢看，从左到右读一遍规律试试哦～');
              state.feedback = { kind: 'hint', text: '💡 ' + hint };
              doSpeak(ctx, hint, curLang);
              btn.classList.add('nudge');
              window.setTimeout(function () { btn.classList.remove('nudge'); render(); }, 360);
            }
          });
          chRow.appendChild(btn);
        })(choices[c]);
      }
      card.appendChild(chRow);
    }

    function renderOddOneOut(card, entry, rd, curLang) {
      var items = Array.isArray(rd.items) && rd.items.length ? rd.items : [];
      var targetIdx = typeof rd.answer_index === 'number'
        ? rd.answer_index
        : (typeof rd.odd_index === 'number' ? rd.odd_index : -1);
      var isSolved = !!state.solved[entry.key];

      var grid = document.createElement('div');
      grid.className = 'ls-fo-odd-grid';

      for (var i = 0; i < items.length; i++) {
        (function (it, idx) {
          var isObj = typeof it === 'object' && it !== null;
          var labelStr = isObj ? pickText(ctx, it.label || it.name, '') : '';
          var emojiStr = isObj ? (it.emoji || '✨') : String(it);
          var imgUrl = isObj ? it.image : '';
          var isOdd = (targetIdx >= 0 && idx === targetIdx) || (rd.answer !== undefined && (emojiStr === String(rd.answer) || (isObj && it.id === rd.answer)));

          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ls-fo-odd-card' + (isSolved && isOdd ? ' right' : '');

          if (imgUrl && isSafeAssetUrl(imgUrl)) {
            var im = document.createElement('img');
            im.src = imgUrl;
            im.alt = labelStr;
            im.onerror = function () {
              btn.innerHTML = '';
              var fallback = document.createElement('span');
              fallback.className = 'ls-fo-odd-emoji';
              fallback.textContent = emojiStr;
              btn.appendChild(fallback);
            };
            btn.appendChild(im);
          } else {
            var em = document.createElement('span');
            em.className = 'ls-fo-odd-emoji';
            em.textContent = emojiStr;
            btn.appendChild(em);
          }

          if (labelStr) {
            var lbl = document.createElement('span');
            lbl.className = 'ls-fo-odd-label';
            lbl.textContent = labelStr;
            btn.appendChild(lbl);
          }

          btn.addEventListener('click', function () {
            if (isOdd) {
              var reason = pickText(ctx, rd.reason, curLang === 'en'
                ? 'Great eyes! You found the different one!'
                : (curLang === 'yue' ? '好眼力呀！你搵到唔一樣嗰個啦！' : '好眼力！你找到了不一样的那一个！'));
              state.feedback = { kind: 'great', text: '✨ ' + reason };
              doSpeak(ctx, reason, curLang);
              markFocusSolved(entry);
              render();
            } else {
              var hint = curLang === 'en'
                ? 'Look closely—which one is different from the other three?'
                : (curLang === 'yue' ? '仔細比一比，邊一個同另外三個唔一樣呢？' : '仔细比一比，哪一个和另外三个不太一样呢？');
              state.feedback = { kind: 'hint', text: '💡 ' + hint };
              doSpeak(ctx, hint, curLang);
              btn.classList.add('nudge');
              window.setTimeout(function () { btn.classList.remove('nudge'); render(); }, 360);
            }
          });
          grid.appendChild(btn);
        })(items[i], i);
      }

      card.appendChild(grid);
    }

    function renderMemoryPair(card, entry, rd, curLang) {
      if (!state.memDeck) initMemoryDeck(rd);
      var deck = state.memDeck;

      var grid = document.createElement('div');
      grid.className = 'ls-mem-grid';

      for (var i = 0; i < deck.length; i++) {
        (function (cIdx) {
          var item = deck[cIdx];
          var isFlipped = state.memFlipped.indexOf(cIdx) !== -1;

          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ls-mem-card' + (isFlipped ? ' flipped' : '') + (item.matched ? ' matched' : '');
          btn.setAttribute('aria-label', 'Card ' + (cIdx + 1));

          var inner = document.createElement('div');
          inner.className = 'ls-mem-inner';

          var back = document.createElement('div');
          back.className = 'ls-mem-face ls-mem-back';
          back.textContent = '🌟';

          var front = document.createElement('div');
          front.className = 'ls-mem-face ls-mem-front';
          var emSpan = document.createElement('span');
          emSpan.textContent = item.emoji;
          front.appendChild(emSpan);
          var lblText = pickText(ctx, item.label, '');
          if (lblText) {
            var lblSpan = document.createElement('span');
            lblSpan.className = 'ls-mem-front-lbl';
            lblSpan.textContent = lblText;
            front.appendChild(lblSpan);
          }

          inner.appendChild(back);
          inner.appendChild(front);
          btn.appendChild(inner);

          btn.addEventListener('click', function () {
            if (state.memLocked || item.matched || state.memFlipped.indexOf(cIdx) !== -1) return;
            state.memFlipped.push(cIdx);
            if (lblText) doSpeak(ctx, lblText, curLang);

            if (state.memFlipped.length === 2) {
              var firstIdx = state.memFlipped[0];
              var secondIdx = state.memFlipped[1];
              var first = deck[firstIdx];
              var second = deck[secondIdx];

              if (first.pairId === second.pairId) {
                first.matched = true;
                second.matched = true;
                state.memFlipped = [];

                var allMatched = true;
                for (var k = 0; k < deck.length; k++) {
                  if (!deck[k].matched) { allMatched = false; break; }
                }

                if (allMatched) {
                  var winMsg = curLang === 'en'
                    ? '🎉 Wonderful memory! You matched every pair!'
                    : (curLang === 'yue' ? '🎉 記憶力好叻呀！全部配對成功啦！' : '🎉 记忆力真棒！全部配对成功啦！');
                  state.feedback = { kind: 'great', text: winMsg };
                  doSpeak(ctx, winMsg.replace(/🎉\s*/g, ''), curLang);
                  markFocusSolved(entry);
                } else {
                  var pairMsg = curLang === 'en'
                    ? '⭐ Nice match! Keep going calmly.'
                    : (curLang === 'yue' ? '⭐ 搵到一對啦！慢慢繼續搵～' : '⭐ 找到一对啦！慢慢继续找～');
                  state.feedback = { kind: 'great', text: pairMsg };
                }
                render();
              } else {
                state.memLocked = true;
                render();
                state.memTimer = window.setTimeout(function () {
                  state.memFlipped = [];
                  state.memLocked = false;
                  render();
                }, 950);
              }
            } else {
              render();
            }
          });

          grid.appendChild(btn);
        })(i);
      }

      card.appendChild(grid);

      var resetRow = document.createElement('div');
      resetRow.style.display = 'flex';
      resetRow.style.justifyContent = 'center';
      var resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'ls-ex-nav-btn';
      resetBtn.textContent = curLang === 'en' ? '🔄 Shuffle Cards' : (curLang === 'yue' ? '🔄 重新洗牌' : '🔄 重新洗牌');
      resetBtn.addEventListener('click', function () {
        clearMemTimer();
        state.feedback = null;
        initMemoryDeck(rd);
        render();
      });
      resetRow.appendChild(resetBtn);
      card.appendChild(resetRow);
    }

    render();
  }

  /* ==================== PUBLIC ENTRY ==================== */
  window.LSModules.renderExplore = function (containerEl, domain, activities, ctx) {
    if (!containerEl) return;
    runCleanup();
    injectStyles();

    var list = Array.isArray(activities) ? activities : [];
    containerEl.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'ls-ex-wrap';
    containerEl.appendChild(wrap);

    if (domain === 'science') {
      renderScience(wrap, list, ctx);
    } else if (domain === 'habit') {
      renderHabit(wrap, list, ctx);
    } else if (domain === 'focus') {
      renderFocus(wrap, list, ctx);
    } else {
      renderScience(wrap, list, ctx);
    }
  };
})();
