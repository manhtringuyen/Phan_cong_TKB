/* Bộ giải chính xác (quy hoạch nguyên, HiGHS) cho phân công GV vào buổi học.
   Cách đặt bài toán theo bản HUCE, chuyển sang mô hình buổi học của công cụ nhiều trường:
   biến x(GV, buổi·nhóm) = 1 nếu GV dạy; đủ người (thiếu thì phạt nặng), không trùng giờ,
   không quá số tiết/ngày, không dạy chung đồ án theo cặp đã khai, tối đa số lớp một môn lý thuyết,
   chủ trì đồ án, cân tải theo tải mục tiêu, ưu tiên mềm. */
(function (root) {
'use strict';
const C = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.TKB;

/* Nhận diện "lớp" của một môn (để đếm số lớp một GV dạy và giữ cùng GV qua các buổi của cùng lớp) */
const classKey = C.classKey;

function bigM(P) { return 10000; }

/* opt: { dept, mode: 'all' | 'fill', relax, cuts: [[key]], dry } */
function buildExact(P, opt = {}) {
  const dept = opt.dept || '*', mode = opt.mode || 'all', relax = !!opt.relax;
  const sess = C.deptSess(P, dept).filter(s => !P.lock[s.id]);
  const A0 = C.analyze(P, { dept });
  const badS = new Set(); for (const i of A0.iss) if (i.l === 'bad') { if (i.s) badS.add(i.s); for (const x of i.ss || []) badS.add(x); }
  const missS = new Set(); for (const i of A0.iss) if (i.l === 'miss' && i.s) missS.add(i.s);
  const free = opt.freeIds ? sess.filter(s => opt.freeIds.has(s.id)) : sess.filter(s => mode === 'all' || missS.has(s.id) || badS.has(s.id));
  const freeId = new Set(free.map(s => s.id));
  const TM = new Map(P.teachers.map(t => [t.id, t]));
  /* phân công giữ cố định ở các buổi được giải: chế độ "chỉ chỗ trống" giữ những người không phạm luật */
  const keepAsg = JSON.stringify(P.asg);
  const fixed = new Map();
  for (const s of free) {
    let l = P.asg[s.id] || [];
    if (mode === 'all') l = [];
    else l = l.filter(a => { const t = TM.get(a.t); if (!t) return false; const c = C.courseOf(P, s); if (C.ruleBreaks(P, t, s, c, C.sessSpecial(P, s), a).some(b => b.l === 'bad')) return false; return !A0.iss.some(i => i.l === 'bad' && i.t === a.t && (i.s === s.id || (i.ss || []).includes(s.id))); });
    fixed.set(s.id, l.map(a => Object.assign({}, a)));
  }
  const asg2 = JSON.parse(keepAsg); for (const s of free) { if (fixed.get(s.id).length) asg2[s.id] = fixed.get(s.id); else delete asg2[s.id]; }
  P.asg = asg2;
  const A = C.analyze(P, { dept });
  const TG = C.targetsDept(P, A);
  P.asg = JSON.parse(keepAsg);

  const mx = C.dayMax(P), tl = P.teachers, NT = tl.length, ti = new Map(tl.map((t, i) => [t.id, i]));
  const cap = C.ltCap(P);
  /* các vị trí cần xếp: k = (buổi, nhóm) */
  const K = [];
  for (const s of free) {
    const c = C.courseOf(P, s), units = C.unitsOf(P, s), need = C.needOf(P, s), per = C.periodsOf(P, s), share = C.shareOf(P, s);
    const dates = s.self ? [] : C.datesOf(P, s).filter(d => !d.hol);
    const L = s.self ? (share === 'tuan' ? per : per / Math.max(1, need)) : dates.length * (share === 'tuan' ? per : per / Math.max(1, need));
    const fx = fixed.get(s.id);
    for (const u of units) {
      const fu = fx.filter(a => u === '*' || !a.group || a.group === u);
      K.push({ s, c, u, need, r: need - fu.length, per, dates, L, fixedT: fu.map(a => a.t), fixedChair: fu.some(a => a.role === 'chu'), sp: C.sessSpecial(P, s), cls: classKey(P, s) });
    }
  }
  /* tiết đã chiếm của từng GV theo ngày (ngoài phần đang giải) */
  const occOther = (tid, date, sh, sid) => { const a = A.occ.get(tid + '|' + date + '|' + sh); return a && a.some(x => x !== sid); };
  const dayFixed = (tid, date, sh) => { const m = A.dayLoad.get(tid + '|' + date); if (!m) return 0; let v = 0; for (const [k, p] of m) if (+k !== +sh) v += p; return v; };
  const RX = new Map(), cand = [];
  K.forEach((k, j) => {
    const L = [];
    if (k.r > 0) for (let i = 0; i < NT; i++) {
      const t = tl[i]; if (t.ta || k.fixedT.includes(t.id)) continue;
      if ((fixed.get(k.s.id) || []).some(a => a.t === t.id)) continue;
      if (k.c.depts.length && t.depts.length && !t.depts.some(d => k.c.depts.includes(d))) continue;
      const br = C.ruleBreaks(P, t, k.s, k.c, k.sp, {}).filter(b => b.l === 'bad').map(b => b.m);
      if (br.length && !relax) continue;
      if (k.dates.some(d => occOther(t.id, d.date, k.s.shift, k.s.id))) continue;
      if (k.dates.some(d => dayFixed(t.id, d.date, k.s.shift) + k.per > mx)) continue;
      const tas = C.tasOf(P, t.id, k.s.ck).map(p => p.ta);
      if (tas.some(ta => k.dates.some(d => occOther(ta, d.date, k.s.shift, k.s.id) || dayFixed(ta, d.date, k.s.shift) + k.per > mx))) continue;
      if (k.c.type === 'da' && P.pairs.some(([x, y]) => (x === t.id && k.fixedT.includes(y)) || (y === t.id && k.fixedT.includes(x)))) continue;
      L.push(i); if (br.length) RX.set(i + '|' + j, br);
    }
    cand.push(L);
  });
  const X = (i, j) => 'x' + i + '_' + j, obj = [], cons = [], bins = new Set(); let nc = 0;
  const wrap = e => { let out = '', ln = 0; for (const tok of e.split(' ')) { if (ln > 180 && /^[+\-<>=]/.test(tok)) { out += '\n  '; ln = 0; } out += tok + ' '; ln += tok.length + 1; } return out.trim(); };
  const CN = e => cons.push(' c' + (nc++) + ': ' + wrap(e));
  cand.forEach((L, j) => L.forEach(i => bins.add(X(i, j))));
  /* đủ người */
  K.forEach((k, j) => { if (k.r <= 0) return; const L = cand[j]; CN((L.length ? L.map(i => X(i, j)).join(' + ') + ' + ' : '') + 's' + j + ' = ' + k.r); obj.push(bigM(P) * Math.max(1, k.dates.length) + ' s' + j); });
  /* một GV không dạy hai nhóm của cùng một buổi */
  const bySess = new Map(); K.forEach((k, j) => { if (!bySess.has(k.s.id)) bySess.set(k.s.id, []); bySess.get(k.s.id).push(j); });
  for (const js of bySess.values()) if (js.length > 1) for (let i = 0; i < NT; i++) { const v = js.filter(j => cand[j].includes(i)); if (v.length > 1) CN(v.map(j => X(i, j)).join(' + ') + ' <= 1'); }
  /* chủ trì đồ án: mỗi nhóm đồ án có một người chủ trì; lớp đặc biệt cần người “được chủ trì” */
  K.forEach((k, j) => {
    if (k.c.type !== 'da' || k.r <= 0 || k.fixedChair) return;
    const L = cand[j], cc = k.sp ? L.filter(i => tl[i].chair || relax) : L;
    for (const i of cc) { bins.add('h' + i + '_' + j); CN('h' + i + '_' + j + ' - ' + X(i, j) + ' <= 0'); if (C.permOf(P, tl[i].id, k.s.ck) === 'chu') obj.push('- 3 h' + i + '_' + j); if (k.sp && !tl[i].chair) obj.push('300 h' + i + '_' + j); }
    if (!k.sp && k.fixedT.length) return;
    CN((cc.length ? cc.map(i => 'h' + i + '_' + j).join(' + ') + ' + ' : '') + 'q' + j + ' >= 1'); obj.push((k.sp ? 400 : 50) + ' q' + j);
  });
  /* không trùng giờ, không quá số tiết/ngày; trợ giảng đi theo GV chính nên chiếm giờ của cả hai */
  const owners = new Map();
  K.forEach((k, j) => { for (const i of cand[j]) { const os = [i, ...C.tasOf(P, tl[i].id, k.s.ck).map(p => ti.get(p.ta)).filter(o => o != null && o !== i)]; for (const o of os) { if (!owners.has(o)) owners.set(o, []); owners.get(o).push([j, i]); } } });
  for (const [o, list] of owners) {
    const sm = new Map(), dm = new Map(), tid = tl[o].id;
    for (const [j, i] of list) { const k = K[j]; for (const d of k.dates) { const key = d.date + '|' + k.s.shift; if (!sm.has(key)) sm.set(key, new Map()); const m = sm.get(key); if (!m.has(k.s.id)) m.set(k.s.id, []); m.get(k.s.id).push(X(i, j)); if (!dm.has(d.date)) dm.set(d.date, new Map()); const dd = dm.get(d.date); if (!dd.has(k.s.id)) dd.set(k.s.id, { sh: k.s.shift, per: k.per, vs: [] }); dd.get(k.s.id).vs.push(X(i, j)); } }
    const seen = new Set();
    for (const m of sm.values()) { if (m.size < 2) continue; const vs = C.uniq([...m.values()].flat()); const key = vs.join(','); if (seen.has(key)) continue; seen.add(key); CN(vs.join(' + ') + ' <= 1'); }
    const seenD = new Set();
    for (const [date, dd] of dm) {
      const ent = [...dd.values()];
      const fm = A.dayLoad.get(tid + '|' + date); let f = 0; if (fm) for (const [sh, p] of fm) if (!ent.some(e => +e.sh === +sh)) f += p;
      if (ent.reduce((a, e) => a + e.per, 0) + f <= mx) continue;
      const key = ent.map(e => e.vs.join('/') + ':' + e.per).join(',') + '|' + f; if (seenD.has(key)) continue; seenD.add(key);
      CN(ent.map(e => C.uniq(e.vs).map(v => e.per + ' ' + v).join(' + ')).join(' + ') + ' <= ' + Math.max(0, mx - f));
    }
  }
  /* không dạy chung một lớp đồ án */
  K.forEach((k, j) => { if (k.c.type !== 'da') return; for (const [a, b] of P.pairs) { const ia = ti.get(a), ib = ti.get(b); if (cand[j].includes(ia) && cand[j].includes(ib)) CN(X(ia, j) + ' + ' + X(ib, j) + ' <= 1'); } });
  /* lớp của từng môn: y(GV, lớp) — giữ cùng GV qua các buổi của một lớp, và giới hạn số lớp lý thuyết */
  const fixedCls = new Map();
  for (const s of P.sessions) { if (s.excluded || freeId.has(s.id)) continue; for (const a of P.asg[s.id] || []) { const key = a.t + '|' + s.ck; if (!fixedCls.has(key)) fixedCls.set(key, new Set()); fixedCls.get(key).add(classKey(P, s)); } }
  for (const k of K) for (const t of k.fixedT) { const key = t + '|' + k.s.ck; if (!fixedCls.has(key)) fixedCls.set(key, new Set()); fixedCls.get(key).add(k.cls); }
  const exV = [];
  for (let i = 0; i < NT; i++) {
    const byC = new Map();
    K.forEach((k, j) => { if (!cand[j].includes(i)) return; const g = k.s.ck; if (!byC.has(g)) byC.set(g, new Map()); const m = byC.get(g); if (!m.has(k.cls)) m.set(k.cls, []); m.get(k.cls).push(j); });
    for (const [ck, m] of byC) {
      const cc = P.courses[ck]; if (!(cap && cc && cc.type === 'lt' && m.size + (fixedCls.get(tl[i].id + '|' + ck) || new Set()).size > cap)) continue;
      const fx = fixedCls.get(tl[i].id + '|' + ck) || new Set(); const ys = [];
      let yi = 0;
      for (const [cl, js] of m) {
        if (fx.has(cl)) continue;
        const y = 'y' + i + '_' + ck.replace(/[^A-Za-z0-9]/g, '').slice(0, 12) + '_' + (yi++) + '_' + nc;
        bins.add(y); ys.push(y);
        for (const j of js) CN(X(i, j) + ' - ' + y + ' <= 0');
        obj.push('4 ' + y);
      }
      const c = P.courses[ck];
      if (cap && c && c.type === 'lt' && ys.length + fx.size > cap) {
        const rhs = Math.max(0, cap - fx.size);
        if (relax) { const ev = 'e' + i + '_' + exV.length; exV.push(ev); CN(ys.join(' + ') + ' - ' + ev + ' <= ' + rhs); obj.push('1000 ' + ev); }
        else CN(ys.join(' + ') + ' <= ' + rhs);
      }
    }
  }
  /* loại các phương án đã đưa ra (mỗi phương án mới khác ít nhất một vị trí) */
  const keyOf = (i, j) => tl[i].id + '\u0001' + K[j].s.id + '|' + K[j].u;
  if (opt.cuts && opt.cuts.length) {
    const kix = new Map(K.map((k, j) => [k.s.id + '|' + k.u, j]));
    for (const sol of opt.cuts) {
      const terms = []; let ok = true;
      for (const key of sol) { const p = key.indexOf('\u0001'), i = ti.get(key.slice(0, p)), j = kix.get(key.slice(p + 1)); if (i == null || j == null || !cand[j].includes(i)) { ok = false; break; } terms.push(X(i, j)); }
      if (ok && terms.length) CN(terms.join(' + ') + ' <= ' + (terms.length - 1));
    }
  }
  /* cân tải theo tải mục tiêu */
  let balN = 0;
  if (P.rules.balance !== false) for (let i = 0; i < NT; i++) {
    const t = tl[i]; if (!TG.has(t.id)) continue;
    const terms = []; K.forEach((k, j) => { if (cand[j].includes(i) && k.L > 0) terms.push(+k.L.toFixed(3) + ' ' + X(i, j)); });
    if (!terms.length) continue;
    const rhs = TG.get(t.id) - (A.load.get(t.id) || 0);
    CN(terms.join(' + ') + ' - p' + i + ' + m' + i + ' = ' + rhs.toFixed(3)); obj.push('p' + i, 'm' + i);
    CN('p' + i + ' - zdev <= 0'); CN('m' + i + ' - zdev <= 0'); balN++;
  }
  if (balN) obj.push(Math.max(2, Math.round(balN / 3)) + ' zdev');
  /* nới luật (chỉ khi tìm gợi ý) */
  for (const [key, w] of RX) { const [i, j] = key.split('|'); obj.push((1000 * w.length) + ' ' + X(+i, +j)); }
  /* ưu tiên mềm */
  const hasUU = new Map();
  K.forEach((k, j) => {
    if (!hasUU.has(k.s.ck)) hasUU.set(k.s.ck, tl.some(t => ['uu', 'chu'].includes(C.permOf(P, t.id, k.s.ck))));
    const ex = P.exp && P.exp[C.expKey(P, k.s)];
    for (const i of cand[j]) {
      const t = tl[i], pm = C.permOf(P, t.id, k.s.ck);
      let w = 0;
      if (hasUU.get(k.s.ck) && pm !== 'uu' && pm !== 'chu') w += 12;
      if (k.sp && t.special === 'duoc' && tl.some(q => q.special === 'uu')) w += 4;
      if (t.ext) w += 6;
      if (ex) w += ex.includes(C.fold(t.full || t.name)) ? 0 : 5;
      if (C.ruleBreaks(P, t, k.s, k.c, k.sp, {}).some(b => b.l === 'warn')) w += 30;
      if (w) obj.push(w + ' ' + X(i, j));
    }
  });
  const lp = 'Minimize\n obj: ' + (obj.length ? wrap(obj.join(' + ').replace(/\+ -/g, '-')) : '0 dummy') + '\nSubject To\n' + (cons.length ? cons.join('\n') : ' c0: dummy >= 0') + '\nBinary\n ' + [...bins].join('\n ') + '\nEnd';
  return { lp, K, cand, free, fixed, RX, exV, nVars: bins.size, nCons: cons.length, keyOf, relax };
}
C.buildExact = buildExact;

/* Đọc kết quả; apply = true thì ghi phân công vào P */
function readExact(P, M, res, apply) {
  const val = n => (res.Columns[n] && res.Columns[n].Primal) || 0;
  const tl = P.teachers, out = new Map(), notes = [], sol = [];
  let miss = 0, viol = 0;
  M.K.forEach((k, j) => { miss += Math.round(val('s' + j)) * Math.max(1, k.dates.length); });
  for (const ev of M.exV) viol += Math.round(val(ev));
  for (const s of M.free) out.set(s.id, (M.fixed.get(s.id) || []).map(a => Object.assign({}, a)));
  M.K.forEach((k, j) => {
    const L = M.cand[j], ch = L.filter(i => val('x' + i + '_' + j) > .5), hc = L.find(i => val('h' + i + '_' + j) > .5);
    const list = out.get(k.s.id), g = k.u === '*' ? null : k.u;
    for (const i of ch) {
      sol.push(M.keyOf(i, j));
      const w = M.RX.get(i + '|' + j); if (w) { viol += w.length; notes.push(C.tFull(tl[i]) + ' dạy ' + C.sessShort(P, k.s) + (g ? ' · ' + g : '') + ': cần nới “' + w.join('; ') + '”'); }
      list.push({ t: tl[i].id, role: k.c.type === 'da' ? (i === hc ? 'chu' : 'hd') : '', weeks: null, group: g });
    }
    if (k.c.type === 'da') { const gl = list.filter(a => !g || a.group === g || !a.group); if (gl.length && !gl.some(a => a.role === 'chu')) { const sp = k.sp; const c0 = gl.find(a => !sp || (tl.find(t => t.id === a.t) || {}).chair) || gl[0]; c0.role = 'chu'; } }
  });
  if (apply) for (const [sid, l] of out) { if (l.length) P.asg[sid] = l; else delete P.asg[sid]; }
  return { miss, viol, notes, sol, assign: out };
}
C.readExact = readExact;

/* điểm của một phương án (thấp là tốt): thiếu người, vi phạm, cảnh báo, lệch tải */
function planScore(P, dept) {
  const A = C.analyze(P, { dept }), tg = C.targetsDept(P, A);
  let sum = 0, mxd = 0; for (const t of P.teachers) if (tg.has(t.id)) { const d = Math.abs((A.load.get(t.id) || 0) - tg.get(t.id)); sum += d; if (d > mxd) mxd = d; }
  return { score: A.miss * 10000 + A.bad * 2000 + A.warn * 30 + (P.rules.balance !== false ? sum + 10 * mxd : 0), miss: A.miss, bad: A.bad, warn: A.warn, dev: mxd };
}
C.planScore = planScore;
const SOLVE_OK = ['Optimal', 'Time limit reached', 'Interrupted by user'];
/* Xếp tự động: bộ giải chính xác cho cả bài, so với cách chọn nhanh, rồi giải lại từng phần để tốt dần.
   solve(lp, options) trả về Promise kết quả HiGHS. opt: { dept, mode, cuts, budget (ms), seed, onProgress(text, frac), stopped() } */
async function smartAssign(P, solve, opt = {}) {
  const dept = opt.dept || '*', mode = opt.mode || 'all', t0 = Date.now(), budget = opt.budget || 20000;
  const left = () => budget - (Date.now() - t0), prog = opt.onProgress || (() => { }), stopped = opt.stopped || (() => false);
  const start = JSON.stringify(P.asg); let status = '';
  const runModel = async (M, tl) => { const res = await solve(M.lp, { time_limit: Math.max(1, tl), mip_rel_gap: 0, mip_abs_gap: 20, output_flag: false }); if (!res || !res.Columns || !SOLVE_OK.includes(res.Status)) throw new Error('HiGHS: ' + (res && res.Status)); status = res.Status; return res; };
  if (mode === 'fill') {
    prog('Đang điền chỗ trống bằng bộ giải chính xác…', .2);
    const M = C.buildExact(P, { dept, mode: 'fill' }); const res = await runModel(M, Math.min(20, left() / 1000)); const r = C.readExact(P, M, res, true);
    return Object.assign(planScore(P, dept), { status, sol: r.sol, how: 'exact' });
  }
  /* 1. cả bài */
  prog('Đang giải cả bài toán…', .1);
  const M = C.buildExact(P, { dept, mode: 'all', cuts: opt.cuts });
  const res = await runModel(M, Math.min(12, left() / 1000 * .55));
  C.readExact(P, M, res, true); let best = { asg: JSON.stringify(P.asg), sc: planScore(P, dept), how: 'exact' };
  if (stopped()) return Object.assign(best.sc, { status, how: best.how });
  /* 2. so với cách chọn nhanh */
  prog('Đang so với cách chọn nhanh…', .55);
  P.asg = JSON.parse(start); C.autoAssign(P, { dept, iters: 12, seed: opt.seed || 0 }); const g = planScore(P, dept);
  if (g.score < best.sc.score) best = { asg: JSON.stringify(P.asg), sc: g, how: 'greedy' };
  P.asg = JSON.parse(best.asg);
  /* 3. giải lại từng phần (mỗi lần mở khoảng 1/3 số buổi) */
  const ids = C.deptSess(P, dept).filter(s => !P.lock[s.id]).map(s => s.id);
  let x = (opt.seed || 1) * 2654435761 >>> 0; const rnd = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 1e6) / 1e6; };
  let round = 0;
  while (left() > 1500 && ids.length && !stopped()) {
    round++;
    const A = C.analyze(P, { dept }); const hot = new Set(); for (const i of A.iss) if (i.l !== 'info' && i.s) hot.add(i.s);
    const pick = new Set(ids.filter(id => hot.has(id) || rnd() < .33));
    prog('Đang cải thiện phương án (lượt ' + round + ')…', Math.min(.95, .6 + .35 * (1 - left() / budget)));
    const Mi = C.buildExact(P, { dept, mode: 'all', freeIds: pick });
    let ri; try { ri = await runModel(Mi, Math.min(4, (left() - 500) / 1000)); } catch (e) { if (opt.isCancel && opt.isCancel(e)) throw e; break; }
    const keep = JSON.stringify(P.asg); C.readExact(P, Mi, ri, true); const sc = planScore(P, dept);
    if (sc.score < best.sc.score - 1e-6) best = { asg: JSON.stringify(P.asg), sc, how: best.how + '+' }; else P.asg = JSON.parse(keep);
  }
  P.asg = JSON.parse(best.asg);
  const sol = []; for (const id of ids) for (const a of P.asg[id] || []) { const u = a.group || '*'; sol.push(a.t + '\u0001' + id + '|' + u); }
  return Object.assign(best.sc, { status, sol, how: best.how, rounds: round });
}
C.smartAssign = smartAssign;

if (typeof module !== 'undefined' && module.exports) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
