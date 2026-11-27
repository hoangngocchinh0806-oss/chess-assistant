// Background – ưu tiên Stockfish native (max strength) khi có, fallback online.
const NATIVE_HOST = "com.chess.stockfish";
const MAX_DEPTH = 25;
const TIMEOUT_MS = 60000;
const MIN_REQUEST_GAP_MS = 800;
const MAX_RETRIES = 2;
const PRIMARY_PROVIDERS = [
  "https://lichess.org/api/cloud-eval",
  "https://stockfish.online/api/s/v2.php",
  "https://stockfish.online/api/s/v1.php",
  "https://api.chess.com/pub/fen/"
];

let lastRequestAt = 0;
let queue = [];
let isProcessingQueue = false;

/* ---------- Native Stockfish ---------- */
let nativePort = null;
let nativeSeq = 0;
let nativeBlockedUntil = 0;
const nativePending = new Map();

function friendlyNativeError(message) {
  const text = String(message || "");
  if (/not found/i.test(text)) return "Stockfish gốc chưa được cài (chạy native-host/install trên máy này)";
  if (/forbidden/i.test(text)) return "Native host không cho phép extension này (sửa EXTENSION_ID rồi chạy lại install)";
  return text || "Stockfish gốc không phản hồi";
}

function nativeConnect() {
  if (nativePort) return nativePort;
  const port = chrome.runtime.connectNative(NATIVE_HOST);
  port.onMessage.addListener(message => {
    const entry = nativePending.get(message && message.id);
    if (!entry) return;
    nativePending.delete(message.id);
    clearTimeout(entry.timer);
    entry.resolve(message);
  });
  port.onDisconnect.addListener(() => {
    const raw = chrome.runtime.lastError && chrome.runtime.lastError.message;
    const error = new Error(friendlyNativeError(raw || "Máy chủ Stockfish đã ngắt kết nối"));
    if (/not found|forbidden/i.test(raw || "")) nativeBlockedUntil = Date.now() + 20000;
    if (nativePort === port) nativePort = null;
    for (const entry of nativePending.values()) { clearTimeout(entry.timer); entry.reject(error); }
    nativePending.clear();
  });
  nativePort = port;
  return port;
}

function nativeCall(payload, timeoutMs) {
  return new Promise((resolve, reject) => {
    if (Date.now() < nativeBlockedUntil) { reject(new Error(friendlyNativeError("not found"))); return; }
    let port;
    try { port = nativeConnect(); } catch (error) { reject(new Error(friendlyNativeError(error.message))); return; }
    const id = ++nativeSeq;
    const timer = setTimeout(() => { nativePending.delete(id); reject(new Error("Stockfish gốc không phản hồi kịp")); }, timeoutMs);
    nativePending.set(id, { resolve, reject, timer });
    try { port.postMessage({ ...payload, id }); } catch (error) {
      clearTimeout(timer); nativePending.delete(id); reject(new Error(friendlyNativeError(error.message)));
    }
  });
}

async function analyzeNative(msg) {
  const depth = Number(msg.depth) || 0;
  const movetime = Number(msg.movetime) || (depth >= 18 ? 30000 : depth >= 14 ? 15000 : 8000);
  const reply = await nativeCall(
    { type: "analyze", fen: msg.fen, movetime, depth: depth > 0 && depth < 12 ? depth : 0 },
    movetime + 15000
  );
  if (!reply.ok) throw new Error(reply.error || "Stockfish gốc báo lỗi");
  let evaluation = reply.evaluation || reply.score;
  if (evaluation && typeof evaluation === "object") {
    if (evaluation.mate != null) evaluation = { mate: evaluation.mate };
    else if (evaluation.cp != null) evaluation = evaluation.cp / 100;
  }
  return {
    ok: true,
    data: {
      bestmove: reply.bestmove,
      evaluation,
      depth: reply.depth,
      source: "native",
      engine: reply.engine || "Stockfish",
      pv: reply.pv,
      nodes: reply.nodes,
      nps: reply.nps
    }
  };
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function shouldRetryAnalysis(error) {
  const message = String(error && error.message ? error.message : error || "");
  const status = Number(error && error.status);
  return /404|429|403|too many requests|rate limit|5\d\d|timeout/i.test(message) ||
    (Number.isFinite(status) && (status === 404 || status === 429 || status === 403 || status >= 500));
}

function normalizeAnalysisPayload(payload) {
  if (!payload || typeof payload !== "object") return payload;
  if (payload.ok === false && payload.error) {
    const err = new Error(payload.error);
    err.status = payload.status || 0;
    throw err;
  }
  if (Array.isArray(payload.pvs) && payload.pvs.length) {
    const top = payload.pvs[0];
    if (typeof top.moves === "string") {
      const first = top.moves.trim().split(/\s+/)[0];
      if (first) return { ...payload, bestmove: first, evaluation: top.cp ?? top.mate ?? null, depth: payload.depth ?? top.depth ?? null };
    }
  }
  if (typeof payload.moves === "string") {
    const first = payload.moves.trim().split(/\s+/)[0];
    if (first) return { ...payload, bestmove: first };
  }
  return payload;
}

async function analyzeOnline(msg) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const depth = Math.min(Math.max(Number(msg.depth) || 8, 1), 15);
    const now = Date.now();
    const waitFor = lastRequestAt + MIN_REQUEST_GAP_MS - now;
    if (waitFor > 0) await sleep(waitFor);
    let lastError = null;
    const fen = String(msg.fen || "").trim();
    for (const baseUrl of PRIMARY_PROVIDERS) {
      try {
        const providerUrl = new URL(baseUrl);
        if (providerUrl.hostname === "api.chess.com") {
          providerUrl.pathname = `/pub/fen/${encodeURIComponent(fen)}/`;
          providerUrl.search = "";
        } else {
          providerUrl.searchParams.set("fen", fen);
          if (!baseUrl.includes("lichess.org")) providerUrl.searchParams.set("depth", String(depth));
        }
        lastRequestAt = Date.now();
        const res = await fetch(providerUrl.toString(), { signal: controller.signal });
        if (!res.ok) {
          const err = new Error("HTTP " + res.status);
          err.status = res.status;
          throw err;
        }
        const raw = await res.text();
        let data = null;
        try { data = JSON.parse(raw); } catch (e) { data = { raw }; }
        if (providerUrl.hostname === "api.chess.com") {
          const move = data && (data.bestmove || data.move);
          if (move) return { ok: true, data: { bestmove: move, evaluation: data.eval ?? data.score ?? null, depth, source: "online" } };
        }
        const normalized = normalizeAnalysisPayload(data);
        if (normalized && (normalized.bestmove || normalized.pvs || normalized.moves)) {
          return { ok: true, data: { ...normalized, source: "online" } };
        }
        if (data && data.bestmove) return { ok: true, data: { ...normalizeAnalysisPayload(data), source: "online" } };
      } catch (e) {
        lastError = e;
        if (!shouldRetryAnalysis(e)) throw e;
      }
    }
    throw lastError || new Error("Máy phân tích không phản hồi.");
  } finally {
    clearTimeout(timer);
  }
}

async function analyzeOnce(msg) {
  // Mức cao (>=14) hoặc forceNative → ưu tiên native
  const depth = Number(msg.depth) || 10;
  const preferNative = msg.forceNative || depth >= 14 || msg.level === "max" || msg.level === "god";
  if (preferNative) {
    try {
      return await analyzeNative(msg);
    } catch (nativeErr) {
      console.warn("Native failed:", nativeErr && nativeErr.message);
      // fallback online
    }
  }
  try {
    return await analyzeOnline(msg);
  } catch (onlineErr) {
    // last resort try native even if not preferred
    try {
      return await analyzeNative(msg);
    } catch (_) {
      throw onlineErr;
    }
  }
}

async function processQueue() {
  if (isProcessingQueue) return;
  isProcessingQueue = true;
  while (queue.length) {
    const task = queue.shift();
    let attempt = 0;
    let result = { ok: false, error: "Không nhận được phản hồi." };
    while (attempt <= MAX_RETRIES) {
      try {
        result = await analyzeOnce(task.msg);
        break;
      } catch (e) {
        const isRetry = attempt < MAX_RETRIES && shouldRetryAnalysis(e);
        if (!isRetry) {
          result = { ok: false, error: e.name === "AbortError" ? "Quá thời gian chờ." : (e.message || String(e)) };
          break;
        }
        await sleep(400 * (2 ** attempt));
        attempt += 1;
      }
    }
    try { task.sendResponse(result); } catch (_) {}
  }
  isProcessingQueue = false;
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.type !== "analyze") return false;
  queue.push({ msg, sendResponse });
  processQueue();
  return true;
});

// Ping native on startup (optional)
setTimeout(() => {
  nativeCall({ type: "ping" }, 5000).then(r => {
    console.log("Stockfish native ready:", r);
  }).catch(() => {});
}, 2000);
