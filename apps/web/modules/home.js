/* LittleStudy OS — Preschool Learning Center Home World (home.js) */
(function () {
  'use strict';

  window.LSModules = window.LSModules || {};

  var STYLE_ID = 'ls-mod-home-style';
  var renderSeq = 0;

  var UI = {
    yue: {
      loading: '團團正在準備今日嘅小冒險...',
      loadFail: '暫時連唔到學習計劃，唔緊要，可以先去下面嘅小屋自由探索！',
      retry: '再試一次',
      hearPanda: '聽團團講',
      defaultGreeting: '你好呀！今日同團團一齊玩住學，好唔好呀？',
      pandaName: '小熊貓團團',
      todayProgress: '今日進度',
      gardenEntry: '成長花園',
      waterDrops: '{n} 滴水',
      adventureTitle: '今日 3 步小冒險',
      adventureSub: '跟住小腳印，一站一站輕鬆玩',
      stopLabel: '第 {n} 站',
      doneRibbon: '已完成',
      parentPick: '爸爸媽媽推薦',
      startStep: '開始呢一站 ▶',
      replayStep: '再玩多次 🔁',
      readStepAria: '朗讀呢一站嘅介紹',
      allDoneBanner: '🎉 今日嘅小冒險全部完成晒啦！去花園幫小樹淋下水，或者合埋眼聽個睡前故事啦！',
      goGarden: '🌳 去花園淋水',
      goBedtime: '🌙 睡前聽書',
      reviewTitle: '老朋友返嚟啦',
      reviewSub: '同熟悉嘅小夥伴再打個招呼',
      reviewMastery: '熟練度',
      roomsTitle: '自由探索小屋',
      roomsSub: '想玩邊間屋仔就點邊間啦',
      langNames: { yue: '粵語', zh: '普通話', en: 'EN' },
      domains: {
        book: '繪本館',
        phonics: '拼讀屋',
        tracing: '沙盤描紅',
        math: '數感島',
        radio: '磨耳朵電台',
        science: '科學角',
        habit: '習慣屋',
        art: '小畫室',
        focus: '專注林'
      },
      weeklyThemeBadge: '本週探索主題',
      weekendMissionLabel: '🏡 週末無屏幕親子任務：',
      interestsTitle: '我最鍾意嘅主題',
      interestsSub: '揀 1–4 個最鍾意嘅，團團會為你精選冒險！',
      interestsSaved: '已記住你嘅最愛主題！',
      themeToggleMore: '❤️ 最愛主題 & 週末任務 ▾',
      themeToggleLess: '收起 ▴',
      exploreAllTitle: '仲想自由探索？去逛逛 8 間學習小屋！',
      exploreAllSub: '繪本館 · 拼讀屋 · 沙盤描紅 · 數感島 · 科學角 · 習慣屋 · 小畫室 · 專注林',
      exploreAllBtn: '🧭 進入探索小屋',
      emptySteps: '今日嘅小冒險仲喺度準備緊，去下面嘅小屋自由探索啦！'
    },
    zh: {
      loading: '团团正在准备今天的小冒险...',
      loadFail: '暂时连不上学习计划，没关系，可以先去下面的小屋自由探索！',
      retry: '再试一次',
      hearPanda: '听团团说',
      defaultGreeting: '你好呀！今天和团团一起快乐探索吧！',
      pandaName: '小熊猫团团',
      todayProgress: '今日进度',
      gardenEntry: '成长花园',
      waterDrops: '{n} 滴水',
      adventureTitle: '今日 3 步小冒险',
      adventureSub: '跟着小脚印，一站一站轻松玩',
      stopLabel: '第 {n} 站',
      doneRibbon: '已完成',
      parentPick: '爸爸妈妈推荐',
      startStep: '开始这一站 ▶',
      replayStep: '再玩一次 🔁',
      readStepAria: '朗读这一站的介绍',
      allDoneBanner: '🎉 今天的小冒险全部完成啦！去花园给小树浇浇水，或者闭眼听一个睡前故事吧！',
      goGarden: '🌳 去花园浇水',
      goBedtime: '🌙 睡前听书',
      reviewTitle: '老朋友回来啦',
      reviewSub: '和熟悉的小伙伴再打个招呼',
      reviewMastery: '熟练度',
      roomsTitle: '自由探索小屋',
      roomsSub: '想玩哪间小屋就点哪间吧',
      langNames: { yue: '粤语', zh: '普通话', en: 'EN' },
      domains: {
        book: '绘本馆',
        phonics: '拼读屋',
        tracing: '沙盘描红',
        math: '数感岛',
        radio: '磨耳朵电台',
        science: '科学角',
        habit: '习惯屋',
        art: '小画室',
        focus: '专注林'
      },
      weeklyThemeBadge: '本周探索主题',
      weekendMissionLabel: '🏡 周末无屏幕亲子任务：',
      interestsTitle: '我最喜欢的主题',
      interestsSub: '选 1–4 个最喜欢的，团团会为你定制今日冒险！',
      interestsSaved: '已记住你的最爱主题！',
      themeToggleMore: '❤️ 最爱主题 & 周末任务 ▾',
      themeToggleLess: '收起 ▴',
      exploreAllTitle: '还想自由玩一玩？逛逛全部 8 间学习小屋！',
      exploreAllSub: '绘本馆 · 拼读屋 · 沙盘描红 · 数感岛 · 科学角 · 习惯屋 · 小画室 · 专注林',
      exploreAllBtn: '🧭 进入探索小屋',
      emptySteps: '今天的小冒险还在准备中，先去下面的小屋自由探索吧！'
    },
    en: {
      loading: 'Tuantuan is getting today\'s adventure ready...',
      loadFail: 'Could not load today\'s plan right now — feel free to explore any playroom below!',
      retry: 'Try Again',
      hearPanda: 'Hear Tuantuan',
      defaultGreeting: 'Hello! Ready for a joyful little adventure with Tuantuan today?',
      pandaName: 'Little Panda Tuantuan',
      todayProgress: 'Today\'s Stars',
      gardenEntry: 'Growth Garden',
      waterDrops: '{n} drops',
      adventureTitle: 'Today\'s 3-Step Adventure',
      adventureSub: 'Follow the stepping stones one happy stop at a time',
      stopLabel: 'Stop {n}',
      doneRibbon: 'Done',
      parentPick: 'Parents\' Pick',
      startStep: 'Start Stop ▶',
      replayStep: 'Play Again 🔁',
      readStepAria: 'Read this stop aloud',
      allDoneBanner: '🎉 You finished all of today\'s adventures! Go water your little tree in the garden, or listen to a cozy bedtime story!',
      goGarden: '🌳 Water the Tree',
      goBedtime: '🌙 Bedtime Story',
      reviewTitle: 'Old Friends Are Back',
      reviewSub: 'Say hello again to familiar favorites',
      reviewMastery: 'Mastery',
      roomsTitle: 'Free-Choice Playrooms',
      roomsSub: 'Tap any cozy room to explore freely',
      langNames: { yue: 'Cantonese', zh: 'Mandarin', en: 'EN' },
      domains: {
        book: 'Storybook Library',
        phonics: 'Phonics Room',
        tracing: 'Sandpaper Tracing',
        math: 'Number Island',
        radio: 'Audio Radio',
        science: 'Science Corner',
        habit: 'Good Habits',
        art: 'Art Studio',
        focus: 'Focus Forest'
      },
      weeklyThemeBadge: 'Weekly Discovery Theme',
      weekendMissionLabel: '🏡 Screen-Free Weekend Project: ',
      interestsTitle: 'My Favorite Themes',
      interestsSub: 'Pick 1–4 favorites to personalize today\'s adventure!',
      interestsSaved: 'Saved your favorite themes!',
      themeToggleMore: '❤️ Favorites & Weekend ▾',
      themeToggleLess: 'Hide ▴',
      exploreAllTitle: 'Want to explore freely? Visit all 8 Playrooms!',
      exploreAllSub: 'Books · Phonics · Sandpaper Tracing · Math · Science · Habits · Art · Focus',
      exploreAllBtn: '🧭 Open Playrooms',
      emptySteps: 'No adventure steps right now — pick any playroom below!'
    }
  };

  var ROOMS = [
    { domain: 'book', emoji: '📚', cls: 'room-book' },
    { domain: 'phonics', emoji: '🔤', cls: 'room-phonics' },
    { domain: 'tracing', emoji: '✍️', cls: 'room-tracing' },
    { domain: 'math', emoji: '🧮', cls: 'room-math' },
    { domain: 'radio', emoji: '📻', cls: 'room-radio' },
    { domain: 'science', emoji: '🔬', cls: 'room-science' },
    { domain: 'habit', emoji: '💛', cls: 'room-habit' },
    { domain: 'art', emoji: '🎨', cls: 'room-art' },
    { domain: 'focus', emoji: '🧩', cls: 'room-focus' }
  ];

  var DOMAIN_EMOJI = {
    book: '📖',
    phonics: '🔤',
    tracing: '✍️',
    math: '🧮',
    radio: '📻',
    science: '🔬',
    habit: '💛',
    art: '🎨',
    focus: '🧩',
    garden: '🌳'
  };

  function getLang(ctx) {
    var l = ctx && typeof ctx.getLang === 'function' ? ctx.getLang() : 'yue';
    return UI[l] ? l : 'zh';
  }

  function uiStr(lang, key) {
    var pack = UI[lang] || UI.zh;
    return pack[key] !== undefined ? pack[key] : (UI.zh[key] || '');
  }

  function fmt(template, key, val) {
    return String(template || '').replace('{' + key + '}', String(val));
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

  function safeCoverUrl(raw) {
    if (!raw || typeof raw !== 'string') return '';
    var s = raw.replace(/^\s+|\s+$/g, '');
    if (!s) return '';
    var lower = s.toLowerCase();
    if (lower.indexOf('javascript:') === 0 || lower.indexOf('data:') === 0 || lower.indexOf('vbscript:') === 0) {
      return '';
    }
    if (s.indexOf('http://') === 0 || s.indexOf('https://') === 0 || s.indexOf('/') === 0 || s.indexOf('./') === 0) {
      return s;
    }
    return './' + s;
  }

  function stageEmoji(stage) {
    var n = Number(stage) || 1;
    if (n <= 1) return '🌰';
    if (n === 2) return '🌱';
    if (n === 3) return '🌿';
    if (n === 4) return '🌸';
    return '🌳';
  }

  function launchItem(ctx, item) {
    if (!ctx || !item) return;
    var itemType = item.item_type || (item.domain === 'book' ? 'book' : (item.domain === 'art' ? 'art' : 'activity'));
    var recLang = item.recommended_lang || undefined;

    if (itemType === 'book') {
      if (typeof ctx.openBook === 'function') {
        ctx.openBook(item.item_id, recLang);
        return;
      }
      if (typeof ctx.navigateToDomain === 'function') {
        ctx.navigateToDomain('book', { bookId: item.item_id, lang: recLang });
      }
      return;
    }

    if (itemType === 'art' || item.domain === 'art') {
      if (typeof ctx.navigateToDomain === 'function') {
        ctx.navigateToDomain('art');
      }
      return;
    }

    if (typeof ctx.navigateToDomain === 'function') {
      var opts = { activityId: item.item_id };
      if (recLang) opts.lang = recLang;
      ctx.navigateToDomain(item.domain || 'phonics', opts);
    }
  }

  function pulseClass(el, cls, ms) {
    if (!el) return;
    el.classList.remove(cls);
    // trigger reflow
    void el.offsetWidth;
    el.classList.add(cls);
    window.setTimeout(function () {
      el.classList.remove(cls);
    }, ms || 650);
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var css = [
      '.ls-hm-wrap { max-width: 1020px; margin: 0 auto; padding: 8px 4px 36px; color: var(--ink, #2C2620); }',
      '.ls-hm-wrap button { touch-action: manipulation; }',

      /* Hero Companion Card — compact & airy so 3-Step Adventure sits above the fold */
      '.ls-hm-hero { background: linear-gradient(135deg, #FFFDF9 0%, #FFF4E2 58%, #FFEBD8 100%); border: 2px solid var(--border, #EFE5D6); border-radius: 24px; box-shadow: var(--shadow, 0 10px 28px rgba(72,50,24,0.08)); padding: 16px 20px; margin-bottom: 14px; position: relative; overflow: hidden; }',
      '.ls-hm-hero::after { content: ""; position: absolute; right: -36px; top: -36px; width: 150px; height: 150px; border-radius: 50%; background: radial-gradient(circle, rgba(242,177,52,0.18) 0%, rgba(242,177,52,0) 70%); pointer-events: none; }',
      '.ls-hm-hero-top { display: flex; align-items: center; gap: 16px; position: relative; z-index: 1; }',

      '.ls-hm-panda-btn { width: 78px; height: 78px; flex-shrink: 0; border-radius: 50%; background: linear-gradient(180deg, #FFFFFF 0%, #FFF6E6 100%); border: 3px solid var(--gold, #F2B134); box-shadow: 0 8px 18px rgba(242,177,52,0.22); display: flex; align-items: center; justify-content: center; font-size: 46px; line-height: 1; animation: ls-hm-bob 3.2s ease-in-out infinite; transition: transform 0.16s ease; position: relative; }',
      '.ls-hm-panda-btn:active { transform: scale(0.93); }',
      '.ls-hm-panda-btn.wiggle { animation: ls-hm-wiggle 0.65s ease; }',
      '.ls-hm-panda-spark { position: absolute; top: -4px; right: -2px; font-size: 20px; pointer-events: none; }',
      '@keyframes ls-hm-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }',
      '@keyframes ls-hm-wiggle { 0% { transform: scale(1) rotate(0deg); } 25% { transform: scale(1.08) rotate(-8deg); } 55% { transform: scale(1.08) rotate(8deg); } 80% { transform: scale(1.04) rotate(-4deg); } 100% { transform: scale(1) rotate(0deg); } }',

      '.ls-hm-hero-main { flex: 1; min-width: 0; }',
      '.ls-hm-who-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; }',
      '.ls-hm-kid-tag { display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px; border-radius: 999px; background: var(--surface, #FFFFFF); border: 1.5px solid var(--border, #EFE5D6); font-size: 14px; font-weight: 800; color: var(--ink-soft, #6E6256); }',
      '.ls-hm-panda-tag { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 999px; background: var(--yue-soft, #FFF0E8); color: var(--yue, #E86A33); font-size: 13px; font-weight: 800; }',
      '.ls-hm-greeting { margin: 0 0 12px; font-size: 21px; font-weight: 900; line-height: 1.4; color: var(--ink, #2C2620); }',

      '.ls-hm-hero-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }',
      '.ls-hm-speak-btn { min-height: 50px; padding: 0 20px; border-radius: 999px; background: var(--yue, #E86A33); color: #FFFFFF; font-size: 16px; font-weight: 900; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 5px 14px rgba(232,106,51,0.28); transition: transform 0.15s ease; }',
      '.ls-hm-speak-btn:active { transform: scale(0.95); }',

      '.ls-hm-hero-bar { margin-top: 16px; padding-top: 14px; border-top: 2px dashed rgba(220,196,164,0.65); display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; position: relative; z-index: 1; }',
      '.ls-hm-stars-box { display: inline-flex; align-items: center; gap: 10px; background: var(--surface, #FFFFFF); border: 2px solid var(--border, #EFE5D6); border-radius: 999px; padding: 8px 16px; min-height: 48px; }',
      '.ls-hm-stars-label { font-size: 14px; font-weight: 800; color: var(--ink-soft, #6E6256); }',
      '.ls-hm-stars-row { display: inline-flex; align-items: center; gap: 4px; font-size: 22px; line-height: 1; }',
      '.ls-hm-star-empty { opacity: 0.38; }',
      '.ls-hm-stars-count { font-size: 14px; font-weight: 900; color: var(--zh, #D98A16); }',

      '.ls-hm-garden-chip { min-height: 50px; padding: 8px 16px; border-radius: 999px; background: linear-gradient(135deg, #EDF9EC 0%, #DFF3DF 100%); border: 2px solid #9BD498; color: #245C2E; font-size: 15px; font-weight: 900; display: inline-flex; align-items: center; gap: 10px; box-shadow: var(--shadow-sm, 0 4px 12px rgba(72,50,24,0.06)); transition: transform 0.15s ease, box-shadow 0.15s ease; }',
      '.ls-hm-garden-chip:active { transform: scale(0.96); }',
      '.ls-hm-garden-chip.has-water { border-color: #4DA87A; box-shadow: 0 6px 16px rgba(42,140,122,0.18); }',
      '.ls-hm-water-pill { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 999px; background: #FFFFFF; color: #1F7AA8; font-size: 14px; font-weight: 900; border: 1.5px solid #B7E2F7; }',
      '.ls-hm-garden-chip.has-water .ls-hm-water-pill { background: #E3F6FF; border-color: #5BB7E5; }',

      /* Section Header */
      '.ls-hm-sec { margin-bottom: 26px; }',
      '.ls-hm-sec-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 14px; padding: 0 2px; }',
      '.ls-hm-sec-title { margin: 0; font-size: 21px; font-weight: 900; color: var(--ink, #2C2620); display: inline-flex; align-items: center; gap: 8px; }',
      '.ls-hm-sec-sub { margin: 0; font-size: 14px; font-weight: 700; color: var(--ink-soft, #6E6256); }',

      /* All Done Celebration Banner */
      '.ls-hm-celebrate { background: linear-gradient(135deg, #FFF7D6 0%, #FFECB3 100%); border: 2.5px solid var(--gold, #F2B134); border-radius: var(--radius, 22px); padding: 18px 20px; margin-bottom: 18px; box-shadow: 0 8px 22px rgba(242,177,52,0.2); display: flex; flex-direction: column; gap: 14px; }',
      '.ls-hm-celebrate-top { display: flex; align-items: flex-start; gap: 12px; }',
      '.ls-hm-celebrate-text { margin: 0; flex: 1; font-size: 18px; font-weight: 900; color: #5C3A00; line-height: 1.5; }',
      '.ls-hm-celebrate-speak { width: 46px; height: 46px; flex-shrink: 0; border-radius: 50%; background: #FFFFFF; border: 2px solid var(--gold, #F2B134); font-size: 20px; display: inline-flex; align-items: center; justify-content: center; }',
      '.ls-hm-celebrate-actions { display: flex; gap: 12px; flex-wrap: wrap; }',
      '.ls-hm-cel-btn { min-height: 52px; padding: 0 22px; border-radius: 999px; font-size: 16px; font-weight: 900; display: inline-flex; align-items: center; justify-content: center; gap: 8px; transition: transform 0.15s ease; }',
      '.ls-hm-cel-btn:active { transform: scale(0.96); }',
      '.ls-hm-cel-btn.garden { background: #2E8B57; color: #FFFFFF; box-shadow: 0 5px 14px rgba(46,139,87,0.26); }',
      '.ls-hm-cel-btn.bedtime { background: #464B7A; color: #FFFFFF; box-shadow: 0 5px 14px rgba(70,75,122,0.24); }',

      /* 3-Step Adventure Path */
      '.ls-hm-path { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; position: relative; }',
      '.ls-hm-step { background: var(--surface, #FFFFFF); border: 2.5px solid var(--border, #EFE5D6); border-radius: var(--radius, 22px); box-shadow: var(--shadow, 0 10px 28px rgba(72,50,24,0.08)); padding: 16px; display: flex; flex-direction: column; gap: 12px; position: relative; transition: transform 0.16s ease, box-shadow 0.16s ease; }',
      '.ls-hm-step.slot-1 { border-top: 6px solid var(--yue, #E86A33); }',
      '.ls-hm-step.slot-2 { border-top: 6px solid var(--zh, #D98A16); }',
      '.ls-hm-step.slot-3 { border-top: 6px solid var(--en, #2A8C7A); }',
      '.ls-hm-step.is-done { border-color: var(--gold, #F2B134); background: linear-gradient(180deg, #FFFDF5 0%, #FFFFFF 46%); }',

      '.ls-hm-step-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }',
      '.ls-hm-stop-badge { display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border-radius: 999px; font-size: 14px; font-weight: 900; }',
      '.ls-hm-step.slot-1 .ls-hm-stop-badge { background: var(--yue-soft, #FFF0E8); color: var(--yue, #E86A33); }',
      '.ls-hm-step.slot-2 .ls-hm-stop-badge { background: var(--zh-soft, #FFF6E0); color: var(--zh, #D98A16); }',
      '.ls-hm-step.slot-3 .ls-hm-stop-badge { background: var(--en-soft, #E6F6F2); color: var(--en, #2A8C7A); }',

      '.ls-hm-step-right { display: inline-flex; align-items: center; gap: 6px; }',
      '.ls-hm-done-ribbon { display: inline-flex; align-items: center; gap: 4px; padding: 5px 11px; border-radius: 999px; background: linear-gradient(135deg, #FCE38A, #F2B134); color: #543200; font-size: 13px; font-weight: 900; box-shadow: 0 3px 8px rgba(242,177,52,0.28); }',
      '.ls-hm-step-speak { width: 44px; height: 44px; border-radius: 50%; background: var(--surface-soft, #F9F2E7); border: 2px solid var(--border, #EFE5D6); font-size: 19px; display: inline-flex; align-items: center; justify-content: center; transition: transform 0.15s ease, background 0.15s ease; }',
      '.ls-hm-step-speak:active, .ls-hm-step-speak.speaking { transform: scale(0.93); background: var(--zh-soft, #FFF6E0); border-color: var(--gold, #F2B134); }',

      '.ls-hm-parent-box { background: #FFF2F5; border: 1.5px solid #F6C2CF; border-radius: 14px; padding: 8px 11px; display: flex; flex-direction: column; gap: 3px; }',
      '.ls-hm-parent-tag { font-size: 13px; font-weight: 900; color: #B53B5E; }',
      '.ls-hm-parent-note { font-size: 13px; font-weight: 700; color: #6E3A4A; line-height: 1.4; }',

      '.ls-hm-step-media { width: 100%; height: 148px; border-radius: 16px; background: var(--surface-soft, #F9F2E7); border: 2px solid var(--border, #EFE5D6); display: flex; align-items: center; justify-content: center; overflow: hidden; position: relative; }',
      '.ls-hm-step-media img { width: 100%; height: 100%; object-fit: cover; display: block; }',
      '.ls-hm-step-emoji { font-size: 70px; line-height: 1; user-select: none; }',
      '.ls-hm-media-chips { position: absolute; left: 8px; bottom: 8px; display: flex; gap: 6px; flex-wrap: wrap; }',
      '.ls-hm-domain-chip { padding: 3px 9px; border-radius: 999px; background: rgba(255,255,255,0.92); border: 1px solid rgba(220,200,175,0.8); font-size: 12px; font-weight: 800; color: var(--ink, #2C2620); }',
      '.ls-hm-lang-chip { padding: 3px 9px; border-radius: 999px; font-size: 12px; font-weight: 900; }',
      '.ls-hm-lang-chip.yue { background: var(--yue-soft, #FFF0E8); color: var(--yue, #E86A33); }',
      '.ls-hm-lang-chip.zh { background: var(--zh-soft, #FFF6E0); color: var(--zh, #D98A16); }',
      '.ls-hm-lang-chip.en { background: var(--en-soft, #E6F6F2); color: var(--en, #2A8C7A); }',

      '.ls-hm-step-title { margin: 0; font-size: 19px; font-weight: 900; color: var(--ink, #2C2620); line-height: 1.35; }',
      '.ls-hm-step-reason { margin: 0; font-size: 14px; font-weight: 700; color: var(--ink-soft, #6E6256); background: var(--surface-soft, #F9F2E7); padding: 7px 11px; border-radius: 12px; line-height: 1.4; }',

      '.ls-hm-step-cta { margin-top: auto; width: 100%; min-height: 54px; padding: 0 16px; border-radius: 16px; font-size: 17px; font-weight: 900; color: #FFFFFF; display: inline-flex; align-items: center; justify-content: center; gap: 6px; transition: transform 0.15s ease, opacity 0.15s ease; }',
      '.ls-hm-step-cta:active { transform: scale(0.96); }',
      '.ls-hm-step.slot-1 .ls-hm-step-cta { background: linear-gradient(135deg, #F07B45, #E05C25); box-shadow: 0 6px 15px rgba(232,106,51,0.28); }',
      '.ls-hm-step.slot-2 .ls-hm-step-cta { background: linear-gradient(135deg, #EAA22C, #D58212); box-shadow: 0 6px 15px rgba(217,138,22,0.28); }',
      '.ls-hm-step.slot-3 .ls-hm-step-cta { background: linear-gradient(135deg, #35A08C, #247E6E); box-shadow: 0 6px 15px rgba(42,140,122,0.28); }',
      '.ls-hm-step.is-done .ls-hm-step-cta { background: #FFF5D6; color: #6B4200; border: 2px solid var(--gold, #F2B134); box-shadow: none; }',

      /* Spaced Review Strip */
      '.ls-hm-review-row { display: flex; gap: 12px; overflow-x: auto; padding: 2px 2px 8px; -webkit-overflow-scrolling: touch; }',
      '.ls-hm-review-card { flex: 0 0 auto; min-width: 205px; max-width: 245px; background: var(--surface, #FFFFFF); border: 2px solid var(--border, #EFE5D6); border-radius: 18px; padding: 12px 14px; display: flex; align-items: center; gap: 12px; text-align: left; box-shadow: var(--shadow-sm, 0 4px 12px rgba(72,50,24,0.06)); transition: transform 0.15s ease, border-color 0.15s ease; }',
      '.ls-hm-review-card:active { transform: scale(0.96); border-color: var(--gold, #F2B134); }',
      '.ls-hm-review-emoji { width: 50px; height: 50px; flex-shrink: 0; border-radius: 14px; background: var(--surface-soft, #F9F2E7); display: flex; align-items: center; justify-content: center; font-size: 28px; }',
      '.ls-hm-review-info { min-width: 0; flex: 1; }',
      '.ls-hm-review-title { font-size: 15px; font-weight: 900; color: var(--ink, #2C2620); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-bottom: 4px; }',
      '.ls-hm-review-meta { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 800; color: var(--ink-soft, #6E6256); }',
      '.ls-hm-review-stars { color: var(--gold, #F2B134); letter-spacing: 1px; font-size: 15px; }',

      /* Montessori Free-Choice Exploration Grid */
      '.ls-hm-rooms { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }',
      '.ls-hm-room { min-height: 118px; padding: 16px 12px; border-radius: 20px; border: 2.5px solid transparent; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; text-align: center; box-shadow: var(--shadow-sm, 0 4px 12px rgba(72,50,24,0.06)); transition: transform 0.16s ease, box-shadow 0.16s ease; }',
      '.ls-hm-room:active { transform: scale(0.95); }',
      '.ls-hm-room-emoji { font-size: 42px; line-height: 1; user-select: none; }',
      '.ls-hm-room-name { font-size: 16px; font-weight: 900; color: var(--ink, #2C2620); }',

      '.ls-hm-room.room-book { background: #FFF1E8; border-color: #F6C5A9; }',
      '.ls-hm-room.room-phonics { background: #FFF7DF; border-color: #F3D586; }',
      '.ls-hm-room.room-tracing { background: #FDF3E1; border-color: #E8C68E; }',
      '.ls-hm-room.room-math { background: #E7F7F2; border-color: #9FD8C8; }',
      '.ls-hm-room.room-radio { background: #EEF1FF; border-color: #B9C4F6; }',
      '.ls-hm-room.room-science { background: #EBF5FF; border-color: #AED5FA; }',
      '.ls-hm-room.room-habit { background: #FFF0F4; border-color: #F3BDD0; }',
      '.ls-hm-room.room-art { background: #F5EEFF; border-color: #D2BAF7; }',
      '.ls-hm-room.room-focus { background: #EEF8EA; border-color: #B2DCA5; }',

      /* Weekly Theme & Child Interest Ribbon (collapsible for visual calm!) */
      '.ls-hm-theme-card { background: linear-gradient(135deg, #F0FAF4 0%, #FFF9E6 100%); border: 2px solid #C6E3CE; border-radius: 20px; padding: 11px 16px; margin-bottom: 18px; display: flex; flex-direction: column; gap: 10px; box-shadow: var(--shadow-sm, 0 4px 12px rgba(72,50,24,0.06)); }',
      '.ls-hm-theme-top { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }',
      '.ls-hm-theme-ico { width: 44px; height: 44px; flex-shrink: 0; border-radius: 14px; background: #FFFFFF; border: 2px solid #C6E3CE; display: flex; align-items: center; justify-content: center; font-size: 24px; }',
      '.ls-hm-theme-info { flex: 1; min-width: 180px; }',
      '.ls-hm-theme-line { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }',
      '.ls-hm-theme-badge { display: inline-block; padding: 2px 9px; border-radius: 999px; background: #2A8C7A; color: #FFFFFF; font-size: 11px; font-weight: 900; }',
      '.ls-hm-theme-title { margin: 0; font-size: 16px; font-weight: 900; color: var(--ink, #2C2620); }',
      '.ls-hm-theme-sub { margin: 2px 0 0; font-size: 12px; font-weight: 700; color: var(--ink-soft, #6E6256); }',
      '.ls-hm-theme-actions { display: inline-flex; align-items: center; gap: 8px; flex-shrink: 0; }',
      '.ls-hm-theme-toggle { min-height: 38px; padding: 0 13px; border-radius: 999px; background: #FFFFFF; border: 1.5px solid #B5DEC2; font-size: 13px; font-weight: 800; color: #235E4E; transition: transform 0.14s ease; }',
      '.ls-hm-theme-toggle:active { transform: scale(0.95); }',
      '.ls-hm-theme-drawer { display: flex; flex-direction: column; gap: 10px; padding-top: 8px; border-top: 1.5px dashed rgba(159,216,200,0.65); }',
      '.ls-hm-theme-drawer.collapsed { display: none; }',
      '.ls-hm-theme-mission { background: rgba(255,255,255,0.86); border: 1.5px dashed #9FD8C8; border-radius: 12px; padding: 8px 12px; font-size: 13px; font-weight: 700; color: #245C4E; line-height: 1.5; }',
      '.ls-hm-interests-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }',
      '.ls-hm-int-label { font-size: 13px; font-weight: 900; color: var(--ink-soft, #6E6256); margin-right: 4px; }',
      '.ls-hm-int-pill { min-height: 38px; padding: 4px 13px; border-radius: 999px; background: #FFFFFF; border: 2px solid var(--border, #EFE5D6); font-size: 13px; font-weight: 800; color: var(--ink-soft, #6E6256); display: inline-flex; align-items: center; gap: 5px; transition: transform 0.14s ease, background 0.14s ease; }',
      '.ls-hm-int-pill:active { transform: scale(0.95); }',
      '.ls-hm-int-pill.active { background: var(--yue-soft, #FFF0E8); border-color: var(--yue, #E86A33); color: var(--yue, #E86A33); }',

      /* Exploration Campus Invitation Banner (replaces redundant 9-room wall on Home) */
      '.ls-hm-explore-banner { background: linear-gradient(135deg, #FFFBF0 0%, #FFF0E0 100%); border: 2px solid #F0CFA2; border-radius: 24px; padding: 18px 20px; display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; box-shadow: var(--shadow-sm, 0 4px 12px rgba(72,50,24,0.06)); margin-bottom: 18px; }',
      '.ls-hm-explore-info { flex: 1; min-width: 220px; }',
      '.ls-hm-explore-icons { font-size: 24px; letter-spacing: 4px; margin-bottom: 6px; }',
      '.ls-hm-explore-title { margin: 0 0 4px; font-size: 18px; font-weight: 900; color: var(--ink, #2C2620); }',
      '.ls-hm-explore-sub { margin: 0; font-size: 13px; font-weight: 700; color: var(--ink-soft, #6E6256); }',
      '.ls-hm-explore-cta { min-height: 52px; padding: 0 22px; border-radius: 999px; background: linear-gradient(135deg, #EAA22C, #D58212); color: #FFFFFF; font-size: 16px; font-weight: 900; box-shadow: 0 5px 14px rgba(217,138,22,0.28); flex-shrink: 0; transition: transform 0.14s ease; }',
      '.ls-hm-explore-cta:active { transform: scale(0.96); }',

      /* Loading / Error States */
      '.ls-hm-status { background: var(--surface, #FFFFFF); border: 2px dashed var(--border, #EFE5D6); border-radius: var(--radius, 22px); padding: 28px 20px; text-align: center; margin-bottom: 22px; }',
      '.ls-hm-status-emoji { font-size: 46px; margin-bottom: 8px; }',
      '.ls-hm-status-msg { margin: 0 0 14px; font-size: 17px; font-weight: 800; color: var(--ink-soft, #6E6256); }',
      '.ls-hm-retry-btn { min-height: 48px; padding: 0 22px; border-radius: 999px; background: var(--yue, #E86A33); color: #FFFFFF; font-size: 15px; font-weight: 900; }',

      /* Responsive */
      '@media (max-width: 860px) {',
      '  .ls-hm-path { grid-template-columns: 1fr; }',
      '  .ls-hm-rooms { grid-template-columns: repeat(3, minmax(0, 1fr)); }',
      '}',
      '@media (max-width: 560px) {',
      '  .ls-hm-hero { padding: 16px; }',
      '  .ls-hm-hero-top { flex-direction: column; align-items: flex-start; gap: 12px; }',
      '  .ls-hm-panda-btn { width: 78px; height: 78px; font-size: 46px; }',
      '  .ls-hm-greeting { font-size: 18px; }',
      '  .ls-hm-rooms { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }',
      '  .ls-hm-room { min-height: 104px; padding: 12px 10px; }',
      '  .ls-hm-room-emoji { font-size: 36px; }',
      '}'
    ].join('\n');

    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }

  function buildRoomsSection(lang, ctx) {
    var sec = document.createElement('section');
    sec.className = 'ls-hm-sec';

    var head = document.createElement('div');
    head.className = 'ls-hm-sec-head';
    var title = document.createElement('h2');
    title.className = 'ls-hm-sec-title';
    title.textContent = '🧭 ' + uiStr(lang, 'roomsTitle');
    var sub = document.createElement('p');
    sub.className = 'ls-hm-sec-sub';
    sub.textContent = uiStr(lang, 'roomsSub');
    head.appendChild(title);
    head.appendChild(sub);
    sec.appendChild(head);

    var grid = document.createElement('div');
    grid.className = 'ls-hm-rooms';
    var domainNames = uiStr(lang, 'domains') || {};

    for (var i = 0; i < ROOMS.length; i++) {
      (function (room) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ls-hm-room ' + room.cls;

        var em = document.createElement('span');
        em.className = 'ls-hm-room-emoji';
        em.setAttribute('aria-hidden', 'true');
        em.textContent = room.emoji;

        var nm = document.createElement('span');
        nm.className = 'ls-hm-room-name';
        nm.textContent = domainNames[room.domain] || room.domain;

        btn.appendChild(em);
        btn.appendChild(nm);

        btn.addEventListener('click', function () {
          if (ctx && typeof ctx.navigateToDomain === 'function') {
            ctx.navigateToDomain(room.domain);
          }
        });

        grid.appendChild(btn);
      })(ROOMS[i]);
    }

    sec.appendChild(grid);
    return sec;
  }

  function buildHeroSection(plan, lang, ctx) {
    var hero = document.createElement('section');
    hero.className = 'ls-hm-hero';

    var child = plan.child || {};
    var progress = plan.today_progress || { done: 0, total: 3, all_done: false };
    var garden = plan.garden || {};
    var greetingText = locText(ctx, plan.greeting, uiStr(lang, 'defaultGreeting'));

    var top = document.createElement('div');
    top.className = 'ls-hm-hero-top';

    var pandaBtn = document.createElement('button');
    pandaBtn.type = 'button';
    pandaBtn.className = 'ls-hm-panda-btn';
    pandaBtn.setAttribute('aria-label', uiStr(lang, 'hearPanda'));
    pandaBtn.textContent = '🐼';

    var spark = document.createElement('span');
    spark.className = 'ls-hm-panda-spark';
    spark.setAttribute('aria-hidden', 'true');
    spark.textContent = '✨';
    pandaBtn.appendChild(spark);

    function speakGreeting() {
      pulseClass(pandaBtn, 'wiggle', 700);
      safeSpeak(ctx, greetingText, lang);
    }
    pandaBtn.addEventListener('click', speakGreeting);

    var main = document.createElement('div');
    main.className = 'ls-hm-hero-main';

    var whoRow = document.createElement('div');
    whoRow.className = 'ls-hm-who-row';

    var pandaTag = document.createElement('span');
    pandaTag.className = 'ls-hm-panda-tag';
    pandaTag.textContent = '🎋 ' + uiStr(lang, 'pandaName');
    whoRow.appendChild(pandaTag);

    if (child.name || child.avatar) {
      var kidTag = document.createElement('span');
      kidTag.className = 'ls-hm-kid-tag';
      kidTag.textContent = ((child.avatar ? child.avatar + ' ' : '') + (child.name || '')).replace(/^\s+|\s+$/g, '');
      whoRow.appendChild(kidTag);
    }

    var greetEl = document.createElement('p');
    greetEl.className = 'ls-hm-greeting';
    greetEl.textContent = greetingText;

    var actRow = document.createElement('div');
    actRow.className = 'ls-hm-hero-actions';

    var speakBtn = document.createElement('button');
    speakBtn.type = 'button';
    speakBtn.className = 'ls-hm-speak-btn';
    speakBtn.textContent = '🔊 ' + uiStr(lang, 'hearPanda');
    speakBtn.addEventListener('click', speakGreeting);
    actRow.appendChild(speakBtn);

    main.appendChild(whoRow);
    main.appendChild(greetEl);
    main.appendChild(actRow);

    top.appendChild(pandaBtn);
    top.appendChild(main);
    hero.appendChild(top);

    // Bottom status bar: stars + garden entry chip
    var bar = document.createElement('div');
    bar.className = 'ls-hm-hero-bar';

    var starsBox = document.createElement('div');
    starsBox.className = 'ls-hm-stars-box';

    var starsLabel = document.createElement('span');
    starsLabel.className = 'ls-hm-stars-label';
    starsLabel.textContent = uiStr(lang, 'todayProgress');
    starsBox.appendChild(starsLabel);

    var totalSteps = Number(progress.total) || (plan.today_steps ? plan.today_steps.length : 3) || 3;
    var doneSteps = Math.max(0, Math.min(totalSteps, Number(progress.done) || 0));

    var starsRow = document.createElement('span');
    starsRow.className = 'ls-hm-stars-row';
    starsRow.setAttribute('aria-label', doneSteps + ' / ' + totalSteps);
    for (var s = 0; s < totalSteps; s++) {
      var st = document.createElement('span');
      if (s < doneSteps) {
        st.textContent = '⭐';
      } else {
        st.className = 'ls-hm-star-empty';
        st.textContent = '☆';
      }
      starsRow.appendChild(st);
    }
    starsBox.appendChild(starsRow);

    var starsCount = document.createElement('span');
    starsCount.className = 'ls-hm-stars-count';
    starsCount.textContent = doneSteps + ' / ' + totalSteps;
    starsBox.appendChild(starsCount);

    bar.appendChild(starsBox);

    // Mini Garden Entry Chip
    var drops = Number(garden.water_drops) || 0;
    var stageLabel = locText(ctx, garden.stage_label, uiStr(lang, 'gardenEntry'));
    var gardenChip = document.createElement('button');
    gardenChip.type = 'button';
    gardenChip.className = 'ls-hm-garden-chip' + (drops > 0 ? ' has-water' : '');

    var gIcon = document.createElement('span');
    gIcon.setAttribute('aria-hidden', 'true');
    gIcon.textContent = stageEmoji(garden.tree_stage);

    var gLabel = document.createElement('span');
    gLabel.textContent = uiStr(lang, 'gardenEntry') + ' · ' + stageLabel;

    var waterPill = document.createElement('span');
    waterPill.className = 'ls-hm-water-pill';
    waterPill.textContent = '💧 ' + fmt(uiStr(lang, 'waterDrops'), 'n', drops);

    gardenChip.appendChild(gIcon);
    gardenChip.appendChild(gLabel);
    gardenChip.appendChild(waterPill);

    gardenChip.addEventListener('click', function () {
      if (ctx && typeof ctx.navigateToDomain === 'function') {
        ctx.navigateToDomain('garden');
      }
    });

    bar.appendChild(gardenChip);
    hero.appendChild(bar);

    return hero;
  }

  function buildAdventureSection(plan, lang, ctx) {
    var sec = document.createElement('section');
    sec.className = 'ls-hm-sec';

    var head = document.createElement('div');
    head.className = 'ls-hm-sec-head';
    var title = document.createElement('h2');
    title.className = 'ls-hm-sec-title';
    title.textContent = '🗺️ ' + uiStr(lang, 'adventureTitle');
    var sub = document.createElement('p');
    sub.className = 'ls-hm-sec-sub';
    sub.textContent = uiStr(lang, 'adventureSub');
    head.appendChild(title);
    head.appendChild(sub);
    sec.appendChild(head);

    var progress = plan.today_progress || {};
    if (progress.all_done) {
      var banner = document.createElement('div');
      banner.className = 'ls-hm-celebrate';

      var celTop = document.createElement('div');
      celTop.className = 'ls-hm-celebrate-top';

      var celText = document.createElement('p');
      celText.className = 'ls-hm-celebrate-text';
      var celMsg = uiStr(lang, 'allDoneBanner');
      celText.textContent = celMsg;

      var celSpeak = document.createElement('button');
      celSpeak.type = 'button';
      celSpeak.className = 'ls-hm-celebrate-speak';
      celSpeak.setAttribute('aria-label', uiStr(lang, 'hearPanda'));
      celSpeak.textContent = '🔊';
      celSpeak.addEventListener('click', function () {
        safeSpeak(ctx, celMsg.replace('🎉 ', ''), lang);
      });

      celTop.appendChild(celText);
      celTop.appendChild(celSpeak);
      banner.appendChild(celTop);

      var celActions = document.createElement('div');
      celActions.className = 'ls-hm-celebrate-actions';

      var btnGarden = document.createElement('button');
      btnGarden.type = 'button';
      btnGarden.className = 'ls-hm-cel-btn garden';
      btnGarden.textContent = uiStr(lang, 'goGarden');
      btnGarden.addEventListener('click', function () {
        if (ctx && typeof ctx.navigateToDomain === 'function') {
          ctx.navigateToDomain('garden');
        }
      });

      var btnBedtime = document.createElement('button');
      btnBedtime.type = 'button';
      btnBedtime.className = 'ls-hm-cel-btn bedtime';
      btnBedtime.textContent = uiStr(lang, 'goBedtime');
      btnBedtime.addEventListener('click', function () {
        if (ctx && typeof ctx.openBedtime === 'function') {
          ctx.openBedtime();
        }
      });

      celActions.appendChild(btnGarden);
      celActions.appendChild(btnBedtime);
      banner.appendChild(celActions);
      sec.appendChild(banner);
    }

    var steps = plan.today_steps || [];
    if (!steps.length) {
      var empty = document.createElement('div');
      empty.className = 'ls-hm-status';
      var emptyMsg = document.createElement('p');
      emptyMsg.className = 'ls-hm-status-msg';
      emptyMsg.textContent = uiStr(lang, 'emptySteps');
      empty.appendChild(emptyMsg);
      sec.appendChild(empty);
      return sec;
    }

    var path = document.createElement('div');
    path.className = 'ls-hm-path';

    var domainNames = uiStr(lang, 'domains') || {};
    var langNames = uiStr(lang, 'langNames') || {};

    for (var i = 0; i < steps.length; i++) {
      (function (step, idx) {
        var slotNum = Number(step.slot) || (idx + 1);
        var slotCls = 'slot-' + (((slotNum - 1) % 3) + 1);
        var isDone = !!step.completed_today;

        var card = document.createElement('article');
        card.className = 'ls-hm-step ' + slotCls + (isDone ? ' is-done' : '');

        var stepTitle = locText(ctx, step.title, step.item_id || '');
        var stepReason = locText(ctx, step.reason, '');

        // Card top row
        var topRow = document.createElement('div');
        topRow.className = 'ls-hm-step-top';

        var stopBadge = document.createElement('span');
        stopBadge.className = 'ls-hm-stop-badge';
        stopBadge.textContent = fmt(uiStr(lang, 'stopLabel'), 'n', slotNum);
        topRow.appendChild(stopBadge);

        var rightWrap = document.createElement('div');
        rightWrap.className = 'ls-hm-step-right';

        if (isDone) {
          var ribbon = document.createElement('span');
          ribbon.className = 'ls-hm-done-ribbon';
          ribbon.textContent = '🌟 ' + uiStr(lang, 'doneRibbon');
          rightWrap.appendChild(ribbon);
        }

        var speakBtn = document.createElement('button');
        speakBtn.type = 'button';
        speakBtn.className = 'ls-hm-step-speak';
        speakBtn.setAttribute('aria-label', uiStr(lang, 'readStepAria'));
        speakBtn.textContent = '🔊';
        speakBtn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          pulseClass(speakBtn, 'speaking', 700);
          var spoken = stepTitle + (stepReason ? (lang === 'en' ? '. ' : '，') + stepReason : '');
          safeSpeak(ctx, spoken, lang);
        });
        rightWrap.appendChild(speakBtn);

        topRow.appendChild(rightWrap);
        card.appendChild(topRow);

        // Optional parent recommendation badge & note
        if (step.pinned_by_parent || step.parent_note) {
          var pBox = document.createElement('div');
          pBox.className = 'ls-hm-parent-box';

          var pTag = document.createElement('div');
          pTag.className = 'ls-hm-parent-tag';
          pTag.textContent = '👨‍👩‍👧 ' + uiStr(lang, 'parentPick');
          pBox.appendChild(pTag);

          if (step.parent_note) {
            var pNote = document.createElement('div');
            pNote.className = 'ls-hm-parent-note';
            pNote.textContent = String(step.parent_note);
            pBox.appendChild(pNote);
          }
          card.appendChild(pBox);
        }

        // Media preview (cover image or big cheerful emoji)
        var media = document.createElement('div');
        media.className = 'ls-hm-step-media';

        var fallbackEmoji = step.emoji || DOMAIN_EMOJI[step.domain] || '🌟';
        var coverUrl = safeCoverUrl(step.cover);

        function renderEmojiIntoMedia() {
          var em = document.createElement('span');
          em.className = 'ls-hm-step-emoji';
          em.setAttribute('aria-hidden', 'true');
          em.textContent = fallbackEmoji;
          media.insertBefore(em, media.firstChild);
        }

        if (coverUrl) {
          var img = document.createElement('img');
          img.src = coverUrl;
          img.alt = stepTitle;
          img.loading = 'lazy';
          img.addEventListener('error', function () {
            if (img.parentNode) img.parentNode.removeChild(img);
            renderEmojiIntoMedia();
          });
          media.appendChild(img);
        } else {
          renderEmojiIntoMedia();
        }

        var chips = document.createElement('div');
        chips.className = 'ls-hm-media-chips';

        if (step.domain && domainNames[step.domain]) {
          var dChip = document.createElement('span');
          dChip.className = 'ls-hm-domain-chip';
          dChip.textContent = domainNames[step.domain];
          chips.appendChild(dChip);
        }

        if (step.recommended_lang && langNames[step.recommended_lang]) {
          var lChip = document.createElement('span');
          lChip.className = 'ls-hm-lang-chip ' + step.recommended_lang;
          lChip.textContent = langNames[step.recommended_lang];
          chips.appendChild(lChip);
        }

        if (chips.childNodes.length) {
          media.appendChild(chips);
        }
        card.appendChild(media);

        // Title & Reason
        var h3 = document.createElement('h3');
        h3.className = 'ls-hm-step-title';
        h3.textContent = stepTitle;
        card.appendChild(h3);

        if (stepReason) {
          var rEl = document.createElement('p');
          rEl.className = 'ls-hm-step-reason';
          rEl.textContent = stepReason;
          card.appendChild(rEl);
        }

        // Giant primary CTA
        var cta = document.createElement('button');
        cta.type = 'button';
        cta.className = 'ls-hm-step-cta';
        cta.textContent = isDone ? uiStr(lang, 'replayStep') : uiStr(lang, 'startStep');
        cta.addEventListener('click', function () {
          launchItem(ctx, step);
        });
        card.appendChild(cta);

        path.appendChild(card);
      })(steps[i], i);
    }

    sec.appendChild(path);
    return sec;
  }

  function buildReviewSection(plan, lang, ctx) {
    var list = plan.review_due || [];
    if (!list.length) return null;

    var sec = document.createElement('section');
    sec.className = 'ls-hm-sec';

    var head = document.createElement('div');
    head.className = 'ls-hm-sec-head';
    var title = document.createElement('h2');
    title.className = 'ls-hm-sec-title';
    title.textContent = '🔁 ' + uiStr(lang, 'reviewTitle');
    var sub = document.createElement('p');
    sub.className = 'ls-hm-sec-sub';
    sub.textContent = uiStr(lang, 'reviewSub');
    head.appendChild(title);
    head.appendChild(sub);
    sec.appendChild(head);

    var row = document.createElement('div');
    row.className = 'ls-hm-review-row';
    var domainNames = uiStr(lang, 'domains') || {};

    for (var i = 0; i < list.length; i++) {
      (function (item) {
        var card = document.createElement('button');
        card.type = 'button';
        card.className = 'ls-hm-review-card';

        var em = document.createElement('div');
        em.className = 'ls-hm-review-emoji';
        em.setAttribute('aria-hidden', 'true');
        em.textContent = item.emoji || DOMAIN_EMOJI[item.domain] || '⭐';

        var info = document.createElement('div');
        info.className = 'ls-hm-review-info';

        var tEl = document.createElement('div');
        tEl.className = 'ls-hm-review-title';
        tEl.textContent = locText(ctx, item.title, item.item_id || '');

        var meta = document.createElement('div');
        meta.className = 'ls-hm-review-meta';

        var level = Math.max(0, Math.min(3, Number(item.mastery_level) || 0));
        var starsStr = '';
        for (var k = 0; k < 3; k++) {
          starsStr += k < level ? '★' : '☆';
        }
        var starsEl = document.createElement('span');
        starsEl.className = 'ls-hm-review-stars';
        starsEl.setAttribute('aria-label', uiStr(lang, 'reviewMastery') + ' ' + level + '/3');
        starsEl.textContent = starsStr;
        meta.appendChild(starsEl);

        if (item.domain && domainNames[item.domain]) {
          var domEl = document.createElement('span');
          domEl.textContent = domainNames[item.domain];
          meta.appendChild(domEl);
        }

        info.appendChild(tEl);
        info.appendChild(meta);

        card.appendChild(em);
        card.appendChild(info);

        card.addEventListener('click', function () {
          launchItem(ctx, item);
        });

        row.appendChild(card);
      })(list[i]);
    }

    sec.appendChild(row);
    return sec;
  }

  function buildExploreBanner(lang, ctx) {
    var box = document.createElement('section');
    box.className = 'ls-hm-explore-banner';

    var info = document.createElement('div');
    info.className = 'ls-hm-explore-info';

    var icons = document.createElement('div');
    icons.className = 'ls-hm-explore-icons';
    icons.setAttribute('aria-hidden', 'true');
    icons.textContent = '📚 🔤 ✍️ 🧮 🔬 💛 🎨 🧩';

    var t = document.createElement('h3');
    t.className = 'ls-hm-explore-title';
    t.textContent = uiStr(lang, 'exploreAllTitle');

    var s = document.createElement('p');
    s.className = 'ls-hm-explore-sub';
    s.textContent = uiStr(lang, 'exploreAllSub');

    info.appendChild(icons);
    info.appendChild(t);
    info.appendChild(s);

    var cta = document.createElement('button');
    cta.type = 'button';
    cta.className = 'ls-hm-explore-cta';
    cta.textContent = uiStr(lang, 'exploreAllBtn');
    cta.addEventListener('click', function () {
      if (ctx && typeof ctx.navigateToDomain === 'function') {
        ctx.navigateToDomain('rooms');
      }
    });

    box.appendChild(info);
    box.appendChild(cta);
    return box;
  }

  function buildWeeklyThemeSection(plan, lang, ctx, containerEl) {
    var theme = plan.weekly_theme;
    var catalog = plan.interest_catalog || [];
    if (!theme && !catalog.length) return null;

    var card = document.createElement('section');
    card.className = 'ls-hm-theme-card';

    var drawer = document.createElement('div');
    drawer.className = 'ls-hm-theme-drawer collapsed';

    if (theme) {
      var top = document.createElement('div');
      top.className = 'ls-hm-theme-top';

      var ico = document.createElement('div');
      ico.className = 'ls-hm-theme-ico';
      ico.setAttribute('aria-hidden', 'true');
      ico.textContent = theme.emoji || '🌈';

      var info = document.createElement('div');
      info.className = 'ls-hm-theme-info';

      var line = document.createElement('div');
      line.className = 'ls-hm-theme-line';

      var badge = document.createElement('span');
      badge.className = 'ls-hm-theme-badge';
      badge.textContent = uiStr(lang, 'weeklyThemeBadge');

      var tTitle = document.createElement('h3');
      tTitle.className = 'ls-hm-theme-title';
      tTitle.textContent = locText(ctx, theme.title, '');

      line.appendChild(badge);
      line.appendChild(tTitle);

      var tSub = document.createElement('p');
      tSub.className = 'ls-hm-theme-sub';
      tSub.textContent = locText(ctx, theme.subtitle, '');

      info.appendChild(line);
      info.appendChild(tSub);

      var acts = document.createElement('div');
      acts.className = 'ls-hm-theme-actions';

      var spk = document.createElement('button');
      spk.type = 'button';
      spk.className = 'ls-hm-step-speak';
      spk.setAttribute('aria-label', uiStr(lang, 'hearPanda'));
      spk.textContent = '🔊';
      spk.addEventListener('click', function () {
        safeSpeak(ctx, tTitle.textContent + (lang === 'en' ? '. ' : '，') + tSub.textContent, lang);
      });

      var toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'ls-hm-theme-toggle';
      toggleBtn.setAttribute('aria-expanded', 'false');
      toggleBtn.textContent = uiStr(lang, 'themeToggleMore');
      toggleBtn.addEventListener('click', function () {
        var willOpen = drawer.classList.contains('collapsed');
        drawer.classList.toggle('collapsed', !willOpen);
        toggleBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        toggleBtn.textContent = willOpen ? uiStr(lang, 'themeToggleLess') : uiStr(lang, 'themeToggleMore');
      });

      acts.appendChild(spk);
      acts.appendChild(toggleBtn);

      top.appendChild(ico);
      top.appendChild(info);
      top.appendChild(acts);
      card.appendChild(top);

      var missionText = locText(ctx, theme.weekend_family_project, '');
      if (missionText) {
        var mEl = document.createElement('div');
        mEl.className = 'ls-hm-theme-mission';
        mEl.textContent = uiStr(lang, 'weekendMissionLabel') + missionText;
        drawer.appendChild(mEl);
      }
    }

    if (catalog.length) {
      var activeList = (plan.child && Array.isArray(plan.child.interests)) ? plan.child.interests.slice() : ['animals', 'nature'];
      var row = document.createElement('div');
      row.className = 'ls-hm-interests-row';

      var lbl = document.createElement('span');
      lbl.className = 'ls-hm-int-label';
      lbl.textContent = '❤️ ' + uiStr(lang, 'interestsTitle') + '：';
      row.appendChild(lbl);

      for (var i = 0; i < catalog.length; i++) {
        (function (item) {
          var isOn = activeList.indexOf(item.id) !== -1;
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ls-hm-int-pill' + (isOn ? ' active' : '');
          btn.textContent = (item.emoji ? item.emoji + ' ' : '') + locText(ctx, item.name, item.id);
          btn.addEventListener('click', function () {
            var next = activeList.slice();
            var idx = next.indexOf(item.id);
            if (idx !== -1) {
              if (next.length <= 1) return;
              next.splice(idx, 1);
            } else {
              if (next.length >= 4) next.shift();
              next.push(item.id);
            }
            var cid = (ctx && typeof ctx.getChildId === 'function' && ctx.getChildId()) || 'kid-1';
            fetch('/api/family/child/' + encodeURIComponent(cid) + '/interests', {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ interests: next })
            }).then(function (r) {
              if (!r.ok) return;
              if (ctx && typeof ctx.toast === 'function') {
                ctx.toast('✨ ' + uiStr(lang, 'interestsSaved'));
              }
              window.LSModules.renderHome(containerEl, ctx);
            }).catch(function () {});
          });
          row.appendChild(btn);
        })(catalog[i]);
      }

      drawer.appendChild(row);
    }

    card.appendChild(drawer);
    return card;
  }

  function renderPlan(containerEl, ctx, plan) {
    var lang = getLang(ctx);
    containerEl.innerHTML = '';

    var wrap = document.createElement('div');
    wrap.className = 'ls-hm-wrap';

    wrap.appendChild(buildHeroSection(plan, lang, ctx));

    var themeSec = buildWeeklyThemeSection(plan, lang, ctx, containerEl);
    if (themeSec) {
      wrap.appendChild(themeSec);
    }

    wrap.appendChild(buildAdventureSection(plan, lang, ctx));

    var reviewSec = buildReviewSection(plan, lang, ctx);
    if (reviewSec) {
      wrap.appendChild(reviewSec);
    }

    wrap.appendChild(buildExploreBanner(lang, ctx));

    if (window.LSModules && typeof window.LSModules.renderVoiceDiary === 'function') {
      var diaryHost = document.createElement('div');
      diaryHost.style.marginTop = '12px';
      wrap.appendChild(diaryHost);
      try { window.LSModules.renderVoiceDiary(diaryHost, ctx); } catch (e) {}
    }

    containerEl.appendChild(wrap);
  }

  function renderLoading(containerEl, lang) {
    containerEl.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'ls-hm-wrap';

    var box = document.createElement('div');
    box.className = 'ls-hm-status';

    var em = document.createElement('div');
    em.className = 'ls-hm-status-emoji';
    em.textContent = '🐼';

    var msg = document.createElement('p');
    msg.className = 'ls-hm-status-msg';
    msg.textContent = uiStr(lang, 'loading');

    box.appendChild(em);
    box.appendChild(msg);
    wrap.appendChild(box);
    containerEl.appendChild(wrap);
  }

  function renderError(containerEl, ctx, lang) {
    containerEl.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'ls-hm-wrap';

    var box = document.createElement('div');
    box.className = 'ls-hm-status';

    var em = document.createElement('div');
    em.className = 'ls-hm-status-emoji';
    em.textContent = '🐼';

    var msg = document.createElement('p');
    msg.className = 'ls-hm-status-msg';
    msg.textContent = uiStr(lang, 'loadFail');

    var retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'ls-hm-retry-btn';
    retry.textContent = '🔄 ' + uiStr(lang, 'retry');
    retry.addEventListener('click', function () {
      window.LSModules.renderHome(containerEl, ctx);
    });

    box.appendChild(em);
    box.appendChild(msg);
    box.appendChild(retry);
    wrap.appendChild(box);

    // Still show Montessori Free-Choice rooms so the child can play immediately
    wrap.appendChild(buildRoomsSection(lang, ctx));
    containerEl.appendChild(wrap);
  }

  window.LSModules.renderHome = function (containerEl, ctx) {
    if (!containerEl) return;
    injectStyles();

    var mySeq = ++renderSeq;
    var lang = getLang(ctx);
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
        renderPlan(containerEl, ctx, plan || {});
      })
      .catch(function () {
        if (mySeq !== renderSeq) return;
        renderError(containerEl, ctx, lang);
      });
  };
})();
