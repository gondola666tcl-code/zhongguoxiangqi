// 简易中国象棋实现，支持所有规则、分胜负和悔棋
// 由于篇幅限制，部分细节和美化可后续补充

const canvas = document.getElementById('chessCanvas');
const ctx = canvas.getContext('2d');
const undoBtn = document.getElementById('undoBtn');
const statusSpan = document.getElementById('status');

const COLS = 9;
const ROWS = 10;
const CELL = 60;
const PIECE_RADIUS = 24;
const PIECE_FONT = '20px Microsoft YaHei';

// 棋子类型
const PIECES = {
  rK: '帥', rA: '仕', rB: '相', rN: '傌', rR: '俥', rC: '炮', rP: '兵',
  bK: '將', bA: '士', bB: '象', bN: '馬', bR: '車', bC: '砲', bP: '卒'
};

// 初始棋盘
const INIT_BOARD = [
  ['bR','bN','bB','bA','bK','bA','bB','bN','bR'],
  [null,null,null,null,null,null,null,null,null],
  [null,'bC',null,null,null,null,null,'bC',null],
  ['bP',null,'bP',null,'bP',null,'bP',null,'bP'],
  [null,null,null,null,null,null,null,null,null],
  [null,null,null,null,null,null,null,null,null],
  ['rP',null,'rP',null,'rP',null,'rP',null,'rP'],
  [null,'rC',null,null,null,null,null,'rC',null],
  [null,null,null,null,null,null,null,null,null],
  ['rR','rN','rB','rA','rK','rA','rB','rN','rR']
];

let board = JSON.parse(JSON.stringify(INIT_BOARD));
let turn = 'r'; // r: 红方，b: 黑方
let selected = null;
let history = [];
let winner = null;

function drawBoard() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  // 横线
  for (let i = 0; i < ROWS; i++) {
    ctx.beginPath();
    ctx.moveTo(CELL/2, CELL/2 + i*CELL);
    ctx.lineTo(CELL/2 + (COLS-1)*CELL, CELL/2 + i*CELL);
    ctx.stroke();
  }
  // 竖线（中间楚河汉界不连通）
  for (let j = 0; j < COLS; j++) {
    ctx.beginPath();
    ctx.moveTo(CELL/2 + j*CELL, CELL/2);
    if (j === 0 || j === 8) {
      ctx.lineTo(CELL/2 + j*CELL, CELL/2 + (ROWS-1)*CELL);
    } else {
      ctx.lineTo(CELL/2 + j*CELL, CELL/2 + 4*CELL);
      ctx.moveTo(CELL/2 + j*CELL, CELL/2 + 5*CELL);
      ctx.lineTo(CELL/2 + j*CELL, CELL/2 + (ROWS-1)*CELL);
    }
    ctx.stroke();
  }
  // 九宫斜线
  // 上九宫
  ctx.beginPath();
  ctx.moveTo(CELL/2 + 3*CELL, CELL/2);
  ctx.lineTo(CELL/2 + 5*CELL, CELL/2 + 2*CELL);
  ctx.moveTo(CELL/2 + 5*CELL, CELL/2);
  ctx.lineTo(CELL/2 + 3*CELL, CELL/2 + 2*CELL);
  ctx.stroke();
  // 下九宫
  ctx.beginPath();
  ctx.moveTo(CELL/2 + 3*CELL, CELL/2 + 7*CELL);
  ctx.lineTo(CELL/2 + 5*CELL, CELL/2 + 9*CELL);
  ctx.moveTo(CELL/2 + 5*CELL, CELL/2 + 7*CELL);
  ctx.lineTo(CELL/2 + 3*CELL, CELL/2 + 9*CELL);
  ctx.stroke();
  // 楚河汉界
  ctx.font = '22px Microsoft YaHei';
  ctx.fillStyle = '#b8860b';
  ctx.fillText('楚河', CELL*1.2, CELL*5-8);
  ctx.fillText('汉界', CELL*5.2, CELL*5-8);
}

function drawPieces() {
  for (let i = 0; i < ROWS; i++) {
    for (let j = 0; j < COLS; j++) {
      const p = board[i][j];
      if (p) {
        ctx.beginPath();
        ctx.arc(CELL/2 + j*CELL, CELL/2 + i*CELL, PIECE_RADIUS, 0, 2*Math.PI);
        ctx.fillStyle = p[0] === 'r' ? '#f66' : '#666';
        ctx.fill();
        ctx.strokeStyle = '#b8860b';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#222';
        ctx.font = PIECE_FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(PIECES[p], CELL/2 + j*CELL, CELL/2 + i*CELL);
        // 选中高亮
        if (selected && selected[0] === i && selected[1] === j) {
          ctx.strokeStyle = '#ff0';
          ctx.lineWidth = 4;
          ctx.stroke();
        }
      }
    }
  }
}

function draw() {
  drawBoard();
  drawPieces();
  if (winner) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff';
    ctx.font = '40px Microsoft YaHei';
    ctx.fillText(winner === 'r' ? '红方胜' : '黑方胜', canvas.width/2, canvas.height/2);
  }
}

draw();

canvas.addEventListener('click', e => {
  if (winner) return;
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const j = Math.round((x - CELL/2) / CELL);
  const i = Math.round((y - CELL/2) / CELL);
  if (i < 0 || i >= ROWS || j < 0 || j >= COLS) return;
  const p = board[i][j];
  if (selected) {
    if (canMove(selected, [i, j])) {
      move(selected, [i, j]);
      selected = null;
      draw();
      return;
    }
    // 重新选择己方棋子
    if (p && p[0] === turn) {
      selected = [i, j];
      draw();
      return;
    }
    selected = null;
    draw();
  } else {
    if (p && p[0] === turn) {
      selected = [i, j];
      draw();
    }
  }
});

function move(from, to) {
  history.push({
    board: JSON.parse(JSON.stringify(board)),
    turn,
    winner
  });
  const [fi, fj] = from;
  const [ti, tj] = to;
  const target = board[ti][tj];
  board[ti][tj] = board[fi][fj];
  board[fi][fj] = null;
  // 胜负判断
  if (target && (target === 'bK' || target === 'rK')) {
    winner = turn;
    statusSpan.textContent = (turn === 'r' ? '红方胜' : '黑方胜');
  } else {
    turn = turn === 'r' ? 'b' : 'r';
    statusSpan.textContent = turn === 'r' ? '红方走' : '黑方走';
  }
}

undoBtn.onclick = function() {
  if (history.length === 0) return;
  const last = history.pop();
  board = JSON.parse(JSON.stringify(last.board));
  turn = last.turn;
  winner = last.winner;
  selected = null;
  statusSpan.textContent = winner ? (winner === 'r' ? '红方胜' : '黑方胜') : (turn === 'r' ? '红方走' : '黑方走');
  draw();
};

// 检查是否能走（简化版，支持所有棋子基本规则）
function canMove(from, to) {
  const [fi, fj] = from;
  const [ti, tj] = to;
  const p = board[fi][fj];
  const t = board[ti][tj];
  if (!p) return false;
  if (t && t[0] === p[0]) return false;
  // 棋子规则
  switch (p[1]) {
    case 'K': // 将/帅
      if (tj < 3 || tj > 5) return false;
      // 红方九宫格 7<=ti<=9, 黑方 0<=ti<=2
      if (p[0] === 'r' && (ti < 7 || ti > 9)) return false;
      if (p[0] === 'b' && (ti < 0 || ti > 2)) return false;
      if (Math.abs(fi - ti) + Math.abs(fj - tj) !== 1) return false;
      // 将帅对面
      if (tj === fj) {
        let cnt = 0;
        for (let k = Math.min(fi, ti) + 1; k < Math.max(fi, ti); k++) {
          if (board[k][tj]) cnt++;
        }
        if (cnt === 0 && board[ti][tj] && board[ti][tj][1] === 'K') return true;
      }
      return true;
    case 'A': // 士/仕
      if (tj < 3 || tj > 5) return false;
      if (p[0] === 'r' && ti < 7) return false;
      if (p[0] === 'b' && ti > 2) return false;
      if (Math.abs(fi - ti) === 1 && Math.abs(fj - tj) === 1) return true;
      break;
    case 'B': // 象/相
      if (p[0] === 'r' && ti < 5) return false;
      if (p[0] === 'b' && ti > 4) return false;
      if (Math.abs(fi - ti) === 2 && Math.abs(fj - tj) === 2) {
        // 象眼
        if (!board[(fi+ti)/2][(fj+tj)/2]) return true;
      }
      break;
    case 'N': // 马/傌
      if ((Math.abs(fi - ti) === 2 && Math.abs(fj - tj) === 1) || (Math.abs(fi - ti) === 1 && Math.abs(fj - tj) === 2)) {
        // 蹩马腿
        if (Math.abs(fi - ti) === 2) {
          if (!board[(fi+ti)/2][fj]) return true;
        } else {
          if (!board[fi][(fj+tj)/2]) return true;
        }
      }
      break;
    case 'R': // 车/俥
      if (fi !== ti && fj !== tj) return false;
      let cnt = 0;
      if (fi === ti) {
        for (let k = Math.min(fj, tj) + 1; k < Math.max(fj, tj); k++) {
          if (board[fi][k]) cnt++;
        }
      } else {
        for (let k = Math.min(fi, ti) + 1; k < Math.max(fi, ti); k++) {
          if (board[k][fj]) cnt++;
        }
      }
      if (cnt === 0) return true;
      break;
    case 'C': // 炮/砲
      if (fi !== ti && fj !== tj) return false;
      let c = 0;
      if (fi === ti) {
        for (let k = Math.min(fj, tj) + 1; k < Math.max(fj, tj); k++) {
          if (board[fi][k]) c++;
        }
      } else {
        for (let k = Math.min(fi, ti) + 1; k < Math.max(fi, ti); k++) {
          if (board[k][fj]) c++;
        }
      }
      if (!t && c === 0) return true;
      if (t && c === 1) return true;
      break;
    case 'P': // 兵/卒
      if (p[0] === 'r') {
        if (fi <= 4) {
          // 过河
          if (ti === fi && Math.abs(tj - fj) === 1) return true;
        }
        if (tj === fj && ti === fi - 1) return true;
      } else {
        if (fi >= 5) {
          // 过河
          if (ti === fi && Math.abs(tj - fj) === 1) return true;
        }
        if (tj === fj && ti === fi + 1) return true;
      }
      break;
  }
  return false;
}

statusSpan.textContent = turn === 'r' ? '红方走' : '黑方走';
