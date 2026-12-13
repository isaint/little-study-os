/* LittleStudy OS — Illustrated Montessori 8-Room Exploration Campus (rooms.js) */
(function () {
  'use strict';

  window.LSModules = window.LSModules || {};

  var STYLE_ID = 'ls-mod-rooms-style';

  var UI = {
    yue: {
      heading: '探索學習小屋',
      sub: '想玩邊間小屋就點邊間，每一間都有新發現！',
      hearRoom: '聽下呢間屋仔介紹',
      bookCount: '{n} 本三語繪本',
      actCount: '{n} 套互動課程',
      enter: '入去玩 ▶',
      rooms: {
        book:    { name: '繪本館',     tag: '三語點讀 · 親子共讀',   intro: '繪本館入面有好多靚靚嘅三語故事書，一齊睇故事啦！' },
        phonics: { name: '拼讀屋',     tag: '點讀卡 · 聽音搵詞',     intro: '拼讀屋可以聽音找詞，跟住一齊讀字母同單詞！' },
        tracing: { name: '沙盤描紅',   tag: 'A–Z · 1–10 · 象形字',   intro: '用手指仔喺蒙氏沙盤上面描一描字母、數字同象形漢字！' },
        math:    { name: '數感島',     tag: '十格陣 · 湊十遊戲',     intro: '嚟數感島玩蒙氏十格陣同數字分合，輕輕鬆鬆學數數！' },
        science: { name: '科學探索角', tag: '好奇問答 · 現實任務',   intro: '科學探索角有好多大自然嘅小秘密，仲有現實小任務！' },
        habit:   { name: '情緒好習慣', tag: '情緒天氣 · 泡泡呼吸',   intro: '同小夥伴一齊認識情緒、吹泡泡深呼吸，養成好習慣！' },
        art:     { name: '自由小畫室', tag: '塗鴉畫板 · 家庭畫廊',   intro: '揀支最鍾意嘅畫筆，畫出你今日嘅奇思妙想！' },
        focus:   { name: '專注邏輯林', tag: '搵規律 · 記憶配對',     intro: '冇倒計時嘅安靜思維遊戲，搵規律、玩翻牌配對！' }
      }
    },
    zh: {
      heading: '探索学习小屋',
      sub: '想玩哪间小屋就点哪间，每一间都有新发现！',
      hearRoom: '听听这间小屋介绍',
      bookCount: '{n} 本三语绘本',
      actCount: '{n} 套互动课程',
      enter: '进去玩 ▶',
      rooms: {
        book:    { name: '绘本馆',     tag: '三语点读 · 亲子共读',   intro: '绘本馆里有很多好看的三语故事书，一起听故事吧！' },
        phonics: { name: '拼读屋',     tag: '点读卡 · 听音找词',     intro: '拼读屋可以点读发声，还能玩好玩的听音找词游戏！' },
        tracing: { name: '沙盘描红',   tag: 'A–Z · 1–10 · 象形字',   intro: '用小手指在蒙氏沙盘上描一描字母、数字和象形汉字！' },
        math:    { name: '数感岛',     tag: '十格阵 · 凑十游戏',     intro: '来数感岛玩蒙氏十格阵和数字分合，轻松培养好数感！' },
        science: { name: '科学探索角', tag: '好奇问答 · 现实任务',   intro: '科学探索角藏着大自然的小秘密，还有亲子现实小任务！' },
        habit:   { name: '情绪好习惯', tag: '情绪天气 · 泡泡呼吸',   intro: '认识自己的小情绪、吹泡泡深呼吸，快乐养成好习惯！' },
        art:     { name: '自由小画室', tag: '涂鸦画板 · 家庭画廊',   intro: '挑一支喜欢的彩色画笔，画出今天最开心的画面吧！' },
        focus:   { name: '专注逻辑林', tag: '找规律 · 记忆配对',     intro: '没有倒计时的安静思维小游戏，找规律、玩记忆翻牌！' }
      }
    },
    en: {
      heading: 'Explore Playrooms',
      sub: 'Tap any cozy room to explore freely at your own pace!',
      hearRoom: 'Hear room introduction',
      bookCount: '{n} Trilingual Books',
      actCount: '{n} Activities',
      enter: 'Enter ▶',
      rooms: {
        book:    { name: 'Storybook Library', tag: 'Trilingual · Dialogic',   intro: 'Welcome to the Storybook Library! Tap a book to listen and read together.' },
        phonics: { name: 'Phonics Room',      tag: 'Cards · Listen & Find',   intro: 'Tap letters, blend sounds, and play the Listen and Find word game!' },
        tracing: { name: 'Sandpaper Tracing', tag: 'A–Z · 1–10 · Hanzi',      intro: 'Trace letters, numbers, and pictographic characters in the warm sand tray!' },
        math:    { name: 'Number Island',     tag: 'Ten-Frame · Make 10',     intro: 'Count beads on the Montessori ten-frame and discover number bonds!' },
        science: { name: 'Science Corner',    tag: 'Curiosity · Real World',  intro: 'Ask wonder questions about nature and try a screen-free family mission!' },
        habit:   { name: 'Good Habits',       tag: 'Feelings · Breathing',    intro: 'Check your feelings weather, blow calm bubbles, and build cozy routines!' },
        art:     { name: 'Art Studio',        tag: 'Canvas · Family Gallery', intro: 'Pick your favorite colors and paint anything you imagine!' },
        focus:   { name: 'Focus Forest',      tag: 'Patterns · Memory',       intro: 'Calm, timer-free pattern puzzles and animal memory matching!' }
      }
    }
  };

  var ROOM_DEFS = [
    {
      domain: 'book',
      bg: 'linear-gradient(155deg, #FFF5EC 0%, #FFE6D2 100%)',
      border: '#F4BE9A',
      accent: '#E86A33',
      svg: '<svg viewBox="0 0 120 84" aria-hidden="true">'
         + '<ellipse cx="60" cy="74" rx="44" ry="7" fill="rgba(232,106,51,0.14)"/>'
         + '<path d="M18 24 C32 18, 48 20, 60 28 C72 20, 88 18, 102 24 L102 68 C88 62, 72 64, 60 72 C48 64, 32 62, 18 68 Z" fill="#FFFDF9" stroke="#E86A33" stroke-width="3" stroke-linejoin="round"/>'
         + '<line x1="60" y1="28" x2="60" y2="72" stroke="#E86A33" stroke-width="2.5"/>'
         + '<path d="M26 36 H50 M26 45 H48 M26 54 H44" stroke="#F2A579" stroke-width="3" stroke-linecap="round"/>'
         + '<circle cx="81" cy="44" r="10" fill="#FFE09E"/>'
         + '<path d="M77 45 L80 48 L86 40" fill="none" stroke="#E86A33" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'
         + '<text x="88" y="20" font-size="16">✨</text>'
         + '</svg>'
    },
    {
      domain: 'phonics',
      bg: 'linear-gradient(155deg, #FFFBE8 0%, #FFEBB8 100%)',
      border: '#F0CE74',
      accent: '#D98A16',
      svg: '<svg viewBox="0 0 120 84" aria-hidden="true">'
         + '<ellipse cx="60" cy="74" rx="42" ry="7" fill="rgba(217,138,22,0.14)"/>'
         + '<rect x="18" y="26" width="38" height="38" rx="10" fill="#FFFDF9" stroke="#E86A33" stroke-width="3" transform="rotate(-6 37 45)"/>'
         + '<text x="37" y="52" text-anchor="middle" font-size="22" font-weight="900" fill="#E86A33">A</text>'
         + '<rect x="58" y="22" width="38" height="38" rx="10" fill="#FFFDF9" stroke="#2A8C7A" stroke-width="3" transform="rotate(6 77 41)"/>'
         + '<text x="77" y="48" text-anchor="middle" font-size="20" font-weight="900" fill="#2A8C7A">b</text>'
         + '<path d="M102 32 C108 37, 108 45, 102 50" fill="none" stroke="#D98A16" stroke-width="3" stroke-linecap="round"/>'
         + '<path d="M108 26 C116 34, 116 48, 108 56" fill="none" stroke="#F2B134" stroke-width="2.5" stroke-linecap="round"/>'
         + '</svg>'
    },
    {
      domain: 'tracing',
      bg: 'linear-gradient(155deg, #FDF6E7 0%, #F5DFBA 100%)',
      border: '#E2BC82',
      accent: '#B76D1B',
      svg: '<svg viewBox="0 0 120 84" aria-hidden="true">'
         + '<rect x="14" y="16" width="92" height="54" rx="14" fill="#D59A5B"/>'
         + '<rect x="20" y="22" width="80" height="42" rx="10" fill="#FAF0DC"/>'
         + '<path d="M35 54 L46 30 L57 54 M39 46 H53" fill="none" stroke="#D5A66E" stroke-width="3.5" stroke-dasharray="4 3" stroke-linecap="round" stroke-linejoin="round"/>'
         + '<path d="M68 33 H88 M78 27 V55 M69 54 Q78 46 88 54" fill="none" stroke="#E86A33" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'
         + '<circle cx="88" cy="54" r="4.5" fill="#F2B134"/>'
         + '</svg>'
    },
    {
      domain: 'math',
      bg: 'linear-gradient(155deg, #ECFAF6 0%, #CFF0E6 100%)',
      border: '#8FD1BF',
      accent: '#2A8C7A',
      svg: '<svg viewBox="0 0 120 84" aria-hidden="true">'
         + '<rect x="16" y="20" width="88" height="44" rx="10" fill="#FFFDF9" stroke="#2A8C7A" stroke-width="3"/>'
         + '<line x1="16" y1="42" x2="104" y2="42" stroke="#9FD8C8" stroke-width="2"/>'
         + '<line x1="33.6" y1="20" x2="33.6" y2="64" stroke="#9FD8C8" stroke-width="2"/>'
         + '<line x1="51.2" y1="20" x2="51.2" y2="64" stroke="#9FD8C8" stroke-width="2"/>'
         + '<line x1="68.8" y1="20" x2="68.8" y2="64" stroke="#9FD8C8" stroke-width="2"/>'
         + '<line x1="86.4" y1="20" x2="86.4" y2="64" stroke="#9FD8C8" stroke-width="2"/>'
         + '<circle cx="25" cy="31" r="6.5" fill="#E86A33"/>'
         + '<circle cx="42.5" cy="31" r="6.5" fill="#E86A33"/>'
         + '<circle cx="60" cy="31" r="6.5" fill="#E86A33"/>'
         + '<circle cx="77.5" cy="31" r="6.5" fill="#F2B134"/>'
         + '<circle cx="95" cy="31" r="6.5" fill="#F2B134"/>'
         + '<circle cx="25" cy="53" r="6.5" fill="#2A8C7A"/>'
         + '<circle cx="42.5" cy="53" r="6.5" fill="#2A8C7A"/>'
         + '</svg>'
    },
    {
      domain: 'science',
      bg: 'linear-gradient(155deg, #EEF7FF 0%, #D4EAFE 100%)',
      border: '#9AC8F4',
      accent: '#2D6EB5',
      svg: '<svg viewBox="0 0 120 84" aria-hidden="true">'
         + '<circle cx="52" cy="40" r="22" fill="#FFFDF9" stroke="#3B78C4" stroke-width="4"/>'
         + '<line x1="68" y1="56" x2="86" y2="72" stroke="#3B78C4" stroke-width="7" stroke-linecap="round"/>'
         + '<path d="M52 54 V35" stroke="#2E8B57" stroke-width="3" stroke-linecap="round"/>'
         + '<path d="M52 44 C41 42, 39 30, 50 32 C52 36, 52 40, 52 44 Z" fill="#5BBF7A"/>'
         + '<path d="M52 40 C63 38, 66 27, 54 29 C52 33, 52 37, 52 40 Z" fill="#3CA364"/>'
         + '<circle cx="92" cy="24" r="7" fill="#FFE082"/>'
         + '</svg>'
    },
    {
      domain: 'habit',
      bg: 'linear-gradient(155deg, #FFF2F6 0%, #FFDCE8 100%)',
      border: '#F0B2C8',
      accent: '#C94E78',
      svg: '<svg viewBox="0 0 120 84" aria-hidden="true">'
         + '<circle cx="56" cy="44" r="24" fill="#FFE49E" stroke="#F2B134" stroke-width="3"/>'
         + '<circle cx="48" cy="40" r="3" fill="#5A3908"/>'
         + '<circle cx="64" cy="40" r="3" fill="#5A3908"/>'
         + '<path d="M47 50 Q56 58 65 50" fill="none" stroke="#5A3908" stroke-width="3" stroke-linecap="round"/>'
         + '<circle cx="42" cy="47" r="3.5" fill="#F79AB3" opacity="0.7"/>'
         + '<circle cx="70" cy="47" r="3.5" fill="#F79AB3" opacity="0.7"/>'
         + '<path d="M88 26 C88 21, 95 20, 97 25 C99 20, 106 21, 106 26 C106 33, 97 38, 97 38 C97 38, 88 33, 88 26 Z" fill="#EC6B93"/>'
         + '</svg>'
    },
    {
      domain: 'art',
      bg: 'linear-gradient(155deg, #F6F1FF 0%, #E4D6FC 100%)',
      border: '#C6ACF4',
      accent: '#7A4BC2',
      svg: '<svg viewBox="0 0 120 84" aria-hidden="true">'
         + '<path d="M24 46 C22 25, 45 14, 70 18 C92 21, 102 36, 94 50 C88 60, 74 54, 70 62 C65 71, 46 72, 34 64 C27 59, 25 53, 24 46 Z" fill="#FFFDF9" stroke="#8A5BC4" stroke-width="3"/>'
         + '<circle cx="42" cy="36" r="6" fill="#E86A33"/>'
         + '<circle cx="58" cy="29" r="6" fill="#F2B134"/>'
         + '<circle cx="75" cy="34" r="6" fill="#2A8C7A"/>'
         + '<circle cx="43" cy="52" r="6" fill="#EC6B93"/>'
         + '<circle cx="78" cy="49" r="5" fill="#8A5BC4"/>'
         + '</svg>'
    },
    {
      domain: 'focus',
      bg: 'linear-gradient(155deg, #EFF9EC 0%, #D5EFCF 100%)',
      border: '#A4D498',
      accent: '#3F8049',
      svg: '<svg viewBox="0 0 120 84" aria-hidden="true">'
         + '<rect x="20" y="22" width="32" height="32" rx="9" fill="#E86A33" opacity="0.88"/>'
         + '<circle cx="62" cy="38" r="16" fill="#F2B134"/>'
         + '<polygon points="92,22 108,54 76,54" fill="#2A8C7A"/>'
         + '<path d="M24 66 H98" stroke="#A4D498" stroke-width="4" stroke-linecap="round" stroke-dasharray="6 8"/>'
         + '</svg>'
    }
  ];

  function getLang(ctx) {
    var l = ctx && typeof ctx.getLang === 'function' ? ctx.getLang() : 'yue';
    return UI[l] ? l : 'zh';
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var css = [
      '.ls-rm-wrap { max-width: 1080px; margin: 0 auto; padding: 6px 2px 32px; color: var(--ink, #2C2620); }',
      '.ls-rm-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 18px; padding: 0 4px; }',
      '.ls-rm-title { margin: 0; font-size: 24px; font-weight: 900; letter-spacing: 0.2px; display: inline-flex; align-items: center; gap: 8px; }',
      '.ls-rm-sub { margin: 4px 0 0; font-size: 14px; font-weight: 700; color: var(--ink-soft, #6E6256); }',

      '.ls-rm-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }',
      '.ls-rm-card { position: relative; border-radius: 24px; border: 2.5px solid transparent; padding: 16px 14px 16px; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 8px; box-shadow: 0 8px 20px rgba(72, 50, 24, 0.07), inset 0 2px 0 rgba(255,255,255,0.72); transition: transform 0.16s cubic-bezier(.2,.8,.3,1), box-shadow 0.16s ease; cursor: pointer; touch-action: manipulation; }',
      '.ls-rm-card:hover { transform: translateY(-4px); box-shadow: 0 14px 28px rgba(72, 50, 24, 0.11); }',
      '.ls-rm-card:active { transform: translateY(1px) scale(0.97); }',

      '.ls-rm-speak { position: absolute; top: 10px; right: 10px; width: 38px; height: 38px; border-radius: 50%; background: rgba(255,255,255,0.88); border: 1.5px solid rgba(200,180,150,0.45); font-size: 16px; display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 2px 6px rgba(0,0,0,0.06); transition: transform 0.14s ease; }',
      '.ls-rm-speak:active { transform: scale(0.9); }',

      '.ls-rm-art { width: 100%; max-width: 132px; height: 84px; display: flex; align-items: center; justify-content: center; margin-top: 6px; }',
      '.ls-rm-art svg { width: 100%; height: 100%; display: block; filter: drop-shadow(0 4px 8px rgba(72,50,24,0.08)); }',

      '.ls-rm-name { margin: 2px 0 0; font-size: 19px; font-weight: 900; color: var(--ink, #2C2620); line-height: 1.25; }',
      '.ls-rm-tag { font-size: 12px; font-weight: 800; color: var(--ink-soft, #6E6256); background: rgba(255,255,255,0.78); padding: 4px 10px; border-radius: 999px; }',
      '.ls-rm-meta { font-size: 12px; font-weight: 900; padding: 3px 10px; border-radius: 999px; background: rgba(255,255,255,0.92); margin-top: 2px; }',

      '@media (max-width: 960px) { .ls-rm-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; } }',
      '@media (max-width: 520px) { .ls-rm-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 11px; } .ls-rm-card { padding: 14px 10px 14px; border-radius: 20px; } .ls-rm-art { height: 70px; } .ls-rm-name { font-size: 17px; } .ls-rm-title { font-size: 21px; } }'
    ].join('\n');

    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = css;
    document.head.appendChild(st);
  }

  window.LSModules.renderRooms = function (containerEl, stats, ctx) {
    if (!containerEl) return;
    injectStyles();

    var lang = getLang(ctx);
    var pack = UI[lang] || UI.zh;
    stats = stats || {};
    var actCounts = stats.activityCounts || {};
    var bookCount = Number(stats.bookCount) || 0;

    containerEl.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'ls-rm-wrap';

    var head = document.createElement('div');
    head.className = 'ls-rm-head';
    var hBox = document.createElement('div');
    var h2 = document.createElement('h2');
    h2.className = 'ls-rm-title';
    h2.textContent = '🧭 ' + pack.heading;
    var sub = document.createElement('p');
    sub.className = 'ls-rm-sub';
    sub.textContent = pack.sub;
    hBox.appendChild(h2);
    hBox.appendChild(sub);
    head.appendChild(hBox);
    wrap.appendChild(head);

    var grid = document.createElement('div');
    grid.className = 'ls-rm-grid';

    for (var i = 0; i < ROOM_DEFS.length; i++) {
      (function (def) {
        var meta = (pack.rooms && pack.rooms[def.domain]) || { name: def.domain, tag: '', intro: '' };
        var card = document.createElement('div');
        card.className = 'ls-rm-card';
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');
        card.setAttribute('data-room-domain', def.domain);
        card.style.background = def.bg;
        card.style.borderColor = def.border;

        var spk = document.createElement('button');
        spk.type = 'button';
        spk.className = 'ls-rm-speak';
        spk.setAttribute('aria-label', pack.hearRoom);
        spk.textContent = '🔊';
        spk.addEventListener('click', function (ev) {
          ev.stopPropagation();
          if (ctx && typeof ctx.speak === 'function') {
            ctx.speak(meta.intro || meta.name, lang);
          }
        });
        card.appendChild(spk);

        var art = document.createElement('div');
        art.className = 'ls-rm-art';
        art.innerHTML = def.svg;
        card.appendChild(art);

        var nameEl = document.createElement('h3');
        nameEl.className = 'ls-rm-name';
        nameEl.textContent = meta.name;
        card.appendChild(nameEl);

        if (meta.tag) {
          var tagEl = document.createElement('span');
          tagEl.className = 'ls-rm-tag';
          tagEl.textContent = meta.tag;
          card.appendChild(tagEl);
        }

        var countText = '';
        if (def.domain === 'book' && bookCount > 0) {
          countText = pack.bookCount.replace('{n}', String(bookCount));
        } else if (actCounts[def.domain] > 0) {
          countText = pack.actCount.replace('{n}', String(actCounts[def.domain]));
        }
        if (countText) {
          var cEl = document.createElement('span');
          cEl.className = 'ls-rm-meta';
          cEl.style.color = def.accent;
          cEl.textContent = countText;
          card.appendChild(cEl);
        }

        function openRoom() {
          if (ctx && typeof ctx.navigateToDomain === 'function') {
            ctx.navigateToDomain(def.domain);
          }
        }
        card.addEventListener('click', openRoom);
        card.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            openRoom();
          }
        });

        grid.appendChild(card);
      })(ROOM_DEFS[i]);
    }

    wrap.appendChild(grid);
    containerEl.appendChild(wrap);
  };
})();
