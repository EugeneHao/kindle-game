(function (global) {
  'use strict';

  var core = global.KindleApp;
  var app = core.app;
  var el = core.el;
  var t = core.t;
  var I18N = core.I18N;

  var question = null;
  var fsmState = 'QUESTION';
  var celebrateFrame = 1;
  var celebrateTimer = null;
  var lastEqKey = '';

  function getAppleSVG(mood, frameVariant) {
    var bodyFill = '#ffffff';
    var strokeDash = '';
    var leafFill = '#000000';
    var shineMarkup = '';
    var faceMarkup = '';
    var sparkleMarkup = '';

    if (mood === 'matte') {
      bodyFill = '#e6e6e6';
      leafFill = '#ffffff';
      faceMarkup =
        '<path d="M35 55 Q39 58 43 55" fill="none" stroke="#000" stroke-width="3.2" stroke-linecap="round"/>' +
        '<path d="M57 55 Q61 58 65 55" fill="none" stroke="#000" stroke-width="3.2" stroke-linecap="round"/>' +
        '<path d="M46 66 Q50 68 54 66" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round"/>';
    } else if (mood === 'shiny') {
      bodyFill = '#ffffff';
      leafFill = '#000000';
      shineMarkup =
        '<path d="M26 42 Q26 32 34 30" fill="none" stroke="#000" stroke-width="3.5" stroke-linecap="round"/>' +
        '<circle cx="25" cy="50" r="2.2" fill="#000"/>';
      faceMarkup =
        '<circle cx="39" cy="55" r="4.5" fill="#000"/>' +
        '<circle cx="37.5" cy="53.5" r="1.5" fill="#fff"/>' +
        '<circle cx="61" cy="55" r="4.5" fill="#000"/>' +
        '<circle cx="59.5" cy="53.5" r="1.5" fill="#fff"/>' +
        '<path d="M44 65 Q50 72 56 65" fill="none" stroke="#000" stroke-width="3.5" stroke-linecap="round"/>';
    } else if (mood === 'celebrate') {
      bodyFill = '#ffffff';
      leafFill = '#000000';
      shineMarkup =
        '<path d="M26 42 Q26 32 34 30" fill="none" stroke="#000" stroke-width="3.5" stroke-linecap="round"/>';
      faceMarkup =
        '<path d="M34 55 Q39 48 44 55" fill="none" stroke="#000" stroke-width="3.5" stroke-linecap="round"/>' +
        '<path d="M56 55 Q61 48 66 55" fill="none" stroke="#000" stroke-width="3.5" stroke-linecap="round"/>' +
        '<path d="M42 63 Q50 76 58 63 Z" fill="#000"/>';
      if (frameVariant === 2) {
        sparkleMarkup =
          '<path d="M12 20 L14 26 L20 28 L14 30 L12 36 L10 30 L4 28 L10 26 Z" fill="#000"/>' +
          '<path d="M86 64 L88 69 L93 71 L88 73 L86 78 L84 73 L79 71 L84 69 Z" fill="#000"/>';
      } else {
        sparkleMarkup =
          '<path d="M84 18 L86 24 L92 26 L86 28 L84 34 L82 28 L76 26 L82 24 Z" fill="#000"/>' +
          '<path d="M14 66 L16 71 L21 73 L16 75 L14 80 L12 75 L7 73 L12 71 Z" fill="#000"/>';
      }
    } else if (mood === 'eaten') {
      bodyFill = '#f4f4f4';
      leafFill = '#ffffff';
      strokeDash = ' stroke-dasharray="6,5"';
      faceMarkup =
        '<path d="M34 51 L43 55 L34 59" fill="none" stroke="#000" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M66 51 L57 55 L66 59" fill="none" stroke="#000" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M43 66 Q50 69 57 66" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M48 68 Q50 76 54 68" fill="#ffffff" stroke="#000" stroke-width="2.5"/>';
    } else if (mood === 'oops') {
      bodyFill = '#ffffff';
      leafFill = '#000000';
      faceMarkup =
        '<circle cx="39" cy="54" r="5" fill="#fff" stroke="#000" stroke-width="3"/>' +
        '<circle cx="39" cy="54" r="1.8" fill="#000"/>' +
        '<circle cx="61" cy="54" r="5" fill="#fff" stroke="#000" stroke-width="3"/>' +
        '<circle cx="61" cy="54" r="1.8" fill="#000"/>' +
        '<path d="M44 68 Q47 64 50 68 Q53 72 56 68" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round"/>';
    }

    return (
      '<svg class="apple-svg" viewBox="0 0 100 100" aria-hidden="true">' +
        '<path d="M50 28 Q50 14 58 10" fill="none" stroke="#000" stroke-width="4.5" stroke-linecap="round"/>' +
        '<path d="M53 22 Q68 12 72 22 Q64 30 53 22 Z" fill="' + leafFill + '" stroke="#000" stroke-width="3.5" stroke-linejoin="round"/>' +
        '<path d="M50 30 C36 22, 16 32, 18 56 C20 78, 36 88, 46 86 C49 85, 51 85, 54 86 C64 88, 80 78, 82 56 C84 32, 64 22, 50 30 Z" ' +
          'fill="' + bodyFill + '" stroke="#000" stroke-width="4.5" stroke-linejoin="round"' + strokeDash + '/>' +
        shineMarkup +
        faceMarkup +
        sparkleMarkup +
      '</svg>'
    );
  }

  function getStarsForCurrentLevel() {
    if (app.maxNum === 20) return 3;
    if (app.maxNum === 10) return 2;
    return 1;
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function generateQuestion() {
    var max = app.maxNum;
    var op, a, b, answer, eqKey;
    var attempts = 0;

    do {
      op = Math.random() < 0.55 ? '+' : '-';
      var roll = Math.random();
      var targetTotal;

      if (max === 20) {
        if (roll < 0.85) targetTotal = randInt(11, 20);
        else if (roll < 0.95) targetTotal = randInt(6, 10);
        else targetTotal = randInt(2, 5);
      } else if (max === 10) {
        if (roll < 0.85) targetTotal = randInt(6, 10);
        else targetTotal = randInt(2, 5);
      } else {
        targetTotal = randInt(2, 5);
      }

      if (op === '+') {
        a = randInt(1, targetTotal - 1);
        b = targetTotal - a;
        answer = targetTotal;
      } else {
        a = targetTotal;
        b = randInt(1, a - 1);
        answer = a - b;
      }
      eqKey = a + op + b;
      attempts++;
    } while (eqKey === lastEqKey && attempts < 8);

    lastEqKey = eqKey;

    var choices = [answer];
    var pool = [];
    var c;
    for (c = 1; c <= max; c++) {
      if (c !== answer) pool.push(c);
    }
    pool.sort(function (x, y) {
      return Math.abs(x - answer) - Math.abs(y - answer) + (Math.random() - 0.5);
    });
    var choiceCount = max === 20 ? 5 : (max === 10 ? 4 : 3);
    while (choices.length < choiceCount && pool.length > 0) {
      choices.push(pool.shift());
    }
    choices.sort(function (x, y) { return x - y; });

    var applesA = [];
    var applesB = [];
    var i;
    if (op === '+') {
      for (i = 0; i < a; i++) applesA.push(false);
      for (i = 0; i < b; i++) applesB.push(false);
    } else {
      for (i = 0; i < a; i++) applesA.push(true);
    }

    question = {
      op: op,
      a: a,
      b: b,
      answer: answer,
      choices: choices,
      wrongTried: {},
      starsRemaining: getStarsForCurrentLevel(),
      applesA: applesA,
      applesB: applesB
    };
    fsmState = 'QUESTION';
  }

  function renderApples() {
    var html = '';
    var i, mood;

    if (question.op === '+') {
      html += '<div class="apple-group-box">';
      for (i = 0; i < question.applesA.length; i++) {
        if (fsmState === 'CELEBRATE') mood = 'celebrate';
        else if (fsmState === 'OOPS') mood = 'oops';
        else mood = question.applesA[i] ? 'shiny' : 'matte';

        html += '<button class="apple-btn" type="button" data-group="A" data-idx="' + i + '">' +
          getAppleSVG(mood, celebrateFrame) + '</button>';
      }
      html += '</div>';

      html += '<div class="op-symbol">+</div>';

      html += '<div class="apple-group-box">';
      for (i = 0; i < question.applesB.length; i++) {
        if (fsmState === 'CELEBRATE') mood = 'celebrate';
        else if (fsmState === 'OOPS') mood = 'oops';
        else mood = question.applesB[i] ? 'shiny' : 'matte';

        html += '<button class="apple-btn" type="button" data-group="B" data-idx="' + i + '">' +
          getAppleSVG(mood, celebrateFrame) + '</button>';
      }
      html += '</div>';
    } else {
      html += '<div class="apple-group-box single-group">';
      for (i = 0; i < question.applesA.length; i++) {
        if (fsmState === 'CELEBRATE') {
          mood = question.applesA[i] ? 'celebrate' : 'eaten';
        } else if (fsmState === 'OOPS') {
          mood = question.applesA[i] ? 'oops' : 'eaten';
        } else {
          mood = question.applesA[i] ? 'shiny' : 'eaten';
        }
        html += '<button class="apple-btn" type="button" data-group="A" data-idx="' + i + '">' +
          getAppleSVG(mood, celebrateFrame) + '</button>';
      }
      html += '</div>';
    }

    var totalApples = question.op === '+' ? (question.a + question.b) : question.a;
    el.appleGroups.classList.remove('compact-apples');
    el.appleGroups.classList.remove('mini-apples');
    if (totalApples > 10) {
      el.appleGroups.classList.add('mini-apples');
    } else if (totalApples > 6) {
      el.appleGroups.classList.add('compact-apples');
    }

    el.appleGroups.innerHTML = html;

    if (app.showHint) {
      el.hintPill.classList.remove('hidden');
      if (question.op === '+') {
        el.hintPill.textContent = I18N.hintAdd[app.lang];
      } else {
        var leftCount = 0;
        var eatenCount = 0;
        for (i = 0; i < question.applesA.length; i++) {
          if (question.applesA[i]) leftCount++;
          else eatenCount++;
        }
        el.hintPill.textContent = I18N.hintSub[app.lang](leftCount, eatenCount);
      }
    } else {
      el.hintPill.classList.add('hidden');
    }
  }

  function renderChoices() {
    if (fsmState === 'CELEBRATE') {
      el.choicesGrid.classList.add('hidden');
      el.nextBtn.classList.remove('hidden');
      el.nextBtn.textContent = t('nextBtn');
      return;
    }

    el.nextBtn.classList.add('hidden');
    el.choicesGrid.classList.remove('hidden');

    var html = '';
    for (var i = 0; i < question.choices.length; i++) {
      var val = question.choices[i];
      var isWrong = !!question.wrongTried[val];
      html += '<button class="choice-btn' + (isWrong ? ' wrong-used' : '') + '" type="button" data-choice="' + val + '"' +
        (isWrong ? ' disabled' : '') + '>' + val + '</button>';
    }
    el.choicesGrid.innerHTML = html;
  }

  function renderMathView() {
    var rightSide = fsmState === 'CELEBRATE' ? question.answer : '?';
    el.eqText.textContent = question.a + ' ' + question.op + ' ' + question.b + ' = ' + rightSide;
    el.eqSub.textContent = question.op === '+' ? t('addPrompt') : t('subPrompt');

    if (fsmState === 'CELEBRATE') {
      el.feedback.className = 'feedback-banner correct';
    } else if (fsmState === 'OOPS') {
      el.feedback.className = 'feedback-banner';
      el.feedback.textContent = t('tryAgain') + ' ' + t('wrongStarCount').replace('{n}', question.starsRemaining);
    } else {
      el.feedback.className = 'feedback-banner';
      el.feedback.textContent = t('pickAnswer');
    }

    renderApples();
    renderChoices();
  }

  function init() {
    el.appleGroups.addEventListener('click', function (e) {
      if (fsmState !== 'QUESTION') return;
      var target = e.target;
      while (target && target !== el.appleGroups && !target.getAttribute('data-idx')) {
        target = target.parentNode;
      }
      if (!target || !target.getAttribute('data-idx')) return;

      var group = target.getAttribute('data-group');
      var idx = parseInt(target.getAttribute('data-idx'), 10);

      if (group === 'A') {
        question.applesA[idx] = !question.applesA[idx];
      } else {
        question.applesB[idx] = !question.applesB[idx];
      }

      renderApples();
      var updatedBtn = el.appleGroups.querySelector('[data-group="' + group + '"][data-idx="' + idx + '"]');
      if (updatedBtn) {
        updatedBtn.classList.add('pop-apple');
        setTimeout(function () {
          updatedBtn.classList.remove('pop-apple');
        }, 180);
      }
    });

    el.choicesGrid.addEventListener('click', function (e) {
      if (fsmState !== 'QUESTION') return;
      var btn = e.target;
      if (!btn || !btn.getAttribute('data-choice')) return;
      var picked = parseInt(btn.getAttribute('data-choice'), 10);

      if (picked === question.answer) {
        fsmState = 'CELEBRATE';
        celebrateFrame = 1;

        var gained = question.starsRemaining;
        var rewardRes = gained > 0 ? core.awardStars(gained) : { earnedBean: false, hitDailyCap: false };

        if (gained === 0) {
          el.feedback.textContent = t('correctNoStars');
        } else if (rewardRes.earnedBean) {
          el.feedback.textContent = t('beanUnlocked');
        } else if (rewardRes.hitDailyCap) {
          el.feedback.textContent = t('beanDailyCap');
        } else {
          var msgObj = I18N.correctMsgs[Math.floor(Math.random() * I18N.correctMsgs.length)];
          el.feedback.textContent = (msgObj[app.lang] || msgObj.bi) + ' +' + gained + ' ★';
        }

        el.appleStage.classList.add('pop-step');
        renderMathView();

        if (celebrateTimer) clearTimeout(celebrateTimer);
        celebrateTimer = setTimeout(function () {
          el.appleStage.classList.remove('pop-step');
          celebrateFrame = 2;
          if (fsmState === 'CELEBRATE') {
            renderApples();
          }
        }, 220);
      } else {
        question.wrongTried[picked] = true;
        question.starsRemaining = Math.max(0, question.starsRemaining - 1);
        fsmState = 'OOPS';
        renderMathView();
        setTimeout(function () {
          if (fsmState === 'OOPS') {
            fsmState = 'QUESTION';
            renderMathView();
          }
        }, 340);
      }
    });

    el.nextBtn.addEventListener('click', function () {
      if (celebrateTimer) clearTimeout(celebrateTimer);
      generateQuestion();
      renderMathView();
    });

    generateQuestion();
    renderMathView();
  }

  core.MathModule = {
    init: init,
    generateQuestion: generateQuestion,
    render: renderMathView
  };
})(window);
