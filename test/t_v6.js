// Bản 6 trong jsdom: bảng không nhảy khi sửa, Năm học/Học kỳ/Block, màn 3, màn 4, trợ giảng, D11, E1
const { JSDOM, VirtualConsole } = require('jsdom'), fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '../dist/XepTKB_NhieuTruong_v6.html'), 'utf8');
const vc = new VirtualConsole(); const errs = []; vc.on('jsdomError', e => { if (!/navigation/.test(e.message)) { errs.push(e.message); console.log('JSDOM ERR', e.message.slice(0, 200)); } });
const dom = new JSDOM(html, { runScripts: 'dangerously', url: 'https://local.test/', pretendToBeVisual: true, virtualConsole: vc,
  beforeParse(w) { w.matchMedia = () => ({ matches: false, addListener() { }, removeListener() { } }); w.scrollTo = () => { }; w.WebAssembly = WebAssembly; } });
const w = dom.window, doc = w.document; w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => { };
const click = el => { if (!el) throw new Error('missing element'); el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); };
const change = (el, v) => { if (!el) throw new Error('missing input'); if (el.type === 'checkbox') el.checked = v; else el.value = v; el.dispatchEvent(new w.Event('change', { bubbles: true })); };
const $ = q => doc.querySelector(q), $$ = q => [...doc.querySelectorAll(q)], sleep = ms => new Promise(r => setTimeout(r, ms));
const waitToast = async (re, ms = 90000) => { const t0 = Date.now(); while (Date.now() - t0 < ms && !re.test($('#toast').textContent)) await sleep(200); return Date.now() - t0; };
(async () => {
  await sleep(300);
  const T = w.__tkb, C = T.C;
  // E1 + A1: hồ sơ mới
  console.log('E1 khung điện thoại:', !!$('.mobile-first'), '| Năm học/Học kỳ/Block:', !!$('select[data-info=year]'), !!$('select[data-info=term]'), !!$('select[data-info=block]'));
  change($('select[data-info=term]'), '1'); change($('select[data-info=block]'), 'Block 2'); await sleep(10);
  console.log('nhãn học kỳ:', $('#sub').textContent);
  const P = C.deserialize(fs.readFileSync(path.join(__dirname, 'p_ui.json'), 'utf8')); P.asg = {}; P.lock = {}; P.plans = {}; P.planSeq = null; P.info.term = 'Học kỳ II'; delete P.tas;
  for (let i = P.teachers.length; i < 30; i++) P.teachers.push(C.newTeacher(P, { full: 'Giảng viên ' + (i + 1), name: 'GV' + (i + 1), depts: [P.depts[i % 2]] }));
  C.upgrade(P); console.log('đổi “Học kỳ II” cũ →', P.info.term, '| tas', Array.isArray(P.tas));
  T.S = P;
  // D11: Tải giờ khi chưa xếp ai
  T.ui.view = 'load'; T.render(); await sleep(10);
  console.log('D11:', ($('.card.empty p') || {}).textContent, '|', ($('#main').textContent.match(/Chưa lưu phương án nào[^.]*\./) || ['?'])[0]);
  // CSS: khung section không bị kiểu thẻ buổi học
  const css = $('style').textContent; console.log('kiểu thẻ buổi học tách riêng (.scard):', /\.scard\{/.test(css) && !/\n\.card\{border:1px solid var\(--rule\);border-left:4px/.test(css));
  // màn 3: thứ tự ổn định khi đổi bộ môn, bảng ngành có tiêu đề
  T.ui.view = 'courses'; T.ui.dept = '*'; T.render(); await sleep(10);
  console.log('bảng ngành có tiêu đề:', $$('table.mj thead th').map(x => x.textContent).join(' | '), '| full width:', $('#main').classList.contains('full'));
  const order0 = $$('[data-cdsel]').map(x => x.dataset.cdsel);
  const tw = $$('#main .tw')[1]; tw.scrollTop = 333;
  const sel5 = $$('[data-cdsel]')[5]; sel5.focus(); change(sel5, P.depts[1]); await sleep(10);
  const order1 = $$('[data-cdsel]').map(x => x.dataset.cdsel);
  console.log('thứ tự môn giữ nguyên:', JSON.stringify(order0) === JSON.stringify(order1), '| cuộn giữ:', $$('#main .tw')[1].scrollTop, '| focus lại ô vừa sửa:', doc.activeElement && doc.activeElement.dataset.cdsel === order0[5], '| tô sáng dòng:', !!(doc.activeElement && doc.activeElement.closest('tr.just')));
  // màn 4: lọc, cột đứng yên, màu theo bộ môn, nút Chọn nhanh
  T.ui.view = 'gv'; T.render(); await sleep(10);
  console.log('bảng GV vừa màn hình:', !!$('table.gvt colgroup'), '| ô lọc:', !!$('table.gvt th select[data-ui=gvf]'), '| cột Giảng viên dính trái:', !!$('table.mx th.stk'), '| môn theo bộ môn:', $$('table.mx th.mh small').map(x => x.textContent.split(' · ')[0]).filter((v, i, a) => i === 0 || v !== a[i - 1]).join(' → '));
  change($('[data-ui=gvf]'), '_none'); await sleep(10); console.log('lọc “Chưa gán”:', $$('[data-tdsel]').length, 'GV');
  change($('[data-ui=gvf]'), '*'); await sleep(10);
  // trợ giảng
  const ta = P.teachers[29]; change($$('[data-ttype]').find(x => x.dataset.ttype === ta.id), 'ta'); await sleep(10);
  console.log('trợ giảng:', ta.ta, 'cân tải', ta.bal);
  click($('[data-act=addTA]')); await sleep(10);
  const daS = C.deptSess(P, '*').find(s => C.courseOf(P, s).type === 'da' && !s.self), main = P.teachers[0];
  change($('[data-ta="0|main"]'), main.id); change($('[data-ta="0|ta"]'), ta.id); change($('[data-ta="0|ck"]'), daS.ck); await sleep(10);
  P.asg[daS.id] = [{ t: main.id, role: 'chu', weeks: null, group: null }];
  const A = C.analyze(P); console.log('giờ trợ giảng (không tính tải):', A.taLoad.get(ta.id), 'tải', A.load.get(ta.id) || 0, '| xuất:', C.gvText(P, daS, 'short'));
  // trợ giảng trùng giờ: cho trợ giảng dạy một buổi khác cùng giờ
  const other = C.deptSess(P, '*').find(s => s.id !== daS.id && s.day === daS.day && s.shift === daS.shift && !s.self && C.courseOf(P, s).type !== 'da');
  if (other) { P.asg[other.id] = [{ t: ta.id, role: '', weeks: null, group: null }]; const A2 = C.analyze(P); console.log('trùng giờ của trợ giảng:', A2.iss.filter(i => i.l === 'bad' && i.t === ta.id).map(i => i.msg)[0] || 'không báo'); delete P.asg[other.id]; }
  const f = C.fitOf(P, C.analyze(P), main, daS); console.log('fit GV chính khi trợ giảng rảnh:', f.l);
  // bộ giải: trợ giảng không bị xếp làm GV chính, và không trùng giờ
  delete P.asg[daS.id]; T.ui.view = 'assign'; T.ui.dept = '*'; T.render(); await sleep(10);
  click($('[data-act=auto]')); const ms = await waitToast(/Đã lưu Phương án 1/); if (!$('#modal').hidden) click($('#mbox [data-act=close]'));
  const A3 = C.analyze(P);
  console.log('xếp tự động có trợ giảng:', ms, 'ms | TG làm GV chính:', Object.values(P.asg).flat().filter(a => a.t === ta.id).length, '| TG trùng giờ:', A3.iss.filter(i => i.l === 'bad' && i.t === ta.id).length, '| buổi có TG đi theo:', Object.keys(P.asg).filter(id => (P.asg[id] || []).some(a => a.t === main.id) && (P.sessions.find(s => s.id === id) || {}).ck === daS.ck).length);
  // C1: thẻ buổi ghi số GV cần
  console.log('C1 thẻ buổi:', ($('.scard .cls') || {}).textContent);
  console.log('lỗi', errs.length); process.exit(0);
})().catch(e => { console.log('TEST FAIL', e && e.stack || e); process.exit(1); });
