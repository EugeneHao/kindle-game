(function (global) {
  'use strict';

  var core = global.KindleApp;

  function pieceSvg(kind, isWhite) {
    var fill = isWhite ? '#ffffff' : '#111111';
    var stroke = isWhite ? '#000000' : '#ffffff';
    var base = 'stroke="' + stroke + '" stroke-width="' + (isWhite ? '2.2' : '1.8') + '" stroke-linejoin="round" stroke-linecap="round"';
    var body = '';
    if (kind === 'P') {
      body = '<circle cx="20" cy="12" r="5.2" fill="' + fill + '" ' + base + '/>' +
        '<path d="M14.5 18.5h11M16 19c0 5-4 8-5 12h18c-1-4-5-7-5-12" fill="' + fill + '" ' + base + '/>' +
        '<rect x="10" y="31" width="20" height="4" rx="1.5" fill="' + fill + '" ' + base + '/>';
    } else if (kind === 'R') {
      body = '<path d="M11 8h4v4h3V8h4v4h3V8h4v8l-3 3v11H14V19l-3-3V8z" fill="' + fill + '" ' + base + '/>' +
        '<rect x="10" y="30" width="20" height="4.5" rx="1.5" fill="' + fill + '" ' + base + '/>';
    } else if (kind === 'N') {
      body = '<path d="M12 30l2-7c0-3-4-3.5-5.5-6-1-1.8.5-4.5 4.5-6.5L14.5 5l3.5 3.5L20 5l1.5 3.5C27 10 30 16.5 28 30H12z" fill="' + fill + '" ' + base + '/>' +
        '<circle cx="15.5" cy="13.5" r="1.4" fill="' + stroke + '"/>' +
        '<path d="M24 14c1.5 3 1.5 8 1 13" stroke="' + stroke + '" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
        '<rect x="10" y="30" width="20" height="4.5" rx="1.5" fill="' + fill + '" ' + base + '/>';
    } else if (kind === 'B') {
      body = '<circle cx="20" cy="6.5" r="2.6" fill="' + fill + '" ' + base + '/>' +
        '<path d="M20 9.5c-6.5 4-8 11-5 17.5h10c3-6.5 1.5-13.5-5-17.5z" fill="' + fill + '" ' + base + '/>' +
        '<path d="M16.5 15l6.5 6.5" stroke="' + stroke + '" stroke-width="2.1" stroke-linecap="round"/>' +
        '<path d="M13 27h14" stroke="' + stroke + '" stroke-width="2" stroke-linecap="round"/>' +
        '<rect x="10" y="30" width="20" height="4.5" rx="1.5" fill="' + fill + '" ' + base + '/>';
    } else if (kind === 'Q') {
      body = '<circle cx="8" cy="12" r="2" fill="' + fill + '" ' + base + '/>' +
        '<circle cx="14" cy="9" r="2" fill="' + fill + '" ' + base + '/>' +
        '<circle cx="20" cy="8" r="2.2" fill="' + fill + '" ' + base + '/>' +
        '<circle cx="26" cy="9" r="2" fill="' + fill + '" ' + base + '/>' +
        '<circle cx="32" cy="12" r="2" fill="' + fill + '" ' + base + '/>' +
        '<path d="M9 14l4.5 13h13L31 14l-5.5 6-5.5-9-5.5 9L9 14z" fill="' + fill + '" ' + base + '/>' +
        '<rect x="10" y="30" width="20" height="4.5" rx="1.5" fill="' + fill + '" ' + base + '/>';
    } else if (kind === 'K') {
      var crossSvg = isWhite
        ? '<path d="M20 4.5v6.5M17 7.5h6" stroke="#000000" stroke-width="2.6" stroke-linecap="round"/>'
        : '<path d="M20 4.5v6.5M17 7.5h6" stroke="#ffffff" stroke-width="4.4" stroke-linecap="round"/>' +
          '<path d="M20 4.5v6.5M17 7.5h6" stroke="#111111" stroke-width="2.4" stroke-linecap="round"/>';
      body = crossSvg +
        '<path d="M12.5 28L10 18c-1-3.5 2-6 5.5-5l4.5 3.5L24.5 13c3.5-1 6.5 1.5 5.5 5L27.5 28h-15z" fill="' + fill + '" ' + base + '/>' +
        '<path d="M20 16.5V28" stroke="' + stroke + '" stroke-width="1.8"/>' +
        '<rect x="10" y="30" width="20" height="4.5" rx="1.5" fill="' + fill + '" ' + base + '/>';
    }
    return '<svg viewBox="0 0 40 40" aria-hidden="true">' + body + '</svg>';
  }

  var pieceNames = { P: 'Pawn', N: 'Knight', B: 'Bishop', R: 'Rook', Q: 'Queen', K: 'King' };
  var rules = {
    P: 'Moves forward 1 square (or 2 from its start). Reaches the top to become a Queen!',
    N: 'Moves in an L: 2 squares one way, then 1 sideways. It can jump.',
    B: 'Slides diagonally any distance. It cannot jump over pieces.',
    R: 'Slides straight any distance. It cannot jump over pieces.',
    Q: 'Slides straight or diagonally any distance. It cannot jump.',
    K: 'Moves 1 square in any direction. Keep your king safe.'
  };
  var starts = { P: { x: 4, y: 6 }, N: { x: 3, y: 4 }, B: { x: 3, y: 4 }, R: { x: 3, y: 4 }, Q: { x: 3, y: 4 }, K: { x: 3, y: 4 } };

  function buildCheckmatePuzzles() {
    var list = [];
    function add(title, pieces, fx, fy, tx, ty) {
      list.push({ title: title, pieces: pieces, from: { x: fx, y: fy }, to: { x: tx, y: ty } });
    }
    function p(kind, white, x, y) { return { kind: kind, white: white, x: x, y: y }; }

    /* 1. Queen + King Edge Mates (20) */
    var qkTopA = [2, 3, 4, 5, 6];
    for (var i = 0; i < qkTopA.length; i++) {
      var kx = qkTopA[i];
      add('Queen + King Mate', [p('K', true, kx, 2), p('Q', true, 0, 1), p('K', false, kx, 0)], 0, 1, kx, 1);
    }
    var qkTopB = [1, 2, 3, 4, 5];
    for (var i2 = 0; i2 < qkTopB.length; i2++) {
      var kx2 = qkTopB[i2];
      add('Queen + King Mate', [p('K', true, kx2, 2), p('Q', true, 7, 1), p('K', false, kx2, 0)], 7, 1, kx2, 1);
    }
    var qkBotA = [2, 3, 4, 5, 6];
    for (var i3 = 0; i3 < qkBotA.length; i3++) {
      var kx3 = qkBotA[i3];
      add('Queen + King Mate', [p('K', true, kx3, 5), p('Q', true, 0, 6), p('K', false, kx3, 7)], 0, 6, kx3, 6);
    }
    var qkBotB = [1, 2, 3, 4, 5];
    for (var i4 = 0; i4 < qkBotB.length; i4++) {
      var kx4 = qkBotB[i4];
      add('Queen + King Mate', [p('K', true, kx4, 5), p('Q', true, 7, 6), p('K', false, kx4, 7)], 7, 6, kx4, 6);
    }

    /* 2. Classic Back-Rank Mates (20) */
    var brKS = [[0, 6], [1, 5], [2, 4], [3, 7], [4, 6]];
    for (var b1 = 0; b1 < brKS.length; b1++) {
      add('Back-Rank Mate', [p('K', true, 6, 7), p('R', true, brKS[b1][0], brKS[b1][1]), p('K', false, 6, 0), p('P', false, 5, 1), p('P', false, 6, 1), p('P', false, 7, 1)], brKS[b1][0], brKS[b1][1], brKS[b1][0], 0);
    }
    var brKSQ = [[4, 6], [3, 5], [2, 6], [1, 7], [0, 5]];
    for (var b2 = 0; b2 < brKSQ.length; b2++) {
      add('Back-Rank Mate', [p('K', true, 6, 7), p('Q', true, brKSQ[b2][0], brKSQ[b2][1]), p('K', false, 6, 0), p('P', false, 5, 1), p('P', false, 6, 1), p('P', false, 7, 1)], brKSQ[b2][0], brKSQ[b2][1], brKSQ[b2][0], 0);
    }
    var brQS = [[7, 6], [6, 5], [5, 4], [4, 7], [3, 6]];
    for (var b3 = 0; b3 < brQS.length; b3++) {
      add('Back-Rank Mate', [p('K', true, 1, 7), p('R', true, brQS[b3][0], brQS[b3][1]), p('K', false, 1, 0), p('P', false, 0, 1), p('P', false, 1, 1), p('P', false, 2, 1)], brQS[b3][0], brQS[b3][1], brQS[b3][0], 0);
    }
    var brQSQ = [[3, 6], [4, 5], [5, 6], [6, 7], [7, 5]];
    for (var b4 = 0; b4 < brQSQ.length; b4++) {
      add('Back-Rank Mate', [p('K', true, 1, 7), p('Q', true, brQSQ[b4][0], brQSQ[b4][1]), p('K', false, 1, 0), p('P', false, 0, 1), p('P', false, 1, 1), p('P', false, 2, 1)], brQSQ[b4][0], brQSQ[b4][1], brQSQ[b4][0], 0);
    }

    /* 3. Two-Rook Ladder Mates (15) */
    var ladTop = [[1, 5], [2, 4], [6, 5], [7, 4]];
    for (var l1 = 0; l1 < ladTop.length; l1++) {
      add('Two-Rook Ladder', [p('K', true, 4, 7), p('R', true, 0, 1), p('R', true, ladTop[l1][0], ladTop[l1][1]), p('K', false, 4, 0)], ladTop[l1][0], ladTop[l1][1], ladTop[l1][0], 0);
    }
    var ladBot = [[0, 3], [1, 4], [5, 3], [6, 4]];
    for (var l2 = 0; l2 < ladBot.length; l2++) {
      add('Two-Rook Ladder', [p('K', true, 3, 0), p('R', true, 7, 6), p('R', true, ladBot[l2][0], ladBot[l2][1]), p('K', false, 3, 7)], ladBot[l2][0], ladBot[l2][1], ladBot[l2][0], 7);
    }
    var ladLeft = [[5, 1], [4, 2], [5, 6], [4, 7]];
    for (var l3 = 0; l3 < ladLeft.length; l3++) {
      add('Two-Rook Ladder', [p('K', true, 7, 4), p('R', true, 1, 0), p('R', true, ladLeft[l3][0], ladLeft[l3][1]), p('K', false, 0, 4)], ladLeft[l3][0], ladLeft[l3][1], 0, ladLeft[l3][1]);
    }
    var ladRight = [[2, 0], [3, 1], [2, 5]];
    for (var l4 = 0; l4 < ladRight.length; l4++) {
      add('Two-Rook Ladder', [p('K', true, 0, 3), p('R', true, 6, 7), p('R', true, ladRight[l4][0], ladRight[l4][1]), p('K', false, 7, 3)], ladRight[l4][0], ladRight[l4][1], 7, ladRight[l4][1]);
    }

    /* 4. Smothered Mates (12) */
    var smTR = [[3, 2], [4, 3], [6, 3], [7, 2]];
    for (var s1 = 0; s1 < smTR.length; s1++) {
      add('Smothered Mate', [p('K', true, 6, 7), p('N', true, smTR[s1][0], smTR[s1][1]), p('K', false, 7, 0), p('R', false, 6, 0), p('P', false, 6, 1), p('P', false, 7, 1)], smTR[s1][0], smTR[s1][1], 5, 1);
    }
    var smTL = [[4, 2], [3, 3], [1, 3], [0, 2]];
    for (var s2 = 0; s2 < smTL.length; s2++) {
      add('Smothered Mate', [p('K', true, 1, 7), p('N', true, smTL[s2][0], smTL[s2][1]), p('K', false, 0, 0), p('R', false, 1, 0), p('P', false, 0, 1), p('P', false, 1, 1)], smTL[s2][0], smTL[s2][1], 2, 1);
    }
    var smBR = [[3, 5], [4, 4], [6, 4], [7, 5]];
    for (var s3 = 0; s3 < smBR.length; s3++) {
      add('Smothered Mate', [p('K', true, 6, 0), p('N', true, smBR[s3][0], smBR[s3][1]), p('K', false, 7, 7), p('R', false, 6, 7), p('P', false, 6, 6), p('P', false, 7, 6)], smBR[s3][0], smBR[s3][1], 5, 6);
    }

    /* 5. Arabian Mates (10) */
    var arTR = [3, 4, 5];
    for (var a1 = 0; a1 < arTR.length; a1++) {
      add('Arabian Mate', [p('K', true, 6, 7), p('N', true, 5, 2), p('R', true, 6, arTR[a1]), p('K', false, 7, 0)], 6, arTR[a1], 6, 0);
    }
    var arTL = [3, 4, 5];
    for (var a2 = 0; a2 < arTL.length; a2++) {
      add('Arabian Mate', [p('K', true, 1, 7), p('N', true, 2, 2), p('R', true, 1, arTL[a2]), p('K', false, 0, 0)], 1, arTL[a2], 1, 0);
    }
    var arBR = [4, 3];
    for (var a3 = 0; a3 < arBR.length; a3++) {
      add('Arabian Mate', [p('K', true, 6, 0), p('N', true, 5, 5), p('R', true, 6, arBR[a3]), p('K', false, 7, 7)], 6, arBR[a3], 6, 7);
    }
    var arBL = [4, 3];
    for (var a4 = 0; a4 < arBL.length; a4++) {
      add('Arabian Mate', [p('K', true, 1, 0), p('N', true, 2, 5), p('R', true, 1, arBL[a4]), p('K', false, 0, 7)], 1, arBL[a4], 1, 7);
    }

    /* 6. Queen + Bishop Corner Mates (12) */
    var qbTR = [3, 4, 5];
    for (var q1 = 0; q1 < qbTR.length; q1++) {
      add('Queen + Bishop Mate', [p('K', true, 5, 7), p('B', true, 4, 2), p('Q', true, 6, qbTR[q1]), p('K', false, 7, 0)], 6, qbTR[q1], 6, 0);
    }
    var qbTL = [3, 4, 5];
    for (var q2 = 0; q2 < qbTL.length; q2++) {
      add('Queen + Bishop Mate', [p('K', true, 2, 7), p('B', true, 3, 2), p('Q', true, 1, qbTL[q2]), p('K', false, 0, 0)], 1, qbTL[q2], 1, 0);
    }
    var qbBR = [4, 3, 2];
    for (var q3 = 0; q3 < qbBR.length; q3++) {
      add('Queen + Bishop Mate', [p('K', true, 5, 0), p('B', true, 4, 5), p('Q', true, 6, qbBR[q3]), p('K', false, 7, 7)], 6, qbBR[q3], 6, 7);
    }
    var qbBL = [4, 3, 2];
    for (var q4 = 0; q4 < qbBL.length; q4++) {
      add('Queen + Bishop Mate', [p('K', true, 2, 0), p('B', true, 3, 5), p('Q', true, 1, qbBL[q4]), p('K', false, 0, 7)], 1, qbBL[q4], 1, 7);
    }

    /* 7. Rook + King Edge Mates (11) */
    var rkTopA = [2, 3, 4, 5];
    for (var r1 = 0; r1 < rkTopA.length; r1++) {
      add('Rook + King Mate', [p('K', true, rkTopA[r1], 2), p('R', true, 0, 4), p('K', false, rkTopA[r1], 0)], 0, 4, 0, 0);
    }
    var rkTopB = [2, 3, 4];
    for (var r2 = 0; r2 < rkTopB.length; r2++) {
      add('Rook + King Mate', [p('K', true, rkTopB[r2], 2), p('R', true, 7, 5), p('K', false, rkTopB[r2], 0)], 7, 5, 7, 0);
    }
    var rkBot = [2, 3, 4, 5];
    for (var r3 = 0; r3 < rkBot.length; r3++) {
      add('Rook + King Mate', [p('K', true, rkBot[r3], 5), p('R', true, 0, 3), p('K', false, rkBot[r3], 7)], 0, 3, 0, 7);
    }

    return list;
  }

  var puzzles = buildCheckmatePuzzles();
  var lessonPiece = 'P';
  var lessonPosition = { x: 4, y: 6 };
  var lessonSelected = true;
  var lessonPromoted = false;
  var lessonFeedback = 'Tap a highlighted square to move.';
  var puzzleIndex = 0;
  var puzzleDeck = [];
  var puzzlePieces = [];
  var puzzleSelected = null;
  var puzzleSolved = false;
  var puzzleFeedback = '';
  var learnBtn = document.getElementById('chess-learn-btn');
  var puzzleBtn = document.getElementById('chess-puzzle-btn');
  var learnView = document.getElementById('chess-learn-view');
  var puzzleView = document.getElementById('chess-puzzle-view');
  var board = document.getElementById('chess-board');
  var puzzleBoard = document.getElementById('chess-puzzle-board');
  var heading = document.getElementById('chess-heading');
  var instruction = document.getElementById('chess-instruction');
  var puzzleTitle = document.getElementById('chess-puzzle-title');
  var puzzlePrompt = document.getElementById('chess-puzzle-prompt');
  var pieceButtons = document.querySelectorAll('.chess-piece-btn');

  function sameSquare(a, b) { return a && b && a.x === b.x && a.y === b.y; }

  function findBoardSquare(target) {
    while (target && target !== board && target !== puzzleBoard && !(target.classList && target.classList.contains('chess-square'))) target = target.parentNode;
    return target && target.classList && target.classList.contains('chess-square') ? target : null;
  }

  function legalLessonMove(kind, from, to) {
    var dx = to.x - from.x;
    var dy = to.y - from.y;
    var ax = Math.abs(dx);
    var ay = Math.abs(dy);
    if (!dx && !dy) return false;
    if (kind === 'P') return dx === 0 && (dy === -1 || (from.y === 6 && dy === -2));
    if (kind === 'N') return (ax === 1 && ay === 2) || (ax === 2 && ay === 1);
    if (kind === 'B') return ax === ay;
    if (kind === 'R') return dx === 0 || dy === 0;
    if (kind === 'Q') return dx === 0 || dy === 0 || ax === ay;
    if (kind === 'K') return ax <= 1 && ay <= 1;
    return false;
  }

  function legalMovesFrom(kind, from, pieces, movingWhite) {
    var result = [];
    var list = pieces || [];
    for (var y = 0; y < 8; y++) {
      for (var x = 0; x < 8; x++) {
        var target = { x: x, y: y };
        if (!legalLessonMove(kind, from, target)) continue;
        var blocked = false;
        var occupied = null;
        if (kind !== 'N' && kind !== 'K') {
          var dx = target.x - from.x;
          var dy = target.y - from.y;
          var stepX = dx === 0 ? 0 : (dx > 0 ? 1 : -1);
          var stepY = dy === 0 ? 0 : (dy > 0 ? 1 : -1);
          var cx = from.x + stepX;
          var cy = from.y + stepY;
          var guard = 0;
          while ((cx !== target.x || cy !== target.y) && guard < 8) {
            for (var p = 0; p < list.length; p++) {
              if (list[p].x === cx && list[p].y === cy) { blocked = true; break; }
            }
            if (blocked) break;
            cx += stepX;
            cy += stepY;
            guard++;
          }
        }
        if (blocked) continue;
        for (var q = 0; q < list.length; q++) {
          if (list[q].x === target.x && list[q].y === target.y) { occupied = list[q]; break; }
        }
        if (occupied && occupied.white === movingWhite) continue;
        result.push(target);
      }
    }
    return result;
  }

  function boardMarkup(container, pieces, selected, highlights, onClick) {
    var cells = '';
    for (var y = 0; y < 8; y++) {
      for (var x = 0; x < 8; x++) {
        var found = null;
        for (var p = 0; p < pieces.length; p++) {
          if (pieces[p].x === x && pieces[p].y === y) { found = pieces[p]; break; }
        }
        var isSelected = sameSquare(selected, { x: x, y: y });
        var isLegal = highlights.some(function (move) { return move.x === x && move.y === y; });
        var squareName = String.fromCharCode(97 + x) + (8 - y);
        cells += '<button class="chess-square ' + (((x + y) % 2) ? 'dark' : 'light') +
          (isSelected ? ' selected-square' : '') + (isLegal ? ' legal-target' : '') + '" type="button" role="gridcell" data-x="' + x + '" data-y="' + y + '" aria-label="' + squareName + (found ? ' ' + pieceNames[found.kind] : '') + '">';
        if (x === 0 || y === 7) cells += '<span class="chess-coordinate">' + (y === 7 ? String.fromCharCode(97 + x) : '') + (x === 0 ? (8 - y) : '') + '</span>';
        if (found) cells += '<span class="chess-piece ' + (found.white ? 'white' : 'black') + '">' + pieceSvg(found.kind, found.white) + '</span>';
        cells += '</button>';
      }
    }
    container.innerHTML = cells;
    container.onclick = onClick;
  }

  function renderLesson() {
    var activeKind = (lessonPiece === 'P' && lessonPromoted) ? 'Q' : lessonPiece;
    heading.textContent = (lessonPiece === 'P' && lessonPromoted) ? 'Pawn → Queen!' : pieceNames[lessonPiece];
    instruction.textContent = (lessonPiece === 'P' && lessonPromoted) ? lessonFeedback : (rules[lessonPiece] + ' ' + lessonFeedback);
    var lessonPieces = [{ kind: activeKind, white: true, x: lessonPosition.x, y: lessonPosition.y }];
    var targets = lessonSelected ? legalMovesFrom(activeKind, lessonPosition, lessonPieces, true) : [];
    boardMarkup(board, lessonPieces, lessonSelected ? lessonPosition : null, targets, handleLessonClick);
    for (var i = 0; i < pieceButtons.length; i++) {
      pieceButtons[i].classList.toggle('active', pieceButtons[i].getAttribute('data-piece') === lessonPiece);
    }
  }

  function handleLessonClick(event) {
    var square = findBoardSquare(event.target);
    if (!square) return;
    var x = parseInt(square.getAttribute('data-x'), 10);
    var y = parseInt(square.getAttribute('data-y'), 10);
    var activeKind = (lessonPiece === 'P' && lessonPromoted) ? 'Q' : lessonPiece;
    if (x === lessonPosition.x && y === lessonPosition.y) {
      lessonSelected = true;
      lessonFeedback = 'Tap a highlighted square to move.';
    } else if (lessonSelected && legalLessonMove(activeKind, lessonPosition, { x: x, y: y })) {
      lessonPosition = { x: x, y: y };
      lessonSelected = true;
      if (lessonPiece === 'P' && !lessonPromoted && y === 0) {
        lessonPromoted = true;
        lessonFeedback = 'Promoted to Queen! Now it can slide any direction.';
      } else {
        lessonFeedback = 'Good move! Tap another highlighted square.';
      }
    } else {
      lessonSelected = true;
      lessonFeedback = 'Tap one of the highlighted squares.';
    }
    renderLesson();
  }

  function refillPuzzleDeck() {
    puzzleDeck = [];
    for (var i = 0; i < puzzles.length; i++) puzzleDeck.push(i);
    for (var j = puzzleDeck.length - 1; j > 0; j--) {
      var k = Math.floor(Math.random() * (j + 1));
      var tmp = puzzleDeck[j];
      puzzleDeck[j] = puzzleDeck[k];
      puzzleDeck[k] = tmp;
    }
    if (puzzleDeck.length > 1 && puzzleDeck[puzzleDeck.length - 1] === puzzleIndex) {
      var swapIdx = puzzleDeck[0];
      puzzleDeck[0] = puzzleDeck[puzzleDeck.length - 1];
      puzzleDeck[puzzleDeck.length - 1] = swapIdx;
    }
  }

  function drawRandomPuzzle() {
    if (!puzzleDeck.length) refillPuzzleDeck();
    puzzleIndex = puzzleDeck.pop();
    resetPuzzle();
  }

  function currentPuzzle() { return puzzles[puzzleIndex]; }

  function renderPuzzle() {
    var puzzle = currentPuzzle();
    puzzleTitle.textContent = 'Checkmate #' + (puzzleIndex + 1) + ' / ' + puzzles.length + (puzzle.title ? ' · ' + puzzle.title : '');
    puzzlePrompt.textContent = puzzleFeedback;
    var selectedPiece = null;
    if (puzzleSelected) {
      for (var sp = 0; sp < puzzlePieces.length; sp++) {
        if (sameSquare(puzzlePieces[sp], puzzleSelected) && puzzlePieces[sp].white) {
          selectedPiece = puzzlePieces[sp];
          break;
        }
      }
    }
    var targets = selectedPiece ? legalMovesFrom(selectedPiece.kind, puzzleSelected, puzzlePieces, true) : [];
    boardMarkup(puzzleBoard, puzzlePieces, puzzleSelected, targets, handlePuzzleClick);
  }

  function resetPuzzle() {
    var puzzle = currentPuzzle();
    puzzlePieces = puzzle.pieces.map(function (piece) { return { kind: piece.kind, white: piece.white, x: piece.x, y: piece.y }; });
    puzzleSelected = null;
    puzzleSolved = false;
    puzzleFeedback = 'White to move. Find checkmate in 1 move!';
    renderPuzzle();
  }

  function handlePuzzleClick(event) {
    if (puzzleSolved) return;
    var square = findBoardSquare(event.target);
    if (!square) return;
    var x = parseInt(square.getAttribute('data-x'), 10);
    var y = parseInt(square.getAttribute('data-y'), 10);
    var piece = null;
    for (var i = 0; i < puzzlePieces.length; i++) {
      if (puzzlePieces[i].x === x && puzzlePieces[i].y === y) piece = puzzlePieces[i];
    }
    if (piece && piece.white) {
      puzzleSelected = { x: x, y: y };
      puzzleFeedback = 'Now tap the checkmate square for your ' + pieceNames[piece.kind] + '.';
    } else if (puzzleSelected) {
      var answer = currentPuzzle();
      if (sameSquare(puzzleSelected, answer.from) && sameSquare({ x: x, y: y }, answer.to)) {
        var movedPiece = null;
        for (var j = 0; j < puzzlePieces.length; j++) {
          if (sameSquare(puzzlePieces[j], puzzleSelected)) {
            movedPiece = puzzlePieces[j];
            break;
          }
        }
        if (movedPiece) {
          puzzlePieces = puzzlePieces.filter(function (p) { return !(p.x === x && p.y === y); });
          movedPiece.x = x;
          movedPiece.y = y;
        }
        puzzleSolved = true;
        puzzleSelected = null;
        puzzleFeedback = 'Checkmate! The black king has no safe square.';
      } else {
        puzzleSelected = null;
        puzzleFeedback = 'Not checkmate yet. Select a white piece and try another square.';
      }
    } else {
      puzzleFeedback = 'Select a white piece first.';
    }
    renderPuzzle();
  }

  function show() { renderLesson(); renderPuzzle(); }

  function init() {
    for (var b = 0; b < pieceButtons.length; b++) {
      (function (btn) {
        var kind = btn.getAttribute('data-piece');
        if (kind) btn.innerHTML = pieceSvg(kind, true);
        btn.addEventListener('click', function () {
          lessonPiece = btn.getAttribute('data-piece');
          lessonPosition = { x: starts[lessonPiece].x, y: starts[lessonPiece].y };
          lessonSelected = true;
          lessonPromoted = false;
          lessonFeedback = 'Tap a highlighted square to move.';
          renderLesson();
        });
      })(pieceButtons[b]);
    }
    var legendWhite = document.querySelector('.chess-legend-mark.white');
    var legendBlack = document.querySelector('.chess-legend-mark.black');
    if (legendWhite) legendWhite.innerHTML = pieceSvg('K', true);
    if (legendBlack) legendBlack.innerHTML = pieceSvg('K', false);

    document.getElementById('chess-reset-btn').addEventListener('click', function () {
      lessonPosition = { x: starts[lessonPiece].x, y: starts[lessonPiece].y };
      lessonSelected = true;
      lessonPromoted = false;
      lessonFeedback = 'Tap a highlighted square to move.';
      renderLesson();
    });
    learnBtn.addEventListener('click', function () {
      learnBtn.classList.add('active');
      puzzleBtn.classList.remove('active');
      learnView.classList.remove('hidden');
      puzzleView.classList.add('hidden');
      renderLesson();
    });
    puzzleBtn.addEventListener('click', function () {
      learnBtn.classList.remove('active');
      puzzleBtn.classList.add('active');
      learnView.classList.add('hidden');
      puzzleView.classList.remove('hidden');
      drawRandomPuzzle();
    });
    document.getElementById('chess-puzzle-reset-btn').addEventListener('click', resetPuzzle);
    document.getElementById('chess-random-puzzle-btn').addEventListener('click', drawRandomPuzzle);
    document.getElementById('chess-next-puzzle-btn').addEventListener('click', drawRandomPuzzle);
    renderLesson();
    drawRandomPuzzle();
  }

  core.ChessModule = { init: init, show: show };
})(window);
