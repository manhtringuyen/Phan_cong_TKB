// Chạy giao diện trong jsdom: nhập file mẫu, xử lý mục cần xem, thêm GV, gợi ý tự động, xuất
const { JSDOM, VirtualConsole } = require('jsdom'), fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '../dist/XepTKB_NhieuTruong_v6.html'), 'utf8');
const vc = new VirtualConsole(); const errs = [];
vc.on('jsdomError', e => { errs.push(e.message); console.log('JSDOM ERR', (e.message || '').slice(0, 300), e.detail ? String(e.detail.stack || e.detail).slice(0, 600) : ''); });
const dom = new JSDOM(html, { runScripts: 'dangerously', url: 'https://local.test/', pretendToBeVisual: true, virtualConsole: vc,
  beforeParse(w) { w.matchMedia = () => ({ matches: false, addListener() { }, removeListener() { } }); w.confirm = () => true; w.scrollTo = () => { }; w.WebAssembly = WebAssembly; } });
const w = dom.window, doc = w.document;
const downloads = [];
w.URL.createObjectURL = b => { downloads.push(b); return 'blob:x'; }; w.URL.revokeObjectURL = () => { };
const click = el => { if (!el) throw new Error('missing element'); el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); };
const change = (el, v) => { if (!el) throw new Error('missing input'); if (el.type === 'checkbox') el.checked = v; else el.value = v; el.dispatchEvent(new w.Event('change', { bubbles: true })); };
const $ = q => doc.querySelector(q), $$ = q => [...doc.querySelectorAll(q)];
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await sleep(300);
  const T = w.__tkb;
  let ASKN = 0, ASKV = true; new w.MutationObserver(() => { const b = doc.querySelector('.modal.ask [data-askv="' + (ASKV ? 1 : 0) + '"]'); if (b) { ASKN++; b.click(); } }).observe(doc.body, { childList: true });
  if (!T) throw new Error('app did not start');
  console.log('start view', T.ui.view, 'tabs', $$('#tabs button').length);
  change($('[data-info=school]'), 'Trường B');
  const buf = fs.readFileSync(path.join(__dirname, 'Bang phan phong 7 tuan dau ki II NH 2026-2027.xlsx'));
  const file = new w.File([buf], 'Bảng phân phòng 7 tuần đầu kì II NH 2026-2027.xlsx');
  file.arrayBuffer = async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
  const inp = $('#fPdt'); Object.defineProperty(inp, 'files', { value: [file] }); inp.dispatchEvent(new w.Event('change', { bubbles: true }));
  await sleep(2000);
  const S = () => T.S;
  console.log('toast0', $('#toast').textContent);
  console.log('view', T.ui.view, 'sessions', S().sessions.length, 'w1', S().cal.w1, 'nWeeks', S().cal.nWeeks, 'shifts', S().shifts.map(s => s.name + s.start + '-' + s.end).join(','));
  console.log('next disabled?', $('[data-act=acceptImport]').disabled, $('.nextbar span').textContent);
  let guard = 0;
  while (guard++ < 20) {
    const b = $$('[data-act=fix]').find(x => x.textContent === 'Xử lý'); if (!b) break;
    click(b); await sleep(20);
    const sid = $('[data-act=fixSave]').dataset.id; const s = S().sessions.find(x => x.id === sid);
    if (s.mode === 'event') change($('#fxMode'), 'event');
    click($('[data-act=fixSave]')); await sleep(20);
  }
  for (const b of $$('[data-ask][data-ans=gop]')) { const k = b.dataset.ask; click($$('[data-ask][data-ans=gop]').find(x => x.dataset.ask === k)); await sleep(10); }
  console.log('pending', JSON.stringify(T.C.pendingImport(S())), 'courses', Object.keys(S().courses).length);
  change($('[data-spm=K31KT]'), true);
  click($('[data-act=acceptImport]')); await sleep(20);
  console.log('view after accept', T.ui.view, 'importOK', S().importOK);
  console.log('1 nhóm: môn đã thuộc Bộ môn 1', Object.values(S().courses).filter(c => c.depts[0] === 'Bộ môn 1').length, '/', Object.keys(S().courses).length);
  click($('#tabs [data-v=profile]')); await sleep(10);
  change($('[data-ndept]'), '2'); await sleep(10);
  console.log('ô tên nhóm', $$('[data-dept]').length, S().depts);
  change($('[data-dept="1"]'), 'Mỹ thuật'); await sleep(10);
  click($('#tabs [data-v=courses]')); await sleep(10);
  const pick = ['lịch sử kiến trúc', 'lý thuyết sáng tác', 'nghiên cứu kiến trúc truyền thống', 'nguyên lý thiết kế nhà ở', 'đồ án 5: công trình văn hóa', 'đồ án 3:công trình giáo dục', 'vẽ ghi', 'cơ sở kiến trúc', 'đồ án 1: cơ sở', 'đồ án chuyên ngành', 'chuyên đề kiến trúc'];
  for (const k of Object.keys(S().courses)) { const el = $$('[data-cdsel]').find(x => x.dataset.cdsel === k); if (!el) { console.log('missing select', k); continue; } change(el, pick.includes(k) ? 'Bộ môn 1' : /hình họa|ký họa/.test(k) ? 'Mỹ thuật' : ''); }
  console.log('menu bộ môn ở bảng môn:', $$('[data-cdsel]').length, 'Bộ môn 1:', Object.values(S().courses).filter(c => c.depts[0] === 'Bộ môn 1').length, 'Mỹ thuật:', Object.values(S().courses).filter(c => c.depts[0] === 'Mỹ thuật').length);
  change($('[data-ui=dept]'), 'Bộ môn 1'); await sleep(10);
  console.log('assigned courses', Object.values(S().courses).filter(c => c.depts.length).length);
  click($('[data-go=gv]')); await sleep(20);
  const names = [['Nguyễn Văn An', 'TS.'], ['Lê Thị Bình', 'ThS.'], ['Trần Minh Cường', 'PGS. TS.'], ['Phạm Thu Dung', 'ThS.'], ['Hoàng Văn Em', 'CN.'], ['Vũ Ngọc Phương', 'ThS.']];
  for (const [n, d] of names) { click($('[data-act=addGV]')); await sleep(5); $('#gFull').value = n; $('#gDeg').value = d; click($('[data-act=addGVSave]')); await sleep(5); }
  change($$('[data-tdsel]').find(x => x.dataset.tdsel === S().teachers[4].id), 'Mỹ thuật'); await sleep(5);
  console.log('menu bộ môn ở bảng GV:', $$('[data-tdsel]').length, S().teachers.map(t => t.name + ':' + t.depts).join(' '));
  change($('[data-ui=gvf]'), 'Bộ môn 1'); await sleep(10);
  console.log('lọc theo bộ môn:', $$('[data-tdsel]').length, 'GV, ma trận', $$('[data-quick]').length, 'hàng');
  change($$('[data-ttype]').find(x => x.dataset.ttype === S().teachers[5].id), 'tg'); await sleep(10);
  console.log('ô đơn vị công tác:', $$('[data-tf]').filter(x => /\|org$/.test(x.dataset.tf)).length, '(chỉ GV thỉnh giảng)');
  change($$('[data-tf]').find(x => x.dataset.tf === S().teachers[0].id + '|chair'), true);
  console.log('teachers', S().teachers.map(t => t.deg + ' ' + t.full + '/' + t.name + (t.ext ? '(TG)' : '')).join('; '));
  // lựa chọn nhanh ở danh mục GV (giống bản HUCE)
  click($('#tabs [data-v=gv]')); await sleep(10);
  const tq = S().teachers[1];
  change($$('[data-quick]').find(x => x.dataset.quick === tq.id), 'da'); await sleep(10);
  const nCam = Object.entries(S().perm).filter(([k, v]) => k.startsWith(tq.id + '|') && v === 'cam').length;
  console.log('chọn nhanh “chỉ đồ án”:', tq.name, 'onlyDA', tq.onlyDA, 'số môn Không', nCam, '/', Object.keys(S().courses).length);
  change($$('[data-quick]').find(x => x.dataset.quick === tq.id), 'all'); await sleep(10);
  console.log('“dạy mọi môn”:', tq.onlyDA, Object.entries(S().perm).filter(([k, v]) => k.startsWith(tq.id + '|') && v === 'cam').length);
  const t4 = S().teachers[4];
  change($$('[data-quick]').find(x => x.dataset.quick === t4.id) || $('[data-quick]'), 'own'); await sleep(10);
  console.log('“chỉ môn của bộ môn mình”:', t4.name, t4.depts, 'ownDept', t4.ownDept);
  const ck0 = $('[data-act=pickT]').dataset.ck; click($('[data-act=pickT]')); await sleep(10);
  $$('.pkT').forEach((x, i) => x.checked = i < 2); click($('[data-act=pickTSave]')); await sleep(10);
  console.log('“Chọn GV” cho môn', ck0, ':', S().teachers.map(t => t.name + '=' + (S().perm[t.id + '|' + ck0] || 'duoc')).join(' '));
  for (const t of S().teachers) delete S().perm[t.id + '|' + ck0];
  click($$('[data-act=attrPick]').find(x => x.dataset.f === 'chair')); await sleep(10);
  $$('.pkT').forEach((x, i) => x.checked = i === 0); click($('[data-act=apSave]')); await sleep(10);
  console.log('chọn nhanh “được chủ trì”:', S().teachers.filter(t => t.chair).map(t => t.name));
  change($$('[data-quick]').find(x => x.dataset.quick === t4.id) || $('[data-quick]'), 'all'); await sleep(10);
  // v4: trạng thái hàng, Không dạy môn nào, áp dụng cả bảng, chép học kỳ trước
  {
    const tq2 = S().teachers[2];
    change($$('[data-quick]').find(x => x.dataset.quick === tq2.id), 'da'); await sleep(10);
    console.log('hàng sau “chỉ đồ án” hiện:', $$('[data-quick]').find(x => x.dataset.quick === tq2.id).value);
    const ltk = Object.keys(S().courses).find(k => S().courses[k].type === 'lt');
    const cell = $$('[data-perm]').find(x => x.dataset.perm.startsWith(tq2.id + '|') && S().courses[x.dataset.perm.split('|')[1]].type !== 'da');
    if (cell) { change(cell, 'duoc'); await sleep(10); console.log('sửa tay 1 ô → hàng hiện:', JSON.stringify($$('[data-quick]').find(x => x.dataset.quick === tq2.id).value), 'onlyDA', tq2.onlyDA); }
    change($$('[data-quick]').find(x => x.dataset.quick === tq2.id), 'none'); await sleep(10);
    console.log('“không dạy môn nào”: số môn Không', Object.entries(S().perm).filter(([k, v]) => k.startsWith(tq2.id + '|') && v === 'cam').length, '/', Object.keys(S().courses).length);
    click($$('[data-act=qAll]').find(x => x.dataset.qm === 'all')); await sleep(10);
    console.log('cả bảng “mọi GV mọi môn”: còn ô Không =', Object.values(S().perm).filter(v => v === 'cam').length, '; hàng đầu hiện', $('[data-quick]').value);
    const prev = JSON.parse(JSON.stringify(S())); prev.id = 'prev-test';
    const pt = prev.teachers[0]; pt.onlyDA = true; pt.chair = true;
    for (const k of Object.keys(prev.courses)) if (prev.courses[k].type !== 'da') prev.perm[pt.id + '|' + k] = 'cam';
    w.localStorage.setItem('tkbm-p-prev-test', JSON.stringify(prev));
    w.localStorage.setItem('tkbm-idx', JSON.stringify([...JSON.parse(w.localStorage.getItem('tkbm-idx') || '[]'), { id: 'prev-test', name: 'HK1 thử' }]));
    click($('[data-act=copyPrev]')); await sleep(10);
    $('#prevSel').value = 'prev-test'; click($('[data-act=copyPrevSave]')); await sleep(10);
    const t0 = S().teachers.find(t => t.full === pt.full);
    console.log('chép học kỳ trước:', t0.name, 'onlyDA', t0.onlyDA, 'chair', t0.chair, 'hàng hiện', $$('[data-quick]').find(x => x.dataset.quick === t0.id).value);
    click($$('[data-act=qAll]').find(x => x.dataset.qm === 'all')); await sleep(10);
  }
  click($('[data-go=assign]')); await sleep(20);
  const T5 = () => ({ rows: $$('#main tr[data-s]').length, pal: $$('#pal [data-tc]').length, emp: $$('[data-sug]').length, iss: !!$('#issp') });
  console.log('tab5 (dept Bộ môn 1):', JSON.stringify(T5()));
  change($('[data-ui=dept]'), '*'); await sleep(10);
  console.log('tab5 (tất cả bộ môn):', JSON.stringify(T5()));
  // 1) bấm “+ chọn GV” của một buổi đồ án → danh sách GV chia 3 nhóm
  const daS = S().sessions.find(s => T.C.courseOf(S(), s).type === 'da' && !s.excluded);
  click($$('[data-sug]').find(b => b.dataset.sug === daS.id)); await sleep(10);
  const pop = () => ({ ok: $$('#pop button.ok').length, warn: $$('#pop button.warn').length, bad: $$('#pop button.bad').length, head: ($('#pop h4') || {}).textContent, hidden: $('#pop').hidden });
  console.log('popup chọn GV:', JSON.stringify(pop()));
  click($('#pop button.ok')); await sleep(10);
  console.log('sau khi chọn:', JSON.stringify(S().asg[daS.id]));
  // 2) chọn một GV ở cột trái → hiện lịch riêng và nút “+ tên” ở các buổi
  const t0 = S().asg[daS.id][0].t;
  click($$('#pal [data-tc]').find(x => x.dataset.tc === t0)); await sleep(10);
  console.log('chọn GV:', T.ui.selT, 'lịch riêng', !!$('details.sch'), 'nút +tên ok/warn/bad', $$('[data-qa].ok').length, $$('[data-qa].warn').length, $$('[data-qa].bad').length);
  // buổi cùng thứ, cùng ca với buổi vừa xếp → phải báo trùng giờ
  const clashS = S().sessions.find(s => s !== daS && !s.excluded && s.mode !== 'event' && s.day === daS.day && s.shift === daS.shift);
  const qb = $$('[data-qa]').find(b => b.dataset.qa === clashS.id);
  console.log('nút + ở buổi trùng giờ:', qb && qb.className, '|', qb && qb.title);
  w.confirm = () => false; click(qb); await sleep(10); w.confirm = () => true;
  console.log('không xếp khi trùng giờ (đã từ chối):', !(S().asg[clashS.id] || []).some(a => a.t === t0), '| toast:', $('#toast').textContent.slice(0, 120));
  // 3) kéo thả: kéo GV khác từ cột trái vào buổi đồ án
  const t1 = $$('#pal [data-tc]').map(x => x.dataset.tc).find(id => !(S().asg[daS.id] || []).some(a => a.t === id));
  const dt = () => { const ev = new w.Event('x', { bubbles: true }); return ev; };
  const fire = (type, el, extra = {}) => { const ev = new w.Event(type, { bubbles: true, cancelable: true }); Object.assign(ev, extra); el.dispatchEvent(ev); };
  fire('dragstart', $$('#pal [data-tc]').find(x => x.dataset.tc === t1)); await sleep(5);
  const host = $$('#main [data-s]').find(x => x.dataset.s === daS.id);
  console.log('khi kéo: buổi được tô', host.className.match(/fit-\w+/g));
  fire('dragover', host); fire('drop', host); fire('dragend', doc.body); await sleep(10);
  console.log('sau kéo thả:', JSON.stringify(S().asg[daS.id].map(a => a.t + ':' + a.role)));
  // 4) bấm tên trong buổi → sửa tuần dạy
  const chipEl = () => $$('[data-chs]').find(x => x.dataset.chs === daS.id && x.dataset.chi === '1');
  click(chipEl()); await sleep(300);
  console.log('popup tên:', ($('#pop h4') || {}).textContent, $$('#pop [data-pc]').map(b => b.dataset.pc).join(','));
  $('#pcW').value = '1-4'; click($('#pop [data-pc=weeks]')); await sleep(10);
  console.log('tuần dạy:', JSON.stringify(S().asg[daS.id][1]));
  // 5) bấm đúp → chủ trì
  chipEl().dispatchEvent(new w.MouseEvent('dblclick', { bubbles: true })); await sleep(10);
  console.log('chủ trì:', JSON.stringify(S().asg[daS.id].map(a => a.role)));
  // 6) kéo tên vào thùng rác để gỡ
  fire('dragstart', chipEl()); fire('drop', $$('[data-bin]').find(x => x.dataset.bin === daS.id)); await sleep(10);
  console.log('sau khi gỡ:', S().asg[daS.id].length);
  // 7) chi tiết buổi
  click($$('[data-det]').find(x => x.dataset.det === daS.id)); await sleep(10);
  console.log('chi tiết buổi mở:', !$('#modal').hidden, ($('#detP h2') || {}).textContent);
  click($('#detP [data-share=vaitro]')); await sleep(10); console.log('chia giờ:', S().share[daS.id], 'cột tỉ lệ', $$('#detP [data-ratio]').length);
  click($('[data-act=close]')); await sleep(10);
  click($$('#pal [data-tc]').find(x => x.dataset.tc === t0)); await sleep(10);
  // 8) xếp tự động cho Bộ môn 1
  change($('[data-ui=dept]'), 'Bộ môn 1'); await sleep(10);
  { const t0 = Date.now(); click($('[data-act=auto]')); await sleep(300); while (Date.now() - t0 < 90000 && !/Đã lưu|Đã dừng/.test($('#toast').textContent)) await sleep(250); console.log('xếp tự động mất', Date.now() - t0, 'ms:', $('#toast').textContent); if ($('#modal').hidden === false) { console.log('hộp chẩn đoán:', $('#mbox h2') && $('#mbox h2').textContent); await sleep(20000); console.log('gợi ý nới luật:', !!$('[data-act=applySugg]'), ($('#mbox').textContent.match(/Cách nới luật[^.]*/) || [''])[0]); click($('[data-act=close]')); } }
  const A = T.C.analyze(S(), { dept: 'Bộ môn 1' });
  console.log('after auto: miss', A.miss, 'bad', A.bad, 'warn', A.warn, 'plans', Object.keys(S().plans));
  console.log('loads', S().teachers.map(t => t.name + '=' + (A.load.get(t.id) || 0).toFixed(1)).join(' '));
  console.log('issues sample\n', A.iss.slice(0, 8).map(i => i.l + ': ' + i.msg).join('\n '));
  for (const pv of ['week', 'day', 'room', 'cls', 'gv']) { click($(`[data-pv=${pv}]`)); await sleep(10); console.log('pv', pv, 'html', $('#main').innerHTML.length); }
  click($('[data-pv=week]')); await sleep(10);
  for (const v of ['home', 'profile', 'import', 'courses', 'gv', 'assign', 'load']) { click($(`#tabs [data-v=${v}]`)); await sleep(15); console.log('view', v, T.ui.view, $('#main').innerHTML.length); }
  for (const m of ['course', 'block', 'type']) { click($(`[data-chart=${m}]`)); await sleep(10); }
  change($('[data-ui=block]'), 'all'); await sleep(10);
  click($('[data-act=savePlan]')); await sleep(10);
  click($('[data-act=exportTpl]')); await sleep(3000);
  click($('[data-act=exportRpt]')); await sleep(3000);
  click($('[data-act=saveProf]')); await sleep(50);
  console.log('downloads', downloads.length, downloads.map(b => b.size));
  for (let i = 0; i < downloads.length; i++) { const ab = await downloads[i].arrayBuffer(); fs.writeFileSync(path.join(__dirname, 'out_' + i + (i === 2 ? '.json' : '.xlsx')), Buffer.from(ab)); }
  // nhập danh sách GV từ Excel
  const XLSX = require('xlsx'); const gwb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(gwb, XLSX.utils.aoa_to_sheet([['STT', 'Họ và tên', 'Học vị', 'Bộ môn', 'Cơ hữu/Thỉnh giảng'], [1, 'TS. Đỗ Quang Hải', '', 'Bộ môn 2', 'Thỉnh giảng'], [2, 'Ngô Lan Hương', 'ThS.', 'Bộ môn 1', 'Cơ hữu']]), 'GV');
  const gbuf = XLSX.write(gwb, { type: 'buffer', bookType: 'xlsx' }); const gf = new w.File([gbuf], 'gv.xlsx'); gf.arrayBuffer = async () => gbuf.buffer.slice(gbuf.byteOffset, gbuf.byteOffset + gbuf.length);
  click($('#tabs [data-v=gv]')); await sleep(10); const gi = $('#fGV'); Object.defineProperty(gi, 'files', { value: [gf] }); gi.dispatchEvent(new w.Event('change', { bubbles: true })); await sleep(800);
  console.log('after GV import', S().teachers.length, S().teachers.slice(-2).map(t => t.deg + '|' + t.full + '|' + t.name + '|' + t.depts + '|' + t.ext).join(' ; '), 'depts', S().depts);
  // mở lại hồ sơ đã lưu
  const txt = fs.readFileSync(path.join(__dirname, 'out_2.json'), 'utf8'); const P2 = T.C.deserialize(txt); const A2 = T.C.analyze(P2, { dept: '*' }), A1 = T.C.analyze(S(), { dept: '*' });
  console.log('reopen loads equal', S().teachers.slice(0, 6).every(t => Math.abs((A1.load.get(t.id) || 0) - (A2.load.get(t.id) || 0)) < 1e-9), 'b64', !!P2.src.b64);
  // điện thoại
  w.matchMedia = () => ({ matches: true }); T.ui.view = 'assign'; T.ui.pv = 'gv'; T.ui.week = '2'; T.ui.gv = S().teachers[0].id; T.render(); console.log('mobile day cards', $$('.mcards .ev').length, $$('.dc').length);
  console.log('toast', $('#toast').textContent);
  console.log('errors', errs.length);
  fs.writeFileSync(path.join(__dirname, 'p_ui.json'), JSON.stringify(S()));
  w.close();
})().catch(e => { console.error('TEST FAIL', e); process.exit(1); });
