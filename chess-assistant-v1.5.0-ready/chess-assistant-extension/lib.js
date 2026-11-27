/* Hàm dùng chung cho popup và bảng nổi */
const GLYPH = { K:"♚",Q:"♛",R:"♜",B:"♝",N:"♞",P:"♟" };

/* ---------- FEN ---------- */
function matchesPattern(pattern, value) {
  if (!pattern || typeof pattern.test !== "function") return false;
  return pattern.test(String(value ?? ""));
}

function validateFen(fen) {
  const parts = fen.trim().split(/\s+/);
  if (parts.length < 4) return "FEN thiếu trường (cần ít nhất 4 phần).";
  const rows = parts[0].split("/");
  if (rows.length !== 8) return "Phần quân cờ phải có đúng 8 hàng.";
  let wk = 0, bk = 0;
  for (const row of rows) {
    let n = 0;
    for (const ch of row) {
      if (/[1-8]/.test(ch)) n += Number(ch);
      else if (/[prnbqkPRNBQK]/.test(ch)) { n++; if (ch === "K") wk++; if (ch === "k") bk++; }
      else return "Ký tự không hợp lệ trong FEN: " + ch;
    }
    if (n !== 8) return "Một hàng không đủ 8 ô.";
  }
  if (wk !== 1 || bk !== 1) return "Mỗi bên phải có đúng 1 vua.";
  if (!/^[wb]$/.test(parts[1])) return "Lượt đi phải là w hoặc b.";
  if (!/^(-|[KQkq]{1,4})$/.test(parts[2])) return "Trường nhập thành không hợp lệ.";
  if (!/^(-|[a-h][36])$/.test(parts[3])) return "Trường bắt tốt qua đường không hợp lệ.";
  return null;
}

function parseBoard(fen) {
  return fen.trim().split(/\s+/)[0].split("/").map(row => {
    const out = [];
    for (const ch of row) {
      if (/\d/.test(ch)) for (let i = 0; i < Number(ch); i++) out.push(null);
      else out.push(ch);
    }
    return out;
  });
}


function parseBest(raw) {
  if (raw == null) return null;
  let value = raw;
  if (typeof raw === "object") {
    value = raw.bestmove ?? raw.bestMove ?? raw.move ?? raw.uci ?? raw.value ?? raw.data ?? null;
  }
  if (typeof value === "object" && value) {
    value = value.bestmove ?? value.bestMove ?? value.move ?? value.uci ?? value.value ?? null;
  }
  if (value && typeof value === "object") {
    const pvs = Array.isArray(value.pvs) ? value.pvs : null;
    if (pvs && pvs[0] && typeof pvs[0].moves === "string") {
      const move = pvs[0].moves.trim().split(/\s+/)[0];
      if (move && /^[a-h][1-8][a-h][1-8][qrbn]?$/i.test(move)) return move.toLowerCase();
    }
    if (typeof value.moves === "string") {
      const move = value.moves.trim().split(/\s+/)[0];
      if (move && /^[a-h][1-8][a-h][1-8][qrbn]?$/i.test(move)) return move.toLowerCase();
    }
  }
  const text = typeof value === "string" ? value.trim() : (value == null ? "" : String(value).trim());
  if (!text) return null;
  const direct = matchesPattern(/^(?:[a-h][1-8]){2}[qrbn]?$/i, text) ? text : null;
  if (direct) return direct.toLowerCase();
  const m = /bestmove\s+([a-h][1-8][a-h][1-8][qrbn]?)/i.exec(text) || /([a-h][1-8][a-h][1-8][qrbn]?)/i.exec(text);
  return m ? m[1].toLowerCase() : null;
}

function formatEval(data) {
  if (!data || typeof data !== "object") return "";
  const mate = data.mate ?? data.mat ?? data.checkmate ?? null;
  if (mate !== undefined && mate !== null && mate !== "") return "Chiếu hết sau " + Math.abs(Number(mate)) + " nước (" + (Number(mate) > 0 ? "Trắng" : "Đen") + " thắng)";

  const evalValue = data.evaluation ?? data.eval ?? data.score ?? data.cp ?? null;
  if (evalValue !== undefined && evalValue !== null && evalValue !== "") {
    const v = Number(evalValue);
    if (!Number.isNaN(v)) return "Đánh giá: " + (v > 0 ? "+" : "") + v.toFixed(2);
  }

  if (Array.isArray(data.pvs) && data.pvs[0]) {
    const pv = data.pvs[0];
    if (pv && pv.cp !== undefined && pv.cp !== null) {
      const v = Number(pv.cp) / 100;
      return "Đánh giá: " + (v > 0 ? "+" : "") + v.toFixed(2);
    }
    if (pv && pv.mate !== undefined && pv.mate !== null) {
      return "Chiếu hết sau " + Math.abs(Number(pv.mate)) + " nước (" + (Number(pv.mate) > 0 ? "Trắng" : "Đen") + " thắng)";
    }
  }
  return "";
}


function renderBoardInto(boardEl, arrowEl, fen, move, flip, showArrow) {
  const grid = parseBoard(fen);
  boardEl.textContent = "";
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const file = flip ? 7 - col : col;
      const rank = flip ? row : 7 - row;
      const piece = grid[7 - rank][file];
      const div = document.createElement("div");
      let cls = "sq " + ((file + rank) % 2 === 1 ? "l" : "d");
      if (move && showArrow) {
        if ((move.from[0] === file && move.from[1] === rank) || (move.to[0] === file && move.to[1] === rank)) cls += " hl";
      }
      div.className = cls;
      div.dataset.f = file; div.dataset.r = rank;
      if (piece) {
        const span = document.createElement("span");
        span.className = piece === piece.toUpperCase() ? "p-w" : "p-b";
        span.textContent = GLYPH[piece.toUpperCase()];
        div.appendChild(span);
      }
      boardEl.appendChild(div);
    }
  }
  arrowEl.textContent = "";
  if (!move || !showArrow) return;
  const pt = ([f, r]) => [(flip ? 7 - f : f) + 0.5, (flip ? r : 7 - r) + 0.5];
  const [x1, y1] = pt(move.from), [x2, y2] = pt(move.to);
  const ns = "http://www.w3.org/2000/svg";
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len, head = 0.32;
  const line = document.createElementNS(ns, "line");
  Object.entries({ x1, y1, x2: x2 - ux * head * 0.6, y2: y2 - uy * head * 0.6, stroke: "rgba(40,190,140,.85)", "stroke-width": 0.16, "stroke-linecap": "round" })
    .forEach(([k, v]) => line.setAttribute(k, v));
  const tri = document.createElementNS(ns, "polygon");
  const px = -uy, py = ux;
  tri.setAttribute("points", `${x2},${y2} ${x2 - ux * head + px * 0.2},${y2 - uy * head + py * 0.2} ${x2 - ux * head - px * 0.2},${y2 - uy * head - py * 0.2}`);
  tri.setAttribute("fill", "rgba(40,190,140,.9)");
  arrowEl.append(line, tri);
}

/* ---------- Dán FEN / dựng thế cờ ---------- */
function extractFen(text) {
  const m = /((?:[rnbqkpRNBQKP1-8]{1,8}\/){7}[rnbqkpRNBQKP1-8]{1,8})(?:\s+([wb])\s+(-|[KQkq]{1,4})\s+(-|[a-h][36])(?:\s+(\d+)\s+(\d+))?)?/.exec(String(text || ""));
  if (!m) return null;
  if (!m[2]) return m[1] + " w - - 0 1";
  return `${m[1]} ${m[2]} ${m[3]} ${m[4]} ${m[5] ?? 0} ${m[6] ?? 1}`;
}

function gridToFen(grid, turn) {
  const placement = grid.map(row => {
    let s = "", n = 0;
    for (const c of row) { if (!c) n++; else { if (n) { s += n; n = 0; } s += c; } }
    return s + (n || "");
  }).join("/");
  let castle = "";
  if (grid[7][4] === "K") { if (grid[7][7] === "R") castle += "K"; if (grid[7][0] === "R") castle += "Q"; }
  if (grid[0][4] === "k") { if (grid[0][7] === "r") castle += "k"; if (grid[0][0] === "r") castle += "q"; }
  return `${placement} ${turn === "b" ? "b" : "w"} ${castle || "-"} - 0 1`;
}

function parseFenState(fen) {
  const parts = String(fen || "").trim().split(/\s+/);
  const board = parseBoard(parts[0] || "8/8/8/8/8/8/8/8");
  return {
    board,
    turn: (parts[1] === "b" ? "b" : "w"),
    castle: parts[2] || "-",
    ep: parts[3] || "-",
    halfmove: Number(parts[4] || 0),
    fullmove: Number(parts[5] || 1)
  };
}

function cloneBoard(grid) {
  return grid.map(row => row.slice());
}

function boardSquareToName([row, col]) {
  return String.fromCharCode(97 + col) + (8 - row);
}

function squareNameToCoord(square) {
  const m = /^([a-h])([1-8])$/i.exec(String(square || ""));
  if (!m) return null;
  return [8 - Number(m[2]), m[1].toLowerCase().charCodeAt(0) - 97];
}

function normalizeSanToken(san) {
  return String(san || "").replace(/[+#!?]+/g, "").replace(/^\d+\./g, "").replace(/\s+/g, "").trim();
}

function moveToSan(grid, move, turn) {
  if (move && move.castle) return move.castle === "kingside" ? "O-O" : "O-O-O";
  const piece = move.piece;
  const target = boardSquareToName(move.to);
  const fileFrom = String.fromCharCode(97 + move.from[1]);
  const rankFrom = String(8 - move.from[0]);
  const pieceCode = piece.toUpperCase();
  const candidates = [];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = grid[r][c];
      if (!p || p.toUpperCase() !== pieceCode) continue;
      if ((p === p.toUpperCase()) !== (turn === "w")) continue;
      if (r === move.from[0] && c === move.from[1]) continue;
      const candidate = { from: [r, c], to: move.to, piece: p };
      if (candidate.to[0] === move.to[0] && candidate.to[1] === move.to[1]) candidates.push(candidate);
    }
  }

  let prefix = "";
  if (pieceCode !== "P") {
    prefix = pieceCode;
    if (candidates.length > 0) {
      const sameFile = candidates.some(m => m.from[1] === move.from[1]);
      const sameRank = candidates.some(m => m.from[0] === move.from[0]);
      if (!sameFile) prefix += fileFrom;
      else if (!sameRank) prefix += rankFrom;
      else prefix += fileFrom + rankFrom;
    }
  }

  let san = prefix;
  if (pieceCode === "P") {
    if (move.capture) san = fileFrom;
    san += move.capture ? "x" : "";
  } else if (move.capture) {
    san += "x";
  }
  san += target;
  if (move.promotion) san += "=" + move.promotion.toUpperCase();
  return san;
}

function generatePseudoMoves(grid, turn) {
  const moves = [];
  const inBounds = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
  const isWhite = side => side === side.toUpperCase();
  const enemy = side => side === "w" ? "b" : "w";

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = grid[r][c];
      if (!piece || isWhite(piece) !== (turn === "w")) continue;
      const color = turn;
      const dir = color === "w" ? -1 : 1;
      const isPawn = piece.toUpperCase() === "P";
      const isKnight = piece.toUpperCase() === "N";
      const isBishop = piece.toUpperCase() === "B";
      const isRook = piece.toUpperCase() === "R";
      const isQueen = piece.toUpperCase() === "Q";
      const isKing = piece.toUpperCase() === "K";

      if (isPawn) {
        const step = r + dir;
        if (inBounds(step, c) && !grid[step][c]) {
          const promotion = step === 0 || step === 7 ? "Q" : null;
          moves.push({ from: [r, c], to: [step, c], piece, capture: false, promotion, castle: null });
          const startRow = color === "w" ? 6 : 1;
          const double = r + dir * 2;
          if (r === startRow && !grid[double][c] && inBounds(double, c)) {
            moves.push({ from: [r, c], to: [double, c], piece, capture: false, promotion: null, castle: null });
          }
        }
        for (const dc of [-1, 1]) {
          const rr = r + dir, cc = c + dc;
          if (!inBounds(rr, cc)) continue;
          const target = grid[rr][cc];
          if (target && isWhite(target) !== isWhite(piece)) {
            const promotion = rr === 0 || rr === 7 ? "Q" : null;
            moves.push({ from: [r, c], to: [rr, cc], piece, capture: true, promotion, castle: null });
          }
        }
      }

      if (isKnight) {
        for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
          const rr = r + dr, cc = c + dc;
          if (!inBounds(rr, cc)) continue;
          const target = grid[rr][cc];
          if (!target || isWhite(target) !== isWhite(piece)) {
            moves.push({ from: [r, c], to: [rr, cc], piece, capture: !!target, promotion: null, castle: null });
          }
        }
      }

      if (isBishop || isRook || isQueen) {
        const dirs = [];
        if (isBishop) dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
        if (isRook) dirs.push([-1,0],[1,0],[0,-1],[0,1]);
        if (isQueen) dirs.push([-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]);
        for (const [dr, dc] of dirs) {
          let rr = r + dr, cc = c + dc;
          while (inBounds(rr, cc)) {
            const target = grid[rr][cc];
            if (!target) {
              moves.push({ from: [r, c], to: [rr, cc], piece, capture: false, promotion: null, castle: null });
            } else {
              if (isWhite(target) !== isWhite(piece)) moves.push({ from: [r, c], to: [rr, cc], piece, capture: true, promotion: null, castle: null });
              break;
            }
            rr += dr; cc += dc;
          }
        }
      }

      if (isKing) {
        for (const [dr, dc] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]) {
          const rr = r + dr, cc = c + dc;
          if (!inBounds(rr, cc)) continue;
          const target = grid[rr][cc];
          if (!target || isWhite(target) !== isWhite(piece)) {
            moves.push({ from: [r, c], to: [rr, cc], piece, capture: !!target, promotion: null, castle: null });
          }
        }

        if (color === "w" && r === 7 && c === 4 && !grid[7][5] && !grid[7][6] && grid[7][7] === "R") {
          moves.push({ from: [7, 4], to: [7, 6], piece, capture: false, promotion: null, castle: "kingside" });
        }
        if (color === "w" && r === 7 && c === 4 && !grid[7][1] && !grid[7][2] && !grid[7][3] && grid[7][0] === "R") {
          moves.push({ from: [7, 4], to: [7, 2], piece, capture: false, promotion: null, castle: "queenside" });
        }
        if (color === "b" && r === 0 && c === 4 && !grid[0][5] && !grid[0][6] && grid[0][7] === "r") {
          moves.push({ from: [0, 4], to: [0, 6], piece, capture: false, promotion: null, castle: "kingside" });
        }
        if (color === "b" && r === 0 && c === 4 && !grid[0][1] && !grid[0][2] && !grid[0][3] && grid[0][0] === "r") {
          moves.push({ from: [0, 4], to: [0, 2], piece, capture: false, promotion: null, castle: "queenside" });
        }
      }
    }
  }

  return moves;
}

function applySanMove(grid, turn, san) {
  const token = normalizeSanToken(san);
  if (!token) return null;

  if (matchesPattern(/^0-0(-0)?$/i, token) || matchesPattern(/^O-O(-O)?$/i, token)) {
    const direction = token.toUpperCase().includes("O-O-O") ? "queenside" : "kingside";
    const base = cloneBoard(grid);
    const kingRow = turn === "w" ? 7 : 0;
    const kingFrom = 4;
    const rookFrom = direction === "kingside" ? 7 : 0;
    const rookTo = direction === "kingside" ? 5 : 3;
    const kingTo = direction === "kingside" ? 6 : 2;
    const king = base[kingRow][kingFrom];
    const rook = base[kingRow][rookFrom];
    if (!king || !rook) return null;
    base[kingRow][kingFrom] = null;
    base[kingRow][kingTo] = king;
    base[kingRow][rookFrom] = null;
    base[kingRow][rookTo] = rook;
    return { grid: base, turn: turn === "w" ? "b" : "w" };
  }

  const moves = generatePseudoMoves(grid, turn);
  const match = moves.filter(move => normalizeSanToken(moveToSan(grid, move, turn)) === token);
  if (!match.length) return null;

  const move = match[0];
  const next = cloneBoard(grid);
  const piece = next[move.from[0]][move.from[1]];
  next[move.from[0]][move.from[1]] = null;

  if (move.capture) {
    const targetSquare = next[move.to[0]][move.to[1]];
    if (targetSquare) next[move.to[0]][move.to[1]] = null;
  }

  if (move.castle) {
    const row = turn === "w" ? 7 : 0;
    if (move.castle === "kingside") {
      next[row][5] = next[row][7];
      next[row][7] = null;
    }
    if (move.castle === "queenside") {
      next[row][3] = next[row][0];
      next[row][0] = null;
    }
  }

  const promo = move.promotion ? move.promotion.toUpperCase() : piece.toUpperCase();
  next[move.to[0]][move.to[1]] = promo === "P" ? (turn === "w" ? "P" : "p") : (turn === "w" ? promo : promo.toLowerCase());
  return { grid: next, turn: turn === "w" ? "b" : "w" };
}

function extractPgnMoves(text) {
  const cleaned = String(text || "")
    .replace(/\{[^}]*\}/g, " ")
    .replace(/\[[^\]]+\]/g, " ")
    .replace(/;.*$/gm, " ")
    .replace(/\d+\s*\.(?:\s*\.)?/g, " ")
    .replace(/\d+\s*\-\s*\d+\s*(?:\/\s*\d+\s*)?/g, " ")
    .replace(/\*/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return [];

  const rawTokens = cleaned.match(/[A-Za-z0-9O\-]+(?:=[QRBN])?[+#!?]*/g) || [];
  const moves = rawTokens.filter(token => {
    const norm = token.trim();
    if (!norm) return false;
    if (matchesPattern(/^(?:1-0|0-1|1\/2-1\/2|draw)$/i, norm)) return false;
    return matchesPattern(/[a-zA-Z]/, norm);
  }).map(token => token.replace(/\s+/g, ""));

  return moves;
}

// Bộ sửa thế cờ: chọn quân rồi bấm vào ô trên bàn cờ. api = { getFen(), setFen(fen) }
function createEditor(container, boardEl, api) {
  let active = false, tool = "P";
  container.textContent = "";
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

  const toggleLabel = mk("label", "ed-toggle");
  const cb = document.createElement("input"); cb.type = "checkbox";
  toggleLabel.append(cb, mk("span", "", "Sửa thế cờ trên bàn"));

  const tools = mk("div", "ed-tools"); tools.hidden = true;
  const toolBtns = [];
  for (const p of "KQRBNPkqrbnp") {
    const b = mk("button", "ed-piece " + (p === p.toUpperCase() ? "p-w" : "p-b"), GLYPH[p.toUpperCase()]);
    b.type = "button"; b.dataset.tool = p; b.title = p === p.toUpperCase() ? "Quân Trắng" : "Quân Đen";
    toolBtns.push(b); tools.appendChild(b);
  }
  const eraser = mk("button", "ed-piece", "⌫"); eraser.type = "button"; eraser.dataset.tool = "x"; eraser.title = "Xóa quân";
  toolBtns.push(eraser); tools.appendChild(eraser);

  const row = mk("div", "ed-row"); row.hidden = true;
  const turn = document.createElement("select");
  turn.innerHTML = '<option value="w">Trắng đi</option><option value="b">Đen đi</option>';
  const clear = mk("button", "", "Xóa bàn"); clear.type = "button";
  const init = mk("button", "", "Thế cờ đầu"); init.type = "button";
  row.append(turn, clear, init);

  container.append(toggleLabel, tools, row);

  const fenTurn = () => (api.getFen().split(/\s+/)[1] === "b" ? "b" : "w");
  const mark = () => toolBtns.forEach(b => b.classList.toggle("sel", b.dataset.tool === tool));
  mark();

  cb.addEventListener("change", () => {
    active = cb.checked; tools.hidden = row.hidden = !active; turn.value = fenTurn();
    boardEl.classList.toggle("editing", active);
  });
  tools.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    tool = b.dataset.tool; mark();
  });
  turn.addEventListener("change", () => {
    const g = parseBoard(api.getFen());
    api.setFen(gridToFen(g, turn.value));
  });
  clear.addEventListener("click", () => {
    api.setFen(gridToFen(Array.from({ length: 8 }, () => Array(8).fill(null)), turn.value));
  });
  init.addEventListener("click", () => {
    api.setFen("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"); turn.value = "w";
  });
  boardEl.addEventListener("click", e => {
    if (!active) return;
    const sq = e.target.closest(".sq");
    if (!sq || sq.dataset.f === undefined) return;
    const file = Number(sq.dataset.f), rank = Number(sq.dataset.r), r = 7 - rank;
    const grid = parseBoard(api.getFen());
    if (tool === "x") grid[r][file] = null;
    else if (grid[r][file] === tool) grid[r][file] = null;
    else {
      if (/[pP]/.test(tool) && (rank === 0 || rank === 7)) return; // tốt không đứng hàng 1 / 8
      grid[r][file] = tool;
    }
    api.setFen(gridToFen(grid, turn.value));
  });
  return { refresh() { turn.value = fenTurn(); } };
}
