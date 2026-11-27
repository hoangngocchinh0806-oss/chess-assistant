// Bảng nổi: chỉ hiển thị công cụ phân tích FEN trên trang. KHÔNG đọc nội dung trang, KHÔNG thao tác trên trang.
(() => {
  if (window.top !== window || window.__chessAssistantPanel) return;
  window.__chessAssistantPanel = true;

  const CSS = `
  :host{all:initial}
  *{box-sizing:border-box}
  .wrap{position:fixed;top:90px;right:14px;z-index:2147483647;font:13px system-ui,-apple-system,Segoe UI,sans-serif;color:#edf3f8;max-width:calc(100vw - 20px)}
  .fab{width:44px;height:44px;border-radius:50%;border:1px solid #367969;background:#245347;color:#fff;font-size:22px;cursor:pointer;display:grid;place-items:center;box-shadow:0 4px 14px rgba(0,0,0,.4);touch-action:none;user-select:none}
  .panel{width:min(320px, calc(100vw - 16px));background:#101720;border:1px solid #304052;border-radius:12px;box-shadow:0 8px 28px rgba(0,0,0,.5);overflow:hidden}
  .bar{display:flex;align-items:center;gap:8px;padding:9px 11px;background:#1a2633;cursor:move;user-select:none}
  .bar b{flex:1;font-size:13px}
  .bar button{width:26px;height:26px;border-radius:6px;border:1px solid #405367;background:#293849;color:#fff;cursor:pointer;font-size:14px;line-height:1;padding:0}
  .body{padding:11px}
  label{display:block;color:#bdc9d7;font-size:11px;margin:8px 0 4px}
  select,textarea{width:100%;background:#101923;color:#edf3f8;border:1px solid #405367;border-radius:8px;padding:7px;font:inherit}
  textarea{height:56px;resize:vertical;font:11px ui-monospace,monospace}
  .row{display:flex;gap:6px;margin-top:8px}
  .row button{flex:1;border:1px solid #367969;border-radius:8px;background:#245347;color:#fff;padding:8px;font:600 12px system-ui;cursor:pointer}
  .row button.sec{background:#293849;border-color:#405367}
  button:disabled{opacity:.55;cursor:wait}
  .scan-overlay{position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483646;background:rgba(0,0,0,.15);display:none}
  .scan-overlay.active{display:block}
  .scan-box{position:absolute;border:2px solid #75dfbd;background:rgba(117,223,189,.12);box-shadow:inset 0 0 0 9999px rgba(21,31,44,.15)}
  .best{font-size:20px;font-weight:750;color:#75dfbd;margin:8px 0 2px}
  .muted{color:#a8b4c4;font-size:11px}
  .status{color:#f2cc78;font-size:11px;min-height:14px;margin-top:4px}
  .status.error{color:#ff8a8a}
  .status.success{color:#8ae7b1}
  .tg{display:flex;gap:12px;margin-top:8px}
  .tg label{display:flex;align-items:center;gap:5px;margin:0;color:#edf3f8;cursor:pointer}
  .tg input{accent-color:#3aa88a}
  .bw{position:relative;width:240px;height:240px;margin:10px auto 0}
  .bw[hidden]{display:none}
  .board{display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);width:100%;height:100%;border:1px solid #405367;border-radius:5px;overflow:hidden}
  .sq{display:grid;place-items:center;font-size:21px;line-height:1}
  .sq.l{background:#e8d9b5}.sq.d{background:#a77b57}
  .sq.hl{box-shadow:inset 0 0 0 3px rgba(117,223,189,.9)}
  .p-w{color:#fff;text-shadow:0 0 2px #000,0 0 2px #000}.p-b{color:#111;text-shadow:0 0 1px #fff}
  .arrow{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
  .editor{margin-top:10px}
  .ed-toggle{display:flex;align-items:center;gap:6px;margin:0;cursor:pointer;color:#edf3f8;font-size:12px}
  .ed-tools{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}
  .ed-tools button{width:28px;height:28px;padding:0;font-size:18px;line-height:1;background:#cdbf9a;border:2px solid transparent;border-radius:6px;cursor:pointer}
  .ed-tools button.sel{border-color:#75dfbd}
  .ed-row{display:flex;gap:6px;margin-top:8px}
  .ed-row select{flex:1.2;padding:5px;font-size:12px}
  .ed-row button{flex:1;border:1px solid #405367;border-radius:8px;background:#293849;color:#fff;padding:6px;font:600 11px system-ui;cursor:pointer}
  .board.editing .sq{cursor:crosshair}
  [hidden]{display:none!important}

  @media (max-width: 480px) {
    .wrap{top:10px;right:8px;left:auto}
    .fab{width:48px;height:48px;font-size:24px}
    .panel{width:min(90vw, 300px)}
    .body{padding:10px}
    .row{flex-direction:column}
    .row button{width:100%}
    .bar{padding:8px 10px}
    .best{font-size:18px}
    .bw{width:210px;height:210px}
  }
  `;

  const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  const host = document.createElement("div");
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
    <style>${CSS}</style>
    <div class="wrap" id="wrap">
      <button class="fab" id="fab" title="Mở menu Chess Assistant">♟</button>
      <div class="panel" id="panel" hidden>
        <div class="bar" id="bar"><span>♟</span><b>Chess Assistant</b><button id="min" title="Đóng menu">–</button></div>
        <div class="body">
          <label for="lv">Mức phân tích</label>
          <select id="lv">
            <option value="6">Dễ · depth 6</option><option value="10" selected>Trung bình · depth 10</option>
            <option value="14">Khó · depth 14</option><option value="18">Mạnh · depth 18</option><option value="20">Rất mạnh · depth 20</option>
          </select>
          <label for="playerColor">Mình cầm</label>
          <select id="playerColor">
            <option value="w" selected>Trắng</option>
            <option value="b">Đen</option>
          </select>
          <label class="tg" for="autoPlay" style="margin-top:8px;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 2px;">
            <span>Tự động đánh</span>
            <input id="autoPlay" type="checkbox">
          </label>
          <textarea id="fen" hidden spellcheck="false"></textarea>
          <div class="row">
            <button id="scan" class="sec">📷 Nhận diện</button>
            <button id="go">Phân tích</button>
          </div>
          <div class="tg" style="margin-top:8px;">
            <label for="showBoardToggle" style="display:flex;align-items:center;justify-content:space-between;width:100%;padding:0 2px;">
              <span>Hiển thị bàn cờ</span>
              <input id="showBoardToggle" type="checkbox" checked>
            </label>
          </div>
          <div class="best" id="best">Chưa phân tích</div>
          <div class="muted" id="ev"></div>
          <div class="status" id="st" role="status"></div>
          <div class="bw" id="bw"><div class="board" id="board"></div><svg class="arrow" id="arrow" viewBox="0 0 8 8"></svg></div>
          <div class="editor" id="editor" hidden></div>
        </div>
      </div>
    </div>`;
  const $ = id => root.getElementById(id);
  const on = (id, type, handler) => {
    const el = $(id);
    if (el) el.addEventListener(type, handler);
  };

  let fen = START, move = null, boardFlip = false, detectedPlayerColor = "w";
  let lastAutoDetectedFen = null;
  let lastAnalyzedKey = null;
  let lastAnalyzedAt = 0;
  let analysisLocked = false;
  let autoMoveLocked = false;
  let lastAutoMoveAt = 0;

  function getSelectedPlayerColor() {
    const selected = ($("playerColor") && $("playerColor").value) || detectedPlayerColor || "w";
    return selected === "b" ? "b" : "w";
  }

  function applySelectedSide(side) {
    const value = side === "b" ? "b" : "w";
    detectedPlayerColor = value;
    boardFlip = value === "b";
    if ($("playerColor")) $("playerColor").value = value;
  }

  function matchesPattern(pattern, value) {
    if (!pattern || typeof pattern.test !== "function") return false;
    return pattern.test(String(value ?? ""));
  }

  function isExtensionContextInvalidated(error) {
    const text = String(error && (error.message || error) || "");
    return /extension context invalidated|context invalidated/i.test(text);
  }

  async function safeStorageGet(keys) {
    try {
      return await chrome.storage.local.get(keys);
    } catch (error) {
      if (isExtensionContextInvalidated(error)) return {};
      throw error;
    }
  }

  async function safeStorageSet(data) {
    try {
      await chrome.storage.local.set(data);
      return true;
    } catch (error) {
      if (isExtensionContextInvalidated(error)) return false;
      throw error;
    }
  }

  async function safeSendRuntimeMessage(message) {
    try {
      return await chrome.runtime.sendMessage(message);
    } catch (error) {
      if (isExtensionContextInvalidated(error)) return null;
      throw error;
    }
  }

  async function directAnalyzeFen(fenText, depth = 8) {
    const providers = [
      `https://lichess.org/api/cloud-eval?fen=${encodeURIComponent(String(fenText || ""))}`,
      `https://stockfish.online/api/s/v2.php?fen=${encodeURIComponent(String(fenText || ""))}&depth=${depth}`,
      `https://stockfish.online/api/s/v1.php?fen=${encodeURIComponent(String(fenText || ""))}&depth=${depth}`,
      `https://stockfish.online/api/stockfish.php?fen=${encodeURIComponent(String(fenText || ""))}&depth=${depth}`
    ];

    for (const url of providers) {
      try {
        const res = await fetch(url, { credentials: "omit" });
        if (!res || !res.ok) continue;
        const data = await res.json();
        if (!data || typeof data !== "object") continue;

        const payload = data;
        const bestmove = parseBest(payload.bestmove ?? payload.bestMove ?? payload.move ?? payload.uci ?? payload.moves ?? payload.result ?? payload.data ?? payload);
        if (!bestmove) continue;

        const evaluation = formatEval(payload);
        const depthValue = payload.depth ?? (payload.pvs && payload.pvs[0] && payload.pvs[0].depth) ?? depth;
        return { ok: true, data: { ...payload, bestmove, evaluation, depth: depthValue } };
      } catch (e) {
        continue;
      }
    }
    return null;
  }

  function hasChromeRuntime() {
    return !!(window.chrome && chrome.storage && chrome.runtime);
  }

  function draw() {
    const showBoard = $("showBoardToggle") ? $("showBoardToggle").checked : true;
    $("bw").hidden = !showBoard;
    renderBoardInto($("board"), $("arrow"), fen, move, boardFlip, true);
  }
  async function save() {
    try {
      await safeStorageSet({
        fen: $("fen").value, level: $("lv").value, playerColor: $("playerColor").value || "w",
        autoPlay: $("autoPlay") ? $("autoPlay").checked : false,
        showBoard: $("showBoardToggle") ? $("showBoardToggle").checked : true,
        showArrow: true, flip: false, panelOpen: !$("panel").hidden, autoRead: true
      });
    } catch (e) {}
  }
  function setOpen(open) {
    $("panel").hidden = !open;
    $("fab").hidden = open;
    if (open) draw();
    save();
  }

  function ensureHostInserted() {
    if (document.documentElement && !document.documentElement.contains(host)) {
      document.documentElement.appendChild(host);
    }
  }

  let fabDragMoved = false;
  on("fab", "click", (event) => {
    if (event && event.defaultPrevented) return;
    if (fabDragMoved) {
      fabDragMoved = false;
      return;
    }
    setOpen(true);
  });
  on("min", "click", () => setOpen(false));

  const editor = createEditor($("editor"), $("board"), {
    getFen: () => fen,
    setFen: f => {
      fen = f; move = null; $("fen").value = f;
      $("best").textContent = "Chưa phân tích"; $("ev").textContent = "";
      $("st").textContent = validateFen(f) || "";
      draw(); save();
    }
  });

  function pieceCodeFromClassName(className) {
    const text = String(className || "").toLowerCase();
    const lower = text.replace(/-/g, " ");
    if (lower.includes("white") || lower.includes("w ") || lower.includes("wk") || lower.includes("wq") || lower.includes("wr") || lower.includes("wb") || lower.includes("wn") || lower.includes("wp")) {
      if (lower.includes("king") || lower.includes("wk")) return "K";
      if (lower.includes("queen") || lower.includes("wq")) return "Q";
      if (lower.includes("rook") || lower.includes("wr")) return "R";
      if (lower.includes("bishop") || lower.includes("wb")) return "B";
      if (lower.includes("knight") || lower.includes("wn")) return "N";
      if (lower.includes("pawn") || lower.includes("wp")) return "P";
    }
    if (lower.includes("black") || lower.includes("b ") || lower.includes("bk") || lower.includes("bq") || lower.includes("br") || lower.includes("bb") || lower.includes("bn") || lower.includes("bp")) {
      if (lower.includes("king") || lower.includes("bk")) return "k";
      if (lower.includes("queen") || lower.includes("bq")) return "q";
      if (lower.includes("rook") || lower.includes("br")) return "r";
      if (lower.includes("bishop") || lower.includes("bb")) return "b";
      if (lower.includes("knight") || lower.includes("bn")) return "n";
      if (lower.includes("pawn") || lower.includes("bp")) return "p";
    }
    return null;
  }

  function pieceCodeFromSitePiece(raw) {
    const value = String(raw || "").trim().toLowerCase();
    if (!matchesPattern(/^[wb][pnbrqk]$/, value)) return null;
    const map = { p: "P", n: "N", b: "B", r: "R", q: "Q", k: "K" };
    const piece = map[value[1]];
    if (!piece) return null;
    return value[0] === "w" ? piece : piece.toLowerCase();
  }

  function detectTurnFromText(text) {
    const lower = String(text || "").toLowerCase();
    if (matchesPattern(/black\s+to\s+move|duyệt\s+đen|đen\s+đi|black\s+turn|it\s+is\s+black|trắng\s+đã|move\s+for\s+black/i, lower)) return "b";
    if (matchesPattern(/white\s+to\s+move|duyệt\s+trắng|trắng\s+đi|white\s+turn|it\s+is\s+white|move\s+for\s+white/i, lower)) return "w";
    return "w";
  }

  function inferPlayerColorFromBoardMap(boardMap) {
    let whiteBottom = 0;
    let blackBottom = 0;
    let whiteTop = 0;
    let blackTop = 0;
    for (const [square, code] of boardMap.entries()) {
      const match = /^([a-h])([1-8])$/i.exec(square);
      if (!match) continue;
      const rank = Number(match[2]);
      const isWhite = code === code.toUpperCase();
      if (rank <= 2) {
        if (isWhite) whiteBottom += 1;
        else blackBottom += 1;
      }
      if (rank >= 7) {
        if (isWhite) whiteTop += 1;
        else blackTop += 1;
      }
    }
    const nearBottom = blackBottom - whiteBottom;
    const nearTop = whiteTop - blackTop;
    if (nearBottom > 0 || (nearBottom === 0 && nearTop > 0)) return "b";
    if (nearBottom < 0 || (nearBottom === 0 && nearTop < 0)) return "w";
    return "w";
  }

  function detectBoardFromDomState() {
    const boardMap = new Map();
    const nodes = document.querySelectorAll('[data-piece][data-square]');
    for (const el of nodes) {
      const square = (el.getAttribute && el.getAttribute('data-square')) || '';
      const code = pieceCodeFromSitePiece(el.getAttribute('data-piece'));
      if (!matchesPattern(/^[a-h][1-8]$/i, square) || !code) continue;
      const key = square.toLowerCase();
      boardMap.set(key, code);
    }
    if (!boardMap.size) return null;

    const rows = [];
    for (let rank = 8; rank >= 1; rank--) {
      let empty = 0;
      let row = "";
      for (const file of "abcdefgh") {
        const sq = file + rank;
        const code = boardMap.get(sq);
        if (code) {
          if (empty) row += String(empty);
          row += code;
          empty = 0;
        } else {
          empty += 1;
        }
      }
      if (empty) row += String(empty);
      rows.push(row);
    }

    const playerColor = inferPlayerColorFromBoardMap(boardMap);
    const turn = detectTurnFromText((document.body && (document.body.innerText || document.body.textContent)) || '');
    const fen = rows.join('/') + ' ' + turn + ' - - 0 1';
    const valid = validateFen(fen) === null ? { fen, turn, playerColor } : null;
    return valid;
  }

  function parseChessComSquareClass(className) {
    const match = /(?:^|\s)square-(\d)(\d)(?:\s|$)/.exec(String(className || ''));
    if (!match) return null;
    const fileDigit = Number(match[1]);
    const rankDigit = Number(match[2]);
    if (fileDigit < 1 || fileDigit > 8 || rankDigit < 1 || rankDigit > 8) return null;
    const file = 'abcdefgh'[fileDigit - 1];
    const rank = String(rankDigit);
    return file + rank;
  }

  function detectBoardFromChessComState() {
    const boardMap = new Map();

    const directPieceCandidates = Array.from(document.querySelectorAll('.piece, .highlight, .hover-square'));
    for (const el of directPieceCandidates) {
      const className = (el.className || '').toString();
      const squareFromClass = parseChessComSquareClass(className);
      const code = pieceCodeFromClassName(className);
      if (!squareFromClass || !code) continue;
      boardMap.set(squareFromClass.toLowerCase(), code);
    }

    if (!boardMap.size) {
      const boardRoot = document.querySelector('.board, .board-layout, .board-layout-pieces, [class*="board"]');
      const pieces = Array.from(document.querySelectorAll('.piece'));
      if (boardRoot && pieces.length) {
        const boardRect = boardRoot.getBoundingClientRect();
        if (boardRect && boardRect.width && boardRect.height) {
          const cellWidth = boardRect.width / 8;
          const cellHeight = boardRect.height / 8;
          for (const el of pieces) {
            const className = (el.className || '').toString();
            const code = pieceCodeFromClassName(className);
            if (!code) continue;
            const rect = el.getBoundingClientRect();
            const localX = rect.left - boardRect.left;
            const localY = rect.top - boardRect.top;
            const col = Math.min(7, Math.max(0, Math.floor(localX / cellWidth)));
            const row = Math.min(7, Math.max(0, Math.floor(localY / cellHeight)));
            const file = 'abcdefgh'[col];
            const rank = String(8 - row);
            const square = file + rank;
            if (/^[a-h][1-8]$/i.test(square)) boardMap.set(square.toLowerCase(), code);
          }
        }
      }
    }

    if (!boardMap.size) {
      const candidates = Array.from(document.querySelectorAll('.piece, div.square, .square, [data-square], [data-testid*="square"], [class*="square"], [aria-label*="square"]'));
      for (const el of candidates) {
        const className = (el.className || '').toString();
        const squareFromClass = parseChessComSquareClass(className);
        const square = (
          squareFromClass ||
          ((el.getAttribute && el.getAttribute('data-square')) ||
          (el.getAttribute && el.getAttribute('data-square-id')) ||
          (el.getAttribute && el.getAttribute('data-id')) ||
          (el.getAttribute && el.getAttribute('data-coord')) ||
          (el.getAttribute && el.getAttribute('aria-label')) ||
          '')
        ).trim();
        if (!matchesPattern(/^[a-h][1-8]$/i, square)) continue;

        let code = pieceCodeFromClassName(className);
        if (!code) {
          const raw = (el.getAttribute && (el.getAttribute('data-piece') || el.getAttribute('data-role') || el.getAttribute('data-name')))
            || (el.getAttribute && el.getAttribute('piece'))
            || (el.title || '')
            || (el.getAttribute && el.getAttribute('aria-label'))
            || '';
          if (/^(w|b)[pnbrqk]$/i.test(String(raw).trim())) code = pieceCodeFromSitePiece(raw);
        }
        if (!code) continue;
        boardMap.set(square.toLowerCase(), code);
      }
    }

    if (!boardMap.size) return null;

    const rows = [];
    for (let rank = 8; rank >= 1; rank--) {
      let empty = 0;
      let row = "";
      for (const file of "abcdefgh") {
        const sq = file + rank;
        const code = boardMap.get(sq);
        if (code) {
          if (empty) row += String(empty);
          row += code;
          empty = 0;
        } else {
          empty += 1;
        }
      }
      if (empty) row += String(empty);
      rows.push(row);
    }

    const playerColor = inferPlayerColorFromBoardMap(boardMap);
    const turn = detectTurnFromText((document.body && (document.body.innerText || document.body.textContent)) || '');
    const fen = rows.join('/') + ' ' + turn + ' - - 0 1';
    return validateFen(fen) === null ? { fen, turn, playerColor } : null;
  }

  function detectBoardFromPapergamesState() {
    const squares = Array.from(document.querySelectorAll('[data-square]'));
    if (!squares.length) return null;

    const boardMap = new Map();
    for (const squareEl of squares) {
      const square = String(squareEl.getAttribute('data-square') || '').trim().toLowerCase();
      if (!/^[a-h][1-8]$/.test(square)) continue;

      const pieceEl = squareEl.querySelector('use.piece, .piece, [href^="#"], [data-piece]') ||
        Array.from(squareEl.querySelectorAll('*')).find(el => {
          const href = (el.getAttribute && (el.getAttribute('href') || el.getAttribute('xlink:href'))) || '';
          return /^#?[wb][pnbrqk]$/i.test(String(href).trim());
        });
      if (!pieceEl) continue;

      const href = (pieceEl.getAttribute && (pieceEl.getAttribute('href') || pieceEl.getAttribute('xlink:href'))) || '';
      const pieceCode = pieceCodeFromSitePiece(String(href).replace(/^#/, '')) || pieceCodeFromSitePiece(pieceEl.getAttribute && pieceEl.getAttribute('data-piece'));
      if (!pieceCode) continue;
      boardMap.set(square, pieceCode);
    }
    if (!boardMap.size) return null;

    const rows = [];
    for (let rank = 8; rank >= 1; rank--) {
      let empty = 0;
      let row = "";
      for (const file of "abcdefgh") {
        const sq = file + rank;
        const code = boardMap.get(sq);
        if (code) {
          if (empty) row += String(empty);
          row += code;
          empty = 0;
        } else {
          empty += 1;
        }
      }
      if (empty) row += String(empty);
      rows.push(row);
    }

    const playerColor = inferPlayerColorFromBoardMap(boardMap);
    const turn = detectTurnFromText((document.body && (document.body.innerText || document.body.textContent)) || '');
    const fen = rows.join('/') + ' ' + turn + ' - - 0 1';
    return validateFen(fen) === null ? { fen, turn, playerColor } : null;
  }

  function extractFenFromPageText() {
    const text = document.body ? (document.body.innerText || document.body.textContent || '') : '';
    const candidates = [];
    const re = /(?:^|[^A-Za-z0-9])((?:[prnbqkPRNBQK1-8]{1,8}\/?){7}[prnbqkPRNBQK1-8]{1,8}\s+[wb]\s+(?:-|[KQkq]{1,4})\s+(?:-|[a-h][36])(?:\s+\d+\s+\d+)?)\b/g;
    let match;
    while ((match = re.exec(text))) {
      candidates.push(match[1].trim());
    }

    if (!candidates.length) {
      const nodeList = document.querySelectorAll('[data-fen],[data-board],[data-position],[data-pgn],script,meta');
      for (const node of nodeList) {
        const raw = (node.textContent || node.getAttribute('content') || node.getAttribute('data-fen') || node.getAttribute('data-board') || '').trim();
        const fen = extractFen(raw);
        if (fen) candidates.push(fen);
      }
    }

    if (!candidates.length) return null;
    for (const candidate of candidates) {
      if (validateFen(candidate) === null) return candidate;
    }
    return null;
  }

  function extractPieceCodeFromNode(node) {
    if (!node) return null;
    const href = (node.getAttribute && (node.getAttribute('href') || node.getAttribute('xlink:href'))) || '';
    if (href) {
      const cleaned = String(href).replace(/^#/, '').trim();
      const siteCode = pieceCodeFromSitePiece(cleaned);
      if (siteCode) return siteCode;
    }
    const raw = (node.getAttribute && node.getAttribute('data-piece')) || (node.getAttribute && node.getAttribute('piece')) || '';
    if (matchesPattern(/^[KQRBNPkqrbnp]$/, raw)) return raw;
    const siteCode = pieceCodeFromSitePiece(raw);
    if (siteCode) return siteCode;

    const className = (node.className || '').toString();
    const code = pieceCodeFromClassName(className);
    if (code) return code;

    if (node.textContent && matchesPattern(/^[KQRBNPkqrbnp]$/, node.textContent.trim())) return node.textContent.trim();
    return null;
  }

  function detectBoardFromPage() {
    const directBoard = detectBoardFromDomState();
    if (directBoard) return directBoard;

    const papergamesBoard = detectBoardFromPapergamesState();
    if (papergamesBoard) return papergamesBoard;

    const chessComBoard = detectBoardFromChessComState();
    if (chessComBoard) return chessComBoard;

    const fenFromText = extractFenFromPageText();
    if (fenFromText) {
      const turn = fenFromText.split(/\s+/)[1] || 'w';
      const boardMap = new Map();
      const grid = parseBoard(fenFromText.split(/\s+/)[0]);
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const piece = grid[r][c];
          if (!piece) continue;
          const sq = String.fromCharCode(97 + c) + (8 - r);
          boardMap.set(sq, piece);
        }
      }
      const playerColor = inferPlayerColorFromBoardMap(boardMap);
      return { fen: fenFromText, turn, playerColor };
    }

    const boardMap = new Map();
    const seen = new Set();
    const nodes = Array.from(document.querySelectorAll('*'));

    for (const el of nodes) {
      const square =
        (el.getAttribute && (el.getAttribute('data-square') || el.getAttribute('data-coord') || el.getAttribute('data-id') || el.getAttribute('data-square-id'))) ||
        (el.ariaLabel && matchesPattern(/^[a-h][1-8]$/i, el.ariaLabel.trim()) ? el.ariaLabel.trim().toLowerCase() : '') ||
        (el.className && String(el.className).match(/(?:^|\s)([a-h][1-8])(?:\s|$)/i)?.[1] || '');

      if (!square || !matchesPattern(/^[a-h][1-8]$/i, square)) continue;
      const piece = extractPieceCodeFromNode(el) || (el.querySelector ? extractPieceCodeFromNode(el.querySelector('[data-piece],[piece],[class*="piece"],[class*="pawn"],[class*="knight"],[class*="bishop"],[class*="rook"],[class*="queen"],[class*="king"]')) : null);
      if (!piece) continue;
      const key = square.toLowerCase();
      if (!seen.has(key)) {
        boardMap.set(key, piece);
        seen.add(key);
      }
    }

    if (boardMap.size === 0) return null;

    const grid = Array.from({ length: 8 }, () => Array(8).fill(null));
    for (const [square, code] of boardMap.entries()) {
      const coord = squareNameToCoord(square);
      if (!coord) continue;
      const [r, c] = coord;
      grid[r][c] = code;
    }

    const turn = detectTurnFromText((document.body.innerText || document.body.textContent || '').toLowerCase());
    const fen = gridToFen(grid, turn);
    const playerColor = inferPlayerColorFromBoardMap(boardMap);
    return validateFen(fen) === null ? { fen, turn, playerColor } : null;
  }

  function tryAutoDetectBoard() {
    if (analysisLocked || autoMoveLocked) return false;
    const detected = detectBoardFromPage();
    if (!detected || !detected.fen || validateFen(detected.fen) !== null) return false;
    if (lastAutoDetectedFen === detected.fen) return true;
    lastAutoDetectedFen = detected.fen;
    applyDetectedBoard(detected);

    const analysisKey = `${detected.fen}|${getSelectedPlayerColor()}|${$("lv").value}`;
    const now = Date.now();
    if (lastAnalyzedKey === analysisKey && now - lastAnalyzedAt < 1500) return true;
    lastAnalyzedKey = analysisKey;
    lastAnalyzedAt = now;
    $("go").click();
    return true;
  }

  function startBoardScanLoop() {
    if (window.__chessAssistantBoardScan) return;
    let attempts = 0;
    const timer = setInterval(() => {
      attempts += 1;
      if (tryAutoDetectBoard()) {
        clearInterval(timer);
        window.__chessAssistantBoardScan = null;
        return;
      }
      if (attempts >= 30) {
        clearInterval(timer);
        window.__chessAssistantBoardScan = null;
      }
    }, 500);
    window.__chessAssistantBoardScan = timer;

    tryAutoDetectBoard();

    const observer = new MutationObserver(() => {
      if (tryAutoDetectBoard()) {
        observer.disconnect();
        clearInterval(timer);
        window.__chessAssistantBoardScan = null;
      }
    });
    observer.observe(document.body || document.documentElement, { childList: true, subtree: true, attributes: true });
    setTimeout(() => {
      observer.disconnect();
      clearInterval(timer);
      window.__chessAssistantBoardScan = null;
    }, 20000);
  }

  function setStatus(message, kind = "info") {
    const el = $("st");
    el.textContent = message || "";
    el.classList.remove("error", "success");
    if (kind === "error") el.classList.add("error");
    if (kind === "success") el.classList.add("success");
  }

  function debugBoardState() {
    const pieces = Array.from(document.querySelectorAll('[data-piece][data-square]'));
    if (!pieces.length) {
      setStatus("Debug: không thấy [data-piece][data-square] trên trang hiện tại.", "error");
      return null;
    }
    const sample = pieces.slice(0, 12).map(el => {
      const sq = el.getAttribute('data-square');
      const piece = el.getAttribute('data-piece');
      return `${sq}:${piece}`;
    }).join(', ');
    const msg = `Debug: thấy ${pieces.length} ô có quân. Ví dụ: ${sample}`;
    setStatus(msg, "success");
    return { count: pieces.length, sample };
  }

  function moveFromUci(uci) {
    if (!uci || !matchesPattern(/^[a-h][1-8][a-h][1-8][qrbn]?$/i, uci)) return null;
    const moveText = String(uci).trim().toLowerCase();
    const fromSq = moveText.slice(0, 2);
    const toSq = moveText.slice(2, 4);
    const fromFile = "abcdefgh".indexOf(fromSq[0]);
    const toFile = "abcdefgh".indexOf(toSq[0]);
    const fromRank = Number(fromSq[1]) - 1;
    const toRank = Number(toSq[1]) - 1;
    if (fromFile < 0 || toFile < 0 || fromRank < 0 || toRank < 0) return null;
    return {
      from: [fromFile, fromRank],
      to: [toFile, toRank]
    };
  }

  function formatBestMoveText(uci) {
    if (!uci) return "Chưa phân tích";
    const move = String(uci).trim();
    const promo = move.length === 5 ? " (phong " + move[4].toUpperCase() + ")" : "";
    return move.slice(0, 2) + " → " + move.slice(2, 4) + promo;
  }

  function dispatchBoardClick(el, clientX = 0, clientY = 0) {
    if (!el) return;
    const events = ["pointerdown", "mousedown", "mouseup", "click", "pointerup"];
    for (const type of events) {
      el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, clientX, clientY, button: 0, buttons: 1 }));
    }
    el.click?.();
  }

  function getSquareBoardCenter(square) {
    const sq = String(square || "").trim().toLowerCase();
    if (!/^[a-h][1-8]$/.test(sq)) return null;
    const boardRoot = document.querySelector('#board-play-computer, .board-layout-chessboard, .board-board, .board, svg[role="img"], g.board, rect.square') || document.body;
    const boardRect = boardRoot.getBoundingClientRect ? boardRoot.getBoundingClientRect() : null;
    if (!boardRect || !boardRect.width || !boardRect.height) return null;
    const fileIndex = sq.charCodeAt(0) - 97;
    const rank = Number(sq[1]) - 1;
    return {
      x: boardRect.left + ((fileIndex + 0.5) / 8) * boardRect.width,
      y: boardRect.top + ((7 - rank + 0.5) / 8) * boardRect.height,
      boardRect
    };
  }

  function findBoardSquareFromCoordinates(square) {
    const sq = String(square || "").trim().toLowerCase();
    if (!/^[a-h][1-8]$/.test(sq)) return null;

    const boardRoot = document.querySelector('#board-play-computer, .board-layout-chessboard, .board-board, .board, svg[role="img"], g.board, rect.square') || document.body;
    const boardRect = boardRoot.getBoundingClientRect ? boardRoot.getBoundingClientRect() : null;
    if (!boardRect || !boardRect.width || !boardRect.height) return null;

    const fileIndex = sq.charCodeAt(0) - 97;
    const rank = Number(sq[1]) - 1;
    const centerX = boardRect.left + ((fileIndex + 0.5) / 8) * boardRect.width;
    const centerY = boardRect.top + ((7 - rank + 0.5) / 8) * boardRect.height;

    const element = document.elementFromPoint(centerX, centerY);
    return element && element.closest ? element.closest('.piece, .square, .square-1, .square-2, .square-3, .square-4, .square-5, .square-6, .square-7, .square-8, [data-square], [data-coord], [data-square-id], [data-id]') : null;
  }

  function squareClassFromUci(square) {
    const sq = String(square || "").trim().toLowerCase();
    if (!/^[a-h][1-8]$/.test(sq)) return null;
    const fileIndex = sq.charCodeAt(0) - 97;
    const rank = Number(sq[1]);
    return `${fileIndex + 1}${rank}`;
  }

  function squareSelectorsFor(square) {
    const sq = String(square || "").trim().toLowerCase();
    if (!sq) return [];

    const squareClass = squareClassFromUci(sq);
    const selectors = [];
    if (squareClass) {
      selectors.push(
        `.piece.square-${squareClass}`,
        `.highlight.square-${squareClass}`,
        `.hint.square-${squareClass}`,
        `.hover-square.square-${squareClass}`,
        `.square-${squareClass}`
      );
    }

    selectors.push(
      `[data-square="${sq}"]`,
      `[data-square="${sq.toUpperCase()}"]`,
      `[data-coord="${sq}"]`,
      `[data-square-id="${sq}"]`,
      `[data-id="${sq}"]`,
      `*[data-piece][data-square="${sq}"]`,
      `*[data-piece][data-square="${sq.toUpperCase()}"]`,
      `rect.square[data-square="${sq}"]`,
      `rect.square[data-square="${sq.toUpperCase()}"]`,
      `rect[data-square="${sq}"]`,
      `rect[data-square="${sq.toUpperCase()}"]`,
      `svg rect[data-square="${sq}"]`,
      `svg [data-square="${sq}"]`,
      `g[data-square="${sq}"]`,
      `g[data-square="${sq.toUpperCase()}"]`
    );

    return selectors;
  }

  function findSquareElement(square) {
    const sq = String(square || "").trim().toLowerCase();
    if (!sq) return null;

    for (const sel of squareSelectorsFor(sq)) {
      const el = document.querySelector(sel);
      if (el) return el;
    }

    const chessFallback = findBoardSquareFromCoordinates(sq);
    if (chessFallback) return chessFallback;

    const squareClass = squareClassFromUci(sq);
    if (squareClass) {
      const chessComFallback = document.querySelector(`.square-${squareClass}`) || document.querySelector(`.piece.square-${squareClass}`);
      if (chessComFallback) return chessComFallback;
    }

    return null;
  }

  function triggerAutoMove(uci) {
    if (!uci || !$("autoPlay") || !$("autoPlay").checked || autoMoveLocked) return false;
    const moveText = String(uci).trim().toLowerCase();
    if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(moveText)) return false;
    const now = Date.now();
    if (now - lastAutoMoveAt < 1200) return false;
    lastAutoMoveAt = now;
    autoMoveLocked = true;

    const fromSq = moveText.slice(0, 2);
    const toSq = moveText.slice(2, 4);
    const fromEl = findSquareElement(fromSq);
    if (!fromEl) {
      autoMoveLocked = false;
      return false;
    }

    const targetSelectors = squareSelectorsFor(toSq);
    const fromCenter = getSquareBoardCenter(fromSq);
    const toCenter = getSquareBoardCenter(toSq);

    setTimeout(() => {
      try {
        const sourceTarget = fromEl;
        dispatchBoardClick(sourceTarget, fromCenter ? fromCenter.x : 0, fromCenter ? fromCenter.y : 0);
        setTimeout(() => {
          try {
            let targetEl = null;
            for (const sel of targetSelectors) {
              targetEl = document.querySelector(sel);
              if (targetEl) break;
            }
            if (!targetEl && toCenter) {
              const targetHit = document.elementFromPoint(toCenter.x, toCenter.y) || document.querySelector('#board-play-computer, .board-layout-chessboard, .board-board, .board');
              if (targetHit) {
                dispatchBoardClick(targetHit, toCenter.x, toCenter.y);
              }
            } else if (targetEl) {
              dispatchBoardClick(targetEl, toCenter ? toCenter.x : 0, toCenter ? toCenter.y : 0);
            } else {
              autoMoveLocked = false;
              return;
            }
          } finally {
            setTimeout(() => { autoMoveLocked = false; }, 400);
          }
        }, 180);
      } catch (e) {
        autoMoveLocked = false;
      }
    }, 200);
    return true;
  }

  function normalizeFenForSelectedSide(fenText, side) {
    const parts = String(fenText || "").trim().split(/\s+/);
    if (parts.length < 2) return fenText;
    const target = side === "b" ? "b" : "w";
    return `${parts[0]} ${target}${parts.slice(2).length ? " " + parts.slice(2).join(" ") : ""}`;
  }

  function applyDetectedBoard(result) {
    if (!result || !result.fen || validateFen(result.fen) !== null) return false;
    const playerColor = getSelectedPlayerColor();
    fen = result.fen; move = null;
    applySelectedSide(playerColor);
    $("fen").value = fen;
    $("best").textContent = "Đã đọc bàn cờ";
    $("ev").textContent = `Tự động nhận diện từ trang web · Mình cầm ${playerColor === "w" ? "Trắng" : "Đen"}`;
    setStatus(`Đã đọc bàn cờ thành công. Mình cầm ${playerColor === "w" ? "Trắng" : "Đen"}.`, "success");
    draw();
    save();
    return true;
  }

  on("scan", "click", () => {
    const scanEl = $("scan");
    if (!scanEl) return;
    scanEl.disabled = true;
    setStatus("Đang quét bàn cờ trên trang…");
    setTimeout(() => {
      const result = detectBoardFromPage();
      if (applyDetectedBoard(result)) {
        const goEl = $("go"); if (goEl) goEl.click();
      } else {
        debugBoardState();
        setStatus("Không phát hiện được bàn cờ trên trang này.", "error");
      }
      scanEl.disabled = false;
    }, 300);
  });

  on("paste", "click", async () => {
    const stEl = $("st"), fenEl = $("fen");
    if (!stEl || !fenEl) return;
    let text = "";
    try { text = await navigator.clipboard.readText(); }
    catch (e) { stEl.textContent = "Không đọc được clipboard. Hãy nhấn Ctrl+V vào ô FEN."; fenEl.focus(); return; }
    const f = extractFen(text);
    if (!f) { stEl.textContent = "Clipboard không chứa FEN hợp lệ."; return; }
    const problem = validateFen(f);
    if (problem) { stEl.textContent = problem; return; }
    fenEl.value = f; fen = f; move = null; editor.refresh(); draw(); save();
    const goEl = $("go"); if (goEl) goEl.click();
  });

  on("lv", "change", () => { draw(); save(); });
  on("autoPlay", "change", () => { save(); });
  on("showBoardToggle", "change", () => { draw(); save(); });
  on("playerColor", "change", () => {
    const value = $("playerColor").value || "w";
    applySelectedSide(value);
    lastAutoDetectedFen = null;
    const sentence = value === "w" ? "Trắng" : "Đen";
    $("ev").textContent = `Mình cầm ${sentence}`;
    setStatus(`Đã chọn: mình cầm ${sentence}.`, "success");
    draw();
    save();
  });
  on("fen", "input", () => {
    const fenEl = $("fen");
    if (!fenEl) return;
    const v = fenEl.value.trim();
    if (!validateFen(v)) { fen = v; move = null; editor.refresh(); draw(); }
    save();
  });
  on("reset", "click", () => {
    const fenEl = $("fen");
    if (!fenEl) return;
    fenEl.value = START; fen = START; move = null; editor.refresh();
    $("best").textContent = "Chưa phân tích"; $("ev").textContent = ""; $("st").textContent = "";
    draw(); save();
  });

  on("go", "click", async () => {
    if (analysisLocked || autoMoveLocked) {
      setStatus("Đang xử lý nước đi trước đó, vui lòng chờ…");
      return;
    }
    const v = $("fen").value.trim();
    const problem = validateFen(v);
    if (problem) { $("st").textContent = problem; return; }
    const selectedColor = $("playerColor").value || "w";
    const analysisFen = normalizeFenForSelectedSide(v, selectedColor);
    const analysisKey = `${analysisFen}|${$("lv").value}`;
    const now = Date.now();
    if (lastAnalyzedKey === analysisKey && now - lastAnalyzedAt < 1500) return;
    lastAnalyzedKey = analysisKey;
    lastAnalyzedAt = now;
    analysisLocked = true;
    fen = v; move = null; draw();
    $("go").disabled = true;
    $("best").textContent = "Đang phân tích…"; $("ev").textContent = ""; $("st").textContent = "";
    try {
      let r = null;
      try {
        r = await safeSendRuntimeMessage({ type: "analyze", fen: analysisFen, depth: $("lv").value });
      } catch (e) {
        r = null;
      }
      let data = null;
      if (r && r.ok) {
        data = r.data;
      } else {
        const direct = await directAnalyzeFen(analysisFen, Number($("lv").value) || 8);
        if (direct && direct.ok) {
          data = direct.data;
        } else {
          throw new Error((r && r.error) || "Không nhận được phản hồi.");
        }
      }
      if (!data || typeof data !== "object") throw new Error("Không nhận được dữ liệu phân tích từ Stockfish.");
      if (data.success === false) throw new Error(data.error || data.data || "Không phân tích được vị trí này.");
      const uci = parseBest(data.bestmove ?? data);
      if (!uci) throw new Error("Không có nước đi hợp lệ.");
      const moveCoords = moveFromUci(uci);
      move = moveCoords || { from: ["abcdefgh".indexOf(uci[0]), Number(uci[1]) - 1], to: ["abcdefgh".indexOf(uci[2]), Number(uci[3]) - 1] };
      $("best").textContent = formatBestMoveText(uci);
      $("ev").textContent = [formatEval(data), data.depth !== undefined ? "Depth: " + data.depth : ""].filter(Boolean).join(" · ");
      $("st").textContent = selectedColor === "b" ? "Đang hiển thị nước đi cho Đen." : "Hoàn tất.";
      draw();
      if ($("autoPlay") && $("autoPlay").checked) {
        triggerAutoMove(uci);
      }
    } catch (e) {
      $("best").textContent = "Chưa phân tích được";
      const msg = String(e.message || "");
      $("st").textContent = /404|429|403|too many requests|rate limit/i.test(msg)
        ? "Máy phân tích đang quá tải hoặc endpoint tạm thời không khả dụng, xin chờ vài giây rồi thử lại."
        : msg;
    } finally {
      analysisLocked = false;
      $("go").disabled = false;
      save();
    }
  });

  // Kéo bảng bằng thanh tiêu đề hoặc quả bóng ở góc màn hình
  (() => {
    const bar = $("bar"), wrap = $("wrap"), fab = $("fab");
    if (!wrap) return;
    let sx, sy, ox, oy, dragging = false;

    const moveWrap = (e) => {
      if (!dragging) return;
      const maxX = Math.max(0, innerWidth - 60);
      const maxY = Math.max(0, innerHeight - 40);
      const x = Math.min(Math.max(0, ox + e.clientX - sx), maxX);
      const y = Math.min(Math.max(0, oy + e.clientY - sy), maxY);
      wrap.style.left = x + "px"; wrap.style.top = y + "px"; wrap.style.right = "auto";
    };

    if (bar) {
      bar.addEventListener("pointerdown", e => {
        if (e.target.tagName === "BUTTON") return;
        dragging = true; const r = wrap.getBoundingClientRect();
        sx = e.clientX; sy = e.clientY; ox = r.left; oy = r.top; bar.setPointerCapture(e.pointerId);
      });
      bar.addEventListener("pointermove", moveWrap);
      bar.addEventListener("pointerup", () => { dragging = false; });
      bar.addEventListener("pointercancel", () => { dragging = false; });
    }

    if (fab) {
      fab.addEventListener("pointerdown", e => {
        if (!$("panel") || !$("panel").hidden) return;
        dragging = true; fabDragMoved = false; const r = wrap.getBoundingClientRect();
        sx = e.clientX; sy = e.clientY; ox = r.left; oy = r.top; fab.setPointerCapture(e.pointerId);
        e.preventDefault();
      });
      fab.addEventListener("pointermove", e => {
        if (!dragging) return;
        if (Math.abs(e.clientX - sx) > 4 || Math.abs(e.clientY - sy) > 4) fabDragMoved = true;
        moveWrap(e);
      });
      fab.addEventListener("pointerup", () => { dragging = false; });
      fab.addEventListener("pointercancel", () => { dragging = false; });
    }
  })();

  async function init() {
    let s = {};
    try {
      if (hasChromeRuntime()) {
        s = await safeStorageGet(["fen", "level", "showBoard", "showArrow", "flip", "panelOpen", "overlay", "autoRead", "playerColor"]);
      }
    } catch (e) {}
    $("fen").value = s.fen || START;
    fen = validateFen($("fen").value) ? START : $("fen").value.trim();
    if (s.level && Number(s.level) <= 15) $("lv").value = s.level;
    if (s.playerColor === "b" || s.playerColor === "w") $("playerColor").value = s.playerColor;
    if ($("autoPlay")) $("autoPlay").checked = !!(s.autoPlay ?? false);
    if ($("showBoardToggle")) $("showBoardToggle").checked = s.showBoard !== false;
    applySelectedSide(getSelectedPlayerColor());
    draw();
    setOpen(false);
    if ((s.overlay ?? true)) ensureHostInserted();
    const startAutoScan = () => {
      setTimeout(() => {
        startBoardScanLoop();
      }, 1000);
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", startAutoScan, { once: true });
    } else {
      startAutoScan();
    }
  }

  // Bật/tắt bảng nổi từ popup ngay lập tức
  try {
    if (hasChromeRuntime()) {
      chrome.storage.onChanged.addListener((changes, area) => {
        try {
          if (area !== "local" || !changes.overlay) return;
          if (changes.overlay.newValue) ensureHostInserted();
          else host.remove();
        } catch (error) {
          if (!isExtensionContextInvalidated(error)) throw error;
        }
      });
    }
  } catch (error) {
    if (!isExtensionContextInvalidated(error)) throw error;
  }

  init();
})();
