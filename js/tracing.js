(function (global) {
  'use strict';

  var core = global.KindleApp;
  var app = core.app;
  var el = core.el;
  var t = core.t;
  var I18N = core.I18N;

  var sets = {
    nums: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
    upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
    lower: 'abcdefghijklmnopqrstuvwxyz'.split('')
  };
  var wordTopics = {
    animals: ['cat', 'dog', 'pig', 'cow', 'duck', 'frog', 'bear', 'lion', 'tiger', 'fish', 'bird', 'bee', 'sheep', 'horse', 'bunny', 'fox', 'deer', 'owl'],
    weather: ['sun', 'rain', 'snow', 'wind', 'cloud', 'storm', 'hot', 'cold', 'warm', 'cool', 'fog', 'sky', 'star', 'moon', 'sunny', 'windy', 'rainy'],
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    colors: ['red', 'blue', 'green', 'yellow', 'pink', 'black', 'white', 'orange', 'purple', 'brown']
  };
  var currentCat = 'nums';
  var currentTopic = 'animals';
  var currentIdx = 0;
  var currentWord = 'cat';
  var gridOpen = false;
  var drawing = false;
  var ctx = el.traceCanvas.getContext('2d');

  function pickRandomWord() {
    var list = wordTopics[currentTopic];
    if (list.length <= 1) {
      currentWord = list[0];
      return;
    }
    var next = currentWord;
    var tries = 0;
    while (next === currentWord && tries < 8) {
      next = list[Math.floor(Math.random() * list.length)];
      tries++;
    }
    currentWord = next;
  }

  function getCurrentChar() {
    if (currentCat === 'words') return currentWord;
    return sets[currentCat][currentIdx];
  }

  function getGuideFont(text) {
    if (currentCat === 'words') {
      var wordSize = 260;
      while (wordSize > 100) {
        ctx.font = 'bold ' + wordSize + 'px sans-serif';
        if (ctx.measureText(text).width <= el.traceCanvas.width - 56) break;
        wordSize -= 4;
      }
      return 'bold ' + wordSize + 'px sans-serif';
    }
    if (text.length <= 1) return 'bold 252px sans-serif';
    if (text.length === 2) return 'bold 220px sans-serif';
    if (text.length <= 4) return 'bold 170px sans-serif';
    if (text.length <= 6) return 'bold 132px sans-serif';
    return 'bold 100px sans-serif';
  }

  var penHintTimer = null;
  var autoScoreTimer = null;
  var scoredThisRound = false;

  var inkCanvas = document.createElement('canvas');
  inkCanvas.width = el.traceCanvas.width;
  inkCanvas.height = el.traceCanvas.height;
  var inkCtx = inkCanvas.getContext('2d');

  var refCoreCanvas = document.createElement('canvas');
  refCoreCanvas.width = el.traceCanvas.width;
  refCoreCanvas.height = el.traceCanvas.height;
  var refCoreCtx = refCoreCanvas.getContext('2d');

  var refHaloCanvas = document.createElement('canvas');
  refHaloCanvas.width = el.traceCanvas.width;
  refHaloCanvas.height = el.traceCanvas.height;
  var refHaloCtx = refHaloCanvas.getContext('2d');

  function buildRefTemplates(ch) {
    var w = refCoreCanvas.width;
    var h = refCoreCanvas.height;
    var font = getGuideFont(ch);

    refCoreCtx.clearRect(0, 0, w, h);
    refCoreCtx.fillStyle = '#000000';
    refCoreCtx.font = font;
    refCoreCtx.textAlign = 'center';
    refCoreCtx.textBaseline = 'middle';
    refCoreCtx.fillText(ch, w / 2, h / 2 + 8);

    refHaloCtx.clearRect(0, 0, w, h);
    refHaloCtx.fillStyle = '#000000';
    refHaloCtx.strokeStyle = '#000000';
    refHaloCtx.lineWidth = 14;
    refHaloCtx.lineJoin = 'round';
    refHaloCtx.font = font;
    refHaloCtx.textAlign = 'center';
    refHaloCtx.textBaseline = 'middle';
    refHaloCtx.strokeText(ch, w / 2, h / 2 + 8);
    refHaloCtx.fillText(ch, w / 2, h / 2 + 8);
  }

  function resetTraceScoreBanner() {
    el.traceScoreBanner.className = 'feedback-banner';
    el.traceScoreBanner.textContent = t('tracePrompt');
  }

  function drawGuide() {
    var ch = getCurrentChar();
    var w = el.traceCanvas.width;
    var h = el.traceCanvas.height;
    if (autoScoreTimer) {
      clearTimeout(autoScoreTimer);
      autoScoreTimer = null;
    }
    scoredThisRound = false;
    inkCtx.clearRect(0, 0, w, h);
    buildRefTemplates(ch);
    resetTraceScoreBanner();

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.strokeStyle = '#d4d4d4';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.fillStyle = '#c8c8c8';
    ctx.font = getGuideFont(ch);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch, w / 2, h / 2 + 8);
    ctx.restore();
  }

  function renderControls() {
    var catBtns = el.traceCats.querySelectorAll('.trace-cat-btn');
    for (var i = 0; i < catBtns.length; i++) {
      var cat = catBtns[i].getAttribute('data-tcat');
      if (cat === currentCat) catBtns[i].classList.add('active');
      else catBtns[i].classList.remove('active');
    }

    if (currentCat === 'words') {
      el.traceTopics.classList.remove('hidden');
      el.tracePrevBtn.classList.add('hidden');
      el.traceNextBtn.classList.add('hidden');
      el.tracePickBtn.classList.add('hidden');
      el.traceRandBtn.classList.remove('hidden');
      el.traceGrid.classList.add('hidden');
      el.traceCanvasWrap.classList.remove('hidden');
      el.traceClearBtn.classList.remove('hidden');
      el.traceCurrentPill.textContent = currentWord;

      var topicBtns = el.traceTopics.querySelectorAll('.trace-topic-btn');
      for (var k = 0; k < topicBtns.length; k++) {
        var tp = topicBtns[k].getAttribute('data-topic');
        if (tp === currentTopic) topicBtns[k].classList.add('active');
        else topicBtns[k].classList.remove('active');
      }
      return;
    }

    el.traceTopics.classList.add('hidden');
    el.tracePrevBtn.classList.remove('hidden');
    el.traceNextBtn.classList.remove('hidden');
    el.tracePickBtn.classList.remove('hidden');
    el.traceRandBtn.classList.remove('hidden');

    var list = sets[currentCat];
    el.traceCurrentPill.textContent = getCurrentChar() + ' (' + (currentIdx + 1) + '/' + list.length + ')';

    if (gridOpen) {
      el.tracePickBtn.classList.add('active');
      el.traceGrid.classList.remove('hidden');
      el.traceCanvasWrap.classList.add('hidden');
      el.traceClearBtn.classList.add('hidden');
      var html = '';
      for (var j = 0; j < list.length; j++) {
        html += '<button class="trace-char-btn' + (j === currentIdx ? ' active' : '') +
          '" type="button" data-tidx="' + j + '">' + list[j] + '</button>';
      }
      el.traceGrid.innerHTML = html;
    } else {
      el.tracePickBtn.classList.remove('active');
      el.traceGrid.classList.add('hidden');
      el.traceCanvasWrap.classList.remove('hidden');
      el.traceClearBtn.classList.remove('hidden');
    }
  }

  function getPos(evt) {
    var rect = el.traceCanvas.getBoundingClientRect();
    var clientX = evt.touches && evt.touches.length ? evt.touches[0].clientX : evt.clientX;
    var clientY = evt.touches && evt.touches.length ? evt.touches[0].clientY : evt.clientY;
    return {
      x: (clientX - rect.left) * (el.traceCanvas.width / rect.width),
      y: (clientY - rect.top) * (el.traceCanvas.height / rect.height)
    };
  }

  function evaluateTracing() {
    var w = inkCanvas.width;
    var h = inkCanvas.height;
    var inkData = inkCtx.getImageData(0, 0, w, h).data;
    var coreData = refCoreCtx.getImageData(0, 0, w, h).data;
    var haloData = refHaloCtx.getImageData(0, 0, w, h).data;

    var inkPx = 0;
    var corePx = 0;
    var hitBufferedCore = 0;
    var hitHalo = 0;
    var sampleStep = 4;
    var gridCols = Math.ceil(w / sampleStep);
    var gridRows = Math.ceil(h / sampleStep);
    var inkGrid = new Uint8Array(gridCols * gridRows);
    var matchRadius = 14;
    var matchCells = Math.ceil(matchRadius / sampleStep);
    var y, x, idx;

    for (y = 0; y < h; y += 4) {
      for (x = 0; x < w; x += 4) {
        idx = (y * w + x) * 4 + 3;
        var hasInk = inkData[idx] > 100;
        var hasCore = coreData[idx] > 100;
        var hasHalo = haloData[idx] > 100;

        if (hasInk) {
          inkPx++;
          inkGrid[Math.floor(y / sampleStep) * gridCols + Math.floor(x / sampleStep)] = 1;
        }
        if (hasCore) corePx++;
        if (hasInk && hasHalo) hitHalo++;
      }
    }

    for (y = 0; y < h; y += sampleStep) {
      for (x = 0; x < w; x += sampleStep) {
        idx = (y * w + x) * 4 + 3;
        if (coreData[idx] <= 100) continue;
        var gx = Math.floor(x / sampleStep);
        var gy = Math.floor(y / sampleStep);
        var foundInkNearby = false;
        for (var oy = -matchCells; oy <= matchCells && !foundInkNearby; oy++) {
          var ny = gy + oy;
          if (ny < 0 || ny >= gridRows) continue;
          for (var ox = -matchCells; ox <= matchCells; ox++) {
            if (ox * ox + oy * oy > matchCells * matchCells) continue;
            var nx = gx + ox;
            if (nx < 0 || nx >= gridCols) continue;
            if (inkGrid[ny * gridCols + nx]) {
              foundInkNearby = true;
              break;
            }
          }
        }
        if (foundInkNearby) hitBufferedCore++;
      }
    }

    if (inkPx < 20 || corePx === 0) return;

    var coverage = hitBufferedCore / corePx;
    var precision = hitHalo / inkPx;
    var outsideRatio = 1 - precision;
    var excessRatio = inkPx / corePx;

    if (outsideRatio > 0.42 || excessRatio > 2.5) {
      el.traceScoreBanner.className = 'feedback-banner';
      el.traceScoreBanner.textContent = t('traceTooMessy');
      return;
    }

    if (coverage >= 0.42 && precision >= 0.68) {
      var greatList = I18N.traceGreat;
      var gMsg = greatList[Math.floor(Math.random() * greatList.length)];
      var textGreat = gMsg[app.lang] || gMsg.bi;
      if (!scoredThisRound) {
        scoredThisRound = true;
        var resG = core.awardStars(1);
        if (resG.earnedBean) textGreat = t('beanUnlocked');
        else if (resG.hitDailyCap) textGreat = t('beanDailyCap');
        else textGreat += ' +1 ★';
      }
      el.traceScoreBanner.className = 'feedback-banner correct';
      el.traceScoreBanner.textContent = textGreat;
    } else if (coverage >= 0.26 && precision >= 0.54) {
      var goodList = I18N.traceGood;
      var okMsg = goodList[Math.floor(Math.random() * goodList.length)];
      var textGood = okMsg[app.lang] || okMsg.bi;
      if (!scoredThisRound) {
        scoredThisRound = true;
        var resOk = core.awardStars(1);
        if (resOk.earnedBean) textGood = t('beanUnlocked');
        else if (resOk.hitDailyCap) textGood = t('beanDailyCap');
        else textGood += ' +1 ★';
      }
      el.traceScoreBanner.className = 'feedback-banner correct';
      el.traceScoreBanner.textContent = textGood;
    } else {
      el.traceScoreBanner.className = 'feedback-banner';
      el.traceScoreBanner.textContent = t('traceKeepGoing');
    }
  }

  function isBlockedTouch(evt) {
    if (!app.penOnly) return false;
    if (evt.pointerType) return evt.pointerType === 'touch';
    if (evt.touches || evt.type.indexOf('touch') === 0) return true;
    return false;
  }

  function showPenWarning() {
    el.tracePenHint.textContent = t('penOnlyWarn');
    if (penHintTimer) clearTimeout(penHintTimer);
    penHintTimer = setTimeout(function () {
      el.tracePenHint.textContent = '';
    }, 1800);
  }

  var prevPt = null;
  var lastMidPt = null;
  var STROKE_WIDTH = 16;
  var activeTouchPointers = {};
  var drawingPointerId = null;
  var strokeBackup = null;

  function activeTouchCount() {
    return Object.keys(activeTouchPointers).length;
  }

  function cancelCurrentStroke() {
    if (strokeBackup) {
      ctx.putImageData(strokeBackup.canvas, 0, 0);
      inkCtx.putImageData(strokeBackup.ink, 0, 0);
    }
    drawing = false;
    drawingPointerId = null;
    prevPt = null;
    lastMidPt = null;
    strokeBackup = null;
  }

  function strokeDot(targetCtx, p) {
    targetCtx.fillStyle = '#000000';
    targetCtx.beginPath();
    targetCtx.arc(p.x, p.y, STROKE_WIDTH / 2, 0, Math.PI * 2);
    targetCtx.fill();
  }

  function strokeQuad(targetCtx, fromPt, ctrlPt, toPt) {
    targetCtx.strokeStyle = '#000000';
    targetCtx.lineWidth = STROKE_WIDTH;
    targetCtx.lineCap = 'round';
    targetCtx.lineJoin = 'round';
    targetCtx.beginPath();
    targetCtx.moveTo(fromPt.x, fromPt.y);
    targetCtx.quadraticCurveTo(ctrlPt.x, ctrlPt.y, toPt.x, toPt.y);
    targetCtx.stroke();
  }

  function strokeLine(targetCtx, fromPt, toPt) {
    targetCtx.strokeStyle = '#000000';
    targetCtx.lineWidth = STROKE_WIDTH;
    targetCtx.lineCap = 'round';
    targetCtx.lineJoin = 'round';
    targetCtx.beginPath();
    targetCtx.moveTo(fromPt.x, fromPt.y);
    targetCtx.lineTo(toPt.x, toPt.y);
    targetCtx.stroke();
  }

  function startDraw(evt) {
    if (isBlockedTouch(evt)) {
      showPenWarning();
      return;
    }
    if (evt.pointerType === 'touch' && activeTouchCount() > 1) return;
    evt.preventDefault();
    if (autoScoreTimer) {
      clearTimeout(autoScoreTimer);
      autoScoreTimer = null;
    }
    drawing = true;
    drawingPointerId = evt.pointerId === undefined ? null : evt.pointerId;
    strokeBackup = {
      canvas: ctx.getImageData(0, 0, el.traceCanvas.width, el.traceCanvas.height),
      ink: inkCtx.getImageData(0, 0, inkCanvas.width, inkCanvas.height)
    };
    el.tracePenHint.textContent = '';
    var p = getPos(evt);
    prevPt = p;
    lastMidPt = p;
    strokeDot(ctx, p);
    strokeDot(inkCtx, p);
  }

  function moveDraw(evt) {
    if (evt.pointerType === 'touch' && activeTouchCount() > 1) {
      cancelCurrentStroke();
      return;
    }
    if (drawingPointerId !== null && evt.pointerId !== drawingPointerId) return;
    if (!drawing) return;
    evt.preventDefault();
    if (isBlockedTouch(evt)) {
      drawing = false;
      return;
    }
    var p = getPos(evt);
    var dx = p.x - prevPt.x;
    var dy = p.y - prevPt.y;
    if (dx * dx + dy * dy < 2.25) return;

    var midPt = {
      x: (prevPt.x + p.x) / 2,
      y: (prevPt.y + p.y) / 2
    };
    strokeQuad(ctx, lastMidPt, prevPt, midPt);
    strokeQuad(inkCtx, lastMidPt, prevPt, midPt);
    lastMidPt = midPt;
    prevPt = p;
  }

  function endDraw(evt) {
    if (drawingPointerId !== null && evt.pointerId !== drawingPointerId) return;
    if (!drawing) return;
    if (evt && evt.preventDefault) evt.preventDefault();
    if (lastMidPt && prevPt) {
      strokeLine(ctx, lastMidPt, prevPt);
      strokeLine(inkCtx, lastMidPt, prevPt);
    }
    drawing = false;
    drawingPointerId = null;
    prevPt = null;
    lastMidPt = null;
    strokeBackup = null;
    if (autoScoreTimer) clearTimeout(autoScoreTimer);
    autoScoreTimer = setTimeout(evaluateTracing, 1000);
  }

  function handlePointerDown(evt) {
    if (evt.pointerType === 'touch') {
      activeTouchPointers[evt.pointerId] = true;
      if (activeTouchCount() > 1) {
        cancelCurrentStroke();
        return;
      }
    }
    startDraw(evt);
  }

  function handlePointerEnd(evt) {
    if (evt.pointerType === 'touch') delete activeTouchPointers[evt.pointerId];
    if (drawingPointerId === evt.pointerId) endDraw(evt);
  }

  function trackAdditionalTouch(evt) {
    if (evt.pointerType !== 'touch' || activeTouchPointers[evt.pointerId]) return;
    activeTouchPointers[evt.pointerId] = true;
    if (activeTouchCount() > 1) cancelCurrentStroke();
  }

  function handleTouchStart(evt) {
    if (evt.touches.length > 1) {
      cancelCurrentStroke();
      return;
    }
    startDraw(evt);
  }

  function handleTouchMove(evt) {
    if (evt.touches.length > 1) {
      cancelCurrentStroke();
      return;
    }
    moveDraw(evt);
  }

  function init() {
    renderControls();
    drawGuide();

    el.traceCats.addEventListener('click', function (e) {
      var cat = e.target && e.target.getAttribute('data-tcat');
      if (!cat) return;
      currentCat = cat;
      currentIdx = 0;
      gridOpen = false;
      if (currentCat === 'words') pickRandomWord();
      renderControls();
      drawGuide();
    });

    el.traceTopics.addEventListener('click', function (e) {
      var tp = e.target && e.target.getAttribute('data-topic');
      if (!tp || !wordTopics[tp]) return;
      currentTopic = tp;
      pickRandomWord();
      renderControls();
      drawGuide();
    });

    el.traceRandBtn.addEventListener('click', function () {
      if (currentCat === 'words') {
        pickRandomWord();
      } else {
        var list = sets[currentCat];
        var next = currentIdx;
        if (list.length > 1) {
          while (next === currentIdx) next = Math.floor(Math.random() * list.length);
        }
        currentIdx = next;
      }
      renderControls();
      drawGuide();
    });

    el.tracePrevBtn.addEventListener('click', function () {
      var len = sets[currentCat].length;
      currentIdx = (currentIdx - 1 + len) % len;
      gridOpen = false;
      renderControls();
      drawGuide();
    });

    el.traceNextBtn.addEventListener('click', function () {
      var len = sets[currentCat].length;
      currentIdx = (currentIdx + 1) % len;
      gridOpen = false;
      renderControls();
      drawGuide();
    });

    el.tracePickBtn.addEventListener('click', function () {
      gridOpen = !gridOpen;
      renderControls();
    });

    el.traceGrid.addEventListener('click', function (e) {
      var idxStr = e.target && e.target.getAttribute('data-tidx');
      if (idxStr === null || idxStr === undefined) return;
      currentIdx = parseInt(idxStr, 10);
      gridOpen = false;
      renderControls();
      drawGuide();
    });

    el.traceClearBtn.addEventListener('click', drawGuide);

    if (window.PointerEvent) {
      el.traceCanvas.addEventListener('pointerdown', handlePointerDown);
      el.traceCanvas.addEventListener('pointermove', moveDraw);
      window.addEventListener('pointerdown', trackAdditionalTouch);
      window.addEventListener('pointerup', handlePointerEnd);
      window.addEventListener('pointercancel', handlePointerEnd);
    } else {
      el.traceCanvas.addEventListener('mousedown', startDraw);
      el.traceCanvas.addEventListener('mousemove', moveDraw);
      window.addEventListener('mouseup', endDraw);

      el.traceCanvas.addEventListener('touchstart', handleTouchStart, { passive: false });
      el.traceCanvas.addEventListener('touchmove', handleTouchMove, { passive: false });
      el.traceCanvas.addEventListener('touchend', endDraw, { passive: false });
      el.traceCanvas.addEventListener('touchcancel', endDraw, { passive: false });
    }
  }

  core.TracingModule = { init: init };
})(window);
