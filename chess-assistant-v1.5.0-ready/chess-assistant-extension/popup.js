const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const MAX_DEPTH = 20;
const TIMEOUT_MS = 20000;
const $ = id => document.getElementById(id);

let currentMove = null; // {from:[file,rank], to:[file,rank]}
let currentFen = START_FEN;

/* ---------- Bàn cờ ---------- */
function renderBoard() {
  renderBoardInto($("board"), $("arrow"), currentFen, currentMove, $("flip").checked, $("showArrow").checked);
}

function setFenFromEditor(fen) {
  currentFen = fen; currentMove = null;
  $("fen").value = fen;
  $("best").textContent = "Chưa phân tích";
  $("evaluation").textContent = "";
  $("status").textContent = validateFen(fen) || "";
  renderBoard();
  saveSettings();
}

const editor = createEditor($("editor"), $("board"), { getFen: () => currentFen, setFen: setFenFromEditor });

function applyToggles() {
  $("boardWrap").hidden = !$("showBoard").checked;
  $("editor").hidden = !$("showBoard").checked;
  $("showArrow").disabled = !$("showBoard").checked;
  $("flip").disabled = !$("showBoard").checked;
  if ($("showBoard").checked) renderBoard();
}

/* ---------- Lưu cài đặt ---------- */
async function saveSettings() {
  try {
    await chrome.storage.local.set({
      level: $("level").value, fen: $("fen").value,
      showBoard: $("showBoard").checked, overlay: $("overlay").checked, showArrow: $("showArrow").checked, flip: $("flip").checked,
      autoAnalyze: $("autoAnalyze").checked
    });
  } catch (e) { /* bỏ qua lỗi lưu */ }
}

async function loadSettings() {
  let s = {};
  try { s = await chrome.storage.local.get(["level","fen","showBoard","showArrow","flip","overlay","autoAnalyze"]); } catch (e) {}
  $("level").value = s.level && Number(s.level) <= MAX_DEPTH ? s.level : "12";
  if (!$("level").value) $("level").value = "12";
  $("fen").value = s.fen || START_FEN;
  $("showBoard").checked = s.showBoard ?? true;
  $("showArrow").checked = s.showArrow ?? true;
  $("flip").checked = s.flip ?? false;
  $("overlay").checked = s.overlay ?? true;
  $("autoAnalyze").checked = s.autoAnalyze ?? true;
  currentFen = validateFen($("fen").value) ? START_FEN : $("fen").value.trim();
  applyToggles();
}

function showPgnResult(messages) {
  const list = $("pgnResult");
  list.innerHTML = "";
  messages.forEach(msg => {
    const li = document.createElement("li");
    li.textContent = msg.text;
    if (msg.ok !== undefined) li.className = msg.ok ? "ok" : "bad";
    list.appendChild(li);
  });
}

function readPgnFromTextarea() {
  const text = $("pgn").value || "";
  const moves = extractPgnMoves(text);
  if (!moves.length) {
    showPgnResult([{ ok: false, text: "PGN rỗng hoặc không đọc được nước đi hợp lệ." }]);
    return [];
  }
  const details = moves.map((move, index) => `${index + 1}. ${move}`);
  showPgnResult([{ ok: true, text: `Đã đọc ${moves.length} nước đi: ${details.slice(0, 10).join(" · ")}${details.length > 10 ? " ..." : ""}` }]);
  return moves;
}

async function autoScorePgn() {
  const text = $("pgn").value || "";
  const moves = extractPgnMoves(text);
  if (!moves.length) {
    showPgnResult([{ ok: false, text: "Không có dữ liệu PGN để tự động chấm." }]);
    return;
  }

  const button = $("autoScore");
  button.disabled = true;
  const log = [];
  let grid = parseBoard(START_FEN);
  let turn = "w";
  const total = Math.min(moves.length, 20);

  try {
    for (let i = 0; i < total; i++) {
      const move = moves[i];
      const result = applySanMove(grid, turn, move);
      if (!result) {
        log.push({ ok: false, text: `Nước ${i + 1}: không hiểu ${move}` });
        break;
      }
      grid = result.grid;
      turn = result.turn;
      log.push({ ok: true, text: `${i + 1}. ${move}` });
    }
    if (!log.length) throw new Error("Không thể áp dụng nước đi nào.");
    const fen = gridToFen(grid, turn);
    $("fen").value = fen;
    currentFen = fen; currentMove = null;
    editor.refresh();
    if ($("showBoard").checked) renderBoard();
    saveSettings();
    showPgnResult(log.concat([{ ok: true, text: `Vị trí hiện tại: ${fen}` }, { ok: true, text: "Đang phân tích vị trí cuối cùng bằng Stockfish..." }]));
    $("status").textContent = `Đọc PGN xong: ${total} nước đi. Đang phân tích vị trí cuối.`;
    if ($("autoAnalyze").checked) setTimeout(() => { $("analyze").click(); }, 50);
  } catch (error) {
    showPgnResult([{ ok: false, text: error.message || "Không thể tự động chấm PGN." }]);
    $("status").textContent = "Không thể tự động chấm PGN.";
  } finally {
    button.disabled = false;
  }
}

$("readPgn").addEventListener("click", () => readPgnFromTextarea());
$("autoScore").addEventListener("click", async () => {
  await autoScorePgn();
});
$("pgnFile").addEventListener("change", async (event) => {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const text = await file.text();
  $("pgn").value = text;
  readPgnFromTextarea();
});

/* ---------- Phân tích ---------- */
$("start").addEventListener("click", () => {
  $("fen").value = START_FEN;
  currentFen = START_FEN; currentMove = null;
  $("best").textContent = "Chưa phân tích";
  $("evaluation").textContent = "Đã đặt lại vị trí ban đầu.";
  $("status").textContent = "";
  editor.refresh();
  if ($("showBoard").checked) renderBoard();
  saveSettings();
});

$("fen").addEventListener("input", () => {
  const fen = $("fen").value.trim();
  if (!validateFen(fen)) {
    currentFen = fen; currentMove = null;
    $("status").textContent = "";
    editor.refresh();
    if ($("showBoard").checked) renderBoard();
  }
  saveSettings();
});

["showBoard", "showArrow", "flip", "level", "overlay", "autoAnalyze"].forEach(id =>
  $(id).addEventListener("change", () => { applyToggles(); saveSettings(); }));

$("paste").addEventListener("click", async () => {
  let text = "";
  try { text = await navigator.clipboard.readText(); }
  catch (e) { $("status").textContent = "Không đọc được clipboard. Hãy nhấn Ctrl+V vào ô FEN."; $("fen").focus(); return; }
  const fen = extractFen(text);
  if (!fen) { $("status").textContent = "Clipboard không chứa FEN hợp lệ."; return; }
  const problem = validateFen(fen);
  if (problem) { $("status").textContent = problem; return; }
  $("fen").value = fen; currentFen = fen; currentMove = null;
  editor.refresh();
  if ($("showBoard").checked) renderBoard();
  saveSettings();
  $("analyze").click();
});

$("analyze").addEventListener("click", async () => {
  const fen = $("fen").value.trim();
  const problem = validateFen(fen);
  if (problem) { $("status").textContent = problem; return; }

  const button = $("analyze");
  button.disabled = true;
  currentFen = fen; currentMove = null;
  if ($("showBoard").checked) renderBoard();
  $("best").textContent = "Đang phân tích…";
  $("evaluation").textContent = "";
  $("status").textContent = "Đang phân tích offline (Stockfish)…";

  try {
    const depth = Math.min(Number($("level").value) || 12, 25);
    const movetime = depth >= 22 ? 60000 : depth >= 18 ? 30000 : 0;
    // Gửi qua background để dùng engine offline (WASM) + fallback online
    const result = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Quá thời gian chờ phân tích.")), 30000);
      chrome.runtime.sendMessage({ type: "analyze", fen, depth, movetime }, (res) => {
        clearTimeout(timer);
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message || "Không liên lạc được với background."));
          return;
        }
        if (!res || !res.ok) reject(new Error((res && res.error) || "Không phân tích được."));
        else resolve(res.data);
      });
    });

    const uci = parseBest(result.bestmove);
    if (!uci) throw new Error("Không có nước đi hợp lệ (thế cờ có thể đã kết thúc).");
    currentMove = {
      from: ["abcdefgh".indexOf(uci[0]), Number(uci[1]) - 1],
      to: ["abcdefgh".indexOf(uci[2]), Number(uci[3]) - 1]
    };
    $("best").textContent = uci.slice(0, 2) + " → " + uci.slice(2, 4) + (uci[4] ? " (phong " + uci[4].toUpperCase() + ")" : "");
    const parts = [formatEval(result)].filter(Boolean);
    if (result.depth !== undefined) parts.push("Depth: " + result.depth);
    if (result.source) parts.push(result.source === "offline" ? "Offline" : "Online");
    $("evaluation").textContent = parts.join(" · ");
    $("status").textContent = result.source === "offline" ? "Hoàn tất (Stockfish offline)." : "Hoàn tất (online).";
    if ($("showBoard").checked) renderBoard();
  } catch (error) {
    $("best").textContent = "Chưa phân tích được";
    $("status").textContent = (error.message || String(error)) + " · Thử lại hoặc kiểm tra FEN.";
  } finally {
    button.disabled = false;
    saveSettings();
  }
});

/* ---------- Tự kiểm tra ---------- */
const TESTS = [
  { name: "Chiếu hết 1 nước (Trắng, hàng cuối)", fen: "6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1", expect: "a1a8" },
  { name: "Chiếu hết 1 nước (Đen)", fen: "r3k3/8/8/8/8/8/5PPP/6K1 b - - 0 1", expect: "a8a1" },
  { name: "Ăn Hậu miễn phí", fen: "4k3/8/8/3q4/8/8/8/3RK3 w - - 0 1", expect: "d1d5" }
];

async function runOneTest(t) {
  try {
    const result = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("timeout")), 20000);
      chrome.runtime.sendMessage({ type: "analyze", fen: t.fen, depth: 10 }, (res) => {
        clearTimeout(timer);
        if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
        else if (!res || !res.ok) reject(new Error((res && res.error) || "lỗi"));
        else resolve(res.data);
      });
    });
    const uci = parseBest(result.bestmove);
    return uci === t.expect ? { ok: true, msg: uci + (result.source ? " (" + result.source + ")" : "") } : { ok: false, msg: "nhận " + uci + ", mong đợi " + t.expect };
  } catch (e) {
    return { ok: false, msg: e.message || String(e) };
  }
}

$("selftest").addEventListener("click", async () => {
  const btn = $("selftest"), log = $("testlog");
  btn.disabled = true; log.textContent = "";
  let pass = 0;
  const fenErr = validateFen(START_FEN) === null && validateFen("bad fen") !== null
    && extractFen("fen: " + START_FEN + " !") === START_FEN
    && gridToFen(parseBoard(START_FEN), "w") === START_FEN;
  const li0 = document.createElement("li");
  li0.className = fenErr ? "ok" : "bad";
  li0.textContent = (fenErr ? "✓ " : "✗ ") + "Kiểm tra FEN";
  log.appendChild(li0); if (fenErr) pass++;
  for (const t of TESTS) {
    const li = document.createElement("li");
    li.textContent = "… " + t.name;
    log.appendChild(li);
    const r = await runOneTest(t);
    li.className = r.ok ? "ok" : "bad";
    li.textContent = (r.ok ? "✓ " : "✗ ") + t.name + " — " + r.msg;
    if (r.ok) pass++;
  }
  const sum = document.createElement("li");
  sum.textContent = "Kết quả: " + pass + "/" + (TESTS.length + 1) + " đạt";
  log.appendChild(sum);
  btn.disabled = false;
});

loadSettings();
