"use strict";
/* Chẩn đoán độc lập: node check.js  — giả lập Chrome nói chuyện với host.js. */
const { spawn } = require("child_process");
const path = require("path");

// FEN cờ vua
const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const MATE1 = "6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1"; // Xe a1 chiếu bí a8

const host = spawn(process.execPath, [path.join(__dirname, "host.js")], { stdio: ["pipe", "pipe", "inherit"] });
let buf = Buffer.alloc(0), seq = 0;
const pending = new Map();
host.stdout.on("data", chunk => {
  buf = Buffer.concat([buf, chunk]);
  while (buf.length >= 4 && buf.length >= 4 + buf.readUInt32LE(0)) {
    const len = buf.readUInt32LE(0);
    const msg = JSON.parse(buf.subarray(4, 4 + len).toString("utf8"));
    buf = buf.subarray(4 + len);
    const p = pending.get(msg.id); if (p) { pending.delete(msg.id); p(msg); }
  }
});
function call(payload, ms = 60000) {
  return new Promise((resolve, reject) => {
    const id = ++seq;
    const timer = setTimeout(() => reject(new Error("hết thời gian chờ")), ms);
    pending.set(id, m => { clearTimeout(timer); resolve(m); });
    const body = Buffer.from(JSON.stringify({ ...payload, id }));
    const head = Buffer.alloc(4); head.writeUInt32LE(body.length, 0);
    host.stdin.write(Buffer.concat([head, body]));
  });
}
const show = (ok, text) => console.log((ok ? "✓ " : "✗ ") + text);

(async () => {
  let failed = 0;
  const ping = await call({ type: "ping" });
  if (!ping.ok) { show(false, "Không khởi động được Stockfish: " + ping.error); host.kill(); process.exit(1); }
  show(true, `${ping.engine} — ${ping.threads} luồng, hash ${ping.hashMB} MB, mạng: ${ping.nnue || "(mặc định)"}`);
  show(true, "File chạy: " + (ping.path || ping.file || "(ok)"));

  const a = await call({ type: "analyze", fen: START, movetime: 1500, multipv: 1 });
  const okA = a.ok && /^[a-h][1-8][a-h][1-8][qrbn]?$/i.test(a.bestmove);
  if (!okA) failed++;
  show(okA, okA
    ? `Thế khai cuộc: ${a.bestmove} (độ sâu ${a.depth}, ${(a.nodes || 0).toLocaleString("vi-VN")} nút, ${Math.round((a.nps || 0) / 1000)}k nút/giây)`
    : "Phân tích khai cuộc lỗi: " + (a.error || JSON.stringify(a)));

  const m = await call({ type: "analyze", fen: MATE1, depth: 8, movetime: 3000 });
  const okM = m.ok && m.bestmove && (
    (m.score && m.score.mate === 1) ||
    (m.evaluation && m.evaluation.mate === 1) ||
    /^a1a8$/i.test(m.bestmove)
  );
  if (!okM) failed++;
  show(okM, okM
    ? `Chiếu bí trong 1: ${m.bestmove}`
    : "Không thấy chiếu bí trong 1: " + JSON.stringify(m.score || m.evaluation || m.error || m.bestmove));

  const bad = await call({ type: "analyze", fen: "abc\nquit" });
  const okB = !bad.ok;
  if (!okB) failed++;
  show(okB, "Từ chối FEN không hợp lệ (chống chèn lệnh)");

  console.log(failed ? `\n${failed} mục lỗi.` : "\nTất cả đạt — có thể dùng mức Siêu cao thủ / Thần cờ trong extension.");
  host.stdin.end();
  setTimeout(() => process.exit(failed ? 1 : 0), 300);
})().catch(error => { console.log("✗ " + error.message); host.kill(); process.exit(1); });
