(function (global) {
  'use strict';

  /* IMPORTANT: Never rename STORAGE_KEY across updates so kids' stars & beans persist! */
  var STORAGE_KEY = 'shiny_apple_kindle_v1';
  var BEAN_COST = 100;

  function getTodayStr() {
    var d = new Date();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
  }

  function readCookie(name) {
    try {
      var pairs = document.cookie ? document.cookie.split('; ') : [];
      for (var i = 0; i < pairs.length; i++) {
        var idx = pairs[i].indexOf('=');
        if (idx > -1 && pairs[i].slice(0, idx) === name) {
          return decodeURIComponent(pairs[i].slice(idx + 1));
        }
      }
    } catch (e) {}
    return null;
  }

  function writeCookie(name, val) {
    try {
      document.cookie = name + '=' + encodeURIComponent(val) + '; max-age=31536000; path=/; SameSite=Lax';
    } catch (e) {}
  }

  var Storage = {
    load: function () {
      var defaults = {
        mode: 'math',
        maxNum: 5,
        showHint: true,
        penOnly: false,
        lang: 'bi',
        stars: 0,
        beans: 0,
        lastBeanDate: '',
        bestScore: 0,
        testMode: false
      };
      var raw = null;
      try {
        raw = window.localStorage.getItem(STORAGE_KEY);
      } catch (e) {}
      if (!raw) {
        raw = readCookie(STORAGE_KEY);
      }
      if (!raw) return defaults;
      try {
        var parsed = JSON.parse(raw);
        return {
          mode: (parsed.mode === 'tracing' || parsed.mode === 'game') ? parsed.mode : 'math',
          maxNum: (parsed.maxNum === 20 || parsed.maxNum === 10) ? parsed.maxNum : 5,
          showHint: typeof parsed.showHint === 'boolean' ? parsed.showHint : true,
          penOnly: typeof parsed.penOnly === 'boolean' ? parsed.penOnly : false,
          lang: (parsed.lang === 'en' || parsed.lang === 'zh' || parsed.lang === 'bi') ? parsed.lang : 'en',
          stars: typeof parsed.stars === 'number' && parsed.stars >= 0 ? Math.floor(parsed.stars) : 0,
          beans: typeof parsed.beans === 'number' && parsed.beans >= 0 ? Math.floor(parsed.beans) : 0,
          lastBeanDate: typeof parsed.lastBeanDate === 'string' ? parsed.lastBeanDate : '',
          bestScore: typeof parsed.bestScore === 'number' && parsed.bestScore >= 0 ? Math.floor(parsed.bestScore) : 0,
          testMode: typeof parsed.testMode === 'boolean' ? parsed.testMode : false
        };
      } catch (e) {
        return defaults;
      }
    },
    save: function (state) {
      var payload = JSON.stringify({
        mode: state.mode,
        maxNum: state.maxNum,
        showHint: state.showHint,
        penOnly: state.penOnly,
        lang: state.lang,
        stars: state.stars,
        beans: state.beans,
        lastBeanDate: state.lastBeanDate,
        bestScore: state.bestScore,
        testMode: !!state.testMode
      });
      try {
        window.localStorage.setItem(STORAGE_KEY, payload);
      } catch (e) {}
      writeCookie(STORAGE_KEY, payload);
    }
  };

  var I18N = {
    tabMath: { en: 'Math', zh: 'Math', bi: 'Math' },
    tabTracing: { en: 'Writing', zh: 'Writing', bi: 'Writing' },
    tabGame: { en: 'Game', zh: 'Game', bi: 'Game' },
    refresh: { en: 'Refresh', zh: '清屏', bi: 'Refresh' },
    addPrompt: {
      en: 'Tap apples to shine them!',
      zh: '点一点苹果，把它们擦亮吧！',
      bi: 'Tap apples to shine · 点一点擦亮苹果'
    },
    subPrompt: {
      en: 'Tap apples to eat them, see what is left!',
      zh: '点一点吃掉苹果，看看还剩几颗！',
      bi: 'Tap apples to eat · 点一点拿走苹果'
    },
    pickAnswer: {
      en: 'Pick the right number!',
      zh: '选出正确的数字吧！',
      bi: 'Pick the answer · 选出答案'
    },
    tryAgain: {
      en: 'Almost! Count the apples again.',
      zh: '差一点点！再数一数苹果哦。',
      bi: 'Almost! Count again · 再数一数哦'
    },
    correctNoStars: {
      en: 'Correct! No stars left for this question.',
      zh: '答对啦！不过这题的星星已经扣完了。',
      bi: 'Correct! 本题星星已经扣完了。'
    },
    wrongStarCount: {
      en: 'Wrong: -1 ★. {n} ★ left for this question.',
      zh: '答错扣 1 颗星，本题还剩 {n} 颗。',
      bi: 'Wrong: -1 ★ · 本题剩 {n} ★'
    },
    correctMsgs: [
      { en: 'Shiny! Awesome job!', zh: '闪亮亮！太棒啦！', bi: 'Shiny! 太棒啦！' },
      { en: 'You got it! Super!', zh: '答对啦！真聪明！', bi: 'You got it! 真聪明！' },
      { en: 'Yay! Happy apples!', zh: '耶！苹果笑哈哈！', bi: 'Yay! 苹果笑哈哈！' }
    ],
    beanUnlocked: {
      en: '100 ★! +1 Chocolate Bean!',
      zh: '100 ★ 达成！自动兑换 1 颗巧克力豆！',
      bi: '100 ★! +1 巧克力豆 Chocolate Bean!'
    },
    beanDailyCap: {
      en: 'Today bean earned! Extra ★ saved for tomorrow.',
      zh: '今日已换 1 颗豆啦！星星继续攒着明天换！',
      bi: 'Today 1/1 bean! 星星继续攒着明天换！'
    },
    giveBeanBtn: {
      en: 'Give 1 Bean (-1)',
      zh: '已发 1 颗 (-1)',
      bi: '已发 1 颗 (-1) · Give 1'
    },
    nextBtn: { en: 'Next Question →', zh: '下一题 →', bi: 'Next · 下一题 →' },
    hintAdd: {
      en: 'Look at the apples and count them yourself.',
      zh: '自己看一看、数一数苹果。',
      bi: 'Look and count · 自己数一数苹果。'
    },
    hintSub: {
      en: function (left, eaten) { return 'Left: ' + left + ' (Ate ' + eaten + ')'; },
      zh: function (left, eaten) { return '还剩: ' + left + ' 颗 (拿走 ' + eaten + ' 颗)'; },
      bi: function (left, eaten) { return 'Left 还剩: ' + left + ' (Ate ' + eaten + ')'; }
    },
    parentBtn: { en: '⚙ Parents', zh: '⚙ 家长设置', bi: '⚙ Parents · 家长' },
    parentHoldHint: {
      en: 'Tap again or hold to open',
      zh: '再点一次或长按打开',
      bi: 'Tap again or hold · 再点一次或长按'
    },
    tracingBadge: {
      en: 'Tracing · 1–10, A–Z, Words',
      zh: '写字练习 · 数字、字母与简单单词',
      bi: 'Tracing 写字 · 1–10 / A–Z / Words'
    },
    tracePick: { en: 'All', zh: '选字', bi: '选字 All' },
    traceClear: { en: 'Clear', zh: '清屏重写', bi: '清屏重写 · Clear' },
    penOnlyWarn: {
      en: 'Please use your pen!',
      zh: '请用笔写哦，不要用手指~',
      bi: 'Use your pen · 请用笔写哦！'
    },
    tracePrompt: {
      en: 'Trace along the gray lines! Auto-scores when you finish.',
      zh: '顺着灰线描红，写完停顿 1 秒自动打分哦！',
      bi: 'Trace along the lines · 写完自动打分！'
    },
    traceGreat: [
      { en: '★★★ Super neat! Writing star!', zh: '★★★ 写得太工整啦！小小书法家！', bi: '★★★ Super neat! 小小书法家！' },
      { en: '★★★ Shiny handwriting! Awesome!', zh: '★★★ 闪亮亮的好字！太棒了！', bi: '★★★ Shiny! 写得太棒啦！' }
    ],
    traceGood: [
      { en: '★★ Great job! Keep it up!', zh: '★★ 写得不错哦！继续加油！', bi: '★★ Great job! 写得不错哦！' },
      { en: '★★ Nice tracing! Getting better!', zh: '★★ 描得真棒！越来越厉害啦！', bi: '★★ Nice tracing! 越来越棒啦！' }
    ],
    traceKeepGoing: {
      en: '★ Keep going! Cover a bit more of the gray lines.',
      zh: '★ 加油！再顺着灰线多描一点点哦～',
      bi: '★ Keep going! 再顺着灰线多描一点哦～'
    },
    traceTooMessy: {
      en: '★ Too much outside! Clear and trace neatly.',
      zh: '★ 涂到外面太多啦！清屏再工整描一次哦～',
      bi: '★ Stay on lines! 涂到外面太多啦，清屏重写吧～'
    },
    resetBtn: { en: 'Reset Stars ★', zh: '重置星星 ★', bi: 'Reset ★ · 重置星星' },
    resetConfirm: { en: 'Tap again to confirm!', zh: '再点一次确认清零！', bi: 'Confirm? · 再点确认！' },
    doneBtn: { en: 'Done', zh: '完成', bi: 'Done 完成' }
  };

  var app = Storage.load();
  var el = {
    flash: document.getElementById('eink-flash'),
    tabMath: document.getElementById('tab-math'),
    tabTracing: document.getElementById('tab-tracing'),
    tabGame: document.getElementById('tab-game'),
    starCounter: document.getElementById('star-counter'),
    beanCounter: document.getElementById('bean-counter'),
    modalBeanCount: document.getElementById('modal-bean-count'),
    modalBeanToday: document.getElementById('modal-bean-today'),
    giveBeanBtn: document.getElementById('give-bean-btn'),
    testModeBtn: document.getElementById('test-mode-btn'),
    refreshBtn: document.getElementById('refresh-btn'),
    mathView: document.getElementById('math-view'),
    tracingView: document.getElementById('tracing-view'),
    gameView: document.getElementById('game-view'),
    eqText: document.getElementById('equation-text'),
    eqSub: document.getElementById('equation-sub'),
    appleStage: document.getElementById('apple-stage'),
    appleGroups: document.getElementById('apple-groups'),
    hintPill: document.getElementById('hint-pill'),
    feedback: document.getElementById('feedback-banner'),
    choicesGrid: document.getElementById('choices-grid'),
    nextBtn: document.getElementById('next-btn'),
    tracingBadge: document.getElementById('tracing-badge'),
    traceCats: document.getElementById('trace-cats'),
    traceTopics: document.getElementById('trace-topics'),
    tracePrevBtn: document.getElementById('trace-prev-btn'),
    traceNextBtn: document.getElementById('trace-next-btn'),
    traceCurrentPill: document.getElementById('trace-current-pill'),
    tracePickBtn: document.getElementById('trace-pick-btn'),
    traceRandBtn: document.getElementById('trace-rand-btn'),
    traceGrid: document.getElementById('trace-grid'),
    traceCanvasWrap: document.getElementById('trace-canvas-wrap'),
    traceCanvas: document.getElementById('trace-canvas'),
    traceScoreBanner: document.getElementById('trace-score-banner'),
    tracePenHint: document.getElementById('trace-pen-hint'),
    traceClearBtn: document.getElementById('trace-clear-btn'),
    parentTrigger: document.getElementById('parent-trigger'),
    parentHint: document.getElementById('parent-hint'),
    rangeIndicator: document.getElementById('range-indicator'),
    parentModal: document.getElementById('parent-modal'),
    closeModalBtn: document.getElementById('close-modal-btn'),
    resetBtn: document.getElementById('reset-progress-btn')
  };

  var core = {
    BEAN_COST: BEAN_COST,
    Storage: Storage,
    I18N: I18N,
    app: app,
    el: el,
    resetConfirmPending: false,
    t: function (key) {
      var entry = I18N[key];
      if (!entry) return '';
      return entry[app.lang] || entry.bi;
    },
    triggerEInkRefresh: function () {
      el.flash.className = 'eink-flash black';
      setTimeout(function () {
        el.flash.className = 'eink-flash white';
        setTimeout(function () {
          el.flash.className = 'eink-flash';
        }, 130);
      }, 130);
    },
    renderChrome: function () {
      el.tabMath.textContent = core.t('tabMath');
      el.tabTracing.textContent = core.t('tabTracing');
      el.tabGame.textContent = core.t('tabGame');
      el.refreshBtn.textContent = core.t('refresh');
      if (el.testModeBtn) el.testModeBtn.classList.toggle('hidden', !app.testMode);
      el.starCounter.textContent = '★ ' + app.stars + '/' + BEAN_COST;
      el.beanCounter.innerHTML =
        '<svg width="20" height="20" viewBox="0 0 24 24" style="margin-right:5px;display:block;" aria-hidden="true">' +
          '<ellipse cx="12" cy="12" rx="9" ry="7.5" fill="#000" stroke="#000" stroke-width="2"/>' +
          '<path d="M7.5 10 Q9.5 7.5 12 7.8" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>' +
        '</svg>' + app.beans;
      el.modalBeanCount.textContent = app.beans;
      el.giveBeanBtn.textContent = core.t('giveBeanBtn');
      el.giveBeanBtn.disabled = app.beans <= 0;

      var redeemedToday = app.lastBeanDate === getTodayStr();
      el.modalBeanToday.textContent = redeemedToday
        ? '今日已兑换 · Today: 1 / 1'
        : '今日未兑换 · Today: 0 / 1';

      el.parentTrigger.textContent = core.t('parentBtn');
      el.rangeIndicator.textContent = app.maxNum === 20
        ? 'Lv.3 · 1–20 (+3★)'
        : (app.maxNum === 10 ? 'Lv.2 · 1–10 (+2★)' : 'Lv.1 · 1–5 (+1★)');
      el.tracingBadge.textContent = core.t('tracingBadge');
      el.tracePickBtn.textContent = core.t('tracePick');
      el.traceClearBtn.textContent = core.t('traceClear');
      el.closeModalBtn.textContent = core.t('doneBtn');
      el.resetBtn.textContent = core.resetConfirmPending ? core.t('resetConfirm') : core.t('resetBtn');

      el.tabMath.classList.remove('active');
      el.tabTracing.classList.remove('active');
      el.tabGame.classList.remove('active');
      el.mathView.classList.add('hidden');
      el.tracingView.classList.add('hidden');
      el.gameView.classList.add('hidden');

      if (app.mode === 'math') {
        el.tabMath.classList.add('active');
        el.mathView.classList.remove('hidden');
      } else if (app.mode === 'tracing') {
        el.tabTracing.classList.add('active');
        el.tracingView.classList.remove('hidden');
      } else {
        el.tabGame.classList.add('active');
        el.gameView.classList.remove('hidden');
      }

      var segs = document.querySelectorAll('.seg-btn[data-setting]');
      for (var i = 0; i < segs.length; i++) {
        var btn = segs[i];
        var key = btn.getAttribute('data-setting');
        var val = btn.getAttribute('data-val');
        var current = String(app[key]);
        if (current === val) btn.classList.add('active');
        else btn.classList.remove('active');
      }
    },
    awardStars: function (gained) {
      app.stars += gained;
      var earnedBean = false;
      var hitDailyCap = false;
      if (app.stars >= BEAN_COST) {
        var today = getTodayStr();
        if (app.lastBeanDate !== today) {
          app.beans += 1;
          app.stars -= BEAN_COST;
          app.lastBeanDate = today;
          earnedBean = true;
        } else {
          hitDailyCap = true;
        }
      }
      Storage.save(app);
      core.renderChrome();
      return { earnedBean: earnedBean, hitDailyCap: hitDailyCap };
    }
  };

  global.KindleApp = core;
})(window);
