const C = require('../src/core.js'), fs = require('fs');
const P = C.deserialize(fs.readFileSync(__dirname + '/p_ui.json', 'utf8'));
P.asg = {}; const t = P.teachers[0];
const mon = P.sessions.filter(s => s.day === 2 && !s.excluded && s.mode !== 'event');
const a = mon.find(s => s.shift === 0), b = mon.find(s => s.shift === 0 && s !== a), c = mon.find(s => s.shift === 1);
for (const c0 of [a, b, c]) P.courses[c0.ck].depts = ['Bộ môn 1'];
P.asg[a.id] = [{ t: t.id }]; P.asg[b.id] = [{ t: t.id }];
let A = C.analyze(P, {}); console.log('clash:', A.iss.filter(i => i.l === 'bad').map(i => i.msg));
delete P.asg[b.id]; P.asg[c.id] = [{ t: t.id }];
// thêm một buổi tối thứ 2 để có 3 ca = 12 tiết > 8
const ev = C.mkSession(P, { id: 'mT', sheet: '', row: -1, day: 2, shift: 2, room: 'D1.1', cls: 'K31KT', subj: 'Lịch sử kiến trúc', gv: '', col: { cls: -1, subj: -1, gv: -1 } });
ev.manual = true; ev.weeks = [1, 2, 3]; ev.weeksUser = true; ev.ck = C.courseKey(P, ev.name); P.sessions.push(ev); P.courses[ev.ck] = P.courses[ev.ck] || { name: ev.name, type: 'lt', nGV: 1, split: 'auto', depts: ['Bộ môn 1'] };
P.asg.mT = [{ t: t.id }];
A = C.analyze(P, {}); console.log('day max', C.dayMax(P), C.dayPeriods(P), A.iss.filter(i => i.l === 'bad').map(i => i.msg));
console.log('canTake evening for other teacher', C.canTake(P, A, P.teachers[1], ev, null));
// đổi khung 6 tiết/ca
const Q = C.newProfile(); Q.info.periodsPerShift = 6; Q.shifts = C.makeShifts(Q.info); console.log('6 tiet/ca', Q.shifts.map(s => s.name + ' ' + s.start + '-' + s.end).join(', '), 'day', C.dayPeriods(Q), 'max', C.dayMax(Q));
// tuần nghỉ riêng, tách tuần
P.cal.offWeeks = '3'; A = C.analyze(P, {}); console.log('real sessions w/ off week 3', A.sessReal);
