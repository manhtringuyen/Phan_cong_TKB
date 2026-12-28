const C = require('../src/core.js'), fs = require('fs');
const P = C.deserialize(fs.readFileSync(__dirname + '/p_ui.json', 'utf8'));
for (const c of Object.values(P.courses)) c.depts = ['Bộ môn 1'];
for (let i = 0; i < 20; i++) P.teachers.push(C.newTeacher(P, { full: 'GV số ' + i, name: 'G' + i }));
P.asg = {};
let t0 = Date.now(); const r = C.autoAssign(P, { dept: '*', iters: 24 }); console.log('sessions', C.deptSess(P, '*').length, 'ms', Date.now() - t0, 'miss', r.miss, 'bad', r.bad);
