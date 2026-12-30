(function (global) {
  'use strict';

  var core = global.KindleApp;
  var app = core.app;
  var el = core.el;
  var Storage = core.Storage;

  /* =========================================================
     Navigation & Parent Settings (Double-tap or Long-press)
     ========================================================= */
  el.tabMath.addEventListener('click', function () {
    core.GameModule.pause();
    if (core.KartModule) core.KartModule.pause();
    app.mode = 'math';
    Storage.save(app);
    core.renderChrome();
  });

  el.tabTracing.addEventListener('click', function () {
    core.GameModule.pause();
    if (core.KartModule) core.KartModule.pause();
    app.mode = 'tracing';
    Storage.save(app);
    core.renderChrome();
  });

  el.tabGame.addEventListener('click', function () {
    app.mode = 'game';
    Storage.save(app);
    core.renderChrome();
    if (core.WordBuilderModule && core.WordBuilderModule.showHub) {
      core.WordBuilderModule.showHub();
    }
  });

  el.refreshBtn.addEventListener('click', core.triggerEInkRefresh);

  if (el.testModeBtn) {
    el.testModeBtn.addEventListener('click', function () {
      app.testMode = false;
      Storage.save(app);
      core.renderChrome();
      core.GameModule.refresh();
      if (core.KartModule) core.KartModule.refresh();
    });
  }

  var lastParentTap = 0;
  var holdTimer = null;
  var openedByHold = false;

  function openParentModal() {
    core.resetConfirmPending = false;
    el.parentHint.textContent = '';
    core.renderChrome();
    el.parentModal.classList.remove('hidden');
  }

  function startHold() {
    openedByHold = false;
    holdTimer = setTimeout(function () {
      openedByHold = true;
      openParentModal();
    }, 700);
  }

  function cancelHold() {
    if (holdTimer) {
      clearTimeout(holdTimer);
      holdTimer = null;
    }
  }

  el.parentTrigger.addEventListener('touchstart', startHold);
  el.parentTrigger.addEventListener('touchend', cancelHold);
  el.parentTrigger.addEventListener('touchcancel', cancelHold);
  el.parentTrigger.addEventListener('mousedown', startHold);
  el.parentTrigger.addEventListener('mouseup', cancelHold);
  el.parentTrigger.addEventListener('mouseleave', cancelHold);

  el.parentTrigger.addEventListener('click', function () {
    if (openedByHold) {
      openedByHold = false;
      return;
    }
    var now = Date.now();
    if (now - lastParentTap < 650) {
      lastParentTap = 0;
      openParentModal();
    } else {
      lastParentTap = now;
      el.parentHint.textContent = core.t('parentHoldHint');
      setTimeout(function () {
        if (Date.now() - lastParentTap >= 650) {
          el.parentHint.textContent = '';
        }
      }, 1600);
    }
  });

  el.closeModalBtn.addEventListener('click', function () {
    el.parentModal.classList.add('hidden');
  });

  el.parentModal.addEventListener('click', function (e) {
    var btn = e.target;
    var key = btn && btn.getAttribute('data-setting');
    if (!key) return;
    var rawVal = btn.getAttribute('data-val');

    if (key === 'maxNum') {
      var parsedMax = parseInt(rawVal, 10);
      app.maxNum = (parsedMax === 20 || parsedMax === 10) ? parsedMax : 5;
      core.MathModule.generateQuestion();
      core.MathModule.render();
    } else if (key === 'showHint') {
      app.showHint = rawVal === 'true';
      core.MathModule.render();
    } else if (key === 'penOnly') {
      app.penOnly = rawVal === 'true';
    } else if (key === 'lang') {
      app.lang = rawVal;
      core.MathModule.render();
    } else if (key === 'testMode') {
      app.testMode = rawVal === 'true';
      core.GameModule.refresh();
      if (core.KartModule) core.KartModule.refresh();
    }

    Storage.save(app);
    core.renderChrome();
  });

  el.giveBeanBtn.addEventListener('click', function () {
    if (app.beans > 0) {
      app.beans -= 1;
      Storage.save(app);
      core.renderChrome();
    }
  });

  el.resetBtn.addEventListener('click', function () {
    if (!core.resetConfirmPending) {
      core.resetConfirmPending = true;
      core.renderChrome();
      setTimeout(function () {
        if (core.resetConfirmPending) {
          core.resetConfirmPending = false;
          core.renderChrome();
        }
      }, 3000);
    } else {
      core.resetConfirmPending = false;
      app.stars = 0;
      app.beans = 0;
      app.lastBeanDate = '';
      Storage.save(app);
      core.renderChrome();
    }
  });

  /* =========================================================
     Boot
     ========================================================= */
  core.renderChrome();
  core.MathModule.init();
  core.TracingModule.init();
  core.GameModule.init();
  core.KartModule.init();
  core.WordBuilderModule.init();
  try {
    core.ChessModule.init();
  } catch (chessInitError) {
    var chessInstruction = document.getElementById('chess-instruction');
    if (chessInstruction) chessInstruction.textContent = 'Chess could not start: ' + chessInitError.message;
    if (window.console && window.console.error) window.console.error('Chess initialization failed', chessInitError);
  }
})(window);
