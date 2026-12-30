(function (global) {
  'use strict';

  var core = global.KindleApp;

  var words = [
    { word: 'DOG', clue: '小狗', icon: '🐶' },
    { word: 'CAT', clue: '猫', icon: '🐱' },
    { word: 'PIG', clue: '猪', icon: '🐷' },
    { word: 'COW', clue: '奶牛', icon: '🐮' },
    { word: 'HEN', clue: '母鸡', icon: '🐔' },
    { word: 'DUCK', clue: '鸭子', icon: '🦆' },
    { word: 'FROG', clue: '青蛙', icon: '🐸' },
    { word: 'FISH', clue: '鱼', icon: '🐟' },
    { word: 'BIRD', clue: '小鸟', icon: '🐦' },
    { word: 'LION', clue: '狮子', icon: '🦁' },
    { word: 'BEAR', clue: '熊', icon: '🐻' },
    { word: 'GOAT', clue: '山羊', icon: '🐐' },
    { word: 'SHEEP', clue: '绵羊', icon: '🐑' },
    { word: 'HORSE', clue: '马', icon: '🐴' },
    { word: 'MOUSE', clue: '老鼠', icon: '🐭' },
    { word: 'SNAKE', clue: '蛇', icon: '🐍' },
    { word: 'TIGER', clue: '老虎', icon: '🐯' },
    { word: 'DEER', clue: '鹿', icon: '🦌' },
    { word: 'APPLE', clue: '苹果', icon: '🍎' },
    { word: 'BREAD', clue: '面包', icon: '🍞' },
    { word: 'RICE', clue: '米饭', icon: '🍚' },
    { word: 'MILK', clue: '牛奶', icon: '🥛' },
    { word: 'EGG', clue: '鸡蛋', icon: '🥚' },
    { word: 'CAKE', clue: '蛋糕', icon: '🎂' },
    { word: 'PEAR', clue: '梨', icon: '🍐' },
    { word: 'GRAPE', clue: '葡萄', icon: '🍇' },
    { word: 'PEACH', clue: '桃子', icon: '🍑' },
    { word: 'LEMON', clue: '柠檬', icon: '🍋' },
    { word: 'ONION', clue: '洋葱', icon: '🧅' },
    { word: 'PIZZA', clue: '披萨', icon: '🍕' },
    { word: 'PASTA', clue: '意面', icon: '🍝' },
    { word: 'HONEY', clue: '蜂蜜', icon: '🍯' },
    { word: 'CANDY', clue: '糖果', icon: '🍬' },
    { word: 'BEAN', clue: '豆子', icon: '🫘' },
    { word: 'CORN', clue: '玉米', icon: '🌽' },
    { word: 'BOOK', clue: '书', icon: '📘' },
    { word: 'PEN', clue: '笔', icon: '🖊️' },
    { word: 'CHAIR', clue: '椅子', icon: '🪑' },
    { word: 'TABLE', clue: '桌子', icon: '🪑' },
    { word: 'CLOCK', clue: '时钟', icon: '🕒' },
    { word: 'PHONE', clue: '电话', icon: '📱' },
    { word: 'WATCH', clue: '手表', icon: '⌚' },
    { word: 'LAMP', clue: '台灯', icon: '💡' },
    { word: 'DOOR', clue: '门', icon: '🚪' },
    { word: 'BED', clue: '床', icon: '🛏️' },
    { word: 'SOFA', clue: '沙发', icon: '🛋️' },
    { word: 'CUP', clue: '杯子', icon: '☕' },
    { word: 'PLATE', clue: '盘子', icon: '🍽️' },
    { word: 'SPOON', clue: '勺子', icon: '🥄' },
    { word: 'FORK', clue: '叉子', icon: '🍴' },
    { word: 'KNIFE', clue: '餐刀', icon: '🔪' },
    { word: 'BALL', clue: '球', icon: '⚽' },
    { word: 'KITE', clue: '风筝', icon: '🪁' },
    { word: 'DOLL', clue: '娃娃', icon: '🪆' },
    { word: 'TOY', clue: '玩具', icon: '🧸' },
    { word: 'GAME', clue: '游戏', icon: '🎮' },
    { word: 'CARD', clue: '卡片', icon: '🃏' },
    { word: 'BOX', clue: '盒子', icon: '📦' },
    { word: 'BAG', clue: '书包', icon: '🎒' },
    { word: 'HAT', clue: '帽子', icon: '👒' },
    { word: 'SHOE', clue: '鞋子', icon: '👞' },
    { word: 'SOCK', clue: '袜子', icon: '🧦' },
    { word: 'COAT', clue: '外套', icon: '🧥' },
    { word: 'SHIRT', clue: '衬衫', icon: '👕' },
    { word: 'PANTS', clue: '裤子', icon: '👖' },
    { word: 'BELT', clue: '皮带', icon: '🪢' },
    { word: 'KEY', clue: '钥匙', icon: '🔑' },
    { word: 'MAP', clue: '地图', icon: '🗺️' },
    { word: 'FLAG', clue: '旗子', icon: '🚩' },
    { word: 'ROPE', clue: '绳子', icon: '🪢' },
    { word: 'SUN', clue: '太阳', icon: '☀️' },
    { word: 'MOON', clue: '月亮', icon: '🌙' },
    { word: 'STAR', clue: '星星', icon: '⭐' },
    { word: 'RAIN', clue: '雨', icon: '🌧️' },
    { word: 'SNOW', clue: '雪', icon: '❄️' },
    { word: 'WIND', clue: '风', icon: '🌬️' },
    { word: 'CLOUD', clue: '云', icon: '☁️' },
    { word: 'TREE', clue: '树', icon: '🌳' },
    { word: 'LEAF', clue: '叶子', icon: '🍃' },
    { word: 'GRASS', clue: '草', icon: '🌱' },
    { word: 'ROCK', clue: '岩石', icon: '🪨' },
    { word: 'RIVER', clue: '河流', icon: '🏞️' },
    { word: 'OCEAN', clue: '海洋', icon: '🌊' },
    { word: 'BEACH', clue: '海滩', icon: '🏖️' },
    { word: 'HILL', clue: '山丘', icon: '⛰️' },
    { word: 'LAKE', clue: '湖', icon: '🏞️' },
    { word: 'ROAD', clue: '道路', icon: '🛣️' },
    { word: 'PARK', clue: '公园', icon: '🌳' },
    { word: 'HOUSE', clue: '房子', icon: '🏠' },
    { word: 'FARM', clue: '农场', icon: '🚜' },
    { word: 'BABY', clue: '宝宝', icon: '👶' },
    { word: 'MOM', clue: '妈妈', icon: '👩' },
    { word: 'DAD', clue: '爸爸', icon: '👨' },
    { word: 'BOY', clue: '男孩', icon: '👦' },
    { word: 'GIRL', clue: '女孩', icon: '👧' },
    { word: 'HAND', clue: '手', icon: '✋' },
    { word: 'FOOT', clue: '脚', icon: '🦶' },
    { word: 'HEART', clue: '心', icon: '❤️' },
    { word: 'TOOTH', clue: '牙齿', icon: '🦷' },
    { word: 'NOSE', clue: '鼻子', icon: '👃' }
  ];

  var gameHub = document.getElementById('game-hub');
  var gameActiveBar = document.getElementById('game-active-bar');
  var gameBackBtn = document.getElementById('game-back-btn');
  var gameActiveTitle = document.getElementById('game-active-title');
  var gameOverview = document.getElementById('game-overview');
  var racerPanel = document.getElementById('racer-game-panel');
  var kartPanel = document.getElementById('kart-game-panel');
  var racerHud = document.getElementById('game-racer-hud');
  var mapWrap = document.getElementById('game-map-wrap');
  var panel = document.getElementById('word-builder-panel');
  var chessPanel = document.getElementById('chess-panel');
  var levelSelect = document.getElementById('word-level-select');
  var picture = document.getElementById('word-picture');
  var clue = document.getElementById('word-clue');
  var progress = document.getElementById('word-progress');
  var answer = document.getElementById('word-answer');
  var letters = document.getElementById('word-letters');
  var feedback = document.getElementById('word-feedback');
  var nextBtn = document.getElementById('word-next-btn');
  var undoBtn = document.getElementById('word-undo-btn');
  var randomBtn = document.getElementById('word-random-btn');
  var showAnswerBtn = document.getElementById('word-show-answer-btn');
  var deck = [];
  var deckIndex = 0;
  var currentLevel = 1;
  var current = null;
  var tiles = [];
  var selected = [];
  var hasMistake = false;
  var isSolved = false;
  var isRevealed = false;
  var wrongAttempts = 0;

  function shuffle(array) {
    for (var i = array.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var temp = array[i];
      array[i] = array[j];
      array[j] = temp;
    }
    return array;
  }

  function makeTiles() {
    var chars = current.word.split('');
    tiles = chars.map(function (letter, index) { return { letter: letter, id: index }; });
    shuffle(tiles);
    var tries = 0;
    while (tiles.map(function (tile) { return tile.letter; }).join('') === current.word && tries < 8) {
      shuffle(tiles);
      tries++;
    }
  }

  function wordsForLevel(level) {
    var letterCount = level + 2;
    return words.filter(function (item) { return item.word.length === letterCount; });
  }

  function updateLevelButtons() {
    var buttons = levelSelect.querySelectorAll('.word-level-btn');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].classList.toggle('active', parseInt(buttons[i].getAttribute('data-level'), 10) === currentLevel);
    }
  }

  function wordPictureHtml(word) {
    return '<img src="assets/word-builder/' + word.toLowerCase() + '.png" alt="">';
  }

  function draw() {
    picture.innerHTML = wordPictureHtml(current.word);
    clue.textContent = current.clue;
    progress.textContent = 'LEVEL ' + currentLevel + ' · CARD ' + deckIndex + ' / ' + deck.length + ' · ' + current.word.length + ' LETTERS';
    var built = selected.map(function (tile) { return tile.letter; }).join(' ');
    var blanks = [];
    for (var i = selected.length; i < current.word.length; i++) blanks.push('_');
    answer.textContent = isRevealed ? current.word.split('').join(' ') : built + (built && blanks.length ? ' ' : '') + blanks.join(' ');

    var html = '';
    for (var j = 0; j < tiles.length; j++) {
      var used = selected.some(function (tile) { return tile.id === tiles[j].id; });
      html += '<button class="word-letter-btn" type="button" data-tile="' + tiles[j].id + '"' +
        ((used || hasMistake || isSolved) ? ' disabled' : '') + '>' + tiles[j].letter + '</button>';
    }
    letters.innerHTML = html;
    undoBtn.disabled = selected.length === 0;

    nextBtn.classList.toggle('hidden', !hasMistake && !isSolved && !isRevealed);
    showAnswerBtn.classList.toggle('hidden', wrongAttempts < 2 || isSolved || isRevealed);
    if (hasMistake) {
      feedback.textContent = 'Not quite. Try again.';
      nextBtn.innerHTML = '<span class="word-control-icon" aria-hidden="true">↻</span>Try';
    } else if (isSolved) {
      feedback.textContent = 'Great! ' + current.word;
      nextBtn.innerHTML = '<span class="word-control-icon" aria-hidden="true">→</span>Next';
    } else if (isRevealed) {
      feedback.textContent = 'Answer: ' + current.word;
      nextBtn.innerHTML = '<span class="word-control-icon" aria-hidden="true">→</span>Next';
    } else {
      feedback.textContent = 'Tap the letters in order';
    }
  }

  function resetAttempt(keepWrongAttempts) {
    selected = [];
    hasMistake = false;
    isSolved = false;
    isRevealed = false;
    if (!keepWrongAttempts) wrongAttempts = 0;
    makeTiles();
    draw();
  }

  function nextCard() {
    if (deckIndex >= deck.length) {
      deck = shuffle(wordsForLevel(currentLevel));
      deckIndex = 0;
    }
    current = deck[deckIndex++];
    resetAttempt();
  }

  function randomCard() {
    var levelWords = wordsForLevel(currentLevel);
    var next = current;
    if (levelWords.length > 1) {
      while (next === current) next = levelWords[Math.floor(Math.random() * levelWords.length)];
    }
    current = next;
    resetAttempt();
  }

  function setLevel(level) {
    if (level < 1 || level > 3 || level === currentLevel) return;
    currentLevel = level;
    deck = shuffle(wordsForLevel(currentLevel));
    deckIndex = 0;
    updateLevelButtons();
    nextCard();
  }

  var GAME_TITLES = {
    racer: 'Racer (5★)',
    kart: 'Mario Kart (10★)',
    words: 'Word Builder',
    chess: 'Chess'
  };

  function showHub() {
    core.GameModule.pause();
    if (core.KartModule) core.KartModule.pause();
    gameHub.classList.remove('hidden');
    gameActiveBar.classList.add('hidden');
    gameOverview.classList.add('hidden');
    racerPanel.classList.add('hidden');
    kartPanel.classList.add('hidden');
    panel.classList.add('hidden');
    chessPanel.classList.add('hidden');
  }

  function setMode(mode) {
    var showKart = mode === 'kart';
    var showWords = mode === 'words';
    var showChess = mode === 'chess';
    var showRacer = !showKart && !showWords && !showChess;
    if (!showRacer) core.GameModule.pause();
    if (!showKart && core.KartModule) core.KartModule.pause();
    gameHub.classList.add('hidden');
    gameActiveBar.classList.remove('hidden');
    gameActiveTitle.textContent = GAME_TITLES[mode] || 'Game';
    gameOverview.classList.toggle('hidden', !showRacer);
    racerPanel.classList.toggle('hidden', !showRacer);
    kartPanel.classList.toggle('hidden', !showKart);
    racerHud.classList.toggle('hidden', !showRacer);
    mapWrap.classList.toggle('hidden', !showRacer);
    panel.classList.toggle('hidden', !showWords);
    chessPanel.classList.toggle('hidden', !showChess);
    if (showChess) core.ChessModule.show();
    else if (showWords) draw();
    else if (showKart && core.KartModule) core.KartModule.refresh();
    else core.GameModule.refresh();
  }

  function init() {
    deck = shuffle(wordsForLevel(currentLevel));
    nextCard();
    levelSelect.addEventListener('click', function (event) {
      var button = event.target;
      if (button && button.tagName !== 'BUTTON') button = button.parentNode;
      var level = button && parseInt(button.getAttribute('data-level'), 10);
      if (level) setLevel(level);
    });
    letters.addEventListener('click', function (event) {
      var btn = event.target;
      if (btn && btn.tagName !== 'BUTTON') btn = btn.parentNode;
      if (btn && !btn.getAttribute('data-tile')) btn = null;
      if (!btn || hasMistake || isSolved) return;
      var tileId = parseInt(btn.getAttribute('data-tile'), 10);
      for (var i = 0; i < tiles.length; i++) {
        if (tiles[i].id === tileId) selected.push(tiles[i]);
      }
      if (selected.length === current.word.length) {
        var built = selected.map(function (tile) { return tile.letter; }).join('');
        if (built === current.word) isSolved = true;
        else {
          hasMistake = true;
          wrongAttempts++;
        }
      }
      draw();
    });
    nextBtn.addEventListener('click', function () {
      if (hasMistake) resetAttempt(true);
      else if (isSolved || isRevealed) nextCard();
    });
    showAnswerBtn.addEventListener('click', function () {
      if (wrongAttempts < 2 || isSolved || isRevealed) return;
      isRevealed = true;
      draw();
    });
    undoBtn.addEventListener('click', function () {
      if (!selected.length) return;
      selected.pop();
      hasMistake = false;
      isSolved = false;
      draw();
    });
    randomBtn.addEventListener('click', randomCard);
    gameHub.addEventListener('click', function (event) {
      var tile = event.target;
      while (tile && tile !== gameHub && !(tile.getAttribute && tile.getAttribute('data-game'))) {
        tile = tile.parentNode;
      }
      var picked = tile && tile.getAttribute && tile.getAttribute('data-game');
      if (picked) setMode(picked);
    });
    gameBackBtn.addEventListener('click', showHub);
    showHub();
  }

  core.WordBuilderModule = { init: init, showHub: showHub };
})(window);
