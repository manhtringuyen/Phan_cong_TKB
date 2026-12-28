const C = require('../src/core.js'); require('../src/exact.js');
const fs = require('fs'), path = require('path'), loadHighs = require('./highs_node.js');
(async () => {
  const H = await loadHighs();
  for (const nT of [24, 40]) {
    const P = C.deserialize(fs.readFileSync(path.join(__dirname, 'p_ui.json'), 'utf8')); P.lock = {}; P.asg = {};
    for (let i = P.teachers.length; i < nT; i++) P.teachers.push(C.newTeacher(P, { full: 'Giảng viên ' + (i + 1), name: 'GV' + (i + 1), depts: [P.depts[i % P.depts.length]] }));
    const Q = JSON.parse(JSON.stringify(P)); C.autoAssign(Q, { iters: 24 }); const g = C.planScore(Q, '*');
    const t0 = Date.now(); const r = await C.smartAssign(P, async (lp, o) => H.solve(lp, o), { budget: +(process.argv[2] || 20000), seed: 3 });
    console.log('GV', nT, '| chọn nhanh: miss', g.miss, 'bad', g.bad, 'lệch max', g.dev.toFixed(1), 'điểm', g.score.toFixed(0), '| mới:', Date.now() - t0, 'ms miss', r.miss, 'bad', r.bad, 'lệch max', r.dev.toFixed(1), 'điểm', r.score.toFixed(0), r.how, 'lượt', r.rounds);
  }
})();
