(function (global) {
  'use strict';

  var core = global.KindleApp;
  var app = core.app;
  var Storage = core.Storage;

  var RACE_COST = 10;
  var TOTAL_LAPS = 3;

  var canvas = document.getElementById('kart-canvas');
  var ctx = canvas.getContext('2d');
  var leftBtn = document.getElementById('kart-left-btn');
  var rightBtn = document.getElementById('kart-right-btn');
  var itemBtn = document.getElementById('kart-item-btn');
  var startBtn = document.getElementById('kart-start-btn');

  /* Medium-length, gentle 14-waypoint circuit on 560x320 canvas */
  var TRACK_PTS = [
    { x: 160, y: 54 },
    { x: 400, y: 54 },
    { x: 505, y: 78 },
    { x: 515, y: 145 },
    { x: 445, y: 175 },
    { x: 425, y: 235 },
    { x: 495, y: 272 },
    { x: 375, y: 288 },
    { x: 160, y: 288 },
    { x: 60, y: 256 },
    { x: 52, y: 185 },
    { x: 112, y: 140 },
    { x: 112, y: 92 },
    { x: 120, y: 56 }
  ];
  var ROAD_HALF_W = 24;

  function itemButtonHtml(item) {
    if (item === 'MUSHROOM') {
      return '<svg viewBox="0 0 24 24" aria-hidden="true">' +
        '<path d="M4 13c0-5 3.5-9 8-9s8 4 8 9H4z" fill="#fff" stroke="#fff" stroke-width="1.5"/>' +
        '<circle cx="9" cy="9" r="1.8" fill="#000"/><circle cx="15" cy="9" r="1.8" fill="#000"/><circle cx="12" cy="6.5" r="1.4" fill="#000"/>' +
        '<rect x="9" y="13" width="6" height="7" rx="1.5" fill="#fff"/>' +
        '</svg><span>USE MUSHROOM (BOOST)</span>';
    }
    if (item === 'SHELL') {
      return '<svg viewBox="0 0 24 24" aria-hidden="true">' +
        '<ellipse cx="12" cy="13" rx="8" ry="6.5" fill="#fff"/>' +
        '<path d="M7 11l5-3 5 3v4l-5 3-5-3z" fill="none" stroke="#000" stroke-width="1.8"/>' +
        '</svg><span>USE SHELL (ATTACK)</span>';
    }
    if (item === 'BANANA') {
      return '<svg viewBox="0 0 24 24" aria-hidden="true">' +
        '<path d="M5 17c4-8 10-8 14 0-4-2-10-2-14 0z" fill="#fff"/>' +
        '<path d="M12 6v5" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>' +
        '</svg><span>DROP BANANA (TRAP)</span>';
    }
    if (item === 'STAR') {
      return '<svg viewBox="0 0 24 24" aria-hidden="true">' +
        '<path d="M12 3l2.6 5.6 6.2.8-4.5 4.3 1.1 6.1L12 17l-5.4 2.8 1.1-6.1-4.5-4.3 6.2-.8z" fill="#fff"/>' +
        '</svg><span>USE STAR (TURBO)</span>';
    }
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<rect x="4" y="4" width="16" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2"/>' +
      '<text x="12" y="16" text-anchor="middle" font-size="12" font-weight="900" fill="currentColor">?</text>' +
      '</svg><span>ITEM (HIT [?] BOX)</span>';
  }

  var state = 'IDLE'; /* IDLE | COUNTDOWN | RUNNING | PAUSED | FINISHED | NO_STARS */
  var loopTimer = null;
  var tickCount = 0;
  var countdownVal = 3;

  var steerDir = 0;
  var player = {
    x: 175, y: 48, angle: 0, speed: 0,
    wp: 1, lap: 1, progress: 0,
    coins: 0, heldItem: null,
    boostTicks: 0, starTicks: 0, spinTicks: 0,
    driftTicks: 0, bumpTicks: 0
  };

  var rivals = [];
  var itemBoxes = [];
  var boostPads = [];
  var trackCoins = [];
  var hazards = []; /* { x, y, type: 'banana' } */
  var shells = [];  /* { x, y, vx, vy, wp, life } */
  var finishRank = 5;

  function dist2(ax, ay, bx, by) {
    var dx = ax - bx;
    var dy = ay - by;
    return dx * dx + dy * dy;
  }

  function normAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function pointOnSegmentDist(px, py, ax, ay, bx, by) {
    var vx = bx - ax;
    var vy = by - ay;
    var len2 = vx * vx + vy * vy;
    if (len2 === 0) return Math.sqrt(dist2(px, py, ax, ay));
    var t = ((px - ax) * vx + (py - ay) * vy) / len2;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    var cx = ax + t * vx;
    var cy = ay + t * vy;
    return Math.sqrt(dist2(px, py, cx, cy));
  }

  function nearestTrackInfo(px, py) {
    var bestDist = Infinity;
    var best = { dist: 0, cx: px, cy: py, segIdx: 0, tangentAngle: 0, nx: 0, ny: 0 };
    for (var i = 0; i < TRACK_PTS.length; i++) {
      var a = TRACK_PTS[i];
      var b = TRACK_PTS[(i + 1) % TRACK_PTS.length];
      var vx = b.x - a.x;
      var vy = b.y - a.y;
      var len2 = vx * vx + vy * vy;
      var t = len2 === 0 ? 0 : ((px - a.x) * vx + (py - a.y) * vy) / len2;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
      var cx = a.x + t * vx;
      var cy = a.y + t * vy;
      var dx = px - cx;
      var dy = py - cy;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < bestDist) {
        bestDist = d;
        best = {
          dist: d,
          cx: cx,
          cy: cy,
          segIdx: i,
          tangentAngle: Math.atan2(vy, vx),
          nx: d > 0.001 ? dx / d : 0,
          ny: d > 0.001 ? dy / d : 0
        };
      }
    }
    return best;
  }

  function isOnRoad(px, py) {
    return nearestTrackInfo(px, py).dist <= ROAD_HALF_W;
  }

  function segMidpoint(idx, offsetPerp) {
    var a = TRACK_PTS[idx % TRACK_PTS.length];
    var b = TRACK_PTS[(idx + 1) % TRACK_PTS.length];
    var dx = b.x - a.x;
    var dy = b.y - a.y;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var nx = -dy / len;
    var ny = dx / len;
    return {
      x: (a.x + b.x) / 2 + nx * (offsetPerp || 0),
      y: (a.y + b.y) / 2 + ny * (offsetPerp || 0),
      angle: Math.atan2(dy, dx)
    };
  }

  function resetRace() {
    tickCount = 0;
    countdownVal = 3;
    finishRank = 5;
    steerDir = 0;

    var startPt = TRACK_PTS[0];
    var nextPt = TRACK_PTS[1];
    var startAngle = Math.atan2(nextPt.y - startPt.y, nextPt.x - startPt.x);

    player = {
      x: startPt.x - 16, y: startPt.y + 8, angle: startAngle, speed: 0,
      wp: 1, lap: 1, progress: 0,
      coins: 0, heldItem: null,
      boostTicks: 0, starTicks: 0, spinTicks: 0,
      driftTicks: 0, bumpTicks: 0
    };

    rivals = [
      { id: 'M', x: startPt.x - 14, y: startPt.y - 8, angle: startAngle, wp: 1, lap: 1, progress: 2, baseSpeed: 6.4, spinTicks: 0, offset: -6 },
      { id: 'L', x: startPt.x - 26, y: startPt.y + 8, angle: startAngle, wp: 1, lap: 1, progress: 1, baseSpeed: 6.1, spinTicks: 0, offset: 6 },
      { id: 'P', x: startPt.x - 28, y: startPt.y - 8, angle: startAngle, wp: 1, lap: 1, progress: 1, baseSpeed: 5.8, spinTicks: 0, offset: -4 },
      { id: 'T', x: startPt.x - 40, y: startPt.y, angle: startAngle, wp: 1, lap: 1, progress: 0, baseSpeed: 5.5, spinTicks: 0, offset: 4 }
    ];

    /* Rows of [?] Item Boxes like Mario Kart */
    itemBoxes = [];
    var boxSegs = [2, 6, 10];
    for (var b = 0; b < boxSegs.length; b++) {
      var offsets = [-11, 0, 11];
      for (var o = 0; o < offsets.length; o++) {
        var pos = segMidpoint(boxSegs[b], offsets[o]);
        itemBoxes.push({ x: pos.x, y: pos.y, cooldown: 0 });
      }
    }

    /* Boost Pads (>>>) */
    boostPads = [];
    var padSegs = [0, 7];
    for (var p = 0; p < padSegs.length; p++) {
      var padPos = segMidpoint(padSegs[p], 0);
      boostPads.push({ x: padPos.x, y: padPos.y, angle: padPos.angle });
    }

    /* Coins on corners */
    trackCoins = [];
    var coinSegs = [1, 3, 5, 8, 9, 11];
    for (var c = 0; c < coinSegs.length; c++) {
      var cp = segMidpoint(coinSegs[c], (c % 2 === 0 ? -7 : 7));
      trackCoins.push({ x: cp.x, y: cp.y, cooldown: 0 });
    }

    hazards = [];
    shells = [];
    updateHud();
  }

  function liveProgress(entity) {
    var target = TRACK_PTS[entity.wp];
    var prev = TRACK_PTS[(entity.wp - 1 + TRACK_PTS.length) % TRACK_PTS.length];
    var segLen = Math.sqrt(dist2(prev.x, prev.y, target.x, target.y)) || 1;
    var rem = Math.sqrt(dist2(entity.x, entity.y, target.x, target.y));
    var frac = Math.max(0, Math.min(0.99, 1 - rem / segLen));
    return entity.progress + frac;
  }

  function getPlayerRank() {
    var pScore = liveProgress(player);
    var ahead = 0;
    for (var i = 0; i < rivals.length; i++) {
      if (liveProgress(rivals[i]) > pScore) ahead++;
    }
    return ahead + 1;
  }

  function updateHud() {
    if (itemBtn) {
      itemBtn.disabled = state !== 'RUNNING' || !player.heldItem;
      itemBtn.innerHTML = itemButtonHtml(player.heldItem);
    }

    var costLabel = app.testMode ? 'TEST' : (RACE_COST + '★');
    if (state === 'RUNNING' || state === 'COUNTDOWN') startBtn.textContent = 'PAUSE';
    else if (state === 'PAUSED') startBtn.textContent = 'RESUME';
    else if (state === 'FINISHED') startBtn.textContent = 'RETRY (' + costLabel + ')';
    else startBtn.textContent = 'START (' + costLabel + ')';
  }

  function useItem() {
    if (state !== 'RUNNING' || !player.heldItem) return;
    var item = player.heldItem;
    player.heldItem = null;

    if (item === 'MUSHROOM') {
      player.boostTicks = 9;
    } else if (item === 'STAR') {
      player.starTicks = 14;
      player.boostTicks = 14;
    } else if (item === 'BANANA') {
      hazards.push({
        x: player.x - Math.cos(player.angle) * 20,
        y: player.y - Math.sin(player.angle) * 20,
        type: 'banana'
      });
    } else if (item === 'SHELL') {
      shells.push({
        x: player.x + Math.cos(player.angle) * 18,
        y: player.y + Math.sin(player.angle) * 18,
        vx: Math.cos(player.angle) * 14,
        vy: Math.sin(player.angle) * 14,
        life: 24
      });
    }
    updateHud();
    drawScene();
  }

  function steer(dir) {
    if (state !== 'RUNNING') return;
    player.angle = normAngle(player.angle + dir * 0.48);
    player.driftTicks = 2;
    steerDir = dir;

    /* If against a guardrail and steering inward, immediately unstick from wall */
    var wallLimit = ROAD_HALF_W - 6;
    var info = nearestTrackInfo(player.x, player.y);
    if (info.dist >= wallLimit - 2) {
      var outwardDot = Math.cos(player.angle) * info.nx + Math.sin(player.angle) * info.ny;
      if (outwardDot < 0.25) {
        player.x -= info.nx * 3;
        player.y -= info.ny * 3;
        player.bumpTicks = 0;
      }
    }
    drawScene();
  }

  function drawDriverPortrait() {
    ctx.save();
    /* Portrait card in top-left corner outside the track */
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.fillRect(6, 6, 64, 62);
    ctx.strokeRect(6, 6, 64, 62);

    /* Ears & sideburns */
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(21, 31, 4.5, 0, Math.PI * 2);
    ctx.arc(55, 31, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    /* Face (jaw + cheeks) */
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(38, 31, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    /* Sideburns */
    ctx.fillStyle = '#000000';
    ctx.fillRect(22, 23, 4, 9);
    ctx.fillRect(50, 23, 4, 9);

    /* Iconic Cap + curved visor overlapping forehead */
    ctx.fillStyle = '#333333';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(38, 22, 16.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    /* White badge with bold M */
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(38, 15.5, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('M', 38, 16);

    /* Curved cap brim */
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.moveTo(21, 23);
    ctx.quadraticCurveTo(38, 18, 55, 23);
    ctx.quadraticCurveTo(38, 25, 21, 23);
    ctx.fill();

    /* Tall Mario-style oval eyes with shine */
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.ellipse(32.5, 27.5, 2.2, 3.6, 0, 0, Math.PI * 2);
    ctx.ellipse(43.5, 27.5, 2.2, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(32, 26.2, 0.9, 0, Math.PI * 2);
    ctx.arc(43, 26.2, 0.9, 0, Math.PI * 2);
    ctx.fill();

    /* Classic 4-bump bushy mustache */
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(29, 36.5, 3.4, 0, Math.PI * 2);
    ctx.arc(34.5, 37.5, 3.6, 0, Math.PI * 2);
    ctx.arc(41.5, 37.5, 3.6, 0, Math.PI * 2);
    ctx.arc(47, 36.5, 3.4, 0, Math.PI * 2);
    ctx.fill();

    /* Big round Mario nose sitting on top of mustache */
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(38, 33, 5.2, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    /* Steering wheel + gloved hands (tilts when turning!) */
    ctx.save();
    ctx.translate(38, 56);
    ctx.rotate(steerDir * 0.45);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(9, 0);
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 9);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(-9, -2, 3, 0, Math.PI * 2);
    ctx.arc(9, -2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  function drawKartSprite(x, y, angle, label, isPlayer, isStar, isSpin) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(isSpin ? angle + (tickCount % 4) * 1.5 : angle);

    /* 4 Kart Wheels */
    ctx.fillStyle = '#000000';
    ctx.fillRect(-10, -10, 6, 4);
    ctx.fillRect(4, -10, 6, 4);
    ctx.fillRect(-10, 6, 6, 4);
    ctx.fillRect(4, 6, 6, 4);

    /* Kart Chassis */
    ctx.fillStyle = (isPlayer && isStar) || isPlayer ? '#000000' : '#ffffff';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-11, -7);
    ctx.lineTo(7, -7);
    ctx.lineTo(13, 0);
    ctx.lineTo(7, 7);
    ctx.lineTo(-11, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    /* Driver Cap / Helmet */
    ctx.fillStyle = isPlayer ? '#ffffff' : '#000000';
    ctx.beginPath();
    ctx.arc(-1, 0, 4.8, 0, Math.PI * 2);
    ctx.fill();

    if (!isPlayer && label) {
      var camAngle = (state !== 'IDLE') ? (-player.angle - Math.PI / 2) : 0;
      ctx.rotate(-angle - camAngle);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 0);
    }
    ctx.restore();
  }

  function drawMiniMap() {
    var mx = canvas.width - 102;
    var my = 6;
    var mw = 96;
    var mh = 56;
    var sx = mw / canvas.width;
    var sy = mh / canvas.height;

    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2.5;
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeRect(mx, my, mw, mh);

    ctx.beginPath();
    ctx.moveTo(mx + TRACK_PTS[0].x * sx, my + TRACK_PTS[0].y * sy);
    for (var i = 1; i < TRACK_PTS.length; i++) {
      ctx.lineTo(mx + TRACK_PTS[i].x * sx, my + TRACK_PTS[i].y * sy);
    }
    ctx.closePath();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    for (var r = 0; r < rivals.length; r++) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(mx + rivals[r].x * sx, my + rivals[r].y * sy, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(mx + player.x * sx, my + player.y * sy, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawScene() {
    var w = canvas.width;
    var h = canvas.height;
    var useChaseCam = state !== 'IDLE';

    /* Grass Background */
    ctx.fillStyle = '#e8e8e8';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    if (useChaseCam) {
      /* Rotate world so player's kart ALWAYS points UP: LEFT is always left, RIGHT is always right! */
      ctx.translate(w / 2, h * 0.72);
      ctx.scale(1.5, 1.5);
      ctx.rotate(-player.angle - Math.PI / 2);
      ctx.translate(-player.x, -player.y);
    }

    /* Decorative trackside trees */
    ctx.fillStyle = '#bdbdbd';
    ctx.strokeStyle = '#555555';
    ctx.lineWidth = 1.5;
    var trees = [[538, 30], [250, 128], [220, 200], [542, 294], [24, 294]];
    for (var tr = 0; tr < trees.length; tr++) {
      ctx.beginPath();
      ctx.arc(trees[tr][0], trees[tr][1], 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    /* Guardrail Outer Fence & Mario-Kart Striped Curbs */
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(TRACK_PTS[0].x, TRACK_PTS[0].y);
    for (var i = 1; i < TRACK_PTS.length; i++) ctx.lineTo(TRACK_PTS[i].x, TRACK_PTS[i].y);
    ctx.closePath();

    /* Outer solid guardrail barrier */
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = ROAD_HALF_W * 2 + 16;
    ctx.stroke();

    /* Fence post notches along the guardrail */
    ctx.setLineDash([4, 10]);
    ctx.strokeStyle = '#d4d4d4';
    ctx.lineWidth = ROAD_HALF_W * 2 + 12;
    ctx.stroke();
    ctx.setLineDash([]);

    /* Striped black/white curb inside the guardrail */
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = ROAD_HALF_W * 2 + 8;
    ctx.stroke();

    ctx.setLineDash([12, 12]);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = ROAD_HALF_W * 2 + 4;
    ctx.stroke();
    ctx.setLineDash([]);

    /* Road Asphalt */
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = ROAD_HALF_W * 2;
    ctx.stroke();

    /* Subtle Center Dashed Racing Line */
    ctx.setLineDash([8, 10]);
    ctx.strokeStyle = '#c8c8c8';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);

    /* Checkered Start/Finish Line */
    var sx = TRACK_PTS[0].x;
    var sy = TRACK_PTS[0].y;
    for (var r = 0; r < 5; r++) {
      for (var c = 0; c < 2; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#000000' : '#ffffff';
        ctx.fillRect(sx - 4 + c * 4, sy - ROAD_HALF_W + 1 + r * 8, 4, 8);
      }
    }
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx - 4, sy - ROAD_HALF_W + 1, 8, 40);

    /* Boost Pads (>>>) */
    for (var bp = 0; bp < boostPads.length; bp++) {
      var pad = boostPads[bp];
      ctx.save();
      ctx.translate(pad.x, pad.y);
      ctx.rotate(pad.angle);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-6, -7); ctx.lineTo(0, 0); ctx.lineTo(-6, 7);
      ctx.moveTo(1, -7); ctx.lineTo(7, 0); ctx.lineTo(1, 7);
      ctx.stroke();
      ctx.restore();
    }

    /* Coins */
    for (var cn = 0; cn < trackCoins.length; cn++) {
      var coin = trackCoins[cn];
      if (coin.cooldown > 0) continue;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(coin.x, coin.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    /* [?] Item Boxes */
    for (var ib = 0; ib < itemBoxes.length; ib++) {
      var box = itemBoxes[ib];
      if (box.cooldown > 0) continue;
      ctx.fillStyle = '#000000';
      ctx.fillRect(box.x - 6, box.y - 6, 12, 12);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', box.x, box.y + 0.5);
    }

    /* Dropped Bananas */
    for (var hz = 0; hz < hazards.length; hz++) {
      var hzd = hazards[hz];
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hzd.x - 6, hzd.y + 4);
      ctx.quadraticCurveTo(hzd.x, hzd.y - 8, hzd.x + 6, hzd.y + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    /* Fired Shells */
    for (var sh = 0; sh < shells.length; sh++) {
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(shells[sh].x, shells[sh].y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    /* Rivals & Player Karts */
    for (var rv = 0; rv < rivals.length; rv++) {
      var rObj = rivals[rv];
      drawKartSprite(rObj.x, rObj.y, rObj.angle, rObj.id, false, false, rObj.spinTicks > 0);
    }
    drawKartSprite(player.x, player.y, player.angle, 'YOU', true, player.starTicks > 0, player.spinTicks > 0);
    ctx.restore();

    drawDriverPortrait();
    if (useChaseCam) drawMiniMap();

    /* Compact HUD bar inside the map next to the driver portrait */
    var lapShown = Math.min(TOTAL_LAPS, player.lap);
    var rank = getPlayerRank();
    var isFirst = rank === 1 && state === 'RUNNING';
    ctx.save();
    ctx.fillStyle = isFirst ? '#000000' : '#ffffff';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2.5;
    ctx.fillRect(76, 6, 266, 21);
    ctx.strokeRect(76, 6, 266, 21);
    ctx.fillStyle = isFirst ? '#ffffff' : '#000000';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LAP: ' + lapShown + '/' + TOTAL_LAPS + '  |  PLACE: ' + rank + '/5  |  COINS: ' + player.coins, 209, 17);
    ctx.restore();

    /* Status Banners (upright above player's kart) */
    var bannerX = useChaseCam ? w / 2 : player.x;
    var bannerY = useChaseCam ? h * 0.72 - 30 : player.y - 16;
    if (player.spinTicks > 0 && state === 'RUNNING') {
      ctx.fillStyle = '#000000';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SPIN!', bannerX, bannerY);
    } else if (player.bumpTicks > 0 && state === 'RUNNING') {
      ctx.fillStyle = '#000000';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BUMP!', bannerX, bannerY);
    } else if (player.starTicks > 0 && state === 'RUNNING') {
      ctx.fillStyle = '#000000';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★ STAR!', bannerX, bannerY);
    } else if (player.boostTicks > 0 && state === 'RUNNING') {
      ctx.fillStyle = '#000000';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TURBO!', bannerX, bannerY);
    }

    if (state === 'COUNTDOWN') {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 4;
      ctx.fillRect(w / 2 - 90, h / 2 - 36, 180, 72);
      ctx.strokeRect(w / 2 - 90, h / 2 - 36, 180, 72);
      ctx.fillStyle = '#000000';
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(countdownVal > 0 ? String(countdownVal) : 'GO!', w / 2, h / 2);
    } else if (state !== 'RUNNING') {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 4;
      ctx.fillRect(w / 2 - 175, h / 2 - 42, 350, 84);
      ctx.strokeRect(w / 2 - 175, h / 2 - 42, 350, 84);
      ctx.fillStyle = '#000000';
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (state === 'NO_STARS') {
        ctx.fillText('NEED ' + RACE_COST + ' ★ TO RACE!', w / 2, h / 2 - 12);
        ctx.font = 'bold 14px sans-serif';
        ctx.fillText('Earn stars in Math or Writing first!', w / 2, h / 2 + 18);
      } else if (state === 'FINISHED') {
        ctx.fillText(finishRank === 1 ? '★ MARIO-KART CHAMP! ★' : 'FINISHED #' + finishRank + ' / 5!', w / 2, h / 2 - 12);
        ctx.font = 'bold 14px sans-serif';
        ctx.fillText('Coins: ' + player.coins + ' · Tap RETRY (' + RACE_COST + '★)!', w / 2, h / 2 + 18);
      } else if (state === 'PAUSED') {
        ctx.fillText('PAUSED', w / 2, h / 2 - 12);
        ctx.font = 'bold 14px sans-serif';
        ctx.fillText('Tap RESUME to keep racing!', w / 2, h / 2 + 18);
      } else {
        ctx.fillText('MARIO-STYLE KART · 3 LAPS', w / 2, h / 2 - 12);
        ctx.font = 'bold 14px sans-serif';
        ctx.fillText('Steer corners, grab [?] & coins! (' + RACE_COST + '★)', w / 2, h / 2 + 18);
      }
    }
  }

  function advanceAlongWaypoints(entity, spd, isPlayer) {
    entity.x += Math.cos(entity.angle) * spd;
    entity.y += Math.sin(entity.angle) * spd;

    /* Keep inside canvas bounds */
    entity.x = Math.max(16, Math.min(canvas.width - 16, entity.x));
    entity.y = Math.max(16, Math.min(canvas.height - 16, entity.y));

    var target = TRACK_PTS[entity.wp];
    var tx = target.x + (entity.offset || 0);
    var ty = target.y + (entity.offset || 0);

    if (!isPlayer) {
      var desired = Math.atan2(ty - entity.y, tx - entity.x);
      var diff = normAngle(desired - entity.angle);
      entity.angle = normAngle(entity.angle + diff * 0.45);
    } else {
      /* Guardrail collision: block kart from crossing outside the track fence */
      var wallLimit = ROAD_HALF_W - 6;
      var info = nearestTrackInfo(entity.x, entity.y);
      if (info.dist > wallLimit) {
        entity.x = info.cx + info.nx * (wallLimit - 2);
        entity.y = info.cy + info.ny * (wallLimit - 2);
        /* Only deflect along track tangent if nose is pointing outward into the fence */
        var outwardDot = Math.cos(entity.angle) * info.nx + Math.sin(entity.angle) * info.ny;
        if (outwardDot > 0) {
          var tDiff = normAngle(info.tangentAngle - entity.angle);
          entity.angle = normAngle(entity.angle + tDiff * 0.45);
        }
        entity.bumpTicks = 2;
      }
    }

    if (dist2(entity.x, entity.y, target.x, target.y) <= 26 * 26) {
      entity.wp = (entity.wp + 1) % TRACK_PTS.length;
      entity.progress += 1;
      if (entity.wp === 1) {
        entity.lap += 1;
      }
    }
  }

  function step() {
    tickCount++;
    if (state === 'COUNTDOWN') {
      if (tickCount % 4 === 0) {
        countdownVal--;
        if (countdownVal < 0) {
          state = 'RUNNING';
        }
      }
      updateHud();
      drawScene();
      return;
    }

    if (state !== 'RUNNING') return;

    var spd = 7.4 + Math.min(1.5, player.coins * 0.15);
    if (player.spinTicks > 0) {
      spd = 2.0;
      player.spinTicks--;
    } else if (player.bumpTicks > 0) {
      spd = 4.2;
      player.bumpTicks--;
    } else if (player.boostTicks > 0 || player.starTicks > 0) {
      spd = 11.2;
    }
    if (player.boostTicks > 0) player.boostTicks--;
    if (player.starTicks > 0) player.starTicks--;
    if (player.driftTicks > 0) player.driftTicks--;

    advanceAlongWaypoints(player, spd, true);

    /* Advance 4 rivals */
    for (var i = 0; i < rivals.length; i++) {
      var rObj = rivals[i];
      var rSpd = rObj.spinTicks > 0 ? 1.8 : rObj.baseSpeed;
      if (rObj.spinTicks > 0) rObj.spinTicks--;
      advanceAlongWaypoints(rObj, rSpd, false);

      /* Star power bumps rivals */
      if (player.starTicks > 0 && dist2(player.x, player.y, rObj.x, rObj.y) < 18 * 18) {
        rObj.spinTicks = 8;
      }
    }

    /* Item Boxes */
    for (var ib = 0; ib < itemBoxes.length; ib++) {
      var box = itemBoxes[ib];
      if (box.cooldown > 0) { box.cooldown--; continue; }
      if (dist2(player.x, player.y, box.x, box.y) < 18 * 18) {
        box.cooldown = 18;
        if (!player.heldItem) {
          var pool = ['MUSHROOM', 'SHELL', 'BANANA', 'STAR'];
          player.heldItem = pool[Math.floor(Math.random() * pool.length)];
        }
      }
    }

    /* Boost Pads */
    for (var bp = 0; bp < boostPads.length; bp++) {
      if (dist2(player.x, player.y, boostPads[bp].x, boostPads[bp].y) < 18 * 18) {
        player.boostTicks = Math.max(player.boostTicks, 6);
      }
    }

    /* Coins */
    for (var cn = 0; cn < trackCoins.length; cn++) {
      var coin = trackCoins[cn];
      if (coin.cooldown > 0) { coin.cooldown--; continue; }
      if (dist2(player.x, player.y, coin.x, coin.y) < 16 * 16) {
        coin.cooldown = 25;
        player.coins = Math.min(10, player.coins + 1);
      }
    }

    /* Hazards (Banana peels) */
    var nextHazards = [];
    for (var hz = 0; hz < hazards.length; hz++) {
      var hzd = hazards[hz];
      var hit = false;
      for (var r2 = 0; r2 < rivals.length; r2++) {
        if (dist2(rivals[r2].x, rivals[r2].y, hzd.x, hzd.y) < 15 * 15) {
          rivals[r2].spinTicks = 8;
          hit = true;
          break;
        }
      }
      if (!hit) nextHazards.push(hzd);
    }
    hazards = nextHazards;

    /* Fired Shells */
    var nextShells = [];
    for (var sh = 0; sh < shells.length; sh++) {
      var sObj = shells[sh];
      sObj.x += sObj.vx;
      sObj.y += sObj.vy;
      sObj.life--;
      var hitRival = false;
      for (var r3 = 0; r3 < rivals.length; r3++) {
        if (dist2(rivals[r3].x, rivals[r3].y, sObj.x, sObj.y) < 18 * 18) {
          rivals[r3].spinTicks = 9;
          hitRival = true;
          break;
        }
      }
      if (!hitRival && sObj.life > 0 && sObj.x > 0 && sObj.x < canvas.width && sObj.y > 0 && sObj.y < canvas.height) {
        nextShells.push(sObj);
      }
    }
    shells = nextShells;
    if (player.driftTicks <= 0) steerDir = 0;

    /* Finish Check */
    if (player.lap > TOTAL_LAPS) {
      state = 'FINISHED';
      finishRank = getPlayerRank();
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

  function init() {
    resetRace();
    drawScene();
    leftBtn.addEventListener('click', function () { steer(-1); });
    rightBtn.addEventListener('click', function () { steer(1); });
    itemBtn.addEventListener('click', useItem);
    startBtn.addEventListener('click', function () {
      if (state === 'RUNNING' || state === 'COUNTDOWN') {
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
        state = 'COUNTDOWN';
        startLoop();
      }
      updateHud();
      drawScene();
    });

    window.addEventListener('keydown', function (e) {
      if (app.mode !== 'game' || state !== 'RUNNING') return;
      if (e.key === 'ArrowLeft') steer(-1);
      else if (e.key === 'ArrowRight') steer(1);
      else if (e.key === ' ') useItem();
    });
  }

  function pause() {
    if (state === 'RUNNING' || state === 'COUNTDOWN') {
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

  core.KartModule = { init: init, pause: pause, refresh: refresh };
})(window);
