(function (global) {
  'use strict';

  var core = global.KindleApp;
  var app = core.app;
  var Storage = core.Storage;

  var RACE_COST = 5;
  var TOTAL_LAPS = 3;
  var LAP_LEN = 140;
  var TOTAL_DIST = TOTAL_LAPS * LAP_LEN;

  var canvas = document.getElementById('game-canvas');
  var ctx = canvas.getContext('2d');
  var mapCanvas = document.getElementById('game-map-canvas');
  var mapCtx = mapCanvas.getContext('2d');
  var mapWrap = document.getElementById('game-map-wrap');
  var lapPill = document.getElementById('game-lap-pill');
  var posPill = document.getElementById('game-pos-pill');
  var fruitPill = document.getElementById('game-fruit-pill');
  var leftBtn = document.getElementById('game-left-btn');
  var rightBtn = document.getElementById('game-right-btn');
  var startBtn = document.getElementById('game-start-btn');

  var state = 'IDLE';
  var loopTimer = null;
  var tickCount = 0;
  var carLane = 0;
  var carTilt = 0;
  var stunTicks = 0;
  var boostTicks = 0;
  var roadCurve = 0;
  var targetCurve = 0;
  var sceneryOffset = 0;
  var playerDist = 0;
  var finishRank = 5;
  var fruitsCollected = 0;
  var items = [];
  var rivals = [];

  function resetRace() {
    tickCount = 0;
    carLane = 0;
    carTilt = 0;
    stunTicks = 0;
    boostTicks = 0;
    roadCurve = 0;
    targetCurve = 0;
    sceneryOffset = 0;
    playerDist = 0;
    finishRank = 5;
    fruitsCollected = 0;
    items = [];
    rivals = [
      { id: 'R1', dist: 1, speed: 1.33, lane: -2 },
      { id: 'R2', dist: 4, speed: 1.41, lane: 2 },
      { id: 'R3', dist: 7, speed: 1.49, lane: 0 },
      { id: 'R4', dist: 10, speed: 1.57, lane: -1 }
    ];
    updateHud();
  }

  function getPlayerRank() {
    var ahead = 0;
    for (var i = 0; i < rivals.length; i++) {
      if (rivals[i].dist > playerDist) ahead++;
    }
    return ahead + 1;
  }

  function updateHud() {
    var lap = Math.min(TOTAL_LAPS, 1 + Math.floor(playerDist / LAP_LEN));
    var rank = getPlayerRank();
    lapPill.textContent = 'LAP: ' + lap + '/' + TOTAL_LAPS;
    posPill.textContent = 'PLACE: ' + rank + '/5';
    posPill.classList.toggle('leading', rank === 1 && state === 'RUNNING');
    fruitPill.innerHTML = '<svg class="fruit-mark" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 10C11 6 4 10 5 18c1 8 6 11 10 9 1-.5 2-.5 3 0 4 2 9-1 10-9 1-8-6-12-12-8Z" fill="#fff" stroke="#000" stroke-width="2.5"/><path d="M16 10c0-3 1-5 3-7" fill="none" stroke="#000" stroke-width="2.5" stroke-linecap="round"/><path d="M18 6c4-3 7-1 7 2-3 2-6 1-7-2Z" fill="#fff" stroke="#000" stroke-width="2"/></svg>' + fruitsCollected;

    var costLabel = app.testMode ? 'TEST' : (RACE_COST + '★');
    if (state === 'RUNNING') startBtn.textContent = 'PAUSE';
    else if (state === 'PAUSED') startBtn.textContent = 'RESUME';
    else if (state === 'FINISHED') startBtn.textContent = 'RETRY (' + costLabel + ')';
    else startBtn.textContent = 'START (' + costLabel + ')';
    mapWrap.classList.toggle('hidden', state === 'FINISHED');
  }

  function spawnItem() {
    var type = Math.random() < 0.28 ? 'fruit' : (Math.random() < 0.42 ? 'barrier' : 'cone');
    var width = type === 'barrier' ? 2 : 1;
    var lane = Math.floor(Math.random() * (6 - width)) - 2;
    items.push({ lane: lane, width: width, z: 0.05, type: type });
  }

  function drawMiniMap() {
    var w = mapCanvas.width;
    var h = mapCanvas.height;
    mapCtx.clearRect(0, 0, w, h);
    mapCtx.fillStyle = '#ffffff';
    mapCtx.fillRect(0, 0, w, h);
    mapCtx.fillStyle = '#000000';
    mapCtx.font = 'bold 12px sans-serif';
    mapCtx.textAlign = 'left';
    mapCtx.textBaseline = 'top';
    mapCtx.fillText('3 LAP CIRCUIT', 8, 5);

    var points = [
      { x: 82, y: 24 }, { x: 153, y: 24 }, { x: 164, y: 34 },
      { x: 141, y: 44 }, { x: 130, y: 55 }, { x: 143, y: 63 },
      { x: 160, y: 58 }, { x: 168, y: 72 }, { x: 158, y: 87 },
      { x: 130, y: 101 }, { x: 114, y: 88 }, { x: 97, y: 82 },
      { x: 81, y: 92 }, { x: 64, y: 101 }, { x: 32, y: 94 },
      { x: 20, y: 81 }, { x: 42, y: 61 }, { x: 21, y: 44 },
      { x: 29, y: 31 }, { x: 57, y: 24 }, { x: 82, y: 24 }
    ];
    mapCtx.lineJoin = 'round';
    mapCtx.strokeStyle = '#000000';
    mapCtx.lineWidth = 12;
    mapCtx.beginPath();
    mapCtx.moveTo(points[0].x, points[0].y);
    for (var line = 1; line < points.length; line++) mapCtx.lineTo(points[line].x, points[line].y);
    mapCtx.stroke();
    mapCtx.strokeStyle = '#ffffff';
    mapCtx.lineWidth = 2;
    mapCtx.beginPath();
    mapCtx.moveTo(points[0].x, points[0].y);
    for (var inner = 1; inner < points.length; inner++) mapCtx.lineTo(points[inner].x, points[inner].y);
    mapCtx.stroke();

    mapCtx.strokeStyle = '#000000';
    mapCtx.lineWidth = 1;
    for (var row = 0; row < 4; row++) {
      for (var col = 0; col < 2; col++) {
        if ((row + col) % 2 === 0) {
          mapCtx.fillStyle = '#000000';
          mapCtx.fillRect(79 + col * 4, 17 + row * 4, 4, 4);
        }
      }
    }
    mapCtx.strokeStyle = '#000000';
    mapCtx.lineWidth = 2;
    mapCtx.beginPath();
    mapCtx.moveTo(77, 14);
    mapCtx.lineTo(77, 35);
    mapCtx.moveTo(89, 14);
    mapCtx.lineTo(89, 35);
    mapCtx.moveTo(76, 14);
    mapCtx.lineTo(90, 14);
    mapCtx.stroke();
    mapCtx.fillStyle = '#000000';
    mapCtx.font = 'bold 9px sans-serif';
    mapCtx.fillText('TRACK MAP', 6, 12);
    mapCtx.fillText('FINISH', 90, 15);

    function dotPos(dist) {
      var frac = (dist % LAP_LEN) / LAP_LEN;
      var lengths = [];
      var total = 0;
      for (var p = 0; p < points.length - 1; p++) {
        var len = Math.sqrt(Math.pow(points[p + 1].x - points[p].x, 2) + Math.pow(points[p + 1].y - points[p].y, 2));
        lengths.push(len);
        total += len;
      }
      var remaining = frac * total;
      for (var q = 0; q < lengths.length; q++) {
        if (remaining <= lengths[q]) {
          var t = remaining / lengths[q];
          return { x: points[q].x + (points[q + 1].x - points[q].x) * t, y: points[q].y + (points[q + 1].y - points[q].y) * t };
        }
        remaining -= lengths[q];
      }
      return points[0];
    }

    for (var i = 0; i < rivals.length; i++) {
      var rp = dotPos(rivals[i].dist);
      mapCtx.fillStyle = '#ffffff';
      mapCtx.strokeStyle = '#000000';
      mapCtx.lineWidth = 2;
      mapCtx.beginPath();
      mapCtx.arc(rp.x, rp.y, 5, 0, Math.PI * 2);
      mapCtx.fill();
      mapCtx.stroke();
    }

    var pp = dotPos(playerDist);
    mapCtx.fillStyle = '#ffffff';
    mapCtx.beginPath();
    mapCtx.arc(pp.x, pp.y, 5, 0, Math.PI * 2);
    mapCtx.fill();
    mapCtx.fillStyle = '#000000';
    mapCtx.beginPath();
    mapCtx.arc(pp.x, pp.y, 3, 0, Math.PI * 2);
    mapCtx.fill();
  }

  function drawScene() {
    var w = canvas.width;
    var h = canvas.height;
    var horizonY = 92;
    var horizonX = w / 2 + roadCurve * 80;
    var roadBottomW = 460;
    var roadTopW = 74;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, horizonY);

    function drawCloud(x, y, scale) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.fillStyle = '#e5e5e5';
      ctx.strokeStyle = '#999999';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-28, 7);
      ctx.bezierCurveTo(-39, 7, -38, -7, -27, -8);
      ctx.bezierCurveTo(-24, -23, -4, -24, 2, -11);
      ctx.bezierCurveTo(15, -19, 29, -10, 27, 1);
      ctx.bezierCurveTo(40, 3, 37, 12, 26, 12);
      ctx.lineTo(-27, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    var cloudCycle = 510;
    var cloudX1 = ((92 - sceneryOffset * 1.4) % cloudCycle + cloudCycle) % cloudCycle - 32;
    var cloudX2 = ((326 - sceneryOffset * 1.4) % cloudCycle + cloudCycle) % cloudCycle - 32;
    drawCloud(cloudX1, 31, 0.72);
    drawCloud(cloudX2, 57, 0.56);

    function drawTree(x, y, scale) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.fillStyle = '#bdbdbd';
      ctx.strokeStyle = '#777777';
      ctx.lineWidth = 1.5;
      ctx.fillRect(-3, -10, 6, 14);
      ctx.strokeRect(-3, -10, 6, 14);
      ctx.beginPath();
      ctx.moveTo(0, -43);
      ctx.lineTo(-16, -13);
      ctx.lineTo(-9, -13);
      ctx.lineTo(-21, 0);
      ctx.lineTo(21, 0);
      ctx.lineTo(9, -13);
      ctx.lineTo(16, -13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    var treeDrift = sceneryOffset * 1.8;
    var treeCycle = 620;
    var treePositions = [18, 183, 363, 548];
    for (var treeIndex = 0; treeIndex < treePositions.length; treeIndex++) {
      var treeX = ((treePositions[treeIndex] - treeDrift) % treeCycle + treeCycle) % treeCycle;
      if (treeX < w + 28) drawTree(treeX - 18, horizonY - 2, 0.62);
    }

    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(w, horizonY);
    ctx.stroke();

    ctx.fillStyle = '#efefef';
    ctx.fillRect(0, horizonY, w, h - horizonY);

    var slices = 10;
    for (var s = 0; s < slices; s++) {
      var z0 = s / slices;
      var z1 = (s + 1) / slices;
      var y0 = horizonY + z0 * z0 * (h - horizonY);
      var y1 = horizonY + z1 * z1 * (h - horizonY);
      var cx0 = horizonX + (w / 2 - horizonX) * z0;
      var cx1 = horizonX + (w / 2 - horizonX) * z1;
      var rw0 = roadTopW + (roadBottomW - roadTopW) * z0;
      var rw1 = roadTopW + (roadBottomW - roadTopW) * z1;

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(cx0 - rw0 / 2, y0);
      ctx.lineTo(cx0 + rw0 / 2, y0);
      ctx.lineTo(cx1 + rw1 / 2, y1);
      ctx.lineTo(cx1 - rw1 / 2, y1);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx0 - rw0 / 2, y0);
      ctx.lineTo(cx1 - rw1 / 2, y1);
      ctx.moveTo(cx0 + rw0 / 2, y0);
      ctx.lineTo(cx1 + rw1 / 2, y1);
      ctx.stroke();

      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (var laneMark = 0; laneMark < 4; laneMark++) {
        var laneOffset = (laneMark - 1.5) * 0.2;
        ctx.moveTo(cx0 + rw0 * laneOffset, y0);
        ctx.lineTo(cx1 + rw1 * laneOffset, y1);
      }
      ctx.stroke();
    }

    for (var rIdx = 0; rIdx < rivals.length; rIdx++) {
      var rv = rivals[rIdx];
      var diff = rv.dist - playerDist;
      if (diff > 1 && diff < 22) {
        var rz = 1 - (diff / 22);
        var ry = horizonY + rz * rz * (h - horizonY);
        var rcx = horizonX + (w / 2 - horizonX) * rz;
        var rrw = roadTopW + (roadBottomW - roadTopW) * rz;
        var rx = rcx + rv.lane * (rrw * 0.2);
        var rsz = 16 + rz * 34;
        var carW = rsz * 1.35;
        var carH = rsz * 1.35;
        ctx.fillStyle = '#000000';
        ctx.fillRect(rx - carW * 0.48, ry - carH * 0.12, carW * 0.19, carH * 0.5);
        ctx.fillRect(rx + carW * 0.29, ry - carH * 0.12, carW * 0.19, carH * 0.5);
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = Math.max(3, rsz * 0.13);
        ctx.beginPath();
        ctx.moveTo(rx - carW * 0.36, ry + carH * 0.38);
        ctx.lineTo(rx - carW * 0.42, ry - carH * 0.02);
        ctx.lineTo(rx - carW * 0.29, ry - carH * 0.38);
        ctx.lineTo(rx - carW * 0.18, ry - carH * 0.48);
        ctx.lineTo(rx + carW * 0.18, ry - carH * 0.48);
        ctx.lineTo(rx + carW * 0.29, ry - carH * 0.38);
        ctx.lineTo(rx + carW * 0.42, ry - carH * 0.02);
        ctx.lineTo(rx + carW * 0.36, ry + carH * 0.38);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.moveTo(rx - carW * 0.22, ry - carH * 0.1);
        ctx.lineTo(rx - carW * 0.16, ry - carH * 0.36);
        ctx.lineTo(rx + carW * 0.16, ry - carH * 0.36);
        ctx.lineTo(rx + carW * 0.22, ry - carH * 0.1);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#000000';
        ctx.fillRect(rx - carW * 0.32, ry + carH * 0.05, carW * 0.1, carH * 0.13);
        ctx.fillRect(rx + carW * 0.22, ry + carH * 0.05, carW * 0.1, carH * 0.13);
        ctx.fillRect(rx - carW * 0.25, ry + carH * 0.25, carW * 0.5, Math.max(2, carH * 0.06));
      }
    }

    items.sort(function (a, b) { return a.z - b.z; });
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var iz = it.z;
      var iy = horizonY + iz * iz * (h - horizonY);
      var icx = horizonX + (w / 2 - horizonX) * iz;
      var irw = roadTopW + (roadBottomW - roadTopW) * iz;
      var obstacleCenterLane = it.lane + (it.width - 1) / 2;
      var ix = icx + obstacleCenterLane * (irw * 0.2);
      var sz = 14 + iz * 38;

      if (it.type === 'cone') {
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.moveTo(ix, iy - sz * 1.2);
        ctx.lineTo(ix - sz * 0.8, iy);
        ctx.lineTo(ix + sz * 0.8, iy);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ix - sz * 0.52, iy - sz * 0.62, sz * 1.04, Math.max(4, sz * 0.24));
        ctx.fillStyle = '#000000';
        ctx.fillRect(ix - sz * 0.8, iy - 4, sz * 1.6, 7);
      } else if (it.type === 'barrier') {
        var barrierW = irw * 0.4;
        var barrierH = sz * 0.75;
        ctx.fillStyle = '#000000';
        ctx.fillRect(ix - barrierW / 2, iy - barrierH, barrierW, barrierH);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ix - barrierW * 0.42, iy - barrierH * 0.72, barrierW * 0.84, barrierH * 0.2);
        ctx.fillRect(ix - barrierW * 0.42, iy - barrierH * 0.3, barrierW * 0.84, barrierH * 0.2);
        ctx.fillStyle = '#000000';
        ctx.fillRect(ix - barrierW / 2 - 3, iy - 2, 6, 10);
        ctx.fillRect(ix + barrierW / 2 - 3, iy - 2, 6, 10);
      } else {
        var appleSize = sz * 0.68;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = Math.max(2, appleSize * 0.1);
        ctx.beginPath();
        ctx.moveTo(ix, iy - appleSize * 0.55);
        ctx.bezierCurveTo(ix - appleSize * 0.55, iy - appleSize * 0.85, ix - appleSize * 0.9, iy - appleSize * 0.35, ix - appleSize * 0.72, iy + appleSize * 0.15);
        ctx.bezierCurveTo(ix - appleSize * 0.56, iy + appleSize * 0.75, ix - appleSize * 0.12, iy + appleSize * 0.86, ix, iy + appleSize * 0.7);
        ctx.bezierCurveTo(ix + appleSize * 0.16, iy + appleSize * 0.86, ix + appleSize * 0.62, iy + appleSize * 0.72, ix + appleSize * 0.76, iy + appleSize * 0.12);
        ctx.bezierCurveTo(ix + appleSize * 0.9, iy - appleSize * 0.37, ix + appleSize * 0.46, iy - appleSize * 0.8, ix, iy - appleSize * 0.55);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = Math.max(2, appleSize * 0.09);
        ctx.beginPath();
        ctx.moveTo(ix, iy - appleSize * 0.48);
        ctx.quadraticCurveTo(ix - appleSize * 0.04, iy - appleSize * 0.72, ix + appleSize * 0.13, iy - appleSize * 0.86);
        ctx.stroke();
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.ellipse(ix + appleSize * 0.3, iy - appleSize * 0.78, appleSize * 0.18, appleSize * 0.09, -0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    var carX = w / 2 + carLane * 92 + carTilt * 10;
    var carY = h - 32;
    ctx.save();
    ctx.translate(carX, carY);
    ctx.rotate(carTilt * 0.14);

    ctx.fillStyle = '#000000';
    ctx.fillRect(-34, -22, 10, 18);
    ctx.fillRect(24, -22, 10, 18);
    ctx.fillRect(-38, 0, 12, 20);
    ctx.fillRect(26, 0, 12, 20);

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-24, 18);
    ctx.lineTo(-20, -20);
    ctx.lineTo(-10, -28);
    ctx.lineTo(10, -28);
    ctx.lineTo(20, -20);
    ctx.lineTo(24, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#000000';
    ctx.fillRect(-13, -16, 26, 12);
    ctx.fillRect(-4, 2, 8, 14);
    ctx.restore();

    if (stunTicks > 0 && state === 'RUNNING') {
      ctx.fillStyle = '#000000';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SLOW!', carX, carY - 38);
    }

    drawMiniMap();

    if (state !== 'RUNNING') {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 4;
      ctx.fillRect(w / 2 - 175, 112, 350, 82);
      ctx.strokeRect(w / 2 - 175, 112, 350, 82);
      ctx.fillStyle = '#000000';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (state === 'NO_STARS') {
        ctx.fillText('NEED 5 ★ TO RACE!', w / 2, 138);
        ctx.font = 'bold 15px sans-serif';
        ctx.fillText('Earn stars in Math or Writing first!', w / 2, 168);
      } else if (state === 'FINISHED') {
        if (finishRank === 1) {
          ctx.fillRect(w / 2 - 194, 100, 388, 108);
          ctx.strokeRect(w / 2 - 194, 100, 388, 108);
          ctx.fillStyle = '#000000';
          ctx.fillRect(w / 2 - 188, 106, 376, 96);
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 29px sans-serif';
          ctx.fillText('★ SUCCESS! ★', w / 2, 132);
          ctx.font = 'bold 18px sans-serif';
          ctx.fillText('1ST PLACE · ' + fruitsCollected + ' APPLES', w / 2, 170);
        } else {
          ctx.fillText('FINISH #' + finishRank + '! APPLES: ' + fruitsCollected, w / 2, 138);
          ctx.font = 'bold 15px sans-serif';
          ctx.fillText('Great race! Tap RETRY (5★)!', w / 2, 168);
        }
      } else if (state === 'PAUSED') {
        ctx.fillText('PAUSED', w / 2, 138);
        ctx.font = 'bold 15px sans-serif';
        ctx.fillText('Tap RESUME to continue!', w / 2, 168);
      } else {
        ctx.fillText('CIRCUIT RACER · 3 LAPS', w / 2, 138);
        ctx.font = 'bold 15px sans-serif';
        ctx.fillText('Beat 4 rivals! Costs 5 ★ per race.', w / 2, 168);
      }
    }
  }

  function step() {
    if (state !== 'RUNNING') return;
    tickCount++;

    roadCurve = 0;
    targetCurve = 0;
    if (tickCount % 3 === 0) sceneryOffset = (sceneryOffset + 4) % 700;

    var pSpeed = 2.25;
    if (stunTicks > 0) {
      pSpeed = 1.0;
      stunTicks--;
    } else if (boostTicks > 0) {
      pSpeed = 3.0;
      boostTicks--;
    }
    playerDist += pSpeed;

    for (var j = 0; j < rivals.length; j++) {
      rivals[j].dist += rivals[j].speed;
    }

    var speedStep = stunTicks > 0 ? 0.055 : 0.095;
    var nextItems = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      it.z += speedStep;
      var hitsPlayerLane = carLane >= it.lane && carLane < it.lane + it.width;
      if (it.z >= 0.84 && it.z <= 1.04 && hitsPlayerLane) {
        if (it.type === 'fruit') {
          boostTicks = 5;
          fruitsCollected++;
          continue;
        } else {
          stunTicks = 4;
          continue;
        }
      }
      if (it.z < 1.06) nextItems.push(it);
    }
    items = nextItems;

    if (tickCount % 9 === 0) spawnItem();
    carTilt = 0;

    if (playerDist >= TOTAL_DIST) {
      playerDist = TOTAL_DIST;
      state = 'FINISHED';
      finishRank = getPlayerRank();
      if (app.bestScore === 0 || finishRank < app.bestScore) {
        app.bestScore = finishRank;
        Storage.save(app);
      }
      stopLoop();
      updateHud();
      drawScene();
      return;
    }

    updateHud();
    drawScene();
  }

  function startLoop() {
    if (loopTimer) clearInterval(loopTimer);
    loopTimer = setInterval(step, 200);
  }

  function stopLoop() {
    if (loopTimer) {
      clearInterval(loopTimer);
      loopTimer = null;
    }
  }

  function steer(dir) {
    if (state !== 'RUNNING') return;
    carLane = Math.max(-2, Math.min(2, carLane + dir));
    carTilt = dir;
    drawScene();
  }

  function init() {
    resetRace();
    drawScene();

    leftBtn.addEventListener('click', function () { steer(-1); });
    rightBtn.addEventListener('click', function () { steer(1); });

    startBtn.addEventListener('click', function () {
      if (state === 'RUNNING') {
        state = 'PAUSED';
        stopLoop();
      } else if (state === 'PAUSED') {
        state = 'RUNNING';
        startLoop();
      } else {
        if (!app.testMode) {
          if (app.stars < RACE_COST) {
            state = 'NO_STARS';
            updateHud();
            drawScene();
            return;
          }
          app.stars -= RACE_COST;
          Storage.save(app);
          core.renderChrome();
        }
        resetRace();
        state = 'RUNNING';
        startLoop();
      }
      updateHud();
      drawScene();
    });

    window.addEventListener('keydown', function (e) {
      if (app.mode !== 'game') return;
      if (e.key === 'ArrowLeft') steer(-1);
      else if (e.key === 'ArrowRight') steer(1);
    });
  }

  function pause() {
    if (state === 'RUNNING') {
      state = 'PAUSED';
      stopLoop();
      updateHud();
      drawScene();
    }
  }

  function refresh() {
    updateHud();
    drawScene();
  }

  core.GameModule = { init: init, pause: pause, refresh: refresh };
})(window);
