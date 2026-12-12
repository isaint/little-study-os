/* LittleStudy OS — Interactive Growth Sticker Garden (garden.js) */
(function () {
  'use strict';

  window.LSModules = window.LSModules || {};

  var STYLE_ID = 'ls-mod-garden-style';
  var renderSeq = 0;

  // Curated scenic spots (x%, y%) for single-tap instant sticker placement
  var DEFAULT_SPOTS = [
    { x: 18, y: 22 }, { x: 82, y: 24 }, { x: 24, y: 74 }, { x: 76, y: 74 },
    { x: 14, y: 56 }, { x: 86, y: 56 }, { x: 34, y: 82 }, { x: 66, y: 82 },
    { x: 30, y: 26 }, { x: 70, y: 26 }, { x: 16, y: 82 }, { x: 84, y: 82 },
    { x: 34, y: 64 }, { x: 66, y: 64 }, { x: 42, y: 18 }, { x: 58, y: 18 },
    { x: 22, y: 42 }, { x: 78, y: 42 }, { x: 46, y: 84 }, { x: 54, y: 84 }
  ];

  var UI = {
    yue: {
      loading: '正在打開你嘅成長花園...',
      loadFail: '暫時連唔到成長花園，請稍後再試一次。',
      retry: '再試一次',
      gardenTitle: '我嘅成長花園',
      stageBadge: '第 {s} / 5 階段',
      xpProgress: '成長值 {xp} / {next}',
      maxStage: '滿級星光樹屋 ✨',
      waterBtn: '💧 幫小樹淋水（仲有 {n} 滴）',
      waterBtnZero: '💧 幫小樹淋水（仲有 0 滴）',
      watering: '💧 正在淋水...',
      noDropsHint: '睇完 1 本繪本或者玩完 1 個小遊戲，就可以收集新水滴啦！',
      backHome: '🏠 今日小冒險',
      waterPraise: [
        '咕嚕咕嚕，小樹飲飽水，開心到搖搖擺擺！',
        '多謝你幫小樹淋水呀，葉仔變得更加翠綠啦！',
        '嘩，清涼嘅水滴落落嚟，小樹越長越高啦！'
      ],
      levelUpBanner: '✨ 好叻呀！小樹長大咗，變成咗「{stage}」！',
      levelUpSpeak: '太棒啦！小樹長大啦，變成咗{stage}！',
      moveHint: '點一點花園入面任何地方，就可以將「{name}」擺過去啦！',
      idleHint: '點下面亮起嘅貼紙放去花園，或者點花園入面嘅貼紙移動位置',
      removeAria: '將貼紙收返入相冊',
      albumTitle: '貼紙收藏冊',
      albumCount: '已解鎖 {u} / {t} 張',
      albumHint: '繼續探索解鎖更多貼紙',
      inGarden: '喺花園',
      lockedHint: '繼續睇繪本或玩小遊戲，就會遇到更多新貼紙啦！',
      saveFail: '貼紙保存未成功，請再試一次',
      waterFail: '淋水未成功，請稍後再試'
    },
    zh: {
      loading: '正在打开你的成长花园...',
      loadFail: '暂时连不上成长花园，请稍后再试一次。',
      retry: '再试一次',
      gardenTitle: '我的成长花园',
      stageBadge: '第 {s} / 5 阶',
      xpProgress: '成长值 {xp} / {next}',
      maxStage: '满级星光树屋 ✨',
      waterBtn: '💧 给小树浇水（还有 {n} 滴）',
      waterBtnZero: '💧 给小树浇水（还有 0 滴）',
      watering: '💧 正在浇水...',
      noDropsHint: '完成 1 本绘本或 1 个小游戏，就能收集新水滴啦！',
      backHome: '🏠 今日小冒险',
      waterPraise: [
        '咕噜咕噜，小树喝饱水啦，开心地摇了摇叶子！',
        '谢谢你给小树浇水，小树变得更有精神啦！',
        '哇，清凉的水滴落下来，小树又长大一点点啦！'
      ],
      levelUpBanner: '✨ 太棒啦！小树长大啦，变成了「{stage}」！',
      levelUpSpeak: '太棒啦！小树长大啦，变成了{stage}！',
      moveHint: '点一点花园里的任意地方，就能把「{name}」搬过去啦！',
      idleHint: '点下面亮起来的贴纸放到花园里，或点花园里的贴纸调整位置',
      removeAria: '把贴纸收回收藏册',
      albumTitle: '贴纸收藏册',
      albumCount: '已解锁 {u} / {t} 张',
      albumHint: '继续探索解锁更多贴纸',
      inGarden: '在花园',
      lockedHint: '继续看绘本或玩小游戏，就会遇见新贴纸啦！',
      saveFail: '贴纸保存失败，请再试一次',
      waterFail: '浇水失败，请稍后再试'
    },
    en: {
      loading: 'Opening your Growth Garden...',
      loadFail: 'Could not load your garden right now. Please try again.',
      retry: 'Try Again',
      gardenTitle: 'My Growth Garden',
      stageBadge: 'Stage {s} / 5',
      xpProgress: 'Growth {xp} / {next}',
      maxStage: 'Starry Treehouse ✨',
      waterBtn: '💧 Water the Tree ({n} left)',
      waterBtnZero: '💧 Water the Tree (0 left)',
      watering: '💧 Watering...',
      noDropsHint: 'Finish 1 storybook or 1 little game to collect a new water drop!',
      backHome: '🏠 Today\'s Adventure',
      waterPraise: [
        'Glug glug! Your little tree loves the fresh water!',
        'Thank you for watering! The leaves look so bright and happy!',
        'Splash! Your little tree is growing stronger every day!'
      ],
      levelUpBanner: '✨ Hooray! Your tree grew into a "{stage}"!',
      levelUpSpeak: 'Hooray! Your little tree grew into a {stage}!',
      moveHint: 'Tap anywhere in the garden to place "{name}" there!',
      idleHint: 'Tap a bright sticker below to add it, or tap a sticker in the garden to move it',
      removeAria: 'Put sticker back in album',
      albumTitle: 'Sticker Collection Album',
      albumCount: '{u} / {t} unlocked',
      albumHint: 'Keep exploring to unlock more stickers',
      inGarden: 'Placed',
      lockedHint: 'Keep reading and playing to discover new stickers!',
      saveFail: 'Could not save stickers right now.',
      waterFail: 'Could not water the tree right now.'
    }
  };

  function getLang(ctx) {
    var l = ctx && typeof ctx.getLang === 'function' ? ctx.getLang() : 'yue';
    return UI[l] ? l : 'zh';
  }

  function uiStr(lang, key) {
    var pack = UI[lang] || UI.zh;
    return pack[key] !== undefined ? pack[key] : (UI.zh[key] || '');
  }

  function fmt(template, vars) {
    var out = String(template || '');
    for (var k in vars) {
      if (Object.prototype.hasOwnProperty.call(vars, k)) {
        out = out.replace('{' + k + '}', String(vars[k]));
      }
    }
    return out;
  }

  function locText(ctx, obj, fallback) {
    if (ctx && typeof ctx.t === 'function') {
      var res = ctx.t(obj, fallback);
      if (res) return String(res);
    }
    if (!obj) return fallback ? String(fallback) : '';
    if (typeof obj === 'string') return obj;
    var lang = getLang(ctx);
    return String(obj[lang] || obj.zh || obj.yue || obj.en || fallback || '');
  }

  function safeSpeak(ctx, text, lang) {
    if (!text) return;
    if (ctx && typeof ctx.speak === 'function') {
      ctx.speak(String(text), lang || getLang(ctx));
    }
  }

  function safeToast(ctx, msg) {
    if (!msg) return;
    if (ctx && typeof ctx.toast === 'function') {
      ctx.toast(String(msg));
    }
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function clonePlaced(arr) {
    var out = [];
    if (!arr || !arr.length) return out;
    for (var i = 0; i < arr.length; i++) {
      out.push({
        id: String(arr[i].id),
        x: clamp(Math.round(Number(arr[i].x) || 50), 6, 94),
        y: clamp(Math.round(Number(arr[i].y) || 50), 10, 90)
      });
    }
    return out;
  }

  function pickFreeSpot(placed) {
    var list = placed || [];
    for (var i = 0; i < DEFAULT_SPOTS.length; i++) {
      var spot = DEFAULT_SPOTS[i];
      var crowded = false;
      for (var j = 0; j < list.length; j++) {
        var dx = spot.x - (Number(list[j].x) || 0);
        var dy = spot.y - (Number(list[j].y) || 0);
        if (dx * dx + dy * dy < 130) {
          crowded = true;
          break;
        }
      }
      if (!crowded) {
        return { x: spot.x, y: spot.y };
      }
    }
    var fallback = DEFAULT_SPOTS[list.length % DEFAULT_SPOTS.length];
    return { x: fallback.x, y: fallback.y };
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var css = [
      '.ls-gd-wrap { max-width: 980px; margin: 0 auto; padding: 8px 4px 36px; color: var(--ink, #2C2620); }',
      '.ls-gd-wrap button { touch-action: manipulation; }',

      /* Top Status Card */
      '.ls-gd-header { background: var(--surface, #FFFFFF); border: 2px solid var(--border, #EFE5D6); border-radius: var(--radius, 22px); box-shadow: var(--shadow-sm, 0 4px 12px rgba(72,50,24,0.06)); padding: 14px 18px; margin-bottom: 16px; display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; }',
      '.ls-gd-title-group { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }',
      '.ls-gd-title { margin: 0; font-size: 21px; font-weight: 900; color: var(--ink, #2C2620); }',
      '.ls-gd-stage-pill { display: inline-flex; align-items: center; gap: 6px; padding: 5px 13px; border-radius: 999px; background: var(--en-soft, #E6F6F2); color: var(--en, #2A8C7A); font-size: 14px; font-weight: 900; }',

      '.ls-gd-xp-box { display: flex; align-items: center; gap: 10px; min-width: 210px; flex: 1; max-width: 340px; }',
      '.ls-gd-xp-track { flex: 1; height: 14px; border-radius: 999px; background: var(--surface-soft, #F9F2E7); border: 1.5px solid var(--border, #EFE5D6); overflow: hidden; }',
      '.ls-gd-xp-fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, #74C67A, #36A46F); transition: width 0.45s ease; }',
      '.ls-gd-xp-label { font-size: 13px; font-weight: 900; color: var(--ink-soft, #6E6256); white-space: nowrap; }',

      /* Level Up Celebration Banner */
      '.ls-gd-levelup { background: linear-gradient(135deg, #FFF7D6 0%, #FFEBA8 100%); border: 2.5px solid var(--gold, #F2B134); border-radius: 18px; padding: 14px 18px; margin-bottom: 14px; text-align: center; font-size: 18px; font-weight: 900; color: #5C3A00; box-shadow: 0 8px 20px rgba(242,177,52,0.22); animation: ls-gd-pop 0.45s ease; }',

      /* Interactive 16:9 Garden Canvas */
      '.ls-gd-stage-card { background: var(--surface, #FFFFFF); border: 2.5px solid var(--border, #EFE5D6); border-radius: var(--radius, 22px); box-shadow: var(--shadow, 0 10px 28px rgba(72,50,24,0.08)); padding: 12px; margin-bottom: 16px; }',
      '.ls-gd-canvas { position: relative; width: 100%; aspect-ratio: 16 / 9; min-height: 220px; border-radius: 16px; overflow: hidden; cursor: pointer; user-select: none; -webkit-user-select: none; background: #DEF2FF; }',
      '.ls-gd-canvas.placing { box-shadow: inset 0 0 0 4px var(--gold, #F2B134); cursor: crosshair; }',
      '.ls-gd-svg { width: 100%; height: 100%; display: block; pointer-events: none; }',

      /* Subtle Cloud & Tree Animations */
      '.ls-gd-cloud-1 { animation: ls-gd-drift-1 26s ease-in-out infinite alternate; }',
      '.ls-gd-cloud-2 { animation: ls-gd-drift-2 32s ease-in-out infinite alternate; }',
      '@keyframes ls-gd-drift-1 { from { transform: translateX(-14px); } to { transform: translateX(26px); } }',
      '@keyframes ls-gd-drift-2 { from { transform: translateX(18px); } to { transform: translateX(-22px); } }',

      '.ls-gd-tree-group { transform-origin: 400px 345px; }',
      '.ls-gd-canvas.tree-bounce .ls-gd-tree-group { animation: ls-gd-tree-bounce 0.85s ease; }',
      '@keyframes ls-gd-tree-bounce { 0% { transform: scale(1, 1); } 25% { transform: scale(1.06, 0.94); } 50% { transform: scale(0.96, 1.07); } 75% { transform: scale(1.02, 0.98); } 100% { transform: scale(1, 1); } }',

      '.ls-gd-star-twinkle { animation: ls-gd-twinkle 2.4s ease-in-out infinite; }',
      '@keyframes ls-gd-twinkle { 0%, 100% { opacity: 0.95; } 50% { opacity: 0.35; } }',

      /* Placed Sticker Badges */
      '.ls-gd-placed-layer { position: absolute; inset: 0; pointer-events: none; }',
      '.ls-gd-placed-wrap { position: absolute; transform: translate(-50%, -50%); pointer-events: auto; transition: left 0.25s ease, top 0.25s ease; }',
      '.ls-gd-placed-wrap.selected { z-index: 6; }',
      '.ls-gd-placed-item { width: 58px; height: 58px; border-radius: 50%; background: rgba(255,255,255,0.88); border: 2.5px solid rgba(255,255,255,0.96); box-shadow: 0 6px 16px rgba(64,46,24,0.18); display: flex; align-items: center; justify-content: center; font-size: 34px; line-height: 1; transition: transform 0.16s ease, box-shadow 0.16s ease; }',
      '.ls-gd-placed-item:active { transform: scale(0.92); }',
      '.ls-gd-placed-item.pop { animation: ls-gd-sticker-pop 0.42s ease; }',
      '.ls-gd-placed-item.selected { border-color: var(--gold, #F2B134); background: #FFFBEA; box-shadow: 0 0 0 5px rgba(242,177,52,0.38), 0 8px 20px rgba(64,46,24,0.22); }',
      '@keyframes ls-gd-sticker-pop { 0% { transform: scale(0.45); } 65% { transform: scale(1.16); } 100% { transform: scale(1); } }',

      '.ls-gd-remove-btn { position: absolute; top: -8px; right: -8px; width: 28px; height: 28px; border-radius: 50%; background: var(--yue, #E86A33); color: #FFFFFF; border: 2px solid #FFFFFF; font-size: 16px; font-weight: 900; line-height: 1; display: flex; align-items: center; justify-content: center; box-shadow: 0 3px 8px rgba(0,0,0,0.2); z-index: 8; }',

      /* Watering Droplets & Level-up Sparkles FX Layer */
      '.ls-gd-fx-layer { position: absolute; inset: 0; pointer-events: none; overflow: hidden; z-index: 10; }',
      '.ls-gd-drop { position: absolute; top: 8%; font-size: 24px; opacity: 0; animation: ls-gd-fall 0.95s ease-in forwards; }',
      '@keyframes ls-gd-fall { 0% { opacity: 0; transform: translateY(-10px) scale(0.7); } 20% { opacity: 1; } 85% { opacity: 1; } 100% { opacity: 0; transform: translateY(190px) scale(1.05); } }',

      '.ls-gd-sparkle { position: absolute; font-size: 26px; opacity: 0; animation: ls-gd-burst 1.3s ease-out forwards; }',
      '@keyframes ls-gd-burst { 0% { opacity: 0; transform: translateY(14px) scale(0.5); } 25% { opacity: 1; transform: translateY(-8px) scale(1.15); } 100% { opacity: 0; transform: translateY(-54px) scale(0.85); } }',

      '.ls-gd-hint-bar { margin-top: 10px; padding: 9px 14px; border-radius: 12px; background: var(--surface-soft, #F9F2E7); font-size: 14px; font-weight: 800; color: var(--ink-soft, #6E6256); text-align: center; }',
      '.ls-gd-hint-bar.active { background: #FFF5D6; color: #6B4200; border: 1.5px solid var(--gold, #F2B134); }',

      /* Watering Control Bar */
      '.ls-gd-water-card { background: var(--surface, #FFFFFF); border: 2px solid var(--border, #EFE5D6); border-radius: var(--radius, 22px); box-shadow: var(--shadow-sm, 0 4px 12px rgba(72,50,24,0.06)); padding: 16px 18px; margin-bottom: 20px; display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; }',
      '.ls-gd-water-btn { min-height: 60px; padding: 0 28px; border-radius: 999px; background: linear-gradient(135deg, #3CA7E2, #1D82BD); color: #FFFFFF; font-size: 19px; font-weight: 900; display: inline-flex; align-items: center; justify-content: center; gap: 8px; box-shadow: 0 7px 18px rgba(29,130,189,0.3); transition: transform 0.15s ease, opacity 0.15s ease; }',
      '.ls-gd-water-btn:active:not(:disabled) { transform: scale(0.96); }',
      '.ls-gd-water-btn:disabled { background: #E3E7EA; color: #7C8790; box-shadow: none; cursor: default; }',

      '.ls-gd-empty-drops { flex: 1; min-width: 240px; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; background: var(--zh-soft, #FFF6E0); border: 1.5px solid #F2D798; border-radius: 16px; padding: 10px 14px; }',
      '.ls-gd-empty-text { margin: 0; font-size: 15px; font-weight: 800; color: #6A4404; flex: 1; min-width: 180px; }',
      '.ls-gd-home-btn { min-height: 48px; padding: 0 18px; border-radius: 999px; background: var(--yue, #E86A33); color: #FFFFFF; font-size: 15px; font-weight: 900; display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 4px 12px rgba(232,106,51,0.24); transition: transform 0.15s ease; }',
      '.ls-gd-home-btn:active { transform: scale(0.96); }',

      /* Sticker Collection Album */
      '.ls-gd-album { background: var(--surface, #FFFFFF); border: 2px solid var(--border, #EFE5D6); border-radius: var(--radius, 22px); box-shadow: var(--shadow-sm, 0 4px 12px rgba(72,50,24,0.06)); padding: 18px; }',
      '.ls-gd-album-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 14px; }',
      '.ls-gd-album-title { margin: 0; font-size: 20px; font-weight: 900; color: var(--ink, #2C2620); }',
      '.ls-gd-album-meta { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-size: 14px; font-weight: 800; color: var(--ink-soft, #6E6256); }',
      '.ls-gd-album-count { padding: 4px 11px; border-radius: 999px; background: var(--yue-soft, #FFF0E8); color: var(--yue, #E86A33); font-weight: 900; }',

      '.ls-gd-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; }',
      '.ls-gd-tile { min-height: 98px; padding: 10px 8px; border-radius: 18px; border: 2px solid var(--border, #EFE5D6); background: var(--bg, #FFF9F0); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; position: relative; transition: transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease; }',
      '.ls-gd-tile.unlocked { background: #FFFFFF; box-shadow: var(--shadow-sm, 0 4px 12px rgba(72,50,24,0.06)); }',
      '.ls-gd-tile.unlocked:active { transform: scale(0.95); }',
      '.ls-gd-tile.selected { border-color: var(--gold, #F2B134); background: #FFF9E6; box-shadow: 0 0 0 4px rgba(242,177,52,0.3); }',
      '.ls-gd-tile.locked { background: var(--surface-soft, #F9F2E7); border-style: dashed; opacity: 0.72; }',

      '.ls-gd-tile-emoji { font-size: 38px; line-height: 1; user-select: none; }',
      '.ls-gd-tile.locked .ls-gd-tile-emoji { filter: grayscale(1) brightness(0.75); opacity: 0.32; }',
      '.ls-gd-tile-lock { position: absolute; top: 8px; right: 8px; font-size: 15px; }',
      '.ls-gd-tile-placed { position: absolute; top: 7px; right: 7px; padding: 2px 7px; border-radius: 999px; background: #E6F6EC; color: #247247; font-size: 11px; font-weight: 900; }',
      '.ls-gd-tile-name { font-size: 13px; font-weight: 800; color: var(--ink, #2C2620); text-align: center; line-height: 1.25; }',
      '.ls-gd-tile.locked .ls-gd-tile-name { color: var(--ink-soft, #6E6256); }',

      '.ls-gd-album-foot { margin-top: 14px; text-align: center; font-size: 14px; font-weight: 700; color: var(--ink-soft, #6E6256); }',

      /* Loading / Error */
      '.ls-gd-status { background: var(--surface, #FFFFFF); border: 2px dashed var(--border, #EFE5D6); border-radius: var(--radius, 22px); padding: 34px 20px; text-align: center; }',
      '.ls-gd-status-emoji { font-size: 48px; margin-bottom: 10px; }',
      '.ls-gd-status-msg { margin: 0 0 14px; font-size: 17px; font-weight: 800; color: var(--ink-soft, #6E6256); }',
      '.ls-gd-retry-btn { min-height: 48px; padding: 0 22px; border-radius: 999px; background: var(--en, #2A8C7A); color: #FFFFFF; font-size: 15px; font-weight: 900; }',

      '@keyframes ls-gd-pop { 0% { transform: scale(0.94); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }',

      '@media (max-width: 780px) {',
      '  .ls-gd-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }',
      '  .ls-gd-placed-item { width: 50px; height: 50px; font-size: 29px; }',
      '}',
      '@media (max-width: 520px) {',
      '  .ls-gd-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 9px; }',
      '  .ls-gd-water-btn { width: 100%; font-size: 17px; }',
      '  .ls-gd-placed-item { width: 44px; height: 44px; font-size: 25px; }',
      '}'
    ].join('\n');

    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }

  function buildTreeStageSvg(stage) {
    var st = Math.max(1, Math.min(5, Number(stage) || 1));

    if (st === 1) {
      // Stage 1: Cozy soil mound + glowing little seed
      return ''
        + '<ellipse cx="400" cy="348" rx="76" ry="26" fill="#9E6A40"/>'
        + '<path d="M332 350 Q400 304 468 350 Z" fill="#B57E4F"/>'
        + '<circle cx="400" cy="316" r="34" fill="url(#lsGdSeedGlow)"/>'
        + '<path d="M400 295 C414 303 418 320 400 328 C382 320 386 303 400 295 Z" fill="#E39D3B" stroke="#9B5E16" stroke-width="2.5"/>'
        + '<path d="M400 301 C405 307 406 316 400 322" fill="none" stroke="#FFF3C8" stroke-width="2.2" stroke-linecap="round"/>'
        + '<circle cx="378" cy="296" r="3.5" fill="#FFE07A" class="ls-gd-star-twinkle"/>'
        + '<circle cx="424" cy="300" r="3" fill="#FFE07A" class="ls-gd-star-twinkle"/>'
        + '<circle cx="400" cy="280" r="4" fill="#FFF3B0" class="ls-gd-star-twinkle"/>';
    }

    if (st === 2) {
      // Stage 2: Bright two-leaf sprout with warm smile
      return ''
        + '<ellipse cx="400" cy="350" rx="74" ry="24" fill="#9E6A40"/>'
        + '<path d="M336 350 Q400 312 464 350 Z" fill="#B57E4F"/>'
        + '<path d="M400 330 Q398 286 400 246" fill="none" stroke="#5EB55B" stroke-width="11" stroke-linecap="round"/>'
        + '<path d="M398 262 C360 226 328 248 346 278 C362 300 388 282 398 262 Z" fill="#7ED36B" stroke="#4D9E4A" stroke-width="2.5"/>'
        + '<path d="M402 254 C442 216 474 240 454 272 C438 296 412 276 402 254 Z" fill="#8FE07A" stroke="#4D9E4A" stroke-width="2.5"/>'
        + '<path d="M392 262 Q368 258 354 268" fill="none" stroke="#4D9E4A" stroke-width="2" stroke-linecap="round"/>'
        + '<path d="M408 255 Q434 252 446 263" fill="none" stroke="#4D9E4A" stroke-width="2" stroke-linecap="round"/>'
        + '<circle cx="400" cy="240" r="22" fill="#A5EA8D" stroke="#53A84E" stroke-width="2.5"/>'
        + '<circle cx="393" cy="237" r="2.6" fill="#2E4A2C"/>'
        + '<circle cx="407" cy="237" r="2.6" fill="#2E4A2C"/>'
        + '<path d="M394 245 Q400 251 406 245" fill="none" stroke="#2E4A2C" stroke-width="2.2" stroke-linecap="round"/>'
        + '<circle cx="386" cy="242" r="3" fill="#FFB2B2" opacity="0.75"/>'
        + '<circle cx="414" cy="242" r="3" fill="#FFB2B2" opacity="0.75"/>';
    }

    if (st === 3) {
      // Stage 3: Sturdy young sapling with leafy crown
      return ''
        + '<ellipse cx="400" cy="356" rx="68" ry="15" fill="#6EAE5E" opacity="0.5"/>'
        + '<path d="M385 352 Q390 286 392 232 L410 232 Q411 288 418 352 Z" fill="#9E673D"/>'
        + '<path d="M395 270 Q370 250 362 238" fill="none" stroke="#9E673D" stroke-width="9" stroke-linecap="round"/>'
        + '<path d="M406 262 Q430 246 438 234" fill="none" stroke="#9E673D" stroke-width="8" stroke-linecap="round"/>'
        + '<circle cx="358" cy="212" r="46" fill="#6CC463"/>'
        + '<circle cx="442" cy="212" r="46" fill="#63BA5A"/>'
        + '<circle cx="400" cy="176" r="56" fill="#7ED672"/>'
        + '<circle cx="400" cy="218" r="48" fill="#75CD69"/>'
        + '<circle cx="384" cy="162" r="18" fill="#A2E894" opacity="0.55"/>'
        + '<path d="M372 350 Q378 336 384 350 M416 350 Q422 334 428 350" fill="none" stroke="#539B4B" stroke-width="3" stroke-linecap="round"/>';
    }

    if (st === 4) {
      // Stage 4: Lush blooming tree with pink/gold blossoms & apples
      return ''
        + '<ellipse cx="400" cy="360" rx="86" ry="18" fill="#68A858" opacity="0.5"/>'
        + '<path d="M377 356 Q385 278 387 210 L415 210 Q417 280 427 356 Z" fill="#955E35"/>'
        + '<path d="M390 258 Q352 234 334 218" fill="none" stroke="#955E35" stroke-width="11" stroke-linecap="round"/>'
        + '<path d="M412 248 Q448 228 466 212" fill="none" stroke="#955E35" stroke-width="11" stroke-linecap="round"/>'
        + '<circle cx="332" cy="198" r="56" fill="#5CB757"/>'
        + '<circle cx="468" cy="198" r="56" fill="#54AE4F"/>'
        + '<circle cx="364" cy="144" r="58" fill="#73CC6B"/>'
        + '<circle cx="438" cy="144" r="56" fill="#69C261"/>'
        + '<circle cx="400" cy="126" r="62" fill="#82D978"/>'
        + '<circle cx="400" cy="196" r="60" fill="#6EC666"/>'
        + '<circle cx="382" cy="110" r="22" fill="#A9ED9B" opacity="0.5"/>'
        // Rosy apples
        + '<circle cx="348" cy="206" r="10" fill="#E85A4F"/><circle cx="345" cy="202" r="3" fill="#FFA49C"/>'
        + '<circle cx="452" cy="196" r="10" fill="#E85A4F"/><circle cx="449" cy="192" r="3" fill="#FFA49C"/>'
        + '<circle cx="402" cy="158" r="9.5" fill="#E85A4F"/><circle cx="399" cy="154" r="2.8" fill="#FFA49C"/>'
        // Pink & gold blossoms
        + '<g fill="#FFB8CE"><circle cx="320" cy="176" r="7"/><circle cx="382" cy="116" r="7"/><circle cx="444" cy="128" r="7"/><circle cx="480" cy="182" r="6.5"/><circle cx="366" cy="178" r="6"/></g>'
        + '<g fill="#FFE169"><circle cx="320" cy="176" r="2.8"/><circle cx="382" cy="116" r="2.8"/><circle cx="444" cy="128" r="2.8"/><circle cx="480" cy="182" r="2.5"/><circle cx="366" cy="178" r="2.4"/></g>';
    }

    // Stage 5: Magical Starry Treehouse nestled in blooming branches with lantern & ladder!
    return ''
      + '<ellipse cx="400" cy="364" rx="102" ry="20" fill="#63A354" opacity="0.5"/>'
      // Sturdy grand trunk & roots
      + '<path d="M366 360 Q380 280 382 204 L420 204 Q422 280 438 360 Z" fill="#8D562E"/>'
      + '<path d="M385 256 Q340 232 318 206" fill="none" stroke="#8D562E" stroke-width="14" stroke-linecap="round"/>'
      + '<path d="M416 246 Q460 226 482 198" fill="none" stroke="#8D562E" stroke-width="14" stroke-linecap="round"/>'
      // Grand blooming canopy
      + '<circle cx="316" cy="192" r="64" fill="#52AE52"/>'
      + '<circle cx="484" cy="192" r="64" fill="#4BA54B"/>'
      + '<circle cx="348" cy="128" r="64" fill="#69C564"/>'
      + '<circle cx="452" cy="128" r="64" fill="#61BC5C"/>'
      + '<circle cx="400" cy="102" r="70" fill="#7BD573"/>'
      + '<circle cx="400" cy="188" r="66" fill="#66C061"/>'
      // Rope/wooden ladder descending from treehouse to meadow
      + '<line x1="364" y1="220" x2="352" y2="356" stroke="#C88B4B" stroke-width="4" stroke-linecap="round"/>'
      + '<line x1="386" y1="220" x2="374" y2="356" stroke="#C88B4B" stroke-width="4" stroke-linecap="round"/>'
      + '<line x1="362" y1="242" x2="384" y2="242" stroke="#E2A865" stroke-width="4" stroke-linecap="round"/>'
      + '<line x1="360" y1="266" x2="382" y2="266" stroke="#E2A865" stroke-width="4" stroke-linecap="round"/>'
      + '<line x1="358" y1="290" x2="380" y2="290" stroke="#E2A865" stroke-width="4" stroke-linecap="round"/>'
      + '<line x1="356" y1="314" x2="378" y2="314" stroke="#E2A865" stroke-width="4" stroke-linecap="round"/>'
      + '<line x1="354" y1="338" x2="376" y2="338" stroke="#E2A865" stroke-width="4" stroke-linecap="round"/>'
      // Cozy Timber Treehouse Cabin
      + '<rect x="352" y="210" width="96" height="12" rx="5" fill="#A66A38"/>'
      + '<rect x="364" y="156" width="72" height="56" rx="6" fill="#EBB678" stroke="#9B6232" stroke-width="2.5"/>'
      + '<polygon points="354,160 400,124 446,160" fill="#D96B43" stroke="#9E4222" stroke-width="2.5" stroke-linejoin="round"/>'
      // Glowing arched treehouse window
      + '<path d="M388 196 L388 176 A12 12 0 0 1 412 176 L412 196 Z" fill="#FFF3A8" stroke="#9B6232" stroke-width="2.5"/>'
      + '<line x1="400" y1="164" x2="400" y2="196" stroke="#9B6232" stroke-width="2"/>'
      + '<line x1="388" y1="182" x2="412" y2="182" stroke="#9B6232" stroke-width="2"/>'
      // Hanging warm glowing lantern
      + '<line x1="448" y1="214" x2="448" y2="232" stroke="#8D562E" stroke-width="2.5"/>'
      + '<circle cx="448" cy="242" r="18" fill="url(#lsGdSeedGlow)"/>'
      + '<rect x="441" y="232" width="14" height="18" rx="5" fill="#FFE680" stroke="#C87E1E" stroke-width="2"/>'
      // Blossoms & twinkling stars around the treetop
      + '<g fill="#FFB8CE"><circle cx="304" cy="176" r="7"/><circle cx="496" cy="182" r="7"/><circle cx="332" cy="118" r="6.5"/><circle cx="468" cy="118" r="6.5"/></g>'
      + '<g fill="#FFE066" class="ls-gd-star-twinkle">'
      + '<polygon points="330,72 333,80 341,80 335,85 337,93 330,88 323,93 325,85 319,80 327,80"/>'
      + '<polygon points="470,70 473,78 481,78 475,83 477,91 470,86 463,91 465,83 459,78 467,78"/>'
      + '<polygon points="400,32 403,41 413,41 405,47 408,56 400,50 392,56 395,47 387,41 397,41"/>'
      + '</g>';
  }

  function buildLandscapeSvg(stage) {
    // Purely static trusted SVG markup — no API text interpolated
    var fence = '';
    for (var fx = 28; fx <= 772; fx += 44) {
      fence += '<rect x="' + fx + '" y="274" width="11" height="44" rx="4" fill="#E8CFAF" stroke="#C6A680" stroke-width="1.5"/>';
    }
    fence += '<rect x="14" y="286" width="772" height="8" rx="4" fill="#F0D9BB" stroke="#C6A680" stroke-width="1.5"/>';
    fence += '<rect x="14" y="302" width="772" height="8" rx="4" fill="#E6CAA6" stroke="#C6A680" stroke-width="1.5"/>';

    return ''
      + '<svg class="ls-gd-svg" viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
      + '  <defs>'
      + '    <linearGradient id="lsGdSky" x1="0" y1="0" x2="0" y2="1">'
      + '      <stop offset="0%" stop-color="#CFEFFF"/>'
      + '      <stop offset="56%" stop-color="#FFF6E2"/>'
      + '      <stop offset="100%" stop-color="#FFEAD1"/>'
      + '    </linearGradient>'
      + '    <radialGradient id="lsGdSunGlow" cx="50%" cy="50%" r="50%">'
      + '      <stop offset="0%" stop-color="#FFE27A" stop-opacity="0.9"/>'
      + '      <stop offset="60%" stop-color="#FFE27A" stop-opacity="0.28"/>'
      + '      <stop offset="100%" stop-color="#FFE27A" stop-opacity="0"/>'
      + '    </radialGradient>'
      + '    <radialGradient id="lsGdSeedGlow" cx="50%" cy="50%" r="50%">'
      + '      <stop offset="0%" stop-color="#FFF099" stop-opacity="0.88"/>'
      + '      <stop offset="100%" stop-color="#FFF099" stop-opacity="0"/>'
      + '    </radialGradient>'
      + '  </defs>'
      // Sky
      + '  <rect x="0" y="0" width="800" height="450" fill="url(#lsGdSky)"/>'
      // Warm sun
      + '  <circle cx="108" cy="84" r="66" fill="url(#lsGdSunGlow)"/>'
      + '  <circle cx="108" cy="84" r="32" fill="#FFD966"/>'
      + '  <circle cx="108" cy="84" r="24" fill="#FFE898"/>'
      // Soft drifting clouds
      + '  <g class="ls-gd-cloud-1" fill="#FFFFFF" opacity="0.88">'
      + '    <circle cx="240" cy="86" r="24"/><circle cx="266" cy="78" r="30"/><circle cx="296" cy="88" r="22"/><rect x="236" y="88" width="64" height="22" rx="11"/>'
      + '  </g>'
      + '  <g class="ls-gd-cloud-2" fill="#FFFFFF" opacity="0.84">'
      + '    <circle cx="600" cy="74" r="22"/><circle cx="626" cy="66" r="28"/><circle cx="654" cy="76" r="20"/><rect x="596" y="76" width="62" height="20" rx="10"/>'
      + '  </g>'
      // Distant & midground rolling green hills
      + '  <path d="M0 306 Q200 232 420 286 T800 268 L800 450 L0 450 Z" fill="#C5E8B0"/>'
      + '  <path d="M0 326 Q250 262 500 310 T800 292 L800 450 L0 450 Z" fill="#A5DA8D"/>'
      // Cozy wooden garden fence
      + '  <g>' + fence + '</g>'
      // Foreground lush meadow
      + '  <path d="M0 340 Q220 308 400 322 T800 330 L800 450 L0 450 Z" fill="#89C974"/>'
      // Soft stepping path
      + '  <ellipse cx="400" cy="396" rx="44" ry="12" fill="#EFE0C6" opacity="0.78"/>'
      + '  <ellipse cx="412" cy="426" rx="52" ry="13" fill="#EFE0C6" opacity="0.72"/>'
      // Tiny meadow flowers
      + '  <g>'
      + '    <circle cx="144" cy="378" r="6" fill="#FFFFFF"/><circle cx="144" cy="378" r="2.6" fill="#F6C549"/>'
      + '    <circle cx="218" cy="404" r="5.5" fill="#FFD0DC"/><circle cx="218" cy="404" r="2.4" fill="#F6C549"/>'
      + '    <circle cx="614" cy="396" r="6" fill="#FFFFFF"/><circle cx="614" cy="396" r="2.6" fill="#F6C549"/>'
      + '    <circle cx="678" cy="368" r="5.5" fill="#FFF0A6"/><circle cx="678" cy="368" r="2.3" fill="#E88D33"/>'
      + '  </g>'
      // 5-Stage Growing Tree
      + '  <g class="ls-gd-tree-group">' + buildTreeStageSvg(stage) + '</g>'
      + '</svg>';
  }

  function renderGardenView(containerEl, ctx, initialGarden, mySeq) {
    var lang = getLang(ctx);
    var childId = (ctx && typeof ctx.getChildId === 'function' && ctx.getChildId()) || 'kid-1';

    var state = {
      garden: initialGarden || {},
      placed: clonePlaced((initialGarden && initialGarden.placed_stickers) || []),
      selectedStickerId: null,
      justPoppedId: null,
      isWatering: false,
      levelUpBannerText: ''
    };

    function isActive() {
      return mySeq === renderSeq;
    }

    function getCatalogMap() {
      var map = {};
      var cat = state.garden.sticker_catalog || [];
      for (var i = 0; i < cat.length; i++) {
        map[cat[i].id] = cat[i];
      }
      return map;
    }

    function getUnlockedSet() {
      var set = {};
      var list = state.garden.unlocked_stickers || [];
      for (var i = 0; i < list.length; i++) {
        set[list[i]] = true;
      }
      return set;
    }

    function findPlacedIndex(id) {
      for (var i = 0; i < state.placed.length; i++) {
        if (state.placed[i].id === id) return i;
      }
      return -1;
    }

    function saveStickers(prevPlaced) {
      var payload = {
        child_id: childId,
        placed: clonePlaced(state.placed)
      };
      fetch('/api/learning/garden/stickers', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (resp) {
          if (!resp.ok) throw new Error('HTTP ' + resp.status);
          return resp.json();
        })
        .then(function (res) {
          if (!isActive()) return;
          if (res && res.garden) {
            state.garden = res.garden;
            if (res.garden.placed_stickers) {
              state.placed = clonePlaced(res.garden.placed_stickers);
            }
          }
        })
        .catch(function () {
          if (!isActive()) return;
          if (prevPlaced) {
            state.placed = prevPlaced;
            paint();
          }
          safeToast(ctx, uiStr(lang, 'saveFail'));
        });
    }

    var canvasRef = null;
    var fxLayerRef = null;

    function triggerWaterFx(isLevelUp) {
      if (!canvasRef || !fxLayerRef) return;
      canvasRef.classList.remove('tree-bounce');
      void canvasRef.offsetWidth;
      canvasRef.classList.add('tree-bounce');

      var dropPositions = [42, 46, 50, 54, 58, 44, 52, 56];
      for (var i = 0; i < dropPositions.length; i++) {
        (function (leftPct, delayMs) {
          window.setTimeout(function () {
            if (!fxLayerRef) return;
            var d = document.createElement('span');
            d.className = 'ls-gd-drop';
            d.textContent = '💧';
            d.style.left = leftPct + '%';
            fxLayerRef.appendChild(d);
            window.setTimeout(function () {
              if (d.parentNode) d.parentNode.removeChild(d);
            }, 1050);
          }, delayMs);
        })(dropPositions[i], i * 85);
      }

      if (isLevelUp) {
        var sparkles = ['✨', '🌟', '🎉', '🌸', '⭐', '✨', '🌟', '💛'];
        for (var s = 0; s < sparkles.length; s++) {
          (function (sym, idx) {
            window.setTimeout(function () {
              if (!fxLayerRef) return;
              var sp = document.createElement('span');
              sp.className = 'ls-gd-sparkle';
              sp.textContent = sym;
              sp.style.left = (22 + idx * 8) + '%';
              sp.style.top = (22 + (idx % 3) * 16) + '%';
              fxLayerRef.appendChild(sp);
              window.setTimeout(function () {
                if (sp.parentNode) sp.parentNode.removeChild(sp);
              }, 1400);
            }, idx * 90);
          })(sparkles[s], s);
        }
      }
    }

    function handleWaterClick() {
      var drops = Number(state.garden.water_drops) || 0;
      if (state.isWatering || drops <= 0) return;

      state.isWatering = true;
      state.levelUpBannerText = '';
      paint();
      triggerWaterFx(false);

      fetch('/api/learning/garden/water', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ child_id: childId })
      })
        .then(function (resp) {
          if (!resp.ok) throw new Error('HTTP ' + resp.status);
          return resp.json();
        })
        .then(function (res) {
          if (!isActive()) return;
          state.isWatering = false;
          if (res && res.garden) {
            state.garden = res.garden;
            if (res.garden.placed_stickers) {
              state.placed = clonePlaced(res.garden.placed_stickers);
            }
          }
          var leveledUp = !!(res && res.leveled_up);
          var stageLabel = locText(ctx, state.garden.stage_label, '');

          if (leveledUp) {
            state.levelUpBannerText = fmt(uiStr(lang, 'levelUpBanner'), { stage: stageLabel });
            paint();
            triggerWaterFx(true);
            safeSpeak(ctx, fmt(uiStr(lang, 'levelUpSpeak'), { stage: stageLabel }), lang);
            safeToast(ctx, state.levelUpBannerText);
          } else {
            paint();
            triggerWaterFx(false);
            var praises = uiStr(lang, 'waterPraise');
            var praise = praises[Math.floor(Math.random() * praises.length)] || praises[0];
            safeSpeak(ctx, praise, lang);
          }
        })
        .catch(function () {
          if (!isActive()) return;
          state.isWatering = false;
          paint();
          safeToast(ctx, uiStr(lang, 'waterFail'));
        });
    }

    function paint() {
      containerEl.innerHTML = '';
      var g = state.garden || {};
      var catMap = getCatalogMap();
      var unlockedSet = getUnlockedSet();
      var stage = Math.max(1, Math.min(5, Number(g.tree_stage) || 1));
      var xp = Number(g.tree_xp) || 0;
      var nextXp = Number(g.next_stage_xp) || 0;
      var drops = Number(g.water_drops) || 0;
      var stageLabel = locText(ctx, g.stage_label, '');

      var wrap = document.createElement('div');
      wrap.className = 'ls-gd-wrap';

      // Header bar with Tree Stage & XP bar
      var header = document.createElement('div');
      header.className = 'ls-gd-header';

      var titleGroup = document.createElement('div');
      titleGroup.className = 'ls-gd-title-group';

      var titleEl = document.createElement('h2');
      titleEl.className = 'ls-gd-title';
      titleEl.textContent = '🌳 ' + uiStr(lang, 'gardenTitle');

      var stagePill = document.createElement('span');
      stagePill.className = 'ls-gd-stage-pill';
      stagePill.textContent = fmt(uiStr(lang, 'stageBadge'), { s: stage }) + (stageLabel ? ' · ' + stageLabel : '');

      titleGroup.appendChild(titleEl);
      titleGroup.appendChild(stagePill);
      header.appendChild(titleGroup);

      var xpBox = document.createElement('div');
      xpBox.className = 'ls-gd-xp-box';

      var xpTrack = document.createElement('div');
      xpTrack.className = 'ls-gd-xp-track';
      var xpFill = document.createElement('div');
      xpFill.className = 'ls-gd-xp-fill';
      var isMaxStage = stage >= 5 || !nextXp || xp >= nextXp;
      var pct = isMaxStage ? 100 : clamp(Math.round((xp / nextXp) * 100), 6, 100);
      xpFill.style.width = pct + '%';
      xpTrack.appendChild(xpFill);

      var xpLabel = document.createElement('span');
      xpLabel.className = 'ls-gd-xp-label';
      xpLabel.textContent = stage >= 5
        ? uiStr(lang, 'maxStage')
        : fmt(uiStr(lang, 'xpProgress'), { xp: xp, next: nextXp || xp });

      xpBox.appendChild(xpTrack);
      xpBox.appendChild(xpLabel);
      header.appendChild(xpBox);
      wrap.appendChild(header);

      // Level-up Celebration Banner
      if (state.levelUpBannerText) {
        var lvl = document.createElement('div');
        lvl.className = 'ls-gd-levelup';
        lvl.textContent = state.levelUpBannerText;
        wrap.appendChild(lvl);
      }

      // Interactive 16:9 Garden Canvas Card
      var stageCard = document.createElement('div');
      stageCard.className = 'ls-gd-stage-card';

      var canvas = document.createElement('div');
      canvas.className = 'ls-gd-canvas' + (state.selectedStickerId ? ' placing' : '');
      canvas.innerHTML = buildLandscapeSvg(stage);
      canvasRef = canvas;

      // Placed stickers overlay
      var placedLayer = document.createElement('div');
      placedLayer.className = 'ls-gd-placed-layer';

      for (var p = 0; p < state.placed.length; p++) {
        (function (placedItem) {
          var meta = catMap[placedItem.id] || { id: placedItem.id, emoji: '⭐', name: null };
          var sName = locText(ctx, meta.name, placedItem.id);
          var isSelected = state.selectedStickerId === placedItem.id;

          var itemWrap = document.createElement('div');
          itemWrap.className = 'ls-gd-placed-wrap' + (isSelected ? ' selected' : '');
          itemWrap.style.left = placedItem.x + '%';
          itemWrap.style.top = placedItem.y + '%';

          var badge = document.createElement('button');
          badge.type = 'button';
          badge.className = 'ls-gd-placed-item'
            + (isSelected ? ' selected' : '')
            + (state.justPoppedId === placedItem.id ? ' pop' : '');
          badge.setAttribute('aria-label', sName);
          badge.textContent = meta.emoji || '⭐';

          badge.addEventListener('click', function (ev) {
            ev.stopPropagation();
            if (state.selectedStickerId === placedItem.id) {
              state.selectedStickerId = null;
            } else {
              state.selectedStickerId = placedItem.id;
              safeSpeak(ctx, sName, lang);
            }
            state.justPoppedId = null;
            paint();
          });

          itemWrap.appendChild(badge);

          if (isSelected) {
            var rmBtn = document.createElement('button');
            rmBtn.type = 'button';
            rmBtn.className = 'ls-gd-remove-btn';
            rmBtn.setAttribute('aria-label', uiStr(lang, 'removeAria'));
            rmBtn.textContent = '×';
            rmBtn.addEventListener('click', function (ev) {
              ev.stopPropagation();
              var prev = clonePlaced(state.placed);
              var idx = findPlacedIndex(placedItem.id);
              if (idx !== -1) {
                state.placed.splice(idx, 1);
              }
              state.selectedStickerId = null;
              state.justPoppedId = null;
              paint();
              saveStickers(prev);
            });
            itemWrap.appendChild(rmBtn);
          }

          placedLayer.appendChild(itemWrap);
        })(state.placed[p]);
      }

      canvas.appendChild(placedLayer);

      // FX overlay for droplets & sparkles
      var fxLayer = document.createElement('div');
      fxLayer.className = 'ls-gd-fx-layer';
      canvas.appendChild(fxLayer);
      fxLayerRef = fxLayer;

      // Tap anywhere on the garden canvas to place/move selected sticker
      canvas.addEventListener('click', function (ev) {
        if (!state.selectedStickerId) {
          canvas.classList.remove('tree-bounce');
          void canvas.offsetWidth;
          canvas.classList.add('tree-bounce');
          return;
        }
        var rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        var xPct = clamp(Math.round(((ev.clientX - rect.left) / rect.width) * 100), 6, 94);
        var yPct = clamp(Math.round(((ev.clientY - rect.top) / rect.height) * 100), 10, 90);

        var prev = clonePlaced(state.placed);
        var targetId = state.selectedStickerId;
        var existingIdx = findPlacedIndex(targetId);
        if (existingIdx !== -1) {
          state.placed[existingIdx].x = xPct;
          state.placed[existingIdx].y = yPct;
        } else {
          state.placed.push({ id: targetId, x: xPct, y: yPct });
        }
        state.justPoppedId = targetId;
        state.selectedStickerId = null;
        paint();
        saveStickers(prev);
      });

      stageCard.appendChild(canvas);

      // Contextual helper hint bar under canvas
      var hintBar = document.createElement('div');
      if (state.selectedStickerId) {
        var selMeta = catMap[state.selectedStickerId] || { name: state.selectedStickerId };
        hintBar.className = 'ls-gd-hint-bar active';
        hintBar.textContent = '✨ ' + fmt(uiStr(lang, 'moveHint'), { name: locText(ctx, selMeta.name, state.selectedStickerId) });
      } else {
        hintBar.className = 'ls-gd-hint-bar';
        hintBar.textContent = '🐾 ' + uiStr(lang, 'idleHint');
      }
      stageCard.appendChild(hintBar);
      wrap.appendChild(stageCard);

      // Watering Control Bar
      var waterCard = document.createElement('div');
      waterCard.className = 'ls-gd-water-card';

      var waterBtn = document.createElement('button');
      waterBtn.type = 'button';
      waterBtn.className = 'ls-gd-water-btn';
      waterBtn.disabled = state.isWatering || drops <= 0;
      if (state.isWatering) {
        waterBtn.textContent = uiStr(lang, 'watering');
      } else if (drops > 0) {
        waterBtn.textContent = fmt(uiStr(lang, 'waterBtn'), { n: drops });
      } else {
        waterBtn.textContent = uiStr(lang, 'waterBtnZero');
      }
      waterBtn.addEventListener('click', handleWaterClick);
      waterCard.appendChild(waterBtn);

      if (drops <= 0) {
        var emptyBox = document.createElement('div');
        emptyBox.className = 'ls-gd-empty-drops';

        var emptyText = document.createElement('p');
        emptyText.className = 'ls-gd-empty-text';
        emptyText.textContent = uiStr(lang, 'noDropsHint');

        var homeBtn = document.createElement('button');
        homeBtn.type = 'button';
        homeBtn.className = 'ls-gd-home-btn';
        homeBtn.textContent = uiStr(lang, 'backHome');
        homeBtn.addEventListener('click', function () {
          if (ctx && typeof ctx.navigateToDomain === 'function') {
            ctx.navigateToDomain('home');
          }
        });

        emptyBox.appendChild(emptyText);
        emptyBox.appendChild(homeBtn);
        waterCard.appendChild(emptyBox);
      }

      wrap.appendChild(waterCard);

      // Sticker Collection Album
      var catalog = g.sticker_catalog || [];
      var album = document.createElement('section');
      album.className = 'ls-gd-album';

      var albumHead = document.createElement('div');
      albumHead.className = 'ls-gd-album-head';

      var albumTitle = document.createElement('h3');
      albumTitle.className = 'ls-gd-album-title';
      albumTitle.textContent = '📒 ' + uiStr(lang, 'albumTitle');

      var unlockedCount = 0;
      for (var c = 0; c < catalog.length; c++) {
        if (unlockedSet[catalog[c].id]) unlockedCount++;
      }

      var albumMeta = document.createElement('div');
      albumMeta.className = 'ls-gd-album-meta';

      var countPill = document.createElement('span');
      countPill.className = 'ls-gd-album-count';
      countPill.textContent = fmt(uiStr(lang, 'albumCount'), { u: unlockedCount, t: catalog.length });
      albumMeta.appendChild(countPill);

      albumHead.appendChild(albumTitle);
      albumHead.appendChild(albumMeta);
      album.appendChild(albumHead);

      var grid = document.createElement('div');
      grid.className = 'ls-gd-grid';

      for (var k = 0; k < catalog.length; k++) {
        (function (sticker) {
          var isUnlocked = !!unlockedSet[sticker.id];
          var isPlaced = findPlacedIndex(sticker.id) !== -1;
          var isSel = state.selectedStickerId === sticker.id;
          var sName = locText(ctx, sticker.name, sticker.id);

          var tile = document.createElement('button');
          tile.type = 'button';
          tile.className = 'ls-gd-tile ' + (isUnlocked ? 'unlocked' : 'locked') + (isSel ? ' selected' : '');
          tile.setAttribute('aria-label', sName);

          if (!isUnlocked) {
            var lock = document.createElement('span');
            lock.className = 'ls-gd-tile-lock';
            lock.setAttribute('aria-hidden', 'true');
            lock.textContent = '🔒';
            tile.appendChild(lock);
          } else if (isPlaced) {
            var placedTag = document.createElement('span');
            placedTag.className = 'ls-gd-tile-placed';
            placedTag.textContent = uiStr(lang, 'inGarden');
            tile.appendChild(placedTag);
          }

          var em = document.createElement('span');
          em.className = 'ls-gd-tile-emoji';
          em.setAttribute('aria-hidden', 'true');
          em.textContent = sticker.emoji || '⭐';
          tile.appendChild(em);

          var nm = document.createElement('span');
          nm.className = 'ls-gd-tile-name';
          nm.textContent = isUnlocked ? sName : '???';
          tile.appendChild(nm);

          tile.addEventListener('click', function () {
            if (!isUnlocked) {
              safeToast(ctx, uiStr(lang, 'lockedHint'));
              return;
            }
            if (isPlaced) {
              if (state.selectedStickerId === sticker.id) {
                state.selectedStickerId = null;
              } else {
                state.selectedStickerId = sticker.id;
                safeSpeak(ctx, sName, lang);
              }
              state.justPoppedId = null;
              paint();
            } else {
              // Instant joyful placement onto a free open spot + select so kid can easily move it!
              var prev = clonePlaced(state.placed);
              var spot = pickFreeSpot(state.placed);
              state.placed.push({ id: sticker.id, x: spot.x, y: spot.y });
              state.justPoppedId = sticker.id;
              state.selectedStickerId = sticker.id;
              safeSpeak(ctx, sName, lang);
              paint();
              saveStickers(prev);
            }
          });

          grid.appendChild(tile);
        })(catalog[k]);
      }

      album.appendChild(grid);

      if (unlockedCount < catalog.length) {
        var foot = document.createElement('div');
        foot.className = 'ls-gd-album-foot';
        foot.textContent = '🌱 ' + uiStr(lang, 'albumHint');
        album.appendChild(foot);
      }

      wrap.appendChild(album);
      containerEl.appendChild(wrap);
    }

    paint();
  }

  function renderLoading(containerEl, lang) {
    containerEl.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'ls-gd-wrap';
    var box = document.createElement('div');
    box.className = 'ls-gd-status';
    var em = document.createElement('div');
    em.className = 'ls-gd-status-emoji';
    em.textContent = '🌱';
    var msg = document.createElement('p');
    msg.className = 'ls-gd-status-msg';
    msg.textContent = uiStr(lang, 'loading');
    box.appendChild(em);
    box.appendChild(msg);
    wrap.appendChild(box);
    containerEl.appendChild(wrap);
  }

  function renderError(containerEl, ctx, lang) {
    containerEl.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'ls-gd-wrap';
    var box = document.createElement('div');
    box.className = 'ls-gd-status';
    var em = document.createElement('div');
    em.className = 'ls-gd-status-emoji';
    em.textContent = '🌳';
    var msg = document.createElement('p');
    msg.className = 'ls-gd-status-msg';
    msg.textContent = uiStr(lang, 'loadFail');
    var retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'ls-gd-retry-btn';
    retry.textContent = '🔄 ' + uiStr(lang, 'retry');
    retry.addEventListener('click', function () {
      window.LSModules.renderGarden(containerEl, ctx);
    });
    box.appendChild(em);
    box.appendChild(msg);
    box.appendChild(retry);
    wrap.appendChild(box);
    containerEl.appendChild(wrap);
  }

  window.LSModules.renderGarden = function (containerEl, ctx, gardenData) {
    if (!containerEl) return;
    injectStyles();

    var mySeq = ++renderSeq;
    var lang = getLang(ctx);

    if (gardenData && typeof gardenData === 'object') {
      renderGardenView(containerEl, ctx, gardenData, mySeq);
      return;
    }

    var childId = (ctx && typeof ctx.getChildId === 'function' && ctx.getChildId()) || 'kid-1';
    renderLoading(containerEl, lang);

    var url = '/api/learning/plan?child_id=' + encodeURIComponent(childId);
    fetch(url)
      .then(function (resp) {
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        return resp.json();
      })
      .then(function (plan) {
        if (mySeq !== renderSeq) return;
        renderGardenView(containerEl, ctx, (plan && plan.garden) || {}, mySeq);
      })
      .catch(function () {
        if (mySeq !== renderSeq) return;
        renderError(containerEl, ctx, lang);
      });
  };
})();
