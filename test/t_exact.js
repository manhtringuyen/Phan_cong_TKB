// Bộ giải chính xác trên hồ sơ trường B (từ ui_test): so với cách chọn nhanh
const C = require('../src/core.js'); require('../src/exact.js');
const fs = require('fs'), path = require('path'), loadHighs = require('./highs_node.js');
(async () => {
  const H = await loadHighs();
  const P = C.deserialize(fs.readFileSync(path.join(__dirname, 'p_ui.json'), 'utf8').replace(/^/, '')) ;
  P.lock = {};
  const nT = +(process.argv[2] || 24); for (let i = P.teachers.length; i < nT; i++) P.teachers.push(C.newTeacher(P, { full: 'Giảng viên ' + (i + 1), name: 'GV' + (i + 1), depts: [P.depts[i % P.depts.length]] }));
  console.log('GV', P.teachers.length, 'buổi', C.deptSess(P, '*').length);
  const g0 = Date.now(); const P2 = JSON.parse(JSON.stringify(P)); const r0 = C.autoAssign(P2, { iters: 24 }); const A2 = C.analyze(P2);
  const dev = (Q, A) => { const tg = C.targets(Q, A); const d = Q.teachers.filter(t => tg.has(t.id)).map(t => Math.abs((A.load.get(t.id) || 0) - tg.get(t.id))); return Math.max(...d).toFixed(1); };
  console.log('chọn nhanh:', Date.now() - g0, 'ms miss', A2.miss, 'bad', A2.bad, 'warn', A2.warn, 'lệch tải max', dev(P2, A2));
  for (const cap of (process.argv[3] ? [+process.argv[3]] : [0])) {
    P.rules.maxLT = cap;
    const t0 = Date.now(); const M = C.buildExact(P, { mode: 'all' });
    const res = H.solve(M.lp, { time_limit: 20, mip_rel_gap: 0, mip_abs_gap: 20, output_flag: false });
    const Q = JSON.parse(JSON.stringify(P)); const r = C.readExact(Q, M, res, true); const A = C.analyze(Q);
    console.log('HiGHS maxLT=' + cap + ':', res.Status, Date.now() - t0, 'ms vars', M.nVars, 'cons', M.nCons, 'miss', r.miss, A.miss, 'bad', A.bad, 'warn', A.warn, 'lệch tải max', dev(Q, A));
    if (cap === 0) {
      // phương án khác: cắt nghiệm cũ
      const M2 = C.buildExact(P, { mode: 'all', cuts: [r.sol] }); const res2 = H.solve(M2.lp, { time_limit: 20, mip_rel_gap: 0, mip_abs_gap: 20, output_flag: false });
      const Q2 = JSON.parse(JSON.stringify(P)); const r2 = C.readExact(Q2, M2, res2, true); const A3 = C.analyze(Q2);
      const diff = r2.sol.filter(x => !r.sol.includes(x)).length;
      console.log('phương án 2:', res2.Status, 'khác', diff, 'vị trí; miss', A3.miss, 'bad', A3.bad);
      // chỉ chỗ trống
      const Q3 = JSON.parse(JSON.stringify(Q)); const ss = Object.keys(Q3.asg).slice(0, 10); for (const k of ss) delete Q3.asg[k];
      const M3 = C.buildExact(Q3, { mode: 'fill' }); const res3 = H.solve(M3.lp, { time_limit: 20, output_flag: false }); const r3 = C.readExact(Q3, M3, res3, true); const A4 = C.analyze(Q3);
      console.log('chỗ trống: giải', M3.free.length, 'buổi', res3.Status, 'miss', A4.miss, 'bad', A4.bad, 'giữ người đã xếp:', Object.keys(Q.asg).filter(k => !ss.includes(k)).every(k => Q.asg[k].every(a => (Q3.asg[k] || []).some(b => b.t === a.t))));
      // nới luật: cấm hết một môn để buộc nới
      const Q4 = JSON.parse(JSON.stringify(P)); const ck = C.deptSess(Q4, '*')[0].ck; for (const t of Q4.teachers) Q4.perm[t.id + '|' + ck] = 'cam';
      const M4 = C.buildExact(Q4, { mode: 'all', relax: true }); const res4 = H.solve(M4.lp, { time_limit: 20, output_flag: false }); const r4 = C.readExact(Q4, M4, res4, false);
      console.log('nới luật:', res4.Status, 'miss', r4.miss, 'ghi chú', r4.notes.length, r4.notes[0]);
    }
  }
})().catch(e => { console.log('FAIL', e); process.exit(1); });
