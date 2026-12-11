/* LittleStudy OS — Tactile Montessori Math (ten_frame_count + number_bonds) */
(function () {
  'use strict';

  window.LSModules = window.LSModules || {};

  var STYLE_ID = 'ls-mod-math-style';

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var css = [
      '.ls-ma-wrap { max-width: 820px; margin: 0 auto; padding: 12px 4px 28px; color: var(--ink, #2C2620); }',
      '.ls-ma-tabs { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 16px; }',
      '.ls-ma-tab { min-height: 52px; padding: 10px 18px; border-radius: 999px; background: var(--surface, #FFFFFF); border: 2px solid var(--border, #EFE5D6); font-size: 16px; font-weight: 800; color: var(--ink-soft, #6E6256); box-shadow: var(--shadow-sm, 0 4px 12px rgba(72,50,24,0.06)); transition: transform 0.15s ease, background 0.15s ease, border-color 0.15s ease; }',
      '.ls-ma-tab:active { transform: scale(0.97); }',
      '.ls-ma-tab.active { background: var(--zh-soft, #FFF6E0); border-color: var(--zh, #D98A16); color: #8A5300; }',

      '.ls-ma-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; }',
      '.ls-ma-title { margin: 0; font-size: 20px; font-weight: 800; color: var(--ink, #2C2620); }',
      '.ls-ma-dots { display: flex; gap: 8px; flex-wrap: wrap; }',
      '.ls-ma-dot { width: 32px; height: 32px; border-radius: 50%; border: 2px solid var(--border, #EFE5D6); background: var(--surface, #FFFFFF); font-size: 13px; font-weight: 800; color: var(--ink-soft, #6E6256); display: inline-flex; align-items: center; justify-content: center; }',
      '.ls-ma-dot.current { border-color: var(--zh, #D98A16); background: var(--zh, #D98A16); color: #FFFFFF; transform: scale(1.08); }',
      '.ls-ma-dot.solved { border-color: var(--en, #2A8C7A); background: var(--en-soft, #E6F6F2); color: var(--en, #2A8C7A); }',
      '.ls-ma-dot.current.solved { border-color: var(--en, #2A8C7A); background: var(--en, #2A8C7A); color: #FFFFFF; }',

      '.ls-ma-card { background: var(--surface, #FFFFFF); border: 2px solid var(--border, #EFE5D6); border-radius: var(--radius, 22px); box-shadow: var(--shadow, 0 10px 28px rgba(72,50,24,0.08)); padding: 22px 18px; display: flex; flex-direction: column; align-items: center; gap: 18px; position: relative; }',
      '.ls-ma-prompt-row { width: 100%; display: flex; align-items: center; justify-content: center; gap: 12px; flex-wrap: wrap; text-align: center; }',
      '.ls-ma-prompt { margin: 0; font-size: 22px; font-weight: 800; color: var(--ink, #2C2620); line-height: 1.4; }',
      '.ls-ma-speak-btn { min-width: 52px; min-height: 52px; padding: 0 14px; border-radius: 999px; background: var(--surface-soft, #F9F2E7); border: 2px solid var(--border, #EFE5D6); font-size: 20px; display: inline-flex; align-items: center; justify-content: center; transition: transform 0.15s ease; }',
      '.ls-ma-speak-btn:active { transform: scale(0.94); }',

      /* Ten-Frame 2x5 Board */
      '.ls-tf-board { width: 100%; max-width: 560px; display: flex; flex-direction: column; gap: 12px; }',
      '.ls-tf-row-wrap { position: relative; padding: 10px; border-radius: 18px; border: 2px solid var(--border, #EFE5D6); background: var(--bg, #FFF9F0); }',
      '.ls-tf-row-wrap.top-five { background: #FFF5DE; border-color: #ECCB82; }',
      '.ls-tf-row-label { display: flex; align-items: center; justify-content: space-between; font-size: 12px; font-weight: 800; color: var(--ink-soft, #6E6256); margin-bottom: 8px; padding: 0 4px; }',
      '.ls-tf-row-wrap.top-five .ls-tf-row-label { color: #8A5A00; }',
      '.ls-tf-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; }',
      '.ls-tf-cell { aspect-ratio: 1 / 1; min-height: 56px; border-radius: 16px; background: var(--surface, #FFFFFF); border: 2px dashed #DFCFB8; display: flex; align-items: center; justify-content: center; font-size: 36px; position: relative; transition: transform 0.16s ease, background 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease; user-select: none; }',
      '.ls-tf-cell:active { transform: scale(0.94); }',
      '.ls-tf-cell.filled { border-style: solid; border-color: var(--zh, #D98A16); background: #FFF9EB; box-shadow: 0 4px 10px rgba(217,138,22,0.16); }',
      '.ls-tf-cell.preset { border-style: solid; border-color: #C79A5B; background: #F5E6CE; cursor: default; box-shadow: inset 0 0 0 2px rgba(199,154,91,0.2); }',
      '.ls-tf-cell.preset::after { content: "★"; position: absolute; top: 4px; right: 6px; font-size: 11px; color: #9C6B28; opacity: 0.85; }',
      '.ls-tf-cell.just-pop { animation: ls-ma-bounce 0.32s ease; }',
      '@keyframes ls-ma-bounce { 0% { transform: scale(0.84); } 60% { transform: scale(1.08); } 100% { transform: scale(1); } }',

      /* Live Counter & +/- Controls */
      '.ls-tf-controls { display: flex; align-items: center; justify-content: center; gap: 16px; flex-wrap: wrap; }',
      '.ls-tf-step-btn { min-width: 68px; min-height: 58px; padding: 0 18px; border-radius: 18px; background: var(--surface-soft, #F9F2E7); border: 2px solid var(--border, #EFE5D6); font-size: 24px; font-weight: 900; color: var(--ink, #2C2620); box-shadow: var(--shadow-sm, 0 4px 12px rgba(72,50,24,0.06)); transition: transform 0.15s ease; }',
      '.ls-tf-step-btn:disabled { opacity: 0.4; cursor: default; }',
      '.ls-tf-step-btn:not(:disabled):active { transform: scale(0.94); }',
      '.ls-tf-step-btn.plus { background: var(--yue-soft, #FFF0E8); border-color: var(--yue, #E86A33); color: var(--yue, #E86A33); }',
      '.ls-tf-badge { min-width: 96px; min-height: 76px; padding: 8px 18px; border-radius: 22px; background: linear-gradient(135deg, #FFF5D8, #FFE8AE); border: 2px solid var(--gold, #F2B134); display: flex; flex-direction: column; align-items: center; justify-content: center; box-shadow: var(--shadow-sm, 0 4px 12px rgba(72,50,24,0.06)); }',
      '.ls-tf-num { font-size: 38px; font-weight: 900; color: #5C3A00; line-height: 1.05; }',
      '.ls-tf-sub { font-size: 13px; font-weight: 800; color: #8A5A00; margin-top: 2px; }',

      /* Number Bonds Montessori Diagram */
      '.ls-nb-stage { width: 100%; max-width: 460px; display: flex; flex-direction: column; align-items: center; }',
      '.ls-nb-top { display: flex; justify-content: center; }',
      '.ls-nb-lines { width: 280px; height: 54px; display: block; overflow: visible; }',
      '.ls-nb-bottom { width: 100%; display: flex; justify-content: space-around; align-items: center; gap: 16px; }',
      '.ls-nb-circle { width: 136px; min-height: 136px; border-radius: 50%; background: var(--surface, #FFFFFF); border: 4px solid var(--zh, #D98A16); box-shadow: var(--shadow-sm, 0 4px 12px rgba(72,50,24,0.08)); display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 10px; gap: 4px; transition: transform 0.2s ease, background 0.2s ease, border-color 0.2s ease; }',
      '.ls-nb-circle.whole { width: 150px; min-height: 150px; background: #FFF8E6; border-color: var(--yue, #E86A33); }',
      '.ls-nb-circle.part-a { background: var(--en-soft, #E6F6F2); border-color: var(--en, #2A8C7A); }',
      '.ls-nb-circle.part-b { background: var(--surface-soft, #F9F2E7); border: 4px dashed var(--zh, #D98A16); }',
      '.ls-nb-circle.part-b.solved { border-style: solid; border-color: var(--gold, #F2B134); background: #FFF5D6; animation: ls-ma-bounce 0.4s ease; }',
      '.ls-nb-val { font-size: 36px; font-weight: 900; line-height: 1.05; color: var(--ink, #2C2620); }',
      '.ls-nb-dots { display: flex; flex-wrap: wrap; justify-content: center; gap: 2px; max-width: 96px; font-size: 16px; line-height: 1.1; }',

      '.ls-nb-choices { display: flex; align-items: center; justify-content: center; gap: 14px; flex-wrap: wrap; margin-top: 4px; }',
      '.ls-nb-choice { min-width: 72px; min-height: 68px; padding: 10px 22px; border-radius: 20px; background: var(--surface, #FFFFFF); border: 3px solid var(--border, #EFE5D6); font-size: 30px; font-weight: 900; color: var(--ink, #2C2620); box-shadow: var(--shadow-sm, 0 4px 12px rgba(72,50,24,0.07)); transition: transform 0.16s ease, border-color 0.16s ease, background 0.16s ease; }',
      '.ls-nb-choice:active { transform: scale(0.94); }',
      '.ls-nb-choice.right { background: var(--en-soft, #E6F6F2); border-color: var(--en, #2A8C7A); color: #196154; transform: scale(1.06); }',
      '.ls-nb-choice.nudge { animation: ls-ma-wiggle 0.38s ease; background: #FFF5E6; border-color: #E5B97B; }',
      '@keyframes ls-ma-wiggle { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }',

      '.ls-nb-equation { padding: 12px 24px; border-radius: 999px; background: #FFF5D6; border: 2px solid var(--gold, #F2B134); font-size: 26px; font-weight: 900; color: #5C3A00; letter-spacing: 2px; animation: ls-ma-bounce 0.35s ease; }',

      /* Feedback & Action Row */
      '.ls-ma-feedback { width: 100%; max-width: 560px; padding: 14px 18px; border-radius: 16px; font-size: 18px; font-weight: 800; text-align: center; line-height: 1.5; }',
      '.ls-ma-feedback.hint { background: #FFF6E0; border: 2px solid #ECCB82; color: #7A4E00; }',
      '.ls-ma-feedback.great { background: var(--en-soft, #E6F6F2); border: 2px solid var(--en, #2A8C7A); color: #185E51; }',

      '.ls-ma-actions { display: flex; align-items: center; justify-content: center; gap: 12px; flex-wrap: wrap; width: 100%; }',
      '.ls-ma-primary-btn { min-height: 58px; padding: 0 30px; border-radius: 999px; background: linear-gradient(135deg, #2A8C7A, #227566); color: #FFFFFF; font-size: 19px; font-weight: 900; box-shadow: 0 6px 16px rgba(42,140,122,0.28); transition: transform 0.15s ease; }',
      '.ls-ma-primary-btn:active { transform: scale(0.96); }',
      '.ls-ma-next-btn { min-height: 58px; padding: 0 30px; border-radius: 999px; background: linear-gradient(135deg, #F6C549, #E8A020); color: #3D2400; font-size: 19px; font-weight: 900; box-shadow: 0 6px 16px rgba(232,160,32,0.28); animation: ls-ma-bounce 0.35s ease; }',
      '.ls-ma-next-btn:active { transform: scale(0.96); }',

      '.ls-ma-tip { margin-top: 16px; background: var(--surface-soft, #F9F2E7); border: 2px solid var(--border, #EFE5D6); border-radius: 16px; padding: 12px 16px; }',
      '.ls-ma-tip summary { font-size: 15px; font-weight: 800; color: var(--ink-soft, #6E6256); cursor: pointer; list-style: none; }',
      '.ls-ma-tip summary::-webkit-details-marker { display: none; }',
      '.ls-ma-tip-body { margin: 8px 0 0; font-size: 15px; color: var(--ink, #2C2620); line-height: 1.6; }',

      '.ls-ma-empty { background: var(--surface, #FFFFFF); border: 2px dashed var(--border, #EFE5D6); border-radius: var(--radius, 22px); padding: 40px 20px; text-align: center; color: var(--ink-soft, #6E6256); font-size: 17px; font-weight: 700; }',
      '@media (max-width: 520px) { .ls-tf-cell { font-size: 28px; min-height: 50px; } .ls-nb-circle { width: 118px; min-height: 118px; } .ls-nb-circle.whole { width: 132px; min-height: 132px; } }'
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

  function uiText(lang, key, a, b, c) {
    var d = {
      topFive:    { yue: '上面一排（滿晒就係 5！）', zh: '上面一排（满一排就是 5！）', en: 'Top row (a full row is 5!)' },
      bottomFive: { yue: '下面一排（6 到 10）', zh: '下面一排（6 到 10）', en: 'Bottom row (6 to 10)' },
      check:      { yue: '✓ 檢查一下', zh: '✓ 检查一下', en: '✓ Check' },
      next:       { yue: '下一題 ➡', zh: '下一题 ➡', en: 'Next ➡' },
      allDone:    { yue: '🌟 全部完成啦！再玩一次', zh: '🌟 全部完成啦！再玩一次', en: '🌟 All Done! Play Again' },
      addMore:    { yue: '仲差少少喎，再放多 ' + a + ' 個試下！', zh: '还差一点点哦，再多放 ' + a + ' 个试试！', en: 'Almost there! Try adding ' + a + ' more!' },
      takeAway:   { yue: '放多咗 ' + a + ' 個，輕輕拎走試下！', zh: '多放了 ' + a + ' 个，轻轻拿走试试！', en: 'That is ' + a + ' extra. Gently take ' + a + ' away!' },
      tfPraise:   { yue: '✨ 好叻呀！啱啱好係 ' + a + ' 個！', zh: '✨ 太棒了！刚好是 ' + a + ' 个！', en: '✨ Wonderful! Exactly ' + a + '!' },
      nbHint:     { yue: '唔緊要，再數一數睇下仲需要幾多個湊成 ' + a + ' 呀？', zh: '没关系，再数一数哦，看看还需要几个凑成 ' + a + ' 呢？', en: 'Try counting again! How many more make ' + a + '?' },
      nbPraise:   { yue: '✨ 太叻啦！' + a + ' 加 ' + b + ' 等於 ' + c + '！', zh: '✨ 太棒了！' + a + ' 加 ' + b + ' 等于 ' + c + '！', en: '✨ Awesome! ' + a + ' plus ' + b + ' makes ' + c + '!' },
      setDone:    { yue: '🎉 呢一關全部完成啦！你好叻呀！', zh: '🎉 这一组数学游戏全部完成啦！真棒！', en: '🎉 You finished the whole math set!' },
      parentTip:  { yue: '💡 親子提示', zh: '💡 亲子提示', en: '💡 Parent Tip' },
      empty:      { yue: '暫時未有數學遊戲喎～', zh: '暂时还没有数学小游戏哦～', en: 'No math activities available yet.' }
    };
    var row = d[key];
    return row ? (row[lang] || row.zh) : '';
  }

  function buildNumberChoices(answer, whole) {
    var set = {};
    set[answer] = true;
    var candidates = [answer - 1, answer + 1, answer + 2, answer - 2, 1, 2, 3, 4, 5];
    var out = [answer];
    for (var i = 0; i < candidates.length && out.length < 4; i++) {
      var n = candidates[i];
      if (n >= 0 && n <= Math.max(10, whole) && !set[n]) {
        set[n] = true;
        out.push(n);
      }
    }
    out.sort(function (x, y) { return x - y; });
    return out;
  }

  function renderDotsCluster(count, emoji) {
    var box = document.createElement('div');
    box.className = 'ls-nb-dots';
    var safeCount = Math.max(0, Math.min(12, count));
    for (var i = 0; i < safeCount; i++) {
      var sp = document.createElement('span');
      sp.textContent = emoji || '🟡';
      box.appendChild(sp);
    }
    return box;
  }

  window.LSModules.renderMath = function (containerEl, activities, ctx) {
    if (!containerEl) return;
    injectStyles();

    var list = Array.isArray(activities) ? activities.filter(function (a) {
      return a && (a.activity_type === 'ten_frame_count' || a.activity_type === 'number_bonds' || !a.activity_type);
    }) : [];
    if (!list.length && Array.isArray(activities) && activities.length) {
      list = activities.slice();
    }

    containerEl.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'ls-ma-wrap';
    containerEl.appendChild(wrap);

    if (!list.length) {
      var empty = document.createElement('div');
      empty.className = 'ls-ma-empty';
      empty.textContent = uiText(getLang(ctx), 'empty');
      wrap.appendChild(empty);
      return;
    }

    var state = {
      activityIdx: 0,
      roundIdx: 0,
      cells: [],          // 10 booleans for Ten-Frame
      solvedRounds: {},   // actKey:roundIdx -> true
      completedActs: {},  // actKey -> true
      feedback: null,     // { kind: 'hint'|'great', text: string }
      nbSolvedVal: null,
      startMs: Date.now()
    };

    function initRoundState(activity, round) {
      state.feedback = null;
      state.nbSolvedVal = null;
      var preset = Math.max(0, Math.min(10, parseInt(round && round.preset_count, 10) || 0));
      var arr = [];
      for (var i = 0; i < 10; i++) {
        arr.push(i < preset);
      }
      state.cells = arr;
    }

    function currentCount() {
      var c = 0;
      for (var i = 0; i < state.cells.length; i++) {
        if (state.cells[i]) c++;
      }
      return c;
    }

    function markSolvedAndCheckAll(activity, rounds) {
      var actKey = activity.id || ('math-' + state.activityIdx);
      state.solvedRounds[actKey + ':' + state.roundIdx] = true;

      var allSolved = true;
      for (var i = 0; i < rounds.length; i++) {
        if (!state.solvedRounds[actKey + ':' + i]) {
          allSolved = false;
          break;
        }
      }
      var isLast = state.roundIdx === rounds.length - 1;
      if ((allSolved || isLast) && !state.completedActs[actKey]) {
        state.completedActs[actKey] = true;
        var elapsed = Math.max(1, Math.round((Date.now() - state.startMs) / 1000));
        if (ctx && typeof ctx.track === 'function') {
          ctx.track(actKey, 'activity_complete', elapsed, 'math');
        }
        if (ctx && typeof ctx.toast === 'function') {
          ctx.toast(uiText(getLang(ctx), 'setDone'));
        }
        if (ctx && typeof ctx.onNaturalStopPoint === 'function') {
          ctx.onNaturalStopPoint();
        }
      }
    }

    // Seed initial round state
    if (list[0] && Array.isArray(list[0].rounds) && list[0].rounds[0]) {
      initRoundState(list[0], list[0].rounds[0]);
    }

    function render() {
      wrap.innerHTML = '';
      var lang = getLang(ctx);
      var activity = list[state.activityIdx] || list[0];
      var rounds = Array.isArray(activity.rounds) ? activity.rounds : [];
      if (state.roundIdx >= rounds.length) state.roundIdx = 0;

      // Tab pills to switch between math activities
      if (list.length > 1) {
        var tabs = document.createElement('div');
        tabs.className = 'ls-ma-tabs';
        for (var i = 0; i < list.length; i++) {
          (function (idx) {
            var act = list[idx];
            var icon = act.activity_type === 'number_bonds' ? '🔗 ' : '🧮 ';
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'ls-ma-tab' + (idx === state.activityIdx ? ' active' : '');
            btn.textContent = icon + pickText(ctx, act.title, act.id || ('Math ' + (idx + 1)));
            btn.addEventListener('click', function () {
              state.activityIdx = idx;
              state.roundIdx = 0;
              state.startMs = Date.now();
              var nextRounds = Array.isArray(act.rounds) ? act.rounds : [];
              initRoundState(act, nextRounds[0]);
              render();
            });
            tabs.appendChild(btn);
          })(i);
        }
        wrap.appendChild(tabs);
      }

      if (!rounds.length) {
        var emptyEl = document.createElement('div');
        emptyEl.className = 'ls-ma-empty';
        emptyEl.textContent = uiText(lang, 'empty');
        wrap.appendChild(emptyEl);
        return;
      }

      var round = rounds[state.roundIdx];
      var actKey = activity.id || ('math-' + state.activityIdx);
      var isSolved = !!state.solvedRounds[actKey + ':' + state.roundIdx];

      // Header
      var header = document.createElement('div');
      header.className = 'ls-ma-header';
      var titleEl = document.createElement('h2');
      titleEl.className = 'ls-ma-title';
      titleEl.textContent = pickText(ctx, activity.title, 'Math');
      header.appendChild(titleEl);

      var dots = document.createElement('div');
      dots.className = 'ls-ma-dots';
      for (var d = 0; d < rounds.length; d++) {
        (function (rIdx) {
          var dot = document.createElement('button');
          dot.type = 'button';
          var solved = !!state.solvedRounds[actKey + ':' + rIdx];
          dot.className = 'ls-ma-dot' + (rIdx === state.roundIdx ? ' current' : '') + (solved ? ' solved' : '');
          dot.textContent = solved ? '✓' : String(rIdx + 1);
          dot.addEventListener('click', function () {
            state.roundIdx = rIdx;
            initRoundState(activity, rounds[rIdx]);
            render();
          });
          dots.appendChild(dot);
        })(d);
      }
      header.appendChild(dots);
      wrap.appendChild(header);

      // Card container
      var card = document.createElement('div');
      card.className = 'ls-ma-card';

      // Prompt + Speak button
      var promptText = pickText(ctx, round.prompt, '');
      if (promptText) {
        var promptRow = document.createElement('div');
        promptRow.className = 'ls-ma-prompt-row';
        var pEl = document.createElement('h3');
        pEl.className = 'ls-ma-prompt';
        pEl.textContent = promptText;
        var spkBtn = document.createElement('button');
        spkBtn.type = 'button';
        spkBtn.className = 'ls-ma-speak-btn';
        spkBtn.textContent = '🔊';
        spkBtn.setAttribute('aria-label', 'Listen');
        spkBtn.addEventListener('click', function () {
          doSpeak(ctx, promptText, lang);
        });
        promptRow.appendChild(pEl);
        promptRow.appendChild(spkBtn);
        card.appendChild(promptRow);
      }

      if (activity.activity_type === 'number_bonds') {
        renderNumberBondsBody(card, activity, rounds, round, lang, isSolved);
      } else {
        renderTenFrameBody(card, activity, rounds, round, lang, isSolved);
      }

      wrap.appendChild(card);

      // Parent Tip
      var tipText = pickText(ctx, round.parent_tip || activity.parent_tip, '');
      if (tipText) {
        var details = document.createElement('details');
        details.className = 'ls-ma-tip';
        details.open = true;
        var summary = document.createElement('summary');
        summary.textContent = uiText(lang, 'parentTip');
        var body = document.createElement('p');
        body.className = 'ls-ma-tip-body';
        body.textContent = tipText;
        details.appendChild(summary);
        details.appendChild(body);
        wrap.appendChild(details);
      }
    }

    function renderTenFrameBody(card, activity, rounds, round, lang, isSolved) {
      var preset = Math.max(0, Math.min(10, parseInt(round.preset_count, 10) || 0));
      var target = Math.max(1, Math.min(10, parseInt(round.target_count, 10) || 5));
      var token = round.token_emoji || '🎋';

      var board = document.createElement('div');
      board.className = 'ls-tf-board';

      function buildRow(startIdx, isTop) {
        var rowWrap = document.createElement('div');
        rowWrap.className = 'ls-tf-row-wrap' + (isTop ? ' top-five' : '');

        var rowLabel = document.createElement('div');
        rowLabel.className = 'ls-tf-row-label';
        var leftSpan = document.createElement('span');
        leftSpan.textContent = isTop ? uiText(lang, 'topFive') : uiText(lang, 'bottomFive');
        var rightSpan = document.createElement('span');
        var rowCount = 0;
        for (var k = startIdx; k < startIdx + 5; k++) {
          if (state.cells[k]) rowCount++;
        }
        rightSpan.textContent = rowCount + ' / 5';
        rowLabel.appendChild(leftSpan);
        rowLabel.appendChild(rightSpan);
        rowWrap.appendChild(rowLabel);

        var grid = document.createElement('div');
        grid.className = 'ls-tf-grid';

        for (var i = startIdx; i < startIdx + 5; i++) {
          (function (cellIdx) {
            var isPreset = cellIdx < preset;
            var filled = !!state.cells[cellIdx];
            var cell = document.createElement('button');
            cell.type = 'button';
            cell.className = 'ls-tf-cell' + (isPreset ? ' preset' : (filled ? ' filled' : ''));
            cell.textContent = filled ? token : '';
            cell.setAttribute('aria-label', 'Cell ' + (cellIdx + 1));

            cell.addEventListener('click', function () {
              if (isPreset) return;
              state.cells[cellIdx] = !state.cells[cellIdx];
              state.feedback = null;
              var cnt = currentCount();
              doSpeak(ctx, String(cnt), lang);
              render();
            });
            grid.appendChild(cell);
          })(i);
        }

        rowWrap.appendChild(grid);
        return rowWrap;
      }

      board.appendChild(buildRow(0, true));
      board.appendChild(buildRow(5, false));
      card.appendChild(board);

      // +/- tactile buttons + live numeral badge
      var cnt = currentCount();
      var controls = document.createElement('div');
      controls.className = 'ls-tf-controls';

      var minusBtn = document.createElement('button');
      minusBtn.type = 'button';
      minusBtn.className = 'ls-tf-step-btn';
      minusBtn.textContent = '− 1';
      minusBtn.disabled = cnt <= preset;
      minusBtn.addEventListener('click', function () {
        for (var i = 9; i >= preset; i--) {
          if (state.cells[i]) {
            state.cells[i] = false;
            break;
          }
        }
        state.feedback = null;
        doSpeak(ctx, String(currentCount()), lang);
        render();
      });

      var badge = document.createElement('div');
      badge.className = 'ls-tf-badge';
      var numEl = document.createElement('div');
      numEl.className = 'ls-tf-num';
      numEl.textContent = String(cnt);
      badge.appendChild(numEl);
      if (preset > 0) {
        var added = Math.max(0, cnt - preset);
        var subEl = document.createElement('div');
        subEl.className = 'ls-tf-sub';
        subEl.textContent = preset + ' + ' + added + ' = ' + cnt;
        badge.appendChild(subEl);
      }

      var plusBtn = document.createElement('button');
      plusBtn.type = 'button';
      plusBtn.className = 'ls-tf-step-btn plus';
      plusBtn.textContent = '+ 1';
      plusBtn.disabled = cnt >= 10;
      plusBtn.addEventListener('click', function () {
        for (var i = preset; i < 10; i++) {
          if (!state.cells[i]) {
            state.cells[i] = true;
            break;
          }
        }
        state.feedback = null;
        doSpeak(ctx, String(currentCount()), lang);
        render();
      });

      controls.appendChild(minusBtn);
      controls.appendChild(badge);
      controls.appendChild(plusBtn);
      card.appendChild(controls);

      // Gentle feedback banner
      if (state.feedback) {
        var fb = document.createElement('div');
        fb.className = 'ls-ma-feedback ' + state.feedback.kind;
        fb.textContent = state.feedback.text;
        card.appendChild(fb);
      }

      // Check & Next buttons
      var actions = document.createElement('div');
      actions.className = 'ls-ma-actions';

      var checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = 'ls-ma-primary-btn';
      checkBtn.textContent = uiText(lang, 'check');
      checkBtn.addEventListener('click', function () {
        var nowCnt = currentCount();
        if (nowCnt === target) {
          var praise = uiText(lang, 'tfPraise', target);
          state.feedback = { kind: 'great', text: praise };
          doSpeak(ctx, praise.replace(/✨\s*/g, ''), lang);
          markSolvedAndCheckAll(activity, rounds);
          render();
        } else if (nowCnt < target) {
          var lack = target - nowCnt;
          var msgLow = uiText(lang, 'addMore', lack);
          state.feedback = { kind: 'hint', text: '💡 ' + msgLow };
          doSpeak(ctx, msgLow, lang);
          render();
        } else {
          var extra = nowCnt - target;
          var msgHigh = uiText(lang, 'takeAway', extra);
          state.feedback = { kind: 'hint', text: '💡 ' + msgHigh };
          doSpeak(ctx, msgHigh, lang);
          render();
        }
      });
      actions.appendChild(checkBtn);

      if (isSolved || (state.feedback && state.feedback.kind === 'great')) {
        var hasNext = state.roundIdx < rounds.length - 1;
        var nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'ls-ma-next-btn';
        nextBtn.textContent = hasNext ? uiText(lang, 'next') : uiText(lang, 'allDone');
        nextBtn.addEventListener('click', function () {
          state.roundIdx = hasNext ? state.roundIdx + 1 : 0;
          if (!hasNext) state.startMs = Date.now();
          initRoundState(activity, rounds[state.roundIdx]);
          render();
        });
        actions.appendChild(nextBtn);
      }

      card.appendChild(actions);
    }

    function renderNumberBondsBody(card, activity, rounds, round, lang, isSolved) {
      var whole = parseInt(round.whole !== undefined ? round.whole : round.total, 10);
      if (isNaN(whole)) whole = 5;
      var partA = parseInt(round.part_a !== undefined ? round.part_a : round.known_part, 10);
      if (isNaN(partA)) partA = 2;
      var partB = parseInt(round.part_b !== undefined ? round.part_b : round.missing_part, 10);
      if (isNaN(partB)) partB = Math.max(0, whole - partA);
      var emoji = round.token_emoji || '🟡';
      var choices = Array.isArray(round.choices) && round.choices.length
        ? round.choices
        : buildNumberChoices(partB, whole);

      var shownB = (state.nbSolvedVal !== null) ? state.nbSolvedVal : (isSolved ? partB : null);

      var stage = document.createElement('div');
      stage.className = 'ls-nb-stage';

      // Top Whole Circle
      var topWrap = document.createElement('div');
      topWrap.className = 'ls-nb-top';
      var wholeCircle = document.createElement('div');
      wholeCircle.className = 'ls-nb-circle whole';
      var wholeVal = document.createElement('div');
      wholeVal.className = 'ls-nb-val';
      wholeVal.textContent = String(whole);
      wholeCircle.appendChild(wholeVal);
      wholeCircle.appendChild(renderDotsCluster(whole, emoji));
      topWrap.appendChild(wholeCircle);
      stage.appendChild(topWrap);

      // Connecting lines (SVG)
      var svgNS = 'http://www.w3.org/2000/svg';
      var svg = document.createElementNS(svgNS, 'svg');
      svg.setAttribute('class', 'ls-nb-lines');
      svg.setAttribute('viewBox', '0 0 280 54');
      svg.setAttribute('aria-hidden', 'true');

      var lineL = document.createElementNS(svgNS, 'path');
      lineL.setAttribute('d', 'M140 2 C140 26, 56 20, 56 52');
      lineL.setAttribute('fill', 'none');
      lineL.setAttribute('stroke', '#DFCFB8');
      lineL.setAttribute('stroke-width', '5');
      lineL.setAttribute('stroke-linecap', 'round');

      var lineR = document.createElementNS(svgNS, 'path');
      lineR.setAttribute('d', 'M140 2 C140 26, 224 20, 224 52');
      lineR.setAttribute('fill', 'none');
      lineR.setAttribute('stroke', '#DFCFB8');
      lineR.setAttribute('stroke-width', '5');
      lineR.setAttribute('stroke-linecap', 'round');

      svg.appendChild(lineL);
      svg.appendChild(lineR);
      stage.appendChild(svg);

      // Bottom Two Part Circles
      var botWrap = document.createElement('div');
      botWrap.className = 'ls-nb-bottom';

      var circleA = document.createElement('div');
      circleA.className = 'ls-nb-circle part-a';
      var valA = document.createElement('div');
      valA.className = 'ls-nb-val';
      valA.textContent = String(partA);
      circleA.appendChild(valA);
      circleA.appendChild(renderDotsCluster(partA, emoji));

      var circleB = document.createElement('div');
      circleB.className = 'ls-nb-circle part-b' + (shownB !== null ? ' solved' : '');
      var valB = document.createElement('div');
      valB.className = 'ls-nb-val';
      valB.textContent = shownB !== null ? String(shownB) : '?';
      circleB.appendChild(valB);
      if (shownB !== null) {
        circleB.appendChild(renderDotsCluster(shownB, emoji));
      }

      botWrap.appendChild(circleA);
      botWrap.appendChild(circleB);
      stage.appendChild(botWrap);
      card.appendChild(stage);

      // Equation once solved
      if (shownB !== null) {
        var eq = document.createElement('div');
        eq.className = 'ls-nb-equation';
        eq.textContent = partA + ' + ' + shownB + ' = ' + whole;
        card.appendChild(eq);
      }

      // Big tactile choice buttons
      var choicesRow = document.createElement('div');
      choicesRow.className = 'ls-nb-choices';
      for (var c = 0; c < choices.length; c++) {
        (function (val) {
          var numVal = parseInt(val, 10);
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ls-nb-choice' + (shownB !== null && numVal === partB ? ' right' : '');
          btn.textContent = String(val);
          btn.addEventListener('click', function () {
            if (numVal === partB) {
              state.nbSolvedVal = partB;
              var praise = uiText(lang, 'nbPraise', partA, partB, whole);
              state.feedback = { kind: 'great', text: praise };
              doSpeak(ctx, praise.replace(/✨\s*/g, ''), lang);
              markSolvedAndCheckAll(activity, rounds);
              render();
            } else {
              var hint = uiText(lang, 'nbHint', whole);
              state.feedback = { kind: 'hint', text: '💡 ' + hint };
              doSpeak(ctx, hint, lang);
              btn.classList.add('nudge');
              window.setTimeout(function () {
                btn.classList.remove('nudge');
                render();
              }, 380);
            }
          });
          choicesRow.appendChild(btn);
        })(choices[c]);
      }
      card.appendChild(choicesRow);

      // Feedback banner
      if (state.feedback) {
        var fb = document.createElement('div');
        fb.className = 'ls-ma-feedback ' + state.feedback.kind;
        fb.textContent = state.feedback.text;
        card.appendChild(fb);
      }

      // Next button when solved
      if (shownB !== null) {
        var actions = document.createElement('div');
        actions.className = 'ls-ma-actions';
        var hasNext = state.roundIdx < rounds.length - 1;
        var nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'ls-ma-next-btn';
        nextBtn.textContent = hasNext ? uiText(lang, 'next') : uiText(lang, 'allDone');
        nextBtn.addEventListener('click', function () {
          state.roundIdx = hasNext ? state.roundIdx + 1 : 0;
          if (!hasNext) state.startMs = Date.now();
          initRoundState(activity, rounds[state.roundIdx]);
          render();
        });
        actions.appendChild(nextBtn);
        card.appendChild(actions);
      }
    }

    render();
  };
})();
