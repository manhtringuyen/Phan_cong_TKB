// Bản 5 trong jsdom: phương án khác nhau, Dừng, chẩn đoán + nới luật, mở quyền dạy, tối đa lớp LT, ưu tiên chủ trì
const { JSDOM, VirtualConsole } = require('jsdom'), fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '../dist/XepTKB_NhieuTruong_v5.html'), 'utf8');
const vc = new VirtualConsole(); const errs = []; vc.on('jsdomError', e => { if (!/navigation/.test(e.message)) { errs.push(e.message); console.log('JSDOM ERR', e.message.slice(0, 200)); } });
const dom = new JSDOM(html, { runScripts: 'dangerously', url: 'https://local.test/', pretendToBeVisual: true, virtualConsole: vc,
  beforeParse(w) { w.matchMedia = () => ({ matches: false, addListener() { }, removeListener() { } }); w.scrollTo = () => { }; w.WebAssembly = WebAssembly; } });
const w = dom.window, doc = w.document; w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => { };
const click = el => { if (!el) throw new Error('missing element'); el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); };
const $ = q => doc.querySelector(q), $$ = q => [...doc.querySelectorAll(q)], sleep = ms => new Promise(r => setTimeout(r, ms));
const waitToast = async (re, ms = 90000) => { const t0 = Date.now(); while (Date.now() - t0 < ms && !re.test($('#toast').textContent)) await sleep(200); return Date.now() - t0; };
(async () => {
  await sleep(300);
  const T = w.__tkb, C = T.C;
  const P = C.deserialize(fs.readFileSync(path.join(__dirname, 'p_ui.json'), 'utf8')); P.asg = {}; P.lock = {}; P.plans = {}; P.planSeq = null;
  for (let i = P.teachers.length; i < 30; i++) P.teachers.push(C.newTeacher(P, { full: 'Giảng viên ' + (i + 1), name: 'GV' + (i + 1), depts: [P.depts[i % 2]] }));
  T.S = P; T.ui.view = 'assign'; T.ui.dept = 'Bộ môn 1'; T.render(); await sleep(20);
  // 1) hai lần bấm: hai phương án khác nhau
  click($('[data-act=auto]')); let ms = await waitToast(/Đã lưu Phương án 1/); console.log('PA1', ms, 'ms', $('#toast').textContent.slice(0, 90));
  if (!$('#modal').hidden) click($('#mbox [data-act=close]'));
  const a1 = JSON.stringify(T.S.asg);
  click($('[data-act=auto]')); ms = await waitToast(/Đã lưu Phương án 2|Đã kiểm tra/); console.log('PA2', ms, 'ms', $('#toast').textContent.slice(0, 90), '| khác PA1:', JSON.stringify(T.S.asg) !== a1);
  if (!$('#modal').hidden) click($('#mbox [data-act=close]'));
  T.ui.view = 'load'; T.ui.cmpSel = ['Phương án 1', 'Phương án 2']; T.render(); await sleep(20);
  console.log('so sánh:', ($('#main').textContent.match(/Các buổi có phân công khác nhau \(\d+\/\d+ buổi\)/) || ['không thấy'])[0]);
  // 2) Dừng
  T.ui.view = 'assign'; T.render(); await sleep(10);
  const b2 = JSON.stringify(T.S.asg);
  click($('[data-act=auto]')); await sleep(50); click($('[data-act=stopSolve]'));
  ms = await waitToast(/Đã dừng|Đã lưu Phương án 3/); console.log('Dừng:', $('#toast').textContent.slice(0, 60), '| giữ nguyên:', JSON.stringify(T.S.asg) === b2);
  // 3) thiếu người → hộp chẩn đoán + gợi ý nới luật
  const ck0 = C.deptSess(T.S, '*').find(s => C.courseOf(T.S, s).type === 'lt').ck; for (const t of T.S.teachers) T.S.perm[t.id + '|' + ck0] = 'cam';
  T.S.asg = {}; T.S.planSeq = null; T.ui.dept = '*'; T.render(); await sleep(10);
  click($('[data-act=fill]')); ms = await waitToast(/Đã điền/); console.log('điền chỗ trống:', ms, 'ms', $('#toast').textContent.slice(0, 80));
  const t1 = Date.now(); while (Date.now() - t1 < 60000 && (!$('#mbox h2') || /Đang tìm cách nới/.test($('#mbox').textContent))) await sleep(300);
  console.log('chẩn đoán:', $('#mbox h2') && $('#mbox h2').textContent, '| bảng lý do:', $$('#mbox table').length, '| nút xếp theo gợi ý:', !!$('[data-act=applySugg]'));
  console.log('  ví dụ:', $$('#mbox li').map(x => x.textContent).find(x => /cần nới/.test(x)));
  if ($('[data-act=applySugg]')) { const m0 = C.analyze(T.S).miss; click($('[data-act=applySugg]')); await sleep(30); const A = C.analyze(T.S); console.log('xếp theo gợi ý: thiếu', m0, '→', A.miss, '| vi phạm hiện đỏ:', A.bad); }
  else if (!$('#modal').hidden) click($('#mbox [data-act=close]'));
  // 4) mở quyền dạy rồi xếp
  T.S.asg = {}; const sx = C.deptSess(T.S, '*').find(s => s.ck === ck0), tx = T.S.teachers[0];
  T.ui.selT = tx.id; T.render(); await sleep(10);
  const qa = $$('[data-qa]').find(x => x.dataset.qa === sx.id);
  if (qa) { click(qa); await sleep(20); const alt = $('.modal.ask [data-askv="2"]'); console.log('hỏi khi không được dạy:', alt && alt.textContent); click(alt); await sleep(20); console.log('sau khi mở quyền:', T.S.perm[tx.id + '|' + ck0] || 'duoc', '| đã xếp:', (T.S.asg[sx.id] || []).some(a => a.t === tx.id)); } else console.log('không thấy nút + ở buổi đó');
  // 5) tối đa số lớp lý thuyết
  T.S.rules.maxLT = 1; const byCk = new Map(); for (const s of C.deptSess(T.S, '*')) { if (C.courseOf(T.S, s).type !== 'lt') continue; if (!byCk.has(s.ck)) byCk.set(s.ck, new Set()); byCk.get(s.ck).add(C.classKey(T.S, s)); } const ck2 = [...byCk].find(([k, v]) => v.size > 1)[0]; const lts = C.deptSess(T.S, '*').filter(s => s.ck === ck2); const cls = new Set(lts.map(s => C.classKey(T.S, s)));
  for (const s of lts) T.S.asg[s.id] = [{ t: tx.id, role: '', weeks: null, group: null }];
  const A5 = C.analyze(T.S); console.log('tối đa 1 lớp LT:', cls.size, 'lớp →', A5.iss.filter(i => /quá 1 lớp/.test(i.msg)).map(i => i.msg)[0] || 'không báo');
  T.S.rules.maxLT = '';
  // 6) ưu tiên chủ trì trong ma trận cho môn đồ án
  T.ui.view = 'gv'; T.render(); await sleep(10);
  console.log('ô “Ưu tiên chủ trì”:', $$('select[data-perm] option[value=chu]').length > 0);
  console.log('lỗi', errs.length); process.exit(0);
})().catch(e => { console.log('TEST FAIL', e && e.stack || e); process.exit(1); });
