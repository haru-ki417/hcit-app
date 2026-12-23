// 問題データとドリルのテスト
// 使い方: node tests/check.mjs [生成回数]   （既定は 1 パターンあたり 2000 回）
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import vm from "node:vm";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = p => readFileSync(join(root, p), "utf8");
const RUNS = Number(process.argv[2] || 2000);

let failed = 0;
const ok = (cond, msg) => { if (!cond) { failed++; console.error("  NG: " + msg); } };
const section = name => console.log("■ " + name);

// 乱数を固定して、失敗したときに同じ問題を再現できるようにする
function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const math = Object.create(Math);
math.random = mulberry32(20261212);
const ctx = vm.createContext({ Math: math, console });
// index.html の読み込み順どおりに読む
const html = read("index.html");
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
ok(scripts.at(-1) === "js/app.js", "app.js が最後に読み込まれていない");
vm.runInContext(scripts.filter(s => s !== "js/app.js").map(read).join("\n") +
  "\n;globalThis.__ = {EXAM, SUBJECTS, SUBJ, FIELDS, FIELD, TOPICS, TOPIC, PT_PER, Q, GENS};", ctx);
const { EXAM, SUBJECTS, FIELDS, TOPICS, TOPIC, Q, GENS } = ctx.__;
new vm.Script(read("js/app.js")); // 画面のコードは文法だけ確かめる

section("試験の設定・科目・分野");
ok(/^\d{4}-\d{2}-\d{2}$/.test(EXAM.date), "試験日の形式");
ok(EXAM.pass > 0.5 && EXAM.pass < 0.8, "合格の目安の割合がおかしい");
ok(SUBJECTS.map(s => s.id).join() === "it,sys,med", "科目の並びが本番の順（情報処理→システム→医学・医療）でない");
const ids = FIELDS.map(f => f.id);
ok(new Set(ids).size === ids.length, "分野の id が重複している");
for (const s of SUBJECTS) {
  const m = FIELDS.filter(f => f.s === s.id).reduce((a, f) => a + f.m, 0);
  ok(m === s.n, `${s.name}: 分野の配分の合計 ${m} が問題数 ${s.n} と合わない`);
  const k = Q.filter(q => TOPIC[q.t] && FIELDS.find(f => f.id === TOPIC[q.t].f).s === s.id).length;
  ok(k >= s.n * 1.5, `${s.name}: 問題が ${k} 問しかない（模試を組むには ${s.n * 1.5} 問以上ほしい）`);
}
for (const f of FIELDS) {
  const k = Q.filter(q => TOPIC[q.t] && TOPIC[q.t].f === f.id).length;
  ok(k >= f.m, `${f.id}: 模擬試験1回分（${f.m}問）に足りない（${k}問）`);
  ok(k >= 10, `${f.id}: 問題が ${k} 問しかない`);
}

section(`出題範囲の項目 ${TOPICS.length} 個`);
const tids = TOPICS.map(t => t.id);
ok(new Set(tids).size === tids.length, "項目の id が重複している");
for (const t of TOPICS) {
  ok(ids.includes(t.f), `${t.id}: 分野 ${t.f} がない`);
  ok(Array.isArray(t.n) && t.n.length >= 4, `${t.id}: 要点が少ない`);
  const n = Q.filter(q => q.t === t.id).length;
  ok(n >= 4, `${t.id}（${t.name}）: 問題が ${n} 問しかない`);
}

section(`問題 ${Q.length} 問（うち2つ選ぶ ${Q.filter(q => Array.isArray(q.a)).length} 問）`);
const seen = new Set();
Q.forEach((q, i) => {
  const at = `問題 ${i + 1}（${q.q.slice(0, 24)}…）`;
  ok(TOPIC[q.t] !== undefined, `${at}: 項目 ${q.t} がない`);
  ok(q.c.length === 5, `${at}: 選択肢が ${q.c.length} 個（本番と同じ5択にする）`);
  ok(new Set(q.c).size === q.c.length, `${at}: 選択肢が重複している`);
  ok(q.c.every(c => c.trim() && !/^[—-]+|[—-]+$/.test(c.trim())), `${at}: 空・仮の選択肢がある`);
  const A = [].concat(q.a);
  ok(A.every(a => Number.isInteger(a) && a >= 0 && a < q.c.length), `${at}: 正解の番号が範囲外`);
  const two = /2つ選べ/.test(q.q);
  ok(two === Array.isArray(q.a), `${at}: 「2つ選べ」と正解の数が合わない`);
  if (Array.isArray(q.a)) ok(q.a.length === 2, `${at}: 2つ選ぶ問題の正解が2つでない`);
  ok(q.q.trim() && q.e.trim() && q.e.length >= 25, `${at}: 問題文か解説が短すぎる`);
  ok(!seen.has(q.q), `${at}: 同じ問題文がある`); seen.add(q.q);
  ok(!/undefined|NaN|\[object/.test(q.q + q.c.join("") + q.e), `${at}: 表示が壊れている`);
  ok((q.q + q.e).split("<code>").length === (q.q + q.e).split("</code>").length, `${at}: タグの閉じ忘れ`);
});
// 「正しいのはどれか」で、正解だけが極端に長い問題（長さで答えが分かってしまう）を数える
const longest = Q.filter(q => !Array.isArray(q.a) && q.c[0].length > 1.9 * Math.max(...q.c.slice(1).map(c => c.length)) && q.c[0].length > 20);
console.log(`  （参考）正解の選択肢だけが他の倍近く長い問題：${longest.length} 問`);

section(`ドリル ${GENS.length} 種を ${RUNS} 回ずつ生成`);
const keys = GENS.map(g => g.k);
ok(new Set(keys).size === keys.length, "ドリルの k が重複している");
for (const g of GENS) {
  ok(TOPIC[g.t] !== undefined, `${g.k}: 項目 ${g.t} がない`);
  let bad = 0, short = 0, ex = null, exs = null;
  for (let r = 0; r < RUNS; r++) {
    const q = g.fn();
    const good = q && typeof q.q === "string" && Array.isArray(q.c) && q.a === 0 && new Set(q.c).size === q.c.length &&
      !/undefined|NaN|Infinity|null/.test(q.q + q.c.join("|") + q.e) && q.c.every(c => String(c).trim()) && q.e.length >= 15;
    if (!good) { bad++; ex = ex || q; }
    if (q && q.c && q.c.length < 4) { short++; exs = exs || q; }
  }
  ok(bad === 0, `${g.k}: 壊れた問題が ${bad} 回（例: ${JSON.stringify(ex).slice(0, 240)}）`);
  ok(short === 0, `${g.k}: 選択肢が4つ未満の問題が ${short} 回（例: ${JSON.stringify(exs).slice(0, 240)}）`);
}

section("ドリルの答えの検算");
const G = k => GENS.find(g => g.k === k).fn;
for (let r = 0; r < RUNS; r++) {
  // 2進数→10進数
  let q = G("b2d")(); const b = q.q.match(/2進数 ([01]+)/)[1]; ok(q.c[0] === String(parseInt(b, 2)), `b2d: ${b} → ${q.c[0]}`);
  // 10進数→2進数
  q = G("d2b")(); const d = +q.q.match(/10進数 (\d+)/)[1]; ok(parseInt(q.c[0], 2) === d, `d2b: ${d} → ${q.c[0]}`);
  // 2の補数
  q = G("comp2")(); const v = +q.q.match(/−(\d+)/)[1]; ok(parseInt(q.c[0], 2) === 256 - v, `comp2: −${v} → ${q.c[0]}`);
  // サブネットのホスト数
  q = G("hosts")(); const p = +q.q.match(/\/(\d+)/)[1]; ok(q.c[0] === (2 ** (32 - p) - 2) + "台", `hosts: /${p} → ${q.c[0]}`);
  // 共通鍵の数
  q = G("keys")(); const n = +q.q.match(/(\d+) 人/)[1]; ok(q.c[0] === n * (n - 1) / 2 + "個", `keys: ${n}人 → ${q.c[0]}`);
  // 稼働率（直列・並列）
  q = G("avail")(); const [a1, a2] = [...q.q.matchAll(/稼働率 ([\d.]+)/g)].map(m => +m[1]);
  const exp = /並列/.test(q.q) ? 1 - (1 - a1) * (1 - a2) : a1 * a2; ok(Math.abs(+q.c[0] - exp) < 0.0006, `avail: ${a1},${a2} → ${q.c[0]}`);
  // プライベートアドレス
  q = G("private")(); const ip = q.c[0].split(".").map(Number);
  const isPriv = x => x[0] === 10 || (x[0] === 172 && x[1] >= 16 && x[1] <= 31) || (x[0] === 192 && x[1] === 168);
  ok(isPriv(ip) && q.c.slice(1).every(c => !isPriv(c.split(".").map(Number))), `private: ${q.c.join(" / ")}`);
  // ネットワークアドレス：正解はホストのアドレスを含む区切りの先頭
  q = G("netaddr")(); const [, addr, pre] = q.q.match(/(\d+\.\d+\.\d+\.\d+)\/(\d+)/); const last = +addr.split(".")[3], sz = 2 ** (32 - +pre);
  ok(+q.c[0].split(".")[3] === Math.floor(last / sz) * sz, `netaddr: ${addr}/${pre} → ${q.c[0]}`);
  // スタック：pop の順をなぞって確かめる
  q = G("stack")(); const st = [], out = [];
  q.q.split("<br>")[1].split(" → ").forEach(o => { const m = o.match(/push\((.)\)/); if (m) st.push(m[1]); else out.push(st.pop()); });
  ok(out.join("") === q.c[0], `stack: ${q.q.split("<br>")[1]} → ${q.c[0]}`);
}

section("オフライン用のファイル");
const sw = read("sw.js");
const files = [...sw.matchAll(/"\.\/([^"]*)"/g)].map(m => m[1]).filter(Boolean);
for (const f of files) ok(existsSync(join(root, f)), `sw.js の ${f} がない`);
for (const s of scripts) ok(files.includes(s), `sw.js に ${s} が入っていない`);
ok(files.includes("css/style.css"), "sw.js に css がない");

// 新しい版に切り替わるとき、自分の古い保存分だけを消し、ほかのアプリの保存分には触らない
{
  const on = {}, now = sw.match(/const CACHE = "([^"]+)"/)[1], old = now.replace(/v\d+$/, "v0"), store = new Set([now, old, "other-app-v1"]);
  new Function("self", "caches", sw)({ addEventListener: (k, f) => { on[k] = f; }, clients: { claim() {} } }, { keys: async () => [...store], delete: async k => store.delete(k) });
  let done; on.activate({ waitUntil: p => { done = p; } }); await done;
  ok(store.has(now) && store.has("other-app-v1") && !store.has(old), "sw.js：ほかのアプリの保存分を消しているか、自分の古い保存分が残っている");
}

console.log(failed ? `\n失敗 ${failed} 件` : "\nすべて OK");
process.exit(failed ? 1 : 0);
