/* LittleStudy OS — Montessori Sandpaper Tracing Studio (描红屋) */
(function () {
  'use strict';

  window.LSModules = window.LSModules || {};

  var STYLE_ID = 'ls-mod-tracing-style';
  var STORAGE_KEY = 'littlestudy_tracing_done_v1';

  var BRUSH_COLORS = [
    { id: 'terracotta', hex: '#E86A33', glow: 'rgba(232, 106, 51, 0.35)', name: { zh: '陶土橙', yue: '陶土橙', en: 'Terracotta' } },
    { id: 'forest',     hex: '#2A8C7A', glow: 'rgba(42, 140, 122, 0.35)', name: { zh: '森林绿', yue: '森林綠', en: 'Forest' } },
    { id: 'honey',      hex: '#D98A16', glow: 'rgba(217, 138, 22, 0.35)', name: { zh: '蜂蜜黄', yue: '蜜糖黃', en: 'Honey' } },
    { id: 'berry',      hex: '#8A5BC4', glow: 'rgba(138, 91, 196, 0.35)', name: { zh: '浆果紫', yue: '莓果紫', en: 'Berry' } }
  ];

  var DECKS = [
    {
      id: 'letters',
      tabLabel: '🔤 字母 A–Z',
      guide: 'lined',
      items: [
        { id: 'a', glyph: 'A a', shortLabel: 'A', emoji: '🍎', cue: 'A says /æ/, Apple!', speakEn: 'A says ah, Apple!', meaning: { yue: '蘋果', zh: '苹果', en: 'Apple' } },
        { id: 'b', glyph: 'B b', shortLabel: 'B', emoji: '⚽', cue: 'B says /b/, Ball!', speakEn: 'B says buh, Ball!', meaning: { yue: '波波', zh: '皮球', en: 'Ball' } },
        { id: 'c', glyph: 'C c', shortLabel: 'C', emoji: '🐱', cue: 'C says /k/, Cat!', speakEn: 'C says kuh, Cat!', meaning: { yue: '貓仔', zh: '小猫', en: 'Cat' } },
        { id: 'd', glyph: 'D d', shortLabel: 'D', emoji: '🐶', cue: 'D says /d/, Dog!', speakEn: 'D says duh, Dog!', meaning: { yue: '狗仔', zh: '小狗', en: 'Dog' } },
        { id: 'e', glyph: 'E e', shortLabel: 'E', emoji: '🥚', cue: 'E says /ɛ/, Egg!', speakEn: 'E says eh, Egg!', meaning: { yue: '雞蛋', zh: '鸡蛋', en: 'Egg' } },
        { id: 'f', glyph: 'F f', shortLabel: 'F', emoji: '🐟', cue: 'F says /f/, Fish!', speakEn: 'F says fff, Fish!', meaning: { yue: '魚仔', zh: '小鱼', en: 'Fish' } },
        { id: 'g', glyph: 'G g', shortLabel: 'G', emoji: '🍇', cue: 'G says /g/, Grape!', speakEn: 'G says guh, Grape!', meaning: { yue: '提子', zh: '葡萄', en: 'Grape' } },
        { id: 'h', glyph: 'H h', shortLabel: 'H', emoji: '🎩', cue: 'H says /h/, Hat!', speakEn: 'H says huh, Hat!', meaning: { yue: '帽', zh: '帽子', en: 'Hat' } },
        { id: 'i', glyph: 'I i', shortLabel: 'I', emoji: '🏠', cue: 'I says /ɪ/, Igloo!', speakEn: 'I says ih, Igloo!', meaning: { yue: '冰屋', zh: '冰屋', en: 'Igloo' } },
        { id: 'j', glyph: 'J j', shortLabel: 'J', emoji: '🧃', cue: 'J says /dʒ/, Juice!', speakEn: 'J says juh, Juice!', meaning: { yue: '果汁', zh: '果汁', en: 'Juice' } },
        { id: 'k', glyph: 'K k', shortLabel: 'K', emoji: '🪁', cue: 'K says /k/, Kite!', speakEn: 'K says kuh, Kite!', meaning: { yue: '風箏', zh: '风筝', en: 'Kite' } },
        { id: 'l', glyph: 'L l', shortLabel: 'L', emoji: '🦁', cue: 'L says /l/, Lion!', speakEn: 'L says lll, Lion!', meaning: { yue: '獅子', zh: '狮子', en: 'Lion' } },
        { id: 'm', glyph: 'M m', shortLabel: 'M', emoji: '🌙', cue: 'M says /m/, Moon!', speakEn: 'M says mmm, Moon!', meaning: { yue: '月亮', zh: '月亮', en: 'Moon' } },
        { id: 'n', glyph: 'N n', shortLabel: 'N', emoji: '🪺', cue: 'N says /n/, Nest!', speakEn: 'N says nnn, Nest!', meaning: { yue: '雀巢', zh: '鸟窝', en: 'Nest' } },
        { id: 'o', glyph: 'O o', shortLabel: 'O', emoji: '🍊', cue: 'O says /ɒ/, Orange!', speakEn: 'O says aw, Orange!', meaning: { yue: '橙', zh: '橙子', en: 'Orange' } },
        { id: 'p', glyph: 'P p', shortLabel: 'P', emoji: '🐼', cue: 'P says /p/, Panda!', speakEn: 'P says puh, Panda!', meaning: { yue: '熊貓', zh: '熊猫', en: 'Panda' } },
        { id: 'q', glyph: 'Q q', shortLabel: 'Q', emoji: '👑', cue: 'Q says /kw/, Queen!', speakEn: 'Q says kwuh, Queen!', meaning: { yue: '女王', zh: '女王', en: 'Queen' } },
        { id: 'r', glyph: 'R r', shortLabel: 'R', emoji: '🐰', cue: 'R says /r/, Rabbit!', speakEn: 'R says rrr, Rabbit!', meaning: { yue: '兔仔', zh: '小兔', en: 'Rabbit' } },
        { id: 's', glyph: 'S s', shortLabel: 'S', emoji: '☀️', cue: 'S says /s/, Sun!', speakEn: 'S says sss, Sun!', meaning: { yue: '太陽', zh: '太阳', en: 'Sun' } },
        { id: 't', glyph: 'T t', shortLabel: 'T', emoji: '🐯', cue: 'T says /t/, Tiger!', speakEn: 'T says tuh, Tiger!', meaning: { yue: '老虎', zh: '老虎', en: 'Tiger' } },
        { id: 'u', glyph: 'U u', shortLabel: 'U', emoji: '☂️', cue: 'U says /ʌ/, Umbrella!', speakEn: 'U says uh, Umbrella!', meaning: { yue: '雨遮', zh: '雨伞', en: 'Umbrella' } },
        { id: 'v', glyph: 'V v', shortLabel: 'V', emoji: '🎻', cue: 'V says /v/, Violin!', speakEn: 'V says vvv, Violin!', meaning: { yue: '小提琴', zh: '小提琴', en: 'Violin' } },
        { id: 'w', glyph: 'W w', shortLabel: 'W', emoji: '🐳', cue: 'W says /w/, Whale!', speakEn: 'W says wuh, Whale!', meaning: { yue: '鯨魚', zh: '鲸鱼', en: 'Whale' } },
        { id: 'x', glyph: 'X x', shortLabel: 'X', emoji: '🎵', cue: 'X says /ks/, Xylophone!', speakEn: 'X says ks, Xylophone!', meaning: { yue: '木琴', zh: '木琴', en: 'Xylophone' } },
        { id: 'y', glyph: 'Y y', shortLabel: 'Y', emoji: '🪀', cue: 'Y says /j/, Yo-yo!', speakEn: 'Y says yuh, Yo-yo!', meaning: { yue: '搖搖', zh: '悠悠球', en: 'Yo-yo' } },
        { id: 'z', glyph: 'Z z', shortLabel: 'Z', emoji: '🦓', cue: 'Z says /z/, Zebra!', speakEn: 'Z says zzz, Zebra!', meaning: { yue: '斑馬', zh: '斑马', en: 'Zebra' } }
      ]
    },
    {
      id: 'numbers',
      tabLabel: '🔢 数字 1–10',
      guide: 'lined',
      items: [
        { id: '1',  glyph: '1',  shortLabel: '1',  count: 1,  emoji: '🍎', word: { yue: '一', zh: '一', en: 'One' },   jyutping: 'jat1',  pinyin: 'yī' },
        { id: '2',  glyph: '2',  shortLabel: '2',  count: 2,  emoji: '🐥', word: { yue: '二', zh: '二', en: 'Two' },   jyutping: 'ji6',   pinyin: 'èr' },
        { id: '3',  glyph: '3',  shortLabel: '3',  count: 3,  emoji: '🌸', word: { yue: '三', zh: '三', en: 'Three' }, jyutping: 'saam1', pinyin: 'sān' },
        { id: '4',  glyph: '4',  shortLabel: '4',  count: 4,  emoji: '🦋', word: { yue: '四', zh: '四', en: 'Four' },  jyutping: 'sei3',  pinyin: 'sì' },
        { id: '5',  glyph: '5',  shortLabel: '5',  count: 5,  emoji: '⭐', word: { yue: '五', zh: '五', en: 'Five' },  jyutping: 'ng5',   pinyin: 'wǔ' },
        { id: '6',  glyph: '6',  shortLabel: '6',  count: 6,  emoji: '🍓', word: { yue: '六', zh: '六', en: 'Six' },   jyutping: 'luk6',  pinyin: 'liù' },
        { id: '7',  glyph: '7',  shortLabel: '7',  count: 7,  emoji: '🌈', word: { yue: '七', zh: '七', en: 'Seven' }, jyutping: 'cat1',  pinyin: 'qī' },
        { id: '8',  glyph: '8',  shortLabel: '8',  count: 8,  emoji: '🐙', word: { yue: '八', zh: '八', en: 'Eight' }, jyutping: 'baat3', pinyin: 'bā' },
        { id: '9',  glyph: '9',  shortLabel: '9',  count: 9,  emoji: '🎈', word: { yue: '九', zh: '九', en: 'Nine' },  jyutping: 'gau2',  pinyin: 'jiǔ' },
        { id: '10', glyph: '10', shortLabel: '10', count: 10, emoji: '🖐️', word: { yue: '十', zh: '十', en: 'Ten' },   jyutping: 'sap6',  pinyin: 'shí' }
      ]
    },
    {
      id: 'hanzi',
      tabLabel: '🀄 象形汉字',
      guide: 'grid',
      items: [
        {
          id: 'ri', glyph: '日', shortLabel: '日', emoji: '☀️',
          pinyin: 'rì', jyutping: 'jat6', en: 'Sun',
          story: {
            zh: '「日」就像圆圆的太阳，中间有一点太阳光！',
            yue: '「日」就好似圓轆轆嘅太陽，中間有一點太陽光！',
            en: '"日" (Sun) looks like a round sun with a warm glow inside!'
          }
        },
        {
          id: 'yue', glyph: '月', shortLabel: '月', emoji: '🌙',
          pinyin: 'yuè', jyutping: 'jyut6', en: 'Moon',
          story: {
            zh: '「月」就像夜空中弯弯的月牙儿！',
            yue: '「月」就好似夜空中彎彎嘅月牙仔！',
            en: '"月" (Moon) looks like a curved crescent moon in the night sky!'
          }
        },
        {
          id: 'shan', glyph: '山', shortLabel: '山', emoji: '⛰️',
          pinyin: 'shān', jyutping: 'saan1', en: 'Mountain',
          story: {
            zh: '「山」就像三座连在一起的高峰！',
            yue: '「山」就好似三座連埋一齊嘅高峰！',
            en: '"山" (Mountain) looks like three tall mountain peaks standing together!'
          }
        },
        {
          id: 'shui', glyph: '水', shortLabel: '水', emoji: '💧',
          pinyin: 'shuǐ', jyutping: 'seoi2', en: 'Water',
          story: {
            zh: '「水」就像弯弯曲曲流动的小河和溅起的水花！',
            yue: '「水」就好似彎彎曲曲流緊嘅小河同水花！',
            en: '"水" (Water) looks like a flowing stream with splashing droplets!'
          }
        },
        {
          id: 'mu', glyph: '木', shortLabel: '木', emoji: '🌳',
          pinyin: 'mù', jyutping: 'muk6', en: 'Tree',
          story: {
            zh: '「木」上面是展开的树枝，下面是扎进泥土的树根！',
            yue: '「木」上面係伸開嘅樹枝，下面係扎入泥土嘅樹根！',
            en: '"木" (Tree) shows branches reaching up and roots spreading down!'
          }
        },
        {
          id: 'huo', glyph: '火', shortLabel: '火', emoji: '🔥',
          pinyin: 'huǒ', jyutping: 'fo2', en: 'Fire',
          story: {
            zh: '「火」就像向上跳动的温暖小火苗！',
            yue: '「火」就好似向上跳動嘅暖笠笠小火苗！',
            en: '"火" (Fire) looks like warm dancing flames rising up!'
          }
        },
        {
          id: 'ren', glyph: '人', shortLabel: '人', emoji: '🚶',
          pinyin: 'rén', jyutping: 'jan4', en: 'Person',
          story: {
            zh: '「人」就像迈开双腿稳稳站立的小朋友！',
            yue: '「人」就好似企得好穩嘅小朋友！',
            en: '"人" (Person) looks like a person standing tall on two legs!'
          }
        },
        {
          id: 'kou', glyph: '口', shortLabel: '口', emoji: '👄',
          pinyin: 'kǒu', jyutping: 'hau2', en: 'Mouth',
          story: {
            zh: '「口」就像张开大嘴巴开心地唱歌！',
            yue: '「口」就好似擘大個口開開心心唱歌仔！',
            en: '"口" (Mouth) looks like an open mouth ready to sing!'
          }
        },
        {
          id: 'da', glyph: '大', shortLabel: '大', emoji: '🙆',
          pinyin: 'dà', jyutping: 'daai6', en: 'Big',
          story: {
            zh: '「大」就像伸开双手双脚的大巨人！',
            yue: '「大」就好似伸開雙手雙腳嘅大巨人！',
            en: '"大" (Big) looks like someone stretching their arms and legs wide!'
          }
        },
        {
          id: 'xiao', glyph: '小', shortLabel: '小', emoji: '🐣',
          pinyin: 'xiǎo', jyutping: 'siu2', en: 'Small',
          story: {
            zh: '「小」就像三颗小小的细沙粒！',
            yue: '「小」就好似三粒細細粒嘅沙仔！',
            en: '"小" (Small) looks like three tiny little grains of sand!'
          }
        }
      ]
    }
  ];

  function getLang(ctx) {
    if (ctx && typeof ctx.getLang === 'function') {
      return ctx.getLang() || 'yue';
    }
    return 'yue';
  }

  function getChildId(ctx) {
    if (ctx && typeof ctx.getChildId === 'function') {
      return ctx.getChildId() || 'kid-1';
    }
    return 'kid-1';
  }

  function loadDoneMap(childId) {
    try {
      var raw = localStorage.getItem(STORAGE_KEY + ':' + childId);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function saveDoneMap(childId, map) {
    try {
      localStorage.setItem(STORAGE_KEY + ':' + childId, JSON.stringify(map || {}));
    } catch (e) {}
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var css = [
      '.ls-tr-wrap { max-width: 820px; margin: 0 auto; padding: 10px 4px 36px; color: var(--ink, #2C2620); }',
      '.ls-tr-tabs { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; margin-bottom: 16px; }',
      '.ls-tr-tab { min-height: 50px; padding: 0 20px; border-radius: 999px; border: 2px solid var(--border, #EFE5D6); background: var(--surface, #FFFFFF); color: var(--ink, #2C2620); font-size: 16px; font-weight: 800; cursor: pointer; box-shadow: 0 4px 10px rgba(72,50,24,0.06); transition: transform 0.14s ease, background 0.14s ease, border-color 0.14s ease; }',
      '.ls-tr-tab:active { transform: scale(0.96); }',
      '.ls-tr-tab.active { background: linear-gradient(135deg, var(--yue, #E86A33), var(--gold, #F2B134)); color: #FFFFFF; border-color: transparent; box-shadow: 0 6px 16px rgba(232,106,51,0.28); }',

      '.ls-tr-card { background: var(--surface, #FFFFFF); border: 2px solid var(--border, #EFE5D6); border-radius: 24px; box-shadow: 0 10px 28px rgba(72,50,24,0.08); padding: 18px; display: flex; flex-direction: column; gap: 14px; position: relative; overflow: hidden; }',
      '.ls-tr-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }',
      '.ls-tr-info { display: flex; align-items: center; gap: 12px; flex: 1; min-width: 200px; }',
      '.ls-tr-emoji { width: 58px; height: 58px; border-radius: 18px; background: var(--surface-soft, #F9F2E7); border: 2px solid var(--border, #EFE5D6); display: flex; align-items: center; justify-content: center; font-size: 32px; flex-shrink: 0; }',
      '.ls-tr-titles { display: flex; flex-direction: column; gap: 3px; }',
      '.ls-tr-cue { font-size: 20px; font-weight: 900; color: var(--ink, #2C2620); line-height: 1.25; }',
      '.ls-tr-sub { font-size: 14px; font-weight: 700; color: var(--ink-soft, #6E6256); line-height: 1.4; }',
      '.ls-tr-badge-done { display: inline-flex; align-items: center; gap: 5px; padding: 6px 12px; border-radius: 999px; background: #FFF4D6; border: 2px solid var(--gold, #F2B134); color: #A66500; font-size: 14px; font-weight: 900; }',
      '.ls-tr-badge-done.hidden { display: none; }',

      '.ls-tr-story { background: var(--surface-soft, #F9F2E7); border: 2px dashed var(--border, #EFE5D6); border-radius: 16px; padding: 10px 14px; font-size: 15px; font-weight: 700; color: var(--ink, #2C2620); line-height: 1.5; }',
      '.ls-tr-story.hidden { display: none; }',

      '.ls-tr-stage { display: flex; align-items: center; justify-content: center; gap: 18px; flex-wrap: wrap; }',
      '.ls-tr-tray-shell { position: relative; width: 100%; max-width: 440px; aspect-ratio: 4 / 3; border-radius: 22px; background: #DFC7A0; padding: 10px; box-shadow: inset 0 3px 10px rgba(96,64,28,0.22), 0 8px 20px rgba(72,50,24,0.1); }',
      '.ls-tr-tray-inner { position: relative; width: 100%; height: 100%; border-radius: 14px; overflow: hidden; background: #FAF0DC; border: 2px solid rgba(170,140,105,0.45); }',
      '.ls-tr-canvas { width: 100%; height: 100%; display: block; touch-action: none; cursor: crosshair; user-select: none; -webkit-user-select: none; }',

      '.ls-tr-start-hint { position: absolute; width: 28px; height: 28px; margin-left: -14px; margin-top: -14px; border-radius: 50%; background: rgba(232,106,51,0.85); border: 3px solid #FFF9F0; box-shadow: 0 0 0 0 rgba(232,106,51,0.6); pointer-events: none; animation: ls-tr-pulse 1.6s ease-in-out infinite; z-index: 4; }',
      '.ls-tr-start-hint.hidden { display: none; }',
      '@keyframes ls-tr-pulse { 0% { transform: scale(0.88); box-shadow: 0 0 0 0 rgba(232,106,51,0.58); } 60% { transform: scale(1.12); box-shadow: 0 0 0 16px rgba(232,106,51,0); } 100% { transform: scale(0.88); box-shadow: 0 0 0 0 rgba(232,106,51,0); } }',

      '.ls-tr-confetti { position: absolute; inset: 0; pointer-events: none; overflow: hidden; z-index: 10; }',
      '.ls-tr-star { position: absolute; font-size: 26px; animation: ls-tr-burst 1.25s ease-out forwards; }',
      '@keyframes ls-tr-burst { 0% { opacity: 1; transform: translate(0, 0) scale(0.5) rotate(0deg); } 75% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--dx, 0px), var(--dy, -90px)) scale(1.3) rotate(180deg); } }',

      '.ls-tr-dots-box { background: var(--surface-soft, #F9F2E7); border: 2px solid var(--border, #EFE5D6); border-radius: 20px; padding: 14px 16px; min-width: 170px; max-width: 240px; display: flex; flex-direction: column; align-items: center; gap: 10px; }',
      '.ls-tr-dots-box.hidden { display: none; }',
      '.ls-tr-dots-title { font-size: 14px; font-weight: 800; color: var(--ink-soft, #6E6256); text-align: center; }',
      '.ls-tr-dots-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; justify-items: center; }',
      '.ls-tr-dot-btn { width: 32px; height: 32px; border-radius: 50%; border: 2px solid rgba(232,106,51,0.35); background: radial-gradient(circle at 35% 35%, #FFD68A, #E86A33); box-shadow: 0 3px 6px rgba(232,106,51,0.25); cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 900; color: #FFFFFF; transition: transform 0.14s ease; }',
      '.ls-tr-dot-btn:active, .ls-tr-dot-btn.pop { transform: scale(1.22); }',
      '.ls-tr-dots-caption { font-size: 15px; font-weight: 900; color: var(--yue, #E86A33); }',

      '.ls-tr-progress-row { display: flex; align-items: center; gap: 10px; max-width: 440px; width: 100%; margin: 0 auto; }',
      '.ls-tr-prog-track { flex: 1; height: 12px; border-radius: 999px; background: var(--surface-soft, #F9F2E7); border: 1px solid var(--border, #EFE5D6); overflow: hidden; }',
      '.ls-tr-prog-fill { height: 100%; width: 0%; border-radius: 999px; background: linear-gradient(90deg, var(--gold, #F2B134), var(--en, #2A8C7A)); transition: width 0.25s ease; }',
      '.ls-tr-prog-label { font-size: 13px; font-weight: 800; color: var(--ink-soft, #6E6256); min-width: 92px; text-align: right; }',

      '.ls-tr-controls { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }',
      '.ls-tr-colors { display: flex; align-items: center; gap: 10px; }',
      '.ls-tr-swatch { width: 46px; height: 46px; border-radius: 50%; border: 3px solid var(--border, #EFE5D6); cursor: pointer; box-shadow: 0 4px 10px rgba(72,50,24,0.12); transition: transform 0.14s ease, box-shadow 0.14s ease; }',
      '.ls-tr-swatch:active { transform: scale(0.92); }',
      '.ls-tr-swatch.active { transform: scale(1.12); border-color: var(--ink, #2C2620); box-shadow: 0 0 0 4px #FFF2CC; }',

      '.ls-tr-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }',
      '.ls-tr-btn { min-height: 48px; padding: 0 16px; border-radius: 16px; border: 2px solid var(--border, #EFE5D6); background: var(--surface-soft, #F9F2E7); color: var(--ink, #2C2620); font-size: 15px; font-weight: 800; cursor: pointer; transition: transform 0.14s ease, background 0.14s ease; }',
      '.ls-tr-btn:active { transform: scale(0.95); }',
      '.ls-tr-btn.speak { background: #E6F6F2; border-color: rgba(42,140,122,0.35); color: var(--en, #2A8C7A); }',
      '.ls-tr-btn.primary { background: linear-gradient(135deg, var(--yue, #E86A33), var(--gold, #F2B134)); color: #FFFFFF; border-color: transparent; }',

      '.ls-tr-cheer { text-align: center; min-height: 28px; font-size: 17px; font-weight: 900; color: var(--en, #2A8C7A); }',

      '.ls-tr-strip-wrap { background: var(--surface, #FFFFFF); border: 2px solid var(--border, #EFE5D6); border-radius: 20px; padding: 12px; margin-top: 14px; }',
      '.ls-tr-strip-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; font-size: 14px; font-weight: 800; color: var(--ink-soft, #6E6256); }',
      '.ls-tr-strip { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 4px; -webkit-overflow-scrolling: touch; }',
      '.ls-tr-pill { position: relative; min-width: 48px; height: 48px; padding: 0 10px; border-radius: 14px; border: 2px solid var(--border, #EFE5D6); background: var(--surface-soft, #F9F2E7); color: var(--ink, #2C2620); font-size: 18px; font-weight: 900; cursor: pointer; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; transition: transform 0.14s ease, border-color 0.14s ease; }',
      '.ls-tr-pill:active { transform: scale(0.93); }',
      '.ls-tr-pill.active { background: #FFF2CC; border-color: var(--yue, #E86A33); color: var(--yue, #E86A33); }',
      '.ls-tr-pill.done { background: #EDF8F4; border-color: rgba(42,140,122,0.45); }',
      '.ls-tr-pill-star { position: absolute; top: -5px; right: -4px; font-size: 13px; color: var(--gold, #F2B134); text-shadow: 0 1px 2px rgba(0,0,0,0.2); }'
    ].join('\n');

    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }

  function getDeckById(id) {
    for (var i = 0; i < DECKS.length; i++) {
      if (DECKS[i].id === id) return DECKS[i];
    }
    return DECKS[0];
  }

  function getGlyphFont(deckId, glyph, width, height) {
    var fontSize;
    if (deckId === 'letters') {
      fontSize = Math.round(Math.min(width * 0.42, height * 0.54));
      return '800 ' + fontSize + 'px "Nunito", "Quicksand", "PingFang SC", "Helvetica Neue", Arial, sans-serif';
    }
    if (deckId === 'numbers') {
      fontSize = Math.round(glyph.length > 1 ? Math.min(width * 0.48, height * 0.68) : Math.min(width * 0.56, height * 0.72));
      return '900 ' + fontSize + 'px "Nunito", "PingFang SC", "Helvetica Neue", Arial, sans-serif';
    }
    fontSize = Math.round(Math.min(width * 0.58, height * 0.72));
    return '700 ' + fontSize + 'px "Kaiti SC", "STKaiti", "KaiTi", "BiauKai", "PingFang SC", "Hiragino Sans GB", serif';
  }

  function drawSandBackground(g, w, h, guideType) {
    g.save();
    g.fillStyle = '#FAF0DC';
    g.fillRect(0, 0, w, h);

    // Subtle deterministic warm sand speckles
    g.fillStyle = 'rgba(184, 150, 102, 0.14)';
    var seed = 137;
    for (var i = 0; i < 110; i++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      var sx = (seed % 1000) / 1000 * w;
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      var sy = (seed % 1000) / 1000 * h;
      var r = (i % 3 === 0) ? 1.8 : 1.1;
      g.beginPath();
      g.arc(sx, sy, r, 0, Math.PI * 2);
      g.fill();
    }

    // Soft dotted guides
    g.strokeStyle = 'rgba(170, 140, 105, 0.38)';
    g.lineWidth = 1.6;
    g.setLineDash([6, 6]);

    if (guideType === 'grid') {
      var pad = Math.round(Math.min(w, h) * 0.1);
      var boxSize = Math.min(w - pad * 2, h - pad * 2);
      var bx = Math.round((w - boxSize) / 2);
      var by = Math.round((h - boxSize) / 2);
      g.strokeRect(bx, by, boxSize, boxSize);
      g.beginPath();
      g.moveTo(w / 2, by);
      g.lineTo(w / 2, by + boxSize);
      g.moveTo(bx, h / 2);
      g.lineTo(bx + boxSize, h / 2);
      g.stroke();
    } else {
      var topY = Math.round(h * 0.2);
      var midY = Math.round(h * 0.5);
      var baseY = Math.round(h * 0.8);
      g.beginPath();
      g.moveTo(16, topY);
      g.lineTo(w - 16, topY);
      g.moveTo(16, midY);
      g.lineTo(w - 16, midY);
      g.moveTo(16, baseY);
      g.lineTo(w - 16, baseY);
      g.stroke();
    }
    g.restore();
  }

  function drawGhostGlyph(g, deckId, glyph, w, h) {
    g.save();
    g.font = getGlyphFont(deckId, glyph, w, h);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    var cy = deckId === 'hanzi' ? h * 0.52 : h * 0.53;

    g.fillStyle = 'rgba(170, 140, 105, 0.22)';
    g.fillText(glyph, w / 2, cy);

    g.strokeStyle = 'rgba(170, 140, 105, 0.48)';
    g.lineWidth = 2.5;
    g.setLineDash([7, 5]);
    g.strokeText(glyph, w / 2, cy);
    g.restore();
  }

  window.LSModules.renderTracing = function (containerEl, ctx) {
    if (!containerEl) return;
    injectStyles();

    var lang = getLang(ctx);
    var childId = getChildId(ctx);
    var doneMap = loadDoneMap(childId);

    containerEl.innerHTML = '';

    var wrap = document.createElement('div');
    wrap.className = 'ls-tr-wrap';
    containerEl.appendChild(wrap);

    var state = {
      deckId: 'letters',
      index: 0,
      colorObj: BRUSH_COLORS[0],
      isDrawing: false,
      lastX: 0,
      lastY: 0,
      hasDrawn: false,
      celebratedThisAttempt: false,
      strokePointsOnGlyph: 0,
      maskTotal: 1,
      maskData: null,
      startNormX: 0.38,
      startNormY: 0.34,
      countTapped: 0
    };

    // Offscreen canvases for lightweight coverage check
    var MASK_W = 220;
    var MASK_H = 165;
    var glyphMaskCanvas = document.createElement('canvas');
    glyphMaskCanvas.width = MASK_W;
    glyphMaskCanvas.height = MASK_H;
    var glyphMaskCtx = glyphMaskCanvas.getContext('2d');

    var paintMaskCanvas = document.createElement('canvas');
    paintMaskCanvas.width = MASK_W;
    paintMaskCanvas.height = MASK_H;
    var paintMaskCtx = paintMaskCanvas.getContext('2d');

    // ==================== Deck Tabs ====================
    var tabsRow = document.createElement('div');
    tabsRow.className = 'ls-tr-tabs';
    wrap.appendChild(tabsRow);

    var tabEls = {};
    for (var d = 0; d < DECKS.length; d++) {
      (function (deck) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ls-tr-tab' + (deck.id === state.deckId ? ' active' : '');
        btn.textContent = deck.tabLabel;
        btn.addEventListener('click', function () {
          if (state.deckId === deck.id) return;
          state.deckId = deck.id;
          state.index = 0;
          syncTabs();
          loadCurrentItem();
        });
        tabEls[deck.id] = btn;
        tabsRow.appendChild(btn);
      })(DECKS[d]);
    }

    function syncTabs() {
      for (var i = 0; i < DECKS.length; i++) {
        var id = DECKS[i].id;
        if (tabEls[id]) {
          tabEls[id].classList.toggle('active', id === state.deckId);
        }
      }
    }

    // ==================== Main Studio Card ====================
    var card = document.createElement('div');
    card.className = 'ls-tr-card';
    wrap.appendChild(card);

    var confettiLayer = document.createElement('div');
    confettiLayer.className = 'ls-tr-confetti';
    card.appendChild(confettiLayer);

    // Header
    var head = document.createElement('div');
    head.className = 'ls-tr-head';
    card.appendChild(head);

    var infoBox = document.createElement('div');
    infoBox.className = 'ls-tr-info';
    head.appendChild(infoBox);

    var emojiBox = document.createElement('div');
    emojiBox.className = 'ls-tr-emoji';
    infoBox.appendChild(emojiBox);

    var titlesBox = document.createElement('div');
    titlesBox.className = 'ls-tr-titles';
    infoBox.appendChild(titlesBox);

    var cueEl = document.createElement('div');
    cueEl.className = 'ls-tr-cue';
    titlesBox.appendChild(cueEl);

    var subEl = document.createElement('div');
    subEl.className = 'ls-tr-sub';
    titlesBox.appendChild(subEl);

    var doneBadge = document.createElement('div');
    doneBadge.className = 'ls-tr-badge-done hidden';
    doneBadge.textContent = '★ 已完成';
    head.appendChild(doneBadge);

    var storyBox = document.createElement('div');
    storyBox.className = 'ls-tr-story hidden';
    card.appendChild(storyBox);

    // Stage: Sand Tray + Optional Counting Dots
    var stage = document.createElement('div');
    stage.className = 'ls-tr-stage';
    card.appendChild(stage);

    var trayShell = document.createElement('div');
    trayShell.className = 'ls-tr-tray-shell';
    stage.appendChild(trayShell);

    var trayInner = document.createElement('div');
    trayInner.className = 'ls-tr-tray-inner';
    trayShell.appendChild(trayInner);

    var LOGICAL_W = 440;
    var LOGICAL_H = 330;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var canvas = document.createElement('canvas');
    canvas.className = 'ls-tr-canvas';
    canvas.width = Math.round(LOGICAL_W * dpr);
    canvas.height = Math.round(LOGICAL_H * dpr);
    trayInner.appendChild(canvas);

    var g = canvas.getContext('2d');
    g.scale(dpr, dpr);

    var startHint = document.createElement('div');
    startHint.className = 'ls-tr-start-hint';
    trayInner.appendChild(startHint);

    // Counting Dots Box (shown for numbers 1-10)
    var dotsBox = document.createElement('div');
    dotsBox.className = 'ls-tr-dots-box hidden';
    stage.appendChild(dotsBox);

    var dotsTitle = document.createElement('div');
    dotsTitle.className = 'ls-tr-dots-title';
    dotsTitle.textContent = '点一点，数一数数量';
    dotsBox.appendChild(dotsTitle);

    var dotsGrid = document.createElement('div');
    dotsGrid.className = 'ls-tr-dots-grid';
    dotsBox.appendChild(dotsGrid);

    var dotsCaption = document.createElement('div');
    dotsCaption.className = 'ls-tr-dots-caption';
    dotsBox.appendChild(dotsCaption);

    // Gentle Progress Bar
    var progRow = document.createElement('div');
    progRow.className = 'ls-tr-progress-row';
    card.appendChild(progRow);

    var progTrack = document.createElement('div');
    progTrack.className = 'ls-tr-prog-track';
    progRow.appendChild(progTrack);

    var progFill = document.createElement('div');
    progFill.className = 'ls-tr-prog-fill';
    progTrack.appendChild(progFill);

    var progLabel = document.createElement('div');
    progLabel.className = 'ls-tr-prog-label';
    progLabel.textContent = '沿着描一描';
    progRow.appendChild(progLabel);

    var cheerEl = document.createElement('div');
    cheerEl.className = 'ls-tr-cheer';
    card.appendChild(cheerEl);

    // Controls: Colors + Actions
    var controls = document.createElement('div');
    controls.className = 'ls-tr-controls';
    card.appendChild(controls);

    var colorsRow = document.createElement('div');
    colorsRow.className = 'ls-tr-colors';
    controls.appendChild(colorsRow);

    var swatchEls = [];
    for (var c = 0; c < BRUSH_COLORS.length; c++) {
      (function (col) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ls-tr-swatch' + (col.id === state.colorObj.id ? ' active' : '');
        btn.style.background = col.hex;
        btn.setAttribute('aria-label', col.name[lang] || col.name.zh);
        btn.title = col.name[lang] || col.name.zh;
        btn.addEventListener('click', function () {
          state.colorObj = col;
          for (var k = 0; k < swatchEls.length; k++) {
            swatchEls[k].classList.remove('active');
          }
          btn.classList.add('active');
        });
        swatchEls.push(btn);
        colorsRow.appendChild(btn);
      })(BRUSH_COLORS[c]);
    }

    var actionsRow = document.createElement('div');
    actionsRow.className = 'ls-tr-actions';
    controls.appendChild(actionsRow);

    var clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'ls-tr-btn';
    clearBtn.textContent = '🧹 擦掉重写';
    actionsRow.appendChild(clearBtn);

    var speakBtn = document.createElement('button');
    speakBtn.type = 'button';
    speakBtn.className = 'ls-tr-btn speak';
    speakBtn.textContent = '🔊 听发音';
    actionsRow.appendChild(speakBtn);

    var prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'ls-tr-btn';
    prevBtn.textContent = '◀ 上一个';
    actionsRow.appendChild(prevBtn);

    var nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'ls-tr-btn primary';
    nextBtn.textContent = '▶ 下一个';
    actionsRow.appendChild(nextBtn);

    // ==================== Quick Item Picker Strip ====================
    var stripWrap = document.createElement('div');
    stripWrap.className = 'ls-tr-strip-wrap';
    wrap.appendChild(stripWrap);

    var stripHead = document.createElement('div');
    stripHead.className = 'ls-tr-strip-head';
    stripWrap.appendChild(stripHead);

    var stripTitle = document.createElement('span');
    stripHead.appendChild(stripTitle);

    var stripCount = document.createElement('span');
    stripHead.appendChild(stripCount);

    var stripRow = document.createElement('div');
    stripRow.className = 'ls-tr-strip';
    stripWrap.appendChild(stripRow);

    // ==================== Helpers ====================
    function currentDeck() {
      return getDeckById(state.deckId);
    }

    function currentItem() {
      var deck = currentDeck();
      if (state.index < 0) state.index = 0;
      if (state.index >= deck.items.length) state.index = deck.items.length - 1;
      return deck.items[state.index];
    }

    function doneKey(deckId, itemId) {
      return deckId + ':' + itemId;
    }

    function speakCurrentItem() {
      if (!ctx || typeof ctx.speak !== 'function') return;
      var deck = currentDeck();
      var item = currentItem();
      if (deck.id === 'letters') {
        ctx.speak(item.speakEn || item.cue, 'en');
      } else if (deck.id === 'numbers') {
        if (lang === 'en') {
          ctx.speak(item.glyph + ', ' + item.word.en, 'en');
        } else if (lang === 'yue') {
          ctx.speak(item.word.yue + '，' + item.count + '粒', 'yue');
        } else {
          ctx.speak(item.word.zh + '，' + item.count + '个', 'zh');
        }
      } else {
        var storyText = item.story[lang] || item.story.zh;
        if (lang === 'en') {
          ctx.speak(item.en + '. ' + storyText, 'en');
        } else {
          ctx.speak(item.glyph + '。' + storyText, lang);
        }
      }
    }

    function buildGlyphMask(deck, item) {
      glyphMaskCtx.clearRect(0, 0, MASK_W, MASK_H);
      glyphMaskCtx.save();
      glyphMaskCtx.fillStyle = '#000000';
      glyphMaskCtx.strokeStyle = '#000000';
      glyphMaskCtx.lineWidth = 5;
      glyphMaskCtx.font = getGlyphFont(deck.id, item.glyph, MASK_W, MASK_H);
      glyphMaskCtx.textAlign = 'center';
      glyphMaskCtx.textBaseline = 'middle';
      var cy = deck.id === 'hanzi' ? MASK_H * 0.52 : MASK_H * 0.53;
      glyphMaskCtx.fillText(item.glyph, MASK_W / 2, cy);
      glyphMaskCtx.strokeText(item.glyph, MASK_W / 2, cy);
      glyphMaskCtx.restore();

      var imgData = glyphMaskCtx.getImageData(0, 0, MASK_W, MASK_H).data;
      state.maskData = imgData;

      var total = 0;
      var firstX = -1;
      var firstY = -1;
      // Find a natural top-left start point on the glyph
      for (var y = 0; y < MASK_H; y++) {
        for (var x = 0; x < MASK_W; x++) {
          var alpha = imgData[(y * MASK_W + x) * 4 + 3];
          if (alpha > 80) {
            total++;
            if (firstY === -1 && y > 6) {
              firstX = x;
              firstY = y;
            }
          }
        }
      }
      state.maskTotal = total > 0 ? total : 1;
      if (firstX >= 0 && firstY >= 0) {
        state.startNormX = firstX / MASK_W;
        state.startNormY = firstY / MASK_H;
      } else {
        state.startNormX = 0.4;
        state.startNormY = 0.32;
      }
    }

    function resetTray() {
      var deck = currentDeck();
      var item = currentItem();

      state.hasDrawn = false;
      state.celebratedThisAttempt = false;
      state.strokePointsOnGlyph = 0;

      g.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
      drawSandBackground(g, LOGICAL_W, LOGICAL_H, deck.guide);
      drawGhostGlyph(g, deck.id, item.glyph, LOGICAL_W, LOGICAL_H);

      paintMaskCtx.clearRect(0, 0, MASK_W, MASK_H);
      buildGlyphMask(deck, item);

      startHint.style.left = Math.round(state.startNormX * 100) + '%';
      startHint.style.top = Math.round(state.startNormY * 100) + '%';
      startHint.classList.remove('hidden');

      progFill.style.width = '0%';
      progLabel.textContent = '沿着描一描';
      cheerEl.textContent = '';
    }

    function renderCountingDots(item) {
      if (state.deckId !== 'numbers') {
        dotsBox.classList.add('hidden');
        return;
      }
      dotsBox.classList.remove('hidden');
      dotsGrid.innerHTML = '';
      state.countTapped = 0;
      dotsCaption.textContent = item.emoji + ' ' + item.count + ' 个 · ' + item.word.en;

      for (var i = 1; i <= item.count; i++) {
        (function (num) {
          var dot = document.createElement('button');
          dot.type = 'button';
          dot.className = 'ls-tr-dot-btn';
          dot.textContent = String(num);
          dot.setAttribute('aria-label', String(num));
          dot.addEventListener('click', function () {
            dot.classList.add('pop');
            window.setTimeout(function () {
              dot.classList.remove('pop');
            }, 220);
            if (ctx && typeof ctx.speak === 'function') {
              ctx.speak(String(num), lang);
            }
          });
          dotsGrid.appendChild(dot);
        })(i);
      }
    }

    function renderPickerStrip() {
      var deck = currentDeck();
      var doneCount = 0;
      stripRow.innerHTML = '';

      for (var i = 0; i < deck.items.length; i++) {
        var it = deck.items[i];
        var isDone = !!doneMap[doneKey(deck.id, it.id)];
        if (isDone) doneCount++;

        (function (idx, itemObj, doneFlag) {
          var pill = document.createElement('button');
          pill.type = 'button';
          pill.className = 'ls-tr-pill' + (idx === state.index ? ' active' : '') + (doneFlag ? ' done' : '');
          pill.textContent = itemObj.shortLabel;
          if (doneFlag) {
            var star = document.createElement('span');
            star.className = 'ls-tr-pill-star';
            star.textContent = '★';
            pill.appendChild(star);
          }
          pill.addEventListener('click', function () {
            state.index = idx;
            loadCurrentItem();
          });
          stripRow.appendChild(pill);
          if (idx === state.index && pill.scrollIntoView) {
            try {
              pill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
            } catch (e) {}
          }
        })(i, it, isDone);
      }

      stripTitle.textContent = deck.tabLabel;
      stripCount.textContent = '★ ' + doneCount + ' / ' + deck.items.length;
    }

    function spawnConfetti() {
      confettiLayer.innerHTML = '';
      var icons = ['⭐', '✨', '🌟', '💛', '🎉'];
      for (var i = 0; i < 16; i++) {
        var el = document.createElement('span');
        el.className = 'ls-tr-star';
        el.textContent = icons[i % icons.length];
        var leftPct = 15 + Math.random() * 70;
        var topPct = 35 + Math.random() * 30;
        var dx = Math.round((Math.random() - 0.5) * 180) + 'px';
        var dy = Math.round(-60 - Math.random() * 120) + 'px';
        el.style.left = leftPct + '%';
        el.style.top = topPct + '%';
        el.style.setProperty('--dx', dx);
        el.style.setProperty('--dy', dy);
        el.style.animationDelay = (i * 0.04) + 's';
        confettiLayer.appendChild(el);
      }
      window.setTimeout(function () {
        confettiLayer.innerHTML = '';
      }, 1700);
    }

    function celebrateSuccess() {
      if (state.celebratedThisAttempt) return;
      state.celebratedThisAttempt = true;

      var deck = currentDeck();
      var item = currentItem();
      var key = doneKey(deck.id, item.id);
      doneMap[key] = true;
      saveDoneMap(childId, doneMap);

      doneBadge.classList.remove('hidden');
      progFill.style.width = '100%';
      progLabel.textContent = '★ 描得真棒！';
      cheerEl.textContent = '🌟 太棒啦！「' + item.glyph + '」描红完成！';

      spawnConfetti();
      speakCurrentItem();
      renderPickerStrip();

      if (ctx && typeof ctx.track === 'function') {
        ctx.track(
          'tracing-' + deck.id + '-' + item.id,
          'activity_complete',
          25,
          deck.id === 'numbers' ? 'math' : 'phonics'
        );
      }
      if (ctx && typeof ctx.onNaturalStopPoint === 'function') {
        ctx.onNaturalStopPoint();
      }
    }

    function evaluateCoverage() {
      if (!state.maskData || state.celebratedThisAttempt) return;
      var paintData = paintMaskCtx.getImageData(0, 0, MASK_W, MASK_H).data;
      var maskData = state.maskData;
      var hit = 0;
      var len = MASK_W * MASK_H;
      for (var i = 0; i < len; i++) {
        var idx = i * 4 + 3;
        if (maskData[idx] > 80 && paintData[idx] > 40) {
          hit++;
        }
      }
      var ratio = hit / state.maskTotal;
      var pointRatio = state.strokePointsOnGlyph / 18;
      var displayPct = Math.min(100, Math.round(Math.max(ratio / 0.38, pointRatio) * 100));

      progFill.style.width = displayPct + '%';
      if (ratio >= 0.38 || state.strokePointsOnGlyph >= 18) {
        celebrateSuccess();
      } else if (displayPct >= 50) {
        progLabel.textContent = '就快完成啦！';
      } else if (displayPct > 0) {
        progLabel.textContent = '继续描下去～';
      }
    }

    function loadCurrentItem() {
      var deck = currentDeck();
      var item = currentItem();
      var isDone = !!doneMap[doneKey(deck.id, item.id)];

      emojiBox.textContent = item.emoji || '✍️';
      doneBadge.classList.toggle('hidden', !isDone);

      if (deck.id === 'letters') {
        cueEl.textContent = item.cue;
        subEl.textContent = '粵 ' + item.meaning.yue + ' · 普 ' + item.meaning.zh + ' · EN ' + item.meaning.en;
        storyBox.classList.add('hidden');
      } else if (deck.id === 'numbers') {
        cueEl.textContent = item.glyph + ' — ' + item.word.zh + ' / ' + item.word.en;
        subEl.textContent = '拼音 ' + item.pinyin + ' · 粵拼 ' + item.jyutping + ' · 数量 ' + item.count;
        storyBox.classList.add('hidden');
      } else {
        cueEl.textContent = item.glyph + '  (' + item.en + ')';
        subEl.textContent = '拼音 ' + item.pinyin + ' · 粵拼 ' + item.jyutping + ' · English: ' + item.en;
        storyBox.textContent = '📜 ' + (item.story[lang] || item.story.zh);
        storyBox.classList.remove('hidden');
      }

      renderCountingDots(item);
      resetTray();
      renderPickerStrip();
    }

    // ==================== Drawing Pointer Engine ====================
    function getLogicalPos(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      var sx = LOGICAL_W / (rect.width || 1);
      var sy = LOGICAL_H / (rect.height || 1);
      return {
        x: (clientX - rect.left) * sx,
        y: (clientY - rect.top) * sy
      };
    }

    function recordMaskPoint(lx, ly) {
      var mx = Math.round((lx / LOGICAL_W) * MASK_W);
      var my = Math.round((ly / LOGICAL_H) * MASK_H);
      if (mx < 0 || mx >= MASK_W || my < 0 || my >= MASK_H || !state.maskData) return;
      var alpha = state.maskData[(my * MASK_W + mx) * 4 + 3];
      if (alpha > 80) {
        state.strokePointsOnGlyph++;
      }
    }

    function paintSegment(x0, y0, x1, y1, isDot) {
      var brushW = state.deckId === 'letters' ? 24 : 28;
      var col = state.colorObj;

      // Visible glowing chalk/paint stroke
      g.save();
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.shadowColor = col.glow;
      g.shadowBlur = 10;
      if (isDot) {
        g.fillStyle = col.hex;
        g.beginPath();
        g.arc(x0, y0, brushW / 2, 0, Math.PI * 2);
        g.fill();
      } else {
        g.strokeStyle = col.hex;
        g.lineWidth = brushW;
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y1);
        g.stroke();
      }
      g.restore();

      // Mirror into coverage mask (slightly generous radius for preschool hands)
      var scaleX = MASK_W / LOGICAL_W;
      var scaleY = MASK_H / LOGICAL_H;
      var maskW = Math.round(brushW * scaleX * 1.18);
      paintMaskCtx.save();
      paintMaskCtx.lineCap = 'round';
      paintMaskCtx.lineJoin = 'round';
      if (isDot) {
        paintMaskCtx.fillStyle = '#000000';
        paintMaskCtx.beginPath();
        paintMaskCtx.arc(x0 * scaleX, y0 * scaleY, maskW / 2, 0, Math.PI * 2);
        paintMaskCtx.fill();
      } else {
        paintMaskCtx.strokeStyle = '#000000';
        paintMaskCtx.lineWidth = maskW;
        paintMaskCtx.beginPath();
        paintMaskCtx.moveTo(x0 * scaleX, y0 * scaleY);
        paintMaskCtx.lineTo(x1 * scaleX, y1 * scaleY);
        paintMaskCtx.stroke();
      }
      paintMaskCtx.restore();
    }

    function beginStroke(clientX, clientY) {
      var pos = getLogicalPos(clientX, clientY);
      state.isDrawing = true;
      state.lastX = pos.x;
      state.lastY = pos.y;
      if (!state.hasDrawn) {
        state.hasDrawn = true;
        startHint.classList.add('hidden');
      }
      paintSegment(pos.x, pos.y, pos.x, pos.y, true);
      recordMaskPoint(pos.x, pos.y);
    }

    function moveStroke(clientX, clientY) {
      if (!state.isDrawing) return;
      var pos = getLogicalPos(clientX, clientY);
      var dx = pos.x - state.lastX;
      var dy = pos.y - state.lastY;
      if (dx * dx + dy * dy < 4) return;
      paintSegment(state.lastX, state.lastY, pos.x, pos.y, false);
      recordMaskPoint(pos.x, pos.y);
      state.lastX = pos.x;
      state.lastY = pos.y;
    }

    function endStroke() {
      if (!state.isDrawing) return;
      state.isDrawing = false;
      evaluateCoverage();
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

    // ==================== Button Events ====================
    clearBtn.addEventListener('click', function () {
      resetTray();
    });

    speakBtn.addEventListener('click', function () {
      speakCurrentItem();
    });

    prevBtn.addEventListener('click', function () {
      var deck = currentDeck();
      state.index = (state.index - 1 + deck.items.length) % deck.items.length;
      loadCurrentItem();
    });

    nextBtn.addEventListener('click', function () {
      var deck = currentDeck();
      state.index = (state.index + 1) % deck.items.length;
      loadCurrentItem();
    });

    // Initial render
    loadCurrentItem();
  };
})();
