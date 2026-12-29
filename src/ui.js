/* Công cụ thời khoá biểu nhiều trường — giao diện */
(function () {
'use strict';
const C = window.TKB;
const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n1 = v => { const r = Math.round(v * 10) / 10; return String(r).replace('.', ','); };
const opt = (v, l, cur) => `<option value="${esc(v)}" ${String(cur) === String(v) ? 'selected' : ''}>${esc(l)}</option>`;
const TYPE_COL = { lt: 'var(--lt)', th: 'var(--th)', da: 'var(--da)', st: 'var(--st)', ws: 'var(--ws)' };
const CCOL = ['#2f6db5', '#c47a12', '#0b5d63', '#8a3fa0', '#6b7a2a', '#b23a48', '#3d8f6b', '#7a5c2e', '#4b5fa8', '#a8559b', '#2c7d8f', '#9a6a00'];

/* ================= trạng thái ================= */
const LS_IDX = 'tkbm-idx', LS_CUR = 'tkbm-cur', LS_P = 'tkbm-p-';
let S = null;
const ui = { view: 'home', dept: '*', pv: 'week', day: 2, week: 'all', block: '0', sel: null, cls: '', gv: '', q: '', onlyReview: false, showAllRows: false, chart: 'type', tkbGv: '', tkbWeek: 'all', me: '', ord: 'file', cmpSel: null, side: true, issOpen: false, holOpen: false };
let A = null, TG = null;
let undoS = [], redoS = [];

function loadIdx() { try { return JSON.parse(localStorage.getItem(LS_IDX) || '[]'); } catch (e) { return []; } }
function saveIdx(idx) { try { localStorage.setItem(LS_IDX, JSON.stringify(idx)); } catch (e) { } }
function persist() {
  if (!S) return;
  try {
    localStorage.setItem(LS_P + S.id, JSON.stringify(S));
    localStorage.setItem(LS_CUR, S.id);
    const idx = loadIdx().filter(x => x.id !== S.id);
    idx.unshift({ id: S.id, name: S.info.school || 'Hồ sơ chưa đặt tên', term: C.termLabel(S.info), at: new Date().toISOString() });
    saveIdx(idx);
  } catch (e) { toast('Bộ nhớ trình duyệt đã đầy. Hãy bấm “Lưu hồ sơ” để giữ dữ liệu ra file.'); }
}
function openProfile(id) {
  try { const t = localStorage.getItem(LS_P + id); if (!t) return false; S = C.upgrade(JSON.parse(t)); undoS = []; redoS = []; return true; } catch (e) { return false; }
}
const snap = () => JSON.stringify({ asg: S.asg, lock: S.lock, share: S.share, ratio: S.ratio });
function pushUndo() { undoS.push(snap()); if (undoS.length > 80) undoS.shift(); redoS = []; }
function restoreSnap(t) { const o = JSON.parse(t); Object.assign(S, o); }
function undo() { if (!undoS.length) return; redoS.push(snap()); restoreSnap(undoS.pop()); persist(); render(); }
function redo() { if (!redoS.length) return; undoS.push(snap()); restoreSnap(redoS.pop()); persist(); render(); }
function commit(fn, und) { if (und) pushUndo(); fn && fn(); persist(); render(); }

function toast(t, ms = 3200) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('on'), ms); }
function openModal(h) { $('#mbox').innerHTML = h; $('#modal').hidden = false; const f = $('#mbox input,#mbox select,#mbox button'); f && f.focus(); }
function ask(msg, ok = 'Đồng ý', alt = '') {
  return new Promise(res => {
    const prevFocus = document.activeElement;
    const wrap = document.createElement('div'); wrap.className = 'modal ask'; wrap.setAttribute('role', 'alertdialog'); wrap.setAttribute('aria-modal', 'true');
    wrap.innerHTML = `<div class="box"><p class="askmsg"></p><div class="acts2"><button type="button" data-askv="0">Huỷ</button>${alt ? '<button type="button" data-askv="2"></button>' : ''}<button type="button" class="pri" data-askv="1"></button></div></div>`;
    if (alt) wrap.querySelector('[data-askv="2"]').textContent = alt;
    wrap.querySelector('.askmsg').textContent = msg; wrap.querySelector('[data-askv="1"]').textContent = ok;
    const done = v => { wrap.remove(); document.removeEventListener('keydown', key, true); try { prevFocus && prevFocus.focus && prevFocus.focus(); } catch (e) { } res(v); };
    const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(false); } else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); done(true); } };
    wrap.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('[data-askv]'); if (b) done(b.dataset.askv === '2' ? 'alt' : b.dataset.askv === '1'); else if (e.target === wrap) done(false); });
    document.addEventListener('keydown', key, true);
    document.body.appendChild(wrap); wrap.querySelector('[data-askv="1"]').focus();
  });
}
function closeModal() { $('#modal').hidden = true; $('#mbox').innerHTML = ''; }

const TM = () => new Map(S.teachers.map(t => [t.id, t]));
const sessById = id => S.sessions.find(s => s.id === id);
const shName = i => C.shiftLabel(S, i);
const weekDate = (w, thu = 2) => C.dateOf(S, w, thu);
function blockOpts(cur) { return S.cal.blocks.map((b, i) => opt(i, b.name + ' · tuần ' + b.from + '–' + b.to, cur)).join('') + opt('all', 'Cả học kỳ', cur); }
function curWeeks() { return C.blockWeeks(S, ui.block === 'all' ? 'all' : +ui.block); }
function deptOpts(cur, withAll = true) { return (withAll ? opt('*', 'Tất cả bộ môn', cur) : '') + S.depts.map(d => opt(d, d, cur)).join(''); }
const deptLabel = () => ui.dept === '*' ? 'các bộ môn' : ui.dept;

/* ================= khung chính ================= */
const VIEWS = [['home', '', 'Tổng quan'], ['profile', 1, 'Hồ sơ trường'], ['import', 2, 'Nhập file'], ['courses', 3, 'Lớp · nhóm · môn'], ['gv', 4, 'Giảng viên'], ['assign', 5, 'Phân công'], ['load', 6, 'Tải giờ & xuất']];
const locked = v => ['courses', 'gv', 'assign', 'load'].includes(v) && !S.importOK;
function elKey(el) {
  if (!el || !el.attributes || !el.closest || !el.closest('#main')) return null;
  for (const a of el.attributes) if (a.name.startsWith('data-') && !['data-l'].includes(a.name)) return { n: a.name, v: a.value };
  if (el.id) return { n: 'id', v: el.id };
  return null;
}
function findKey(k) { if (!k) return null; return [...document.querySelectorAll('#main [' + k.n + ']')].find(e => e.getAttribute(k.n) === k.v) || null; }
let FLASHKEY = null;
function render() {
  if (!S) return;
  const mainEl = $('#main'), prevView = mainEl.dataset.view;
  const keepScroll = prevView === ui.view;
  const sc = keepScroll ? { win: window.scrollY || 0, main: mainEl.scrollTop, tw: [...mainEl.querySelectorAll('.tw,.tkw,.wkw,.lv,.pal,.issp,.mid')].map(e => [e.scrollTop, e.scrollLeft]) } : null;
  const ae = document.activeElement, fk = keepScroll ? elKey(ae) : null;
  const sel = fk && ae && typeof ae.selectionStart === 'number' ? [ae.selectionStart, ae.selectionEnd] : null;
  renderInner();
  mainEl.dataset.view = ui.view;
  if (sc) {
    mainEl.scrollTop = sc.main;
    const tws = [...mainEl.querySelectorAll('.tw,.tkw,.wkw,.lv,.pal,.issp,.mid')];
    sc.tw.forEach((v, i) => { if (tws[i]) { tws[i].scrollTop = v[0]; tws[i].scrollLeft = v[1]; } });
    try { if (Math.abs((window.scrollY || 0) - sc.win) > 2) window.scrollTo(0, sc.win); } catch (e) { }
    if (fk) { const el = findKey(fk); if (el && el !== document.activeElement && $('#modal').hidden) { try { el.focus({ preventScroll: true }); if (sel && typeof el.setSelectionRange === 'function') el.setSelectionRange(sel[0], sel[1]); } catch (e) { } } }
  }
  if (FLASHKEY) { const el = findKey(FLASHKEY); const row = el && (el.closest('tr') || el.closest('.scard') || el.closest('label')); if (row) { row.classList.add('just'); setTimeout(() => row.classList.remove('just'), 2000); } FLASHKEY = null; }
}
function renderInner() {
  if (locked(ui.view)) ui.view = 'import';
  A = C.analyze(S, { dept: ui.dept, weeks: ui.view === 'load' && ui.block !== 'all' ? curWeeks() : null });
  TG = C.targets(S, A);
  $('#tabs').innerHTML = VIEWS.map(([v, n, l]) => `<button data-v="${v}" class="${ui.view === v ? 'on' : ''}" ${locked(v) ? 'disabled title="Cần nhập file và xử lý hết các mục ở bước 2"' : ''}>${n !== '' ? `<i>${n}</i>` : ''}${l}</button>`).join('');
  $('#sub').textContent = (S.info.school || 'Hồ sơ chưa đặt tên') + ' · ' + C.termLabel(S.info) + (S.src ? ' · ' + S.src.fileName : '');
  $('#bUndo').disabled = !undoS.length; $('#bRedo').disabled = !redoS.length;
  $$('#mnav button').forEach(b => b.classList.toggle('on', b.dataset.m === mobileKey()));
  const f = { home: renderHome, profile: renderProfile, import: renderImport, courses: renderCourses, gv: renderGV, assign: renderAssign, load: renderLoad }[ui.view];
  closePop();
  $('#main').classList.toggle('full', ['assign', 'courses', 'gv'].includes(ui.view));
  $('#main').innerHTML = f();
  refreshDetail();
  if (ui.view === 'home' || ui.view === 'import') bindDrop();
}
function mobileKey() { return ui.view === 'assign' && ui.pv === 'gv' ? 'cal' : ui.view === 'assign' ? 'assign' : ui.view === 'load' ? 'load' : 'profile'; }
function go(v) { if (!VIEWS.some(x => x[0] === v)) return; if (locked(v)) { toast('Cần xử lý hết các ô cần xem và mục xác nhận ở bước 2 trước.'); v = 'import'; } ui.view = v; ui.sel = null; render(); scrollTo(0, 0); }

/* ================= Tổng quan ================= */
function renderHome() {
  const p = C.pendingImport(S), idx = loadIdx();
  const fresh = !S.src && !S.teachers.length && !S.info.school;
  const phone = fresh ? `<section class="card mobile-first"><h2>Bắt đầu</h2><p>${idx.length > 1 ? 'Chọn hồ sơ ở dưới, hoặc mở file hồ sơ đã lưu.' : 'Chưa có hồ sơ trên điện thoại này. Mở file hồ sơ đã lưu, hoặc tải file lịch của Phòng Đào tạo.'}</p>
   <div class="row"><label class="btn pri">Chọn file lịch<input type="file" accept=".xlsx,.xls,.xlsm,.csv" id="fPdtM" hidden></label><label class="btn">Mở file hồ sơ<input type="file" accept=".json,application/json" data-openfile hidden></label></div>
   <p class="hint">Ghép cột và xác nhận thông tin làm tốt hơn trên máy tính. Điện thoại dùng để xem lịch, phân công nhanh và xem tải giờ.</p></section>` : '';
  const st = [['profile', 'Bước 1 · làm một lần mỗi trường', 'Hồ sơ trường', 'Ca, tiết, ngày học, block, phòng, quy đổi giờ', !!S.cal.w1],
  ['import', 'Bước 2 · mỗi học kỳ', 'Nhập file và ghép cột', 'Nhận dạng mẫu, tách lớp, nhóm, ghi chú ngày', S.importOK],
  ['courses', 'Bước 3', 'Rà lớp, nhóm, môn', 'Gộp tên trùng, gán môn cho một hoặc nhiều bộ môn', Object.values(S.courses).some(c => c.depts.length)],
  ['gv', 'Bước 4', 'Giảng viên', 'Danh mục GV, môn được dạy, ràng buộc', S.teachers.length > 0],
  ['assign', 'Bước 5', 'Phân công GV', 'Một hay nhiều GV mỗi buổi; xem theo phòng, tuần, block', Object.keys(S.asg).length > 0],
  ['load', 'Bước 6', 'Tải giờ, kiểm tra, xuất', 'Biểu đồ, thống kê, TKB từng GV; xuất đúng mẫu trường', false]];
  const I = S.info;
  return `${phone}<p class="kick">Công cụ thời khoá biểu</p><h1 class="pg">${esc(I.school || 'Hồ sơ trường mới')}</h1>
  <p class="lead">Mỗi trường có một hồ sơ riêng: ca học, số tiết, ngày bắt đầu, block, phòng, cách tính giờ. File nào của Phòng Đào tạo cũng được quy về một đơn vị chung là <b>buổi học</b>. Nhóm chuyên môn hoặc bộ môn chỉ việc gán giảng viên vào từng buổi, rồi xuất lại đúng bảng mẫu của trường. Công cụ chạy offline; mỗi trường lưu thành một file hồ sơ riêng.</p>
  <h3 class="sh">Các bước thực hiện</h3>
  <div class="steps">${st.map(([v, a, b, c, done]) => `<button class="step ${done ? 'done' : ''}" data-go="${v}" ${locked(v) ? 'disabled' : ''}><small>${a}${done ? ' · ✓' : ''}</small><b>${b}</b><span>${c}</span></button>`).join('')}</div>
  <div class="grid2">
   <section class="card"><h2>Khai báo thông tin chung</h2>
    <div class="form">
     <label>Tên trường<input type="text" data-info="school" value="${esc(I.school)}" placeholder="vd. Trường B"></label>
     <label>Đơn vị lập biểu<input type="text" data-info="unit" value="${esc(I.unit)}" placeholder="vd. Khoa Kiến trúc"></label>
     <label>Năm học<select data-info="year">${C.yearOptions(I.year).map(x => opt(x, x, I.year)).join('')}</select></label>
     <label>Học kỳ<select data-info="term">${['1', '2', '3'].map(x => opt(x, x, I.term)).join('')}</select></label>
     <label>Block<select data-info="block">${opt('', '—', I.block || '')}${['Block 1', 'Block 2'].map(x => opt(x, x, I.block || '')).join('')}</select></label>
     <label>Số ngày học trong tuần<input type="number" min="1" max="7" data-info="daysPerWeek" value="${esc(I.daysPerWeek)}"></label>
     <label>Số ca học trong ngày<input type="number" min="1" max="4" data-info="shiftsPerDay" value="${esc(I.shiftsPerDay)}"></label>
     <label>Số tiết trong một ca<input type="number" min="1" max="8" data-info="periodsPerShift" value="${esc(I.periodsPerShift)}"></label>
     <label>Thời gian một tiết (phút)<input type="number" min="30" max="120" data-info="periodMin" value="${esc(I.periodMin)}"></label>
    </div>
    <h3 class="sh" style="margin-top:14px">Giờ bắt đầu các ca <span class="hint">Mặc định theo Bộ GD&amp;ĐT: tiết 50 phút; 4 tiết/ca bắt đầu 7h30 và 13h00, 6 tiết/ca bắt đầu 6h30 và 12h30; ca tối 18h30–21h30.</span></h3>
    ${shiftTable(false)}
    <p class="hint">Ngày học có ${C.dayPeriods(S)} tiết, mỗi giảng viên dạy tối đa ${C.dayMax(S)} tiết một ngày (sửa ở Hồ sơ trường).</p>
   </section>
   <section class="card"><h2>Tải file lịch từ Phòng Đào tạo</h2>
    <div class="drop" id="drop"><span>Kéo file Excel vào đây. Công cụ tự nhận ra kiểu file.</span><label class="btn pri">Chọn file<input type="file" id="fPdt" accept=".xlsx,.xls,.xlsm,.csv" hidden></label></div>
    ${S.src ? `<p style="margin:10px 0 4px"><b>${esc(S.src.fileName)}</b></p><p class="hint" style="margin:0">${S.src.kind === 'grid' ? 'Lưới phòng × buổi' : 'Danh sách dòng'} · ${S.src.sheets.length} sheet · ${S.sessions.filter(s => !s.manual).length} buổi${p.total ? ` · <span class="red">còn ${p.total} mục cần xử lý</span>` : S.importOK ? ' · đã xác nhận' : ''}</p>
     <div class="nextbar" style="justify-content:flex-start"><button class="pri" data-go="import">Kiểm tra và ghép cột</button></div>` : ''}
    <h3 class="sh" style="margin-top:18px">Hồ sơ trong máy này</h3>
    <div class="row">${idx.length ? `<select id="selProf">${idx.map(x => opt(x.id, x.name + ' · ' + x.term, S.id)).join('')}</select><button data-act="openProf">Mở</button><button class="danger" data-act="delProf">Xoá khỏi máy</button>` : '<span class="hint">Chưa có.</span>'}</div>
    <div class="row" style="margin-top:8px"><button data-act="newProf">+ Hồ sơ trường mới</button><label class="btn">Mở file hồ sơ<input type="file" accept=".json,application/json" data-openfile hidden></label><button data-act="saveProf">Lưu file hồ sơ</button></div>
    <p class="hint">Hồ sơ tự lưu trong trình duyệt của máy này. Để mang sang máy khác hoặc gửi cho đồng nghiệp, bấm “Lưu file hồ sơ”.</p>
   </section>
  </div>`;
}
function shiftTable(full) {
  let a = 1;
  return `<div class="tw"><table class="t"><thead><tr><th>Ca</th><th>Bắt đầu</th><th>Kết thúc</th><th class="n">Số tiết</th><th>Tiết số</th>${full ? '<th>Nguồn</th><th></th>' : ''}</tr></thead><tbody>${S.shifts.map((s, i) => { const r = `<tr><td><input type="text" data-sh="${i}|name" value="${esc(s.name)}" style="width:90px"></td><td><input type="time" data-sh="${i}|start" value="${esc(s.start)}"></td><td><input type="time" data-sh="${i}|end" value="${esc(s.end)}"></td><td class="n"><input type="number" min="1" max="8" data-sh="${i}|periods" value="${esc(s.periods)}" style="width:60px"></td><td>${a}–${a + (+s.periods) - 1}</td>${full ? `<td class="hint">${s.fromFile ? 'Tiêu đề cột trong file' : 'Thông tin chung'}</td><td><button class="sm danger" data-act="delShift" data-i="${i}" ${S.shifts.length < 2 ? 'disabled' : ''}>Xoá</button></td>` : ''}</tr>`; a += +s.periods; return r; }).join('')}</tbody></table></div>`;
}

/* ================= 1 · Hồ sơ trường ================= */
function renderProfile() {
  const cal = S.cal, ws = C.blockWeeks(S, 'all'), end = cal.w1 ? C.addDays(cal.w1, ws.length * 7 - 1) : '';
  const holRows = S.holidays.map((h, i) => { const hit = holInRange(h); return `<tr><td><input type="text" data-hol="${i}|name" value="${esc(h.name)}"></td><td><input type="date" data-hol="${i}|from" value="${esc(h.from)}"></td><td><input type="date" data-hol="${i}|to" value="${esc(h.to)}"></td><td>${hit ? `<span class="badge guess">${esc(hit)}</span>` : '<span class="hint">Ngoài khung học kỳ</span>'}${h.note ? `<div class="hint">${esc(h.note)}</div>` : ''}</td><td><button class="sm danger" data-act="delHol" data-i="${i}">Xoá</button></td></tr>`; }).join('');
  const rooms = Object.keys(S.rooms).sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
  const cv = S.conv;
  return `<p class="kick">Thông tin chung</p><h1 class="pg">Hồ sơ trường</h1>
  <p class="lead">Làm một lần cho mỗi năm học. Các học kỳ sau chỉ cần sửa ngày bắt đầu và block. Người lập thời khoá biểu cần kiểm tra lại tên môn học ở bước sau.</p>
  <section class="card"><h2>Hồ sơ đang dùng</h2><div class="row"><b>${esc(S.info.school || 'Chưa đặt tên')}</b><span class="hint">${esc(S.info.term)} ${esc(S.info.year)} · ${S.cal.blocks.length} block · ${ws.length} tuần</span>
   <label class="btn">Mở file hồ sơ<input type="file" accept=".json,application/json" data-openfile hidden></label><button class="pri" data-act="saveProf">Lưu file hồ sơ</button></div></section>
  <div class="grid2">
  <section class="card"><h2>Khung thời gian của học kỳ</h2>
   <div class="form">
    <label>Năm học<select data-info="year">${C.yearOptions(S.info.year).map(x => opt(x, x, S.info.year)).join('')}</select></label>
    <label>Học kỳ<select data-info="term">${['1', '2', '3'].map(x => opt(x, x, S.info.term)).join('')}</select></label>
    <label>Block<select data-info="block">${opt('', '—', S.info.block || '')}${['Block 1', 'Block 2'].map(x => opt(x, x, S.info.block || '')).join('')}</select></label>
    <label>Thứ Hai của tuần 1 ${cal.w1Guess ? '<span class="badge guess">suy đoán</span>' : ''}<input type="date" data-cal="w1" value="${esc(cal.w1)}"></label>
    <label>Số tuần của học kỳ<input type="number" min="1" max="30" data-cal="nWeeks" value="${esc(cal.nWeeks)}"></label>
    <label>Tuần nghỉ riêng của trường<input type="text" data-cal="offWeeks" value="${esc(cal.offWeeks)}" placeholder="vd. 6 hoặc 6-7"></label>
   </div>
   ${cal.w1Guess ? `<p class="hint">Ngày ${C.dmy(cal.w1)} do công cụ tự đoán: các ngày ghi trong file đều khớp đúng thứ của sheet chứa chúng. Sửa nếu chưa đúng.</p>` : ''}
   <div class="tw" style="margin-top:10px"><table class="t"><thead><tr><th>Block</th><th>Từ tuần</th><th>Đến tuần</th><th>Từ – đến</th><th></th></tr></thead><tbody>
   ${cal.blocks.map((b, i) => `<tr><td><input type="text" data-blk="${i}|name" value="${esc(b.name)}" style="width:110px"></td><td><input type="number" min="1" data-blk="${i}|from" value="${b.from}" style="width:64px"></td><td><input type="number" min="1" data-blk="${i}|to" value="${b.to}" style="width:64px"></td><td class="nowrap">${cal.w1 ? C.dmy(weekDate(b.from)) + ' – ' + C.dmy(C.addDays(weekDate(b.to), 6)) : '—'}</td><td><button class="sm danger" data-act="delBlk" data-i="${i}" ${cal.blocks.length < 2 ? 'disabled' : ''}>Xoá</button></td></tr>`).join('')}
   </tbody></table></div><div class="row" style="margin-top:8px"><button class="sm" data-act="addBlk">+ Thêm block</button>${end ? `<span class="hint">Học kỳ: ${C.dmy(cal.w1)} – ${C.dmy(end)}</span>` : ''}</div>
   <div class="row" style="margin-top:10px"><span class="hint">Ngày học:</span>${[2, 3, 4, 5, 6, 7, 8].map(d => `<label><input type="checkbox" data-day="${d}" ${cal.days.includes(d) ? 'checked' : ''}> ${C.thuName(d)}</label>`).join('')}</div>
  </section>
  <section class="card"><h2>Ca học và tiết</h2>${shiftTable(true)}
   <div class="row" style="margin-top:8px"><button class="sm" data-act="addShift">+ Thêm ca</button><span class="hint">Thời gian một tiết: ${esc(S.info.periodMin)} phút. Đổi số ca, số tiết ở Tổng quan.</span></div></section>
  </div>
  <section class="card"><h2>Ngày nghỉ lễ trong năm <span class="hint">Cảnh báo khi buổi học rơi vào ngày nghỉ</span></h2>
   <div class="tw"><table class="t"><thead><tr><th>Ngày lễ</th><th>Từ ngày</th><th>Đến ngày</th><th>Trong học kỳ này</th><th></th></tr></thead><tbody>${holRows}</tbody></table></div>
   <div class="row" style="margin-top:8px"><button class="sm" data-act="addHol">+ Thêm ngày nghỉ</button><button class="sm" data-act="resetHol">Tạo lại theo năm học</button><span class="hint">Danh sách có sẵn và dùng chung cho mọi trường: Tết Dương lịch, Tết Âm lịch (tự quy đổi âm lịch), Giỗ Tổ Hùng Vương (10/3 âm lịch), 30/4 và 1/5, Quốc khánh, Ngày Văn hoá Việt Nam 24/11. Lịch nghỉ Tết và nghỉ bù đổi theo thông báo hằng năm, sửa được.</span></div>
  </section>
  <div class="grid2">
  <section class="card"><h2>Quy đổi giờ <span class="hint">· không bắt buộc</span></h2>
   <label><input type="checkbox" data-conv="on" ${cv.on ? 'checked' : ''}> Dùng quy đổi riêng cho trường này</label>
   <div class="tw" style="margin-top:8px"><table class="t"><thead><tr><th>Loại buổi</th><th class="n">Hệ số</th><th>Khi nhiều GV, chia giờ</th></tr></thead><tbody>
   ${C.TYPES.map(([k, l]) => `<tr><td>${l}</td><td class="n"><input type="number" step="0.05" min="0" data-convk="${k}" value="${esc(cv.rows[k].k)}" ${cv.on ? '' : 'disabled'}></td><td><select data-convs="${k}">${opt('deu', 'Chia đều số GV', cv.rows[k].share)}${opt('vaitro', 'Theo vai trò', cv.rows[k].share)}${opt('tuan', 'Theo tuần thật dạy', cv.rows[k].share)}</select></td></tr>`).join('')}
   <tr><td>Online, LMS</td><td class="n"><input type="number" step="0.05" min="0" data-conv="online" value="${esc(cv.online)}" ${cv.on ? '' : 'disabled'}></td><td class="hint">Nhân thêm với hệ số loại buổi</td></tr></tbody></table></div>
   <p class="hint">Cách chia giờ khi nhiều GV dùng cả khi không bật quy đổi. “Theo tuần thật dạy”: mỗi GV tính đủ tiết của các tuần mình dạy.</p></section>
  <section class="card"><h2>Nguyên tắc chung</h2>
   <h3 class="sh" style="font-size:14px">Tối đa tiết dạy một ngày mỗi GV</h3>
   <div class="tw"><table class="t"><thead><tr><th>Ngày học có</th><th>GV dạy tối đa</th><th></th></tr></thead><tbody>
   ${S.rules.dayMax.map((r, i) => `<tr ${+r.day === C.dayPeriods(S) ? 'class="sel"' : ''}><td><input type="number" min="1" data-dm="${i}|day" value="${r.day}"> tiết</td><td><input type="number" min="1" data-dm="${i}|max" value="${r.max}"> tiết</td><td><button class="sm danger" data-act="delDm" data-i="${i}">Xoá</button></td></tr>`).join('')}
   <tr><td>Số tiết khác</td><td><input type="number" min="1" data-rule="otherMax" value="${esc(S.rules.otherMax)}" placeholder="${Math.ceil(C.dayPeriods(S) / 2)}"> tiết</td><td></td></tr></tbody></table></div>
   <div class="row" style="margin-top:6px"><button class="sm" data-act="addDm">+ Thêm dòng</button><span class="hint">Ngày học của trường này có ${C.dayPeriods(S)} tiết → tối đa <b>${C.dayMax(S)}</b> tiết. Vượt mức thì báo đỏ.</span></div>
   <div style="margin-top:10px;display:flex;flex-direction:column;gap:6px">
    <label><input type="checkbox" checked disabled> Không GV nào được trùng giờ (luôn bật)</label>
    <label>Số GV mặc định buổi đồ án <input type="number" min="1" max="12" data-rule="nDA" value="${esc(S.rules.nDA)}"></label>
    <label>Tối đa số lớp của một môn lý thuyết mỗi GV <input type="number" min="1" max="30" data-rule="maxLT" value="${esc(S.rules.maxLT)}" placeholder="không giới hạn"></label>
    <label><input type="checkbox" data-rule="balance" ${S.rules.balance ? 'checked' : ''}> Cân tải trong bộ môn khi gợi ý tự động</label>
   </div>
   <h3 class="sh" style="font-size:14px;margin-top:14px">Nhóm chuyên môn / Bộ môn giảng dạy trong kỳ</h3>
   <label>Số nhóm chuyên môn / bộ môn <input type="number" min="1" max="20" data-ndept value="${S.depts.length}"></label>
   <div class="form" style="margin-top:8px">${S.depts.map((d, i) => `<label>Tên nhóm chuyên môn / bộ môn ${i + 1}<input type="text" data-dept="${i}" value="${esc(d)}"></label>`).join('')}</div>
   <p class="hint">${S.depts.length === 1 ? 'Chỉ có một nhóm: ở bước 3, mọi môn mặc định thuộc “' + esc(S.depts[0]) + '”.' : 'Chọn nhóm cho từng môn ở bước 3 và cho từng giảng viên ở bước 4.'}</p>
  </section></div>
  <section class="card"><h2>Phòng <span class="hint">${rooms.length} phòng lấy từ file. Bạn chỉ cần sửa loại phòng.</span></h2>
   ${rooms.length ? `<div class="tw" style="max-height:420px"><table class="t"><thead><tr><th>Phòng</th><th>Loại</th><th class="c">Tính trùng phòng</th></tr></thead><tbody>${rooms.map(r => `<tr><td>${esc(r)}</td><td><select data-room="${esc(r)}|type">${C.ROOM_TYPES.map(([k, l]) => opt(k, l, S.rooms[r].type)).join('')}</select></td><td class="c"><input type="checkbox" data-room="${esc(r)}|clash" ${S.rooms[r].clash ? 'checked' : ''}></td></tr>`).join('')}</tbody></table></div>` : '<p class="hint">Chưa có. Phòng lấy từ file của Phòng Đào tạo.</p>'}
  </section>`;
}
function holInRange(h) {
  if (!S.cal.w1) return '';
  const ws = C.blockWeeks(S, 'all'), a = S.cal.w1, b = C.addDays(a, ws.length * 7 - 1);
  if ((h.to || h.from) < a || h.from > b) return '';
  const days = []; for (let d = h.from; d <= (h.to || h.from); d = C.addDays(d, 1)) if (d >= a && d <= b && S.cal.days.includes(C.thuOf(d))) days.push(d);
  if (!days.length) return 'Trùng ngày không học';
  const w = C.uniq(days.map(d => C.weekOf(S, d)));
  return days.map(d => C.thuShort(C.thuOf(d))).join(', ') + ' · tuần ' + C.fmtWeeks(w);
}

/* ================= 2 · Nhập file ================= */
function renderImport() {
  if (!S.src) return `<p class="kick">Nhập thông tin từ Phòng Đào tạo</p><h1 class="pg">Nhập file</h1>
   <section class="card"><div class="drop" id="drop"><span>Kéo file Excel của Phòng Đào tạo vào đây. Công cụ tự nhận ra kiểu file: lưới phòng × buổi, hoặc danh sách từng dòng.</span><label class="btn pri">Chọn file<input type="file" id="fPdt" accept=".xlsx,.xls,.xlsm,.csv" hidden></label></div></section>`;
  const ss = S.sessions.filter(s => !s.manual), pend = C.pendingImport(S), asks = C.askList(S);
  const multi = ss.filter(s => s.parts.length > 1 || s.parts.some(p => p.groups.length > 1)), noted = ss.filter(s => s.notes.length);
  const src = S.src, sh0 = src.sheets[0];
  let mapRows = '';
  if (src.kind === 'grid' && sh0.g) {
    const g = sh0.g;
    mapRows = `<tr><td>Tên sheet ${src.sheets.map(s => '“' + esc(s.name) + '”').join(', ')}</td><td>Thứ</td><td>Đọc số trong tên sheet hoặc dòng tiêu đề</td></tr>
     <tr><td>Dòng ${g.headerRow + 1}, cột ${C.colName(g.roomCol)} “PHÒNG HỌC”</td><td>Đầu bảng</td><td>Dòng chứa chữ “PHÒNG”</td></tr>
     ${g.blocks.map(b => `<tr><td>“${esc(b.name)}${b.start ? ' (' + C.fmtTime(b.start) + '-' + C.fmtTime(b.end) + ')' : ''}” cột ${C.colName(b.cls)}–${C.colName(b.gv)}</td><td>Ca ${esc(b.name)}: Mã lớp · Môn · GV</td><td>Tên ca và giờ ghi trong ngoặc</td></tr>`).join('')}
     <tr><td>Cột ${C.colName(g.roomCol)} từ dòng ${g.subRow + 2}</td><td>Phòng</td><td>Mọi dòng có tên phòng, kể cả LMS, Ngoài trời</td></tr>
     <tr><td>Dòng 1–${g.headerRow}</td><td>Bỏ qua</td><td>Tiêu đề, lời nhắc</td></tr>`;
  } else if (sh0.l) {
    const L = { code: 'Mã học phần', course: 'Tên môn', cls: 'Lớp', day: 'Thứ', per: 'Tiết', weeks: 'Tuần học', room: 'Phòng', gv: 'Giảng viên', cnt: 'Số tiết' };
    mapRows = Object.entries(sh0.l.map).map(([k, c]) => `<tr><td>Cột ${C.colName(c)} “${esc((sh0.l.header || [])[c] || '')}”</td><td>${L[k]}</td><td>Tiêu đề cột ở dòng ${sh0.l.headerRow + 1}</td></tr>`).join('');
  }
  // C. lớp đặc biệt
  const bases = C.uniq(S.sessions.flatMap(C.basesOf)).sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
  const khoas = C.uniq(bases.map(b => C.classMeta(b).khoa)).sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
  const majors = C.uniq(bases.map(b => C.classMeta(b).major)).sort((a, b) => a.localeCompare(b, 'vi'));
  const nMarked = bases.filter(b => C.isSpecial(S, b)).length;
  // D. xem trước
  let rows = ss.filter(s => s.flag || s.notes.length || s.parts.length > 1 || s.parts.some(p => p.groups.length > 1));
  if (ui.onlyReview) rows = rows.filter(s => s.flag);
  else if (ui.showAllRows) rows = ss;
  rows.sort((a, b) => (b.flag && !b.resolved) - (a.flag && !a.resolved) || a.day - b.day || a.shift - b.shift);
  const res = s => s.excluded ? '<span class="badge">Bỏ qua</span>' : s.flag && !s.resolved ? `<span class="badge bad">${s.flag === 'shift' ? 'Lệch cột' : 'Cần xem'}</span> <button class="sm" data-act="fix" data-id="${esc(s.id)}">Xử lý</button>` : s.flag ? `<span class="badge ok">Đã xử lý</span> <button class="sm" data-act="fix" data-id="${esc(s.id)}">Sửa</button>` : '<span class="badge ok">Đọc được</span>';
  return `<p class="kick">Nhập thông tin từ Phòng Đào tạo</p><h1 class="pg">${esc(src.fileName)}</h1>
  <p class="lead">${src.sheets.length} sheet · đọc được ${ss.length} buổi. <label class="btn" style="margin-left:8px">Nhập file khác<input type="file" id="fPdt" accept=".xlsx,.xls,.xlsm,.csv" hidden></label></p>
  <div class="grid2">
   <section class="card"><h2>A. Kiểu file: tự nhận diện <span class="badge ok">Đã nhận diện, không cần chọn</span></h2>
    <p style="margin:0">${src.kind === 'grid' ? `Lưới phòng × buổi: ${src.sheets.length} sheet là ${src.sheets.map(s => C.thuName(s.g.day)).join(', ')}; hàng là phòng, mỗi ca ${sh0.g.blocks.length ? '3 cột (mã lớp, môn, GV)' : ''}.` : 'Danh sách từng dòng: mỗi dòng là một lớp học phần với thứ, tiết, tuần, phòng.'}</p>
    <p class="hint">Giờ ca đọc từ file: ${S.shifts.map(x => x.name + ' ' + C.fmtTime(x.start) + '–' + C.fmtTime(x.end)).join(', ')}. Khung học kỳ: ${S.cal.w1 ? 'tuần 1 bắt đầu ' + C.dmy(S.cal.w1) + (S.cal.w1Guess ? ' (suy đoán)' : '') : '<span class="red">chưa có ngày bắt đầu, khai báo ở Hồ sơ trường</span>'} · ${S.cal.nWeeks} tuần.</p></section>
   <section class="card"><h2>B. Ghép cấu trúc <span class="hint">Lưu vào hồ sơ làm mẫu nhập và mẫu xuất</span></h2>
    <div class="tw"><table class="t"><thead><tr><th>Trong file</th><th>Hiểu là</th><th>Cách tìm</th></tr></thead><tbody>${mapRows}</tbody></table></div></section>
  </div>
  <section class="card"><h2>C. Đánh dấu lớp đặc biệt theo khoá <span class="badge">${nMarked} lớp đã đánh dấu</span></h2>
   <div class="row"><label>Tên gọi của nhóm lớp đặc biệt <input type="text" data-sp="name" value="${esc(S.special.name)}"></label><label>Tự đánh dấu lớp có mã chứa <input type="text" data-sp="pattern" value="${esc(S.special.pattern)}" placeholder="vd. KDE, CLC"></label></div>
   <div class="tw" style="margin-top:8px"><table class="t mx"><thead><tr><th>Khoá</th>${majors.map(m => `<th class="c">${esc(S.majors[m] || C.MAJOR_GUESS[m] || m)}<br><small>${esc(m)}</small></th>`).join('')}</tr></thead><tbody>
   ${khoas.map(k => `<tr><th>${esc(k)}</th>${majors.map(m => { const b = bases.find(x => { const q = C.classMeta(x); return q.khoa === k && q.major === m; }); const same = bases.filter(x => { const q = C.classMeta(x); return q.khoa === k && q.major === m; }); return `<td>${same.map(x => `<label class="nowrap"><input type="checkbox" data-spm="${esc(x)}" ${C.isSpecial(S, x) ? 'checked' : ''}> ${esc(x)}</label>`).join('<br>') || '<span class="hint">—</span>'}</td>`; }).join('')}</tr>`).join('')}
   </tbody></table></div>
   <p class="hint">Lớp đánh dấu dùng cho cột “Dạy ${esc(C.low(S.special.name))}” và “Được chủ trì ${esc(C.low(S.special.name))}” ở danh mục giảng viên. Đánh dấu lưu trong file hồ sơ, các học kỳ sau tự áp dụng theo mã lớp. Tên ngành ở đầu cột là suy đoán từ mã lớp, sửa ở bước 3.</p>
  </section>
  <section class="card"><h2>D. Xem trước và tách thông tin ${pend.rev ? `<span class="badge req">Bắt buộc · còn ${pend.rev} ô cần xem</span>` : '<span class="badge ok">Đã xử lý hết</span>'}</h2>
   <div class="stats" style="margin-bottom:10px"><div class="stat"><b>${ss.length}</b><span>buổi</span></div><div class="stat"><b>${multi.length}</b><span>ô nhiều nhóm hoặc ghép lớp</span></div><div class="stat"><b>${noted.length}</b><span>ô có ghi chú</span></div><div class="stat ${pend.rev ? 'bad' : ''}"><b>${ss.filter(s => s.flag).length}</b><span>ô cần xem hoặc lệch cột</span></div></div>
   <p class="hint">Ghi chú trong ngoặc ở tên môn được tách thành điều kiện ngày hoặc hình thức. Tên môn giữ phần trước ngoặc.</p>
   <div class="row" style="margin-bottom:8px"><label><input type="checkbox" data-ui="onlyReview" ${ui.onlyReview ? 'checked' : ''}> Chỉ hiện ô cần xem</label><label><input type="checkbox" data-ui="showAllRows" ${ui.showAllRows ? 'checked' : ''}> Hiện tất cả ${ss.length} buổi</label></div>
   <div class="tw" style="max-height:560px"><table class="t"><thead><tr><th>Ô gốc</th><th>Lớp · nhóm</th><th>Ngày học</th><th>Hình thức</th><th>Kết quả</th></tr></thead><tbody>
   ${rows.map(s => `<tr class="${s.flag && !s.resolved ? 'rv' : ''}"><td><span class="nowrap">${C.thuShort(s.day)} · ${esc(s.room)} ${esc(shName(s.shift).toLowerCase())}</span> · ${esc(s.cls)} · ${esc(s.subj)}${s.flagMsg ? `<div class="hint ${s.resolved ? '' : 'red'}">${esc(s.flagMsg)}</div>` : ''}</td><td>${s.parts.length ? esc(C.clsLabel(s, S)) : '<span class="hint">Không phải lớp</span>'}${s.students ? ' · ' + s.students + ' SV' : ''}</td><td class="nowrap">${weeksText(s)}</td><td>${modeText(s)}</td><td class="nowrap">${res(s)}</td></tr>`).join('')}
   </tbody></table></div>
   <div class="confirm"><h3>Xác nhận thông tin ${pend.ask ? `<span class="badge req">Bắt buộc · còn ${pend.ask} mục</span>` : '<span class="badge ok">Đã xác nhận</span>'}</h3>
    <p class="hint" style="margin:0 0 6px">Phải xử lý hết các mục này và các ô “Cần xem” ở bảng trên mới sang được bước 3.</p>
    ${asks.length ? asks.map(a => { const v = S.merges.ask[a.key]; return `<div class="q"><span>${esc(a.q)}</span><span class="row"><button class="${v === 'gop' ? 'on' : ''}" data-ask="${esc(a.key)}" data-ans="gop">Gộp</button><button class="${v === 'rieng' ? 'on' : ''}" data-ask="${esc(a.key)}" data-ans="rieng">Giữ riêng</button></span></div>`; }).join('') : '<div class="q">Không có tên nào cần gộp.</div>'}
   </div>
   <div class="nextbar"><span class="${pend.total ? 'red' : 'muted'}">${pend.total ? `Còn ${pend.rev} ô cần xem và ${pend.ask} mục xác nhận` : 'Đã xử lý hết'}</span><button class="pri" data-act="acceptImport" ${pend.total ? 'disabled' : ''}>Nhận ${ss.filter(s => !s.excluded && s.mode !== 'event').length} buổi, sang bước 3</button></div>
  </section>`;
}
function weeksText(s) {
  if (s.excluded) return '—';
  if (s.only && s.only.length) return 'Chỉ ' + s.only.map(C.dmy).join(', ');
  const ws = s.weeks || [];
  const all = C.blockWeeks(S, 0);
  const blk = S.cal.blocks.find(b => ws.length && ws[0] >= b.from && ws[ws.length - 1] <= b.to);
  let t = s.from ? 'Từ ' + C.dmy(s.from) + ' (tuần ' + C.fmtWeeks(ws) + ')' : 'Tuần ' + C.fmtWeeks(ws);
  if (!blk && ws.some(w => w > (all[all.length - 1] || 0))) t += ' <span class="badge guess">ngoài block 1</span>';
  return t;
}
function modeText(s) {
  if (s.excluded) return 'Không phân công';
  if (s.mode === 'event') return 'Sự kiện';
  let t = s.mode === 'online' ? 'Online' : 'Trực tiếp';
  if (s.online && s.online.length) t = 'Online ' + s.online.map(C.dm).join(', ') + ', các tuần khác trực tiếp';
  if (s.onlineGroups) t = 'Nhóm ' + s.onlineGroups.join(', ') + ' online, nhóm khác tại lớp';
  return t;
}
function openFix(id) {
  const s = sessById(id); if (!s) return;
  const blocks = S.cal.blocks;
  openModal(`<h2>${s.flag === 'shift' ? 'Ô lệch cột' : 'Ô cần xem'}</h2>
  <p class="mono" style="background:var(--soft);padding:8px;border-radius:8px">${esc(s.src.sheet)} · dòng ${s.src.row + 1} · ${esc(s.room)} · ${esc(s.cls)} · ${esc(s.subj)}${s.gvRaw ? ' · ' + esc(s.gvRaw) : ''}</p>
  <p class="hint">${esc(s.flagMsg)}</p>
  <div class="form">
   <label>Ca${s.flag === 'shift' ? ' (công cụ đoán)' : ''}<select id="fxShift">${S.shifts.map((x, i) => opt(i, x.name + ' ' + C.fmtTime(x.start) + '–' + C.fmtTime(x.end), s.shift)).join('')}</select></label>
   <label>Mã lớp<input type="text" id="fxCls" value="${esc(s.cls)}"></label>
   <label>Tên môn<input type="text" id="fxName" value="${esc(s.name)}"></label>
   <label>Hình thức<select id="fxMode">${opt('tt', 'Trực tiếp', s.mode === 'event' ? '' : s.online || s.onlineGroups ? 'mix' : s.mode)}${opt('mix', 'Trực tiếp, có buổi hoặc nhóm online', s.online || s.onlineGroups ? 'mix' : '')}${opt('online', 'Online / LMS', s.mode)}${opt('event', 'Sự kiện, không phân công GV', s.mode === 'event' ? 'event' : '')}</select></label>
   <label>Tuần học<input type="text" id="fxWeeks" value="${esc(C.fmtWeeks(s.weeks).replace(/–/g, '-'))}" placeholder="vd. 1-7"></label>
   <label>Chỉ các ngày (để trống nếu học cả tuần)<input type="text" id="fxOnly" value="${esc((s.only || []).map(C.dmy).join(', '))}" placeholder="vd. 31/12/2026"></label>
  </div>
  ${s.shiftW ? `<p class="hint">Ghi chú “lùi ${s.shiftW} tuần”: buổi này rơi vào tuần ${C.fmtWeeks(s.weeks)}${blocks.length < 2 ? ', ngoài block hiện có. Có thể thêm Block 2 ở Hồ sơ trường.' : '.'}</p>` : ''}
  <div class="acts2"><button data-act="close">Huỷ</button><button class="pri" data-act="fixSave" data-id="${esc(id)}">Xác nhận</button></div>`);
}
function saveFix(id) {
  const s = sessById(id); if (!s) return;
  const mode = $('#fxMode').value;
  s.shift = +$('#fxShift').value;
  const cls = C.norm($('#fxCls').value);
  if (cls !== s.cls) { s.cls = cls; s.parts = C.parseClassCell(cls).parts; }
  const nm = C.norm($('#fxName').value); if (nm) s.name = nm;
  s.mode = mode === 'event' ? 'event' : mode === 'online' ? 'online' : 'tt';
  s.excluded = mode === 'event';
  if (mode !== 'mix') { s.online = null; s.onlineGroups = null; }
  const ws = C.parseWeeks($('#fxWeeks').value); if (ws.length) { s.weeks = ws; s.weeksUser = true; }
  const only = C.datesIn(S, $('#fxOnly').value); s.only = only.length ? only : null;
  if (only.length) { s.weeks = C.uniq(only.map(d => C.weekOf(S, d))); s.weeksUser = true; }
  if (s.mode !== 'event' && !s.parts.length) { toast('Ô này chưa có mã lớp đọc được; công cụ coi là lớp “' + (cls || '?') + '”.'); s.parts = [{ base: cls || '?', groups: [] }]; }
  s.resolved = true;
  C.finalizeSessions(S);
  closeModal(); persist(); render();
}

/* ================= 3 · Lớp, nhóm, môn ================= */
function courseRows() {
  const m = new Map();
  for (const s of S.sessions) { if (s.excluded || s.mode === 'event' || !s.ck) continue; const a = m.get(s.ck) || []; a.push(s); m.set(s.ck, a); }
  return m;
}
function renderCourses() {
  const bases = C.uniq(S.sessions.filter(s => !s.excluded).flatMap(C.basesOf));
  const byMajor = new Map();
  for (const b of bases) { const q = C.classMeta(b); const x = byMajor.get(q.major) || new Map(); x.set(b, x.get(b) || new Set()); byMajor.set(q.major, x); }
  for (const s of S.sessions) for (const p of s.parts || []) { const q = C.classMeta(p.base), x = byMajor.get(q.major); if (x) for (const g of p.groups) x.get(p.base).add(C.groupName(S, p.base, g)); }
  const cr = courseRows(), q = C.fold(ui.q);
  let keys = [...cr.keys()].filter(k => S.courses[k]);
  if (ui.dept === '_none') keys = keys.filter(k => !S.courses[k].depts.length);
  else if (ui.dept !== '*' && ui.cdOnly) keys = keys.filter(k => S.courses[k].depts.includes(ui.dept));
  if (q) keys = keys.filter(k => C.fold(S.courses[k].name).includes(q));
  const firstRow = k => { const a = cr.get(k) || []; return Math.min(...a.map(x => S.sessions.indexOf(x))); };
  keys.sort(ui.cOrd === 'name' ? (a, b) => S.courses[a].name.localeCompare(S.courses[b].name, 'vi') : (a, b) => firstRow(a) - firstRow(b));
  const desc = arr => { const ds = C.uniq(arr.map(s => s.self ? 'Tự xếp' : C.thuName(s.day))); const shs = C.uniq(arr.filter(s => !s.self).map(s => s.shift)); const rs = C.uniq(arr.map(s => s.room).filter(Boolean)); return [ds.length > 2 ? ds.length + ' ngày' : ds.join(', '), shs.length > 1 ? 'Nhiều ca' : shs.length ? shName(shs[0]) + ' ' + C.shiftTime(S, shs[0]) : '—', rs.length > 3 ? rs.length + ' phòng' : rs.join(', ')]; };
  const nIn = ui.dept === '*' ? Object.values(S.courses).filter(c => c.depts.length).length : Object.values(S.courses).filter(c => c.depts.includes(ui.dept)).length;
  return `<p class="kick">Thông tin tổng hợp về ngành học, khoá học, lớp học và môn học</p><h1 class="pg">Lớp, nhóm và môn</h1>
  <p class="lead">Kiểm tra lại các thông tin về ngành học, khoá học, lớp học, nhóm. Sau đó chọn các môn thuộc bộ môn của bạn.</p>
  <section class="card"><h2>Ngành · khoá · lớp · nhóm</h2>
   <div class="tw"><table class="t mj"><thead><tr><th>Mã ngành</th><th>Tên ngành</th><th>Khoá · lớp</th><th>Nhóm</th><th>Ghi chú</th></tr></thead><tbody>${[...byMajor.entries()].sort((a, b) => a[0].localeCompare(b[0], 'vi')).map(([m, cls]) => `<tr><td class="nowrap"><b>${esc(m)}</b></td><td><input type="text" data-major="${esc(m)}" value="${esc(S.majors[m] || C.MAJOR_GUESS[m] || '')}" placeholder="Tên ngành" style="width:140px"> ${!S.majors[m] && C.MAJOR_GUESS[m] ? '<span class="badge guess">suy đoán</span>' : ''}</td><td>${[...cls.entries()].sort((a, b) => a[0].localeCompare(b[0], 'vi', { numeric: true })).map(([b, gs]) => `<span class="chip ${C.isSpecial(S, b) ? 't' : ''}">${esc(b)}${gs.size ? ' · nhóm ' + [...gs].sort((x, y) => x.localeCompare(y, 'vi', { numeric: true })).join(', ') : ''}${C.isSpecial(S, b) ? ' · ' + esc(S.special.name) : ''}</span>`).join(' ')}</td></tr>`).join('')}</tbody></table></div>
  </section>
  <section class="card"><h2>Môn học lấy từ file tổng <span class="badge">${keys.length} môn</span> <span class="badge ok">${nIn} môn đã gán ${ui.dept === '*' ? 'bộ môn' : 'cho ' + esc(ui.dept)}</span></h2>
   <div class="toolbar"><span class="grp"><span class="lab">Nhóm chuyên môn/Bộ môn</span><select data-ui="dept">${deptOpts(ui.dept)}${opt('_none', 'Chưa gán bộ môn', ui.dept)}</select></span>
    ${ui.dept !== '*' && ui.dept !== '_none' ? `<label><input type="checkbox" data-ui="cdOnly" ${ui.cdOnly ? 'checked' : ''}> Chỉ hiện môn của ${esc(ui.dept)}</label>` : ''}
    <input type="search" data-ui="q" value="${esc(ui.q)}" placeholder="Tìm môn" style="width:200px"><span class="grp"><span class="lab">Thứ tự</span><select data-ui="cOrd">${opt('', 'Theo file nhà trường', ui.cOrd || '')}${opt('name', 'Theo tên môn', ui.cOrd || '')}</select></span><button data-act="addCourse">+ Thêm môn</button></div>
   <div class="tw ctw"><table class="t ct"><colgroup>${[5, 18, 8, 8, 11, 8, 12, 12, 18].map(x => `<col style="width:${x}%">`).join('')}</colgroup><thead><tr><th>Nhóm chuyên môn/Bộ môn</th><th>Môn</th><th>Loại</th><th>GV mỗi buổi</th><th>Chia GV</th><th>Ngày học</th><th>Giờ học</th><th>Phòng học</th><th>Lớp · nhóm · buổi/tuần</th></tr></thead><tbody>
   ${keys.map(k => { const c = S.courses[k], arr = cr.get(k), [d, h, r] = desc(arr), au = C.autoSplit(S, c); const cls = C.uniq(arr.map(s => C.clsLabel(s, S))).slice(0, 6).join('; ');
    return `<tr class="${c.depts.length ? '' : 'dim'}"><td><select data-cdsel="${esc(k)}" aria-label="Bộ môn của ${esc(c.name)}">${opt('', '— Chưa gán —', c.depts[0] || '')}${S.depts.map(x => opt(x, x, c.depts[0] || '')).join('')}</select></td>
     <td><input type="text" data-cname="${esc(k)}" value="${esc(c.name)}"></td>
     <td><select data-ctype="${esc(k)}">${C.TYPES.map(([a, b]) => opt(a, b, c.type)).join('')}</select></td>
     <td><input type="number" min="1" max="20" data-cngv="${esc(k)}" value="${esc(c.nGV)}"></td>
     <td><select data-csplit="${esc(k)}">${opt('auto', 'Tự chọn: ' + C.SPLIT_NAME[au], c.split)}${['tuan', 'cung', 'nhom'].map(x => opt(x, C.SPLIT_NAME[x], c.split)).join('')}</select></td>
     <td>${esc(d)}</td><td>${esc(h)}</td><td>${esc(r)}</td><td>${esc(cls)}${arr.length > 6 ? '…' : ''} · ${arr.length}</td></tr>`; }).join('')}
   </tbody></table></div>
   <p class="hint">Người lập biểu gán mỗi môn cho một hoặc nhiều bộ môn; việc gán được lưu trong file hồ sơ cho các học kỳ sau. Môn lý thuyết cho nhiều nhóm học chung; đồ án, sáng tác, thực hành chia nhóm. Số GV mỗi buổi đặt riêng cho từng môn, mặc định theo loại môn, và có thể hơn 3. Cách chia GV tự chọn: 1 GV thì Theo tuần, từ 2 GV thì Cùng buổi; môn đồ án, sáng tác, thực hành có buổi nhiều nhóm thì Theo nhóm. Loại môn đoán từ tên, bạn sửa được.</p>
   <div class="nextbar"><button class="pri" data-go="gv">Sang bước 4: Giảng viên</button></div>
  </section>`;
}
function openAddCourse() {
  const rooms = Object.keys(S.rooms).sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
  const bases = C.uniq(S.sessions.flatMap(C.basesOf)).sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
  openModal(`<h2>Thêm môn</h2><p class="hint">Dùng cho môn không có trong file của Phòng Đào tạo. Nếu tích “GV tự xếp lịch”, chỉ cần tên môn, lớp và số tiết; các ô ngày, giờ, phòng sẽ ẩn đi.</p>
  <label><input type="checkbox" id="acSelf"> GV tự xếp lịch</label>
  <div class="form" style="margin-top:8px">
   <label>Tên môn *<input type="text" id="acName"></label>
   <label>Loại<select id="acType">${C.TYPES.map(([a, b]) => opt(a, b, 'lt')).join('')}</select></label>
   <label>Số GV mỗi buổi<input type="number" id="acN" min="1" value="1"></label>
   <label>Chia GV<select id="acSplit">${opt('auto', 'Tự chọn theo số GV', 'auto')}${['tuan', 'cung', 'nhom'].map(x => opt(x, C.SPLIT_NAME[x], '')).join('')}</select></label>
   <label>Phân bổ giờ (chia giờ giữa các GV)<select id="acShare">${opt('', 'Theo loại môn (Hồ sơ trường)', '')}${opt('deu', 'Chia đều', '')}${opt('vaitro', 'Theo vai trò', '')}${opt('tuan', 'Theo tuần thật dạy', '')}</select></label>
   <label>Lớp · nhóm *<input type="text" id="acCls" list="dlCls" placeholder="vd. K32KT hoặc K33KT 1,2"><datalist id="dlCls">${bases.map(b => `<option>${esc(b)}</option>`).join('')}</datalist></label>
   <label>Bộ môn<select id="acDept">${S.depts.map(d => opt(d, d, ui.dept)).join('')}</select></label>
   <label class="acT">Phòng học<input type="text" id="acRoom" list="dlRoom"><datalist id="dlRoom">${rooms.map(r => `<option>${esc(r)}</option>`).join('')}</datalist></label>
   <label class="acT">Ca học<select id="acShift">${S.shifts.map((x, i) => opt(i, x.name + ' ' + C.fmtTime(x.start) + '–' + C.fmtTime(x.end), 0)).join('')}</select></label>
   <label class="acT">Ngày học trong tuần<select id="acDay">${S.cal.days.map(d => opt(d, C.thuName(d), 2)).join('')}</select></label>
   <label class="acT">Tuần học<input type="text" id="acWeeks" value="${esc(C.fmtWeeks(C.blockWeeks(S, 0)).replace(/–/g, '-'))}"></label>
   <label class="acS" hidden>Số tiết tính tải (cả học kỳ)<input type="number" id="acPer" min="0" value="0"></label>
  </div>
  <p class="hint" id="acCheck"></p>
  <div class="acts2"><button data-act="close">Huỷ</button><button class="pri" data-act="addCourseSave">Thêm môn</button></div>`);
  const upd = () => { const self = $('#acSelf').checked; $$('.acT').forEach(x => x.hidden = self); $$('.acS').forEach(x => x.hidden = !self); $('#acCheck').textContent = self ? '' : checkNewSlot(); };
  $('#mbox').addEventListener('input', upd); $('#mbox').addEventListener('change', upd); upd();
}
function checkNewSlot() {
  const room = C.norm($('#acRoom').value), sh = +$('#acShift').value, day = +$('#acDay').value, ws = C.parseWeeks($('#acWeeks').value), cls = C.parseClassCell($('#acCls').value).parts.map(p => p.base);
  const out = [];
  if (room) { const x = S.sessions.find(s => !s.excluded && s.room === room && s.day === day && s.shift === sh && (s.weeks || []).some(w => ws.includes(w))); out.push(x ? `${room} ${shName(sh).toLowerCase()} ${C.thuName(day)} đã có ${x.cls} · ${x.name}.` : `${room} ${shName(sh).toLowerCase()} ${C.thuName(day)} còn trống.`); }
  for (const b of cls) { const x = S.sessions.find(s => !s.excluded && s.day === day && s.shift === sh && C.basesOf(s).includes(b) && (s.weeks || []).some(w => ws.includes(w))); out.push(x ? `Lớp ${b} đã có ${x.name} cùng buổi.` : `Lớp ${b} không có buổi khác ${shName(sh).toLowerCase()} ${C.thuName(day)}.`); }
  const hol = ws.map(w => C.dateOf(S, w, day)).map(d => [d, C.holidayOf(S, d)]).filter(x => x[1]);
  out.push(hol.length ? 'Trùng ngày nghỉ: ' + hol.map(([d, h]) => C.dm(d) + ' (' + h.name + ')').join(', ') + '.' : 'Không trùng ngày lễ.');
  return 'Kiểm tra ngay: ' + out.join(' ');
}
function saveAddCourse() {
  const name = C.norm($('#acName').value), clsT = C.norm($('#acCls').value);
  if (!name || !clsT) { toast('Cần tên môn và lớp.'); return; }
  const self = $('#acSelf').checked, ck = C.courseKey(S, name);
  if (!S.courses[ck]) S.courses[ck] = { name, type: $('#acType').value, nGV: +$('#acN').value || 1, split: $('#acSplit').value, depts: [$('#acDept').value].filter(Boolean), manual: true };
  else if (!S.courses[ck].depts.includes($('#acDept').value)) S.courses[ck].depts.push($('#acDept').value);
  const id = 'm' + Date.now().toString(36);
  const s = C.mkSession(S, { id, sheet: '', row: -1, day: self ? 0 : +$('#acDay').value, shift: self ? 0 : +$('#acShift').value, room: self ? '' : C.norm($('#acRoom').value), cls: clsT, subj: name, gv: '', col: { cls: -1, subj: -1, gv: -1 } });
  s.manual = true; s.src = null; s.flag = null; s.resolved = true; s.mode = 'tt';
  if (self) { s.self = true; s.periods = +$('#acPer').value || 0; s.weeks = []; }
  else { s.weeks = C.parseWeeks($('#acWeeks').value); s.weeksUser = true; }
  s.ck = ck;
  S.sessions.push(s);
  if ($('#acShare').value) S.share[id] = $('#acShare').value;
  closeModal(); persist(); render(); toast('Đã thêm môn ' + name + '.');
}

/* ================= 4 · Giảng viên ================= */
const DEPT_COL = [['#DCE6FA', '#2457C5'], ['#FBE3D2', '#D9692A'], ['#DDF2E4', '#1E7A44'], ['#F1E2F7', '#8A3FA0'], ['#FFF1C7', '#9A6B00'], ['#DFF1F3', '#0B5D63'], ['#F7DEDF', '#B4232F'], ['#E8E8E3', '#55585E']];
function deptCol(d) { const i = S.depts.indexOf(d); return i < 0 ? ['#EFEFEC', '#8A8F96'] : DEPT_COL[i % DEPT_COL.length]; }
function gvFilterOk(t) { const f = ui.gvf || '*'; return f === '*' ? true : f === '_none' ? !t.depts.length : t.depts.includes(f); }
function courseFilterOk(c) { const f = ui.gvf || '*'; return f === '*' ? c.depts.length > 0 : f === '_none' ? !c.depts.length : c.depts.includes(f); }
function ttype(t) { return t.ta ? 'ta' : t.ext ? 'tg' : ''; }
function renderGV() {
  const ts = S.teachers, spn = C.low(S.special.name);
  const deptOrder = c => { const d = c.depts[0]; const i = d ? S.depts.indexOf(d) : -1; return i < 0 ? 999 : i; };
  const dcs = Object.keys(S.courses).filter(k => courseFilterOk(S.courses[k]) && (courseRows().has(k) || S.sessions.some(s => s.ck === k))).sort((a, b) => deptOrder(S.courses[a]) - deptOrder(S.courses[b]) || S.courses[a].name.localeCompare(S.courses[b].name, 'vi'));
  const shownT = ts.filter(gvFilterOk);
  const nExt = ts.filter(t => t.ext).length, nTA = ts.filter(t => t.ta).length;
  const sel = (t, f, o, extra = '') => `<select data-tf="${t.id}|${f}" ${extra}>${o.map(([v, l]) => opt(v, l, t[f])).join('')}</select>`;
  const chk = (t, f) => `<input type="checkbox" data-tf="${t.id}|${f}" ${t[f] ? 'checked' : ''}>`;
  const f = ui.gvf || '*';
  const filt = `<select data-ui="gvf" class="flt" aria-label="Lọc theo bộ môn">${opt('*', 'Tất cả', f)}${S.depts.map(d => opt(d, d, f)).join('')}${opt('_none', 'Chưa gán', f)}</select>`;
  const cols = [3, 12, 7, 7, 9, 10, 7, 6, 6, 6, 5, 6, 6, 7, 5, 4];
  return `<p class="kick">Bước 4</p><h1 class="pg">Danh mục giảng viên</h1>
  <p class="lead">${ts.length} giảng viên (${ts.length - nExt - nTA} cơ hữu, ${nExt} thỉnh giảng${nTA ? ', ' + nTA + ' trợ giảng' : ''}) thuộc ${C.uniq(ts.flatMap(t => t.depts)).length} bộ môn. Sửa trực tiếp trong bảng; danh mục lưu trong file hồ sơ của trường.</p>
  <div class="toolbar"><label class="btn">Nhập danh sách từ Excel<input type="file" id="fGV" accept=".xlsx,.xls,.csv" hidden></label><button data-act="addGV">+ Thêm giảng viên</button><button class="pri" data-go="assign">Sang bước 5: Phân công</button></div>
  <div class="tw gvw"><table class="t gvt"><colgroup>${cols.map(w => `<col style="width:${w}%">`).join('')}</colgroup><thead><tr><th class="n">STT</th><th>Họ và tên</th><th>Học vị</th><th>Tên gọi trong TKB</th><th>Nhóm chuyên môn/Bộ môn${filt}</th><th>Cơ hữu / Thỉnh giảng</th><th>Dạy ${esc(spn)}${qk('special')}</th><th class="c">Được chủ trì ${esc(spn)}${qk('chair')}</th><th class="c">Chỉ dạy đồ án${qk('onlyDA')}</th><th class="c">Chỉ dạy môn của bộ môn${qk('ownDept')}</th><th class="c">Cân tải${qk('bal')}</th><th>Điều chỉnh tải</th><th>Tải mục tiêu (tiết)</th><th>Không dạy ca</th><th class="n">Tải hiện tại</th><th></th></tr></thead><tbody>
  ${shownT.map((t, i) => `<tr data-row="${t.id}"><td class="n">${i + 1}</td>
   <td><input type="text" data-tf="${t.id}|full" value="${esc(t.full)}" placeholder="Họ và tên"></td>
   <td>${sel(t, 'deg', C.DEGREES.map(x => [x, x || '—']))}</td>
   <td><input type="text" data-tf="${t.id}|name" value="${esc(t.name)}"></td>
   <td><select data-tdsel="${t.id}">${opt('', '— Chưa gán —', t.depts[0] || '')}${S.depts.map(d => opt(d, d, t.depts[0] || '')).join('')}</select></td>
   <td><select data-ttype="${t.id}">${opt('', 'Cơ hữu', ttype(t))}${opt('tg', 'Thỉnh giảng', ttype(t))}${opt('ta', 'Trợ giảng / thực tập', ttype(t))}</select>${t.ext ? `<input type="text" data-tf="${t.id}|org" value="${esc(t.org)}" placeholder="Đơn vị công tác" style="margin-top:4px">` : ''}</td>
   <td>${sel(t, 'special', [['uu', 'Ưu tiên'], ['duoc', 'Được'], ['khong', 'Không']], `class="pm ${t.special === 'khong' ? 'cam' : t.special === 'uu' ? 'uu' : ''}"`)}</td>
   <td class="c">${chk(t, 'chair')}</td><td class="c">${chk(t, 'onlyDA')}</td><td class="c">${chk(t, 'ownDept')}</td><td class="c">${chk(t, 'bal')}</td>
   <td>${sel(t, 'adj', [['giam', 'Giảm'], ['giu', 'Giữ'], ['tang', 'Tăng']])}</td>
   <td><input type="number" min="0" data-tf="${t.id}|target" value="${esc(t.target)}" placeholder="${TG.has(t.id) ? Math.round(TG.get(t.id)) : 'tự tính'}"></td>
   <td class="nsh">${S.shifts.map((x, k) => `<label><input type="checkbox" data-tns="${t.id}|${k}" ${(t.noShift || []).includes(k) ? 'checked' : ''}> ${esc(x.name)}</label>`).join('')}</td>
   <td class="n">${n1(A.load.get(t.id) || 0)}${(A.taLoad && A.taLoad.get(t.id)) ? `<br><small class="muted" title="Giờ trợ giảng">TG ${n1(A.taLoad.get(t.id))}</small>` : ''}</td>
   <td><button class="sm danger" data-act="delGV" data-id="${t.id}" title="Xoá ${esc(C.tName(t))}">Xoá</button></td></tr>`).join('') || `<tr><td colspan="16" class="hint">${ts.length ? 'Không có giảng viên nào thuộc bộ lọc này.' : 'Chưa có giảng viên. Bấm “+ Thêm giảng viên” hoặc nhập danh sách từ Excel (cột Họ và tên, Học vị, Tên gọi, Bộ môn).'}</td></tr>`}
  </tbody></table></div>
  <p class="hint">“${esc(S.special.name)}” là nhóm lớp mỗi trường tự đặt tên (Ví dụ ở HUCE là lớp KDE), đánh dấu ở bước 2. “Không dạy ca” lấy theo các ca khai báo ở Hồ sơ trường và chỉ áp dụng cho môn lý thuyết học trực tiếp. Ô lọc bộ môn áp dụng cho cả bảng này và bảng Môn được dạy.</p>
  <div style="margin-top:14px">
  <section class="card"><h2>Môn được dạy</h2>
   <p class="hint" style="margin-top:0">Được, Ưu tiên hoặc Không, cho từng giảng viên và từng môn${f === '*' ? '' : f === '_none' ? ' chưa gán bộ môn' : ' của ' + esc(f)}; với môn đồ án có thêm “Ưu tiên chủ trì”. Cột “Chọn nhanh” điền cả hàng một lần; nút “Chọn nhanh” dưới tên môn chọn những ai dạy môn đó. Sửa tay một ô thì hàng đó về “Tuỳ chỉnh”. Môn cùng bộ môn đứng cạnh nhau và cùng màu.</p>
   ${dcs.length && shownT.length ? `<div class="bar"><span class="lab">Áp dụng cho cả bảng:</span><button class="sm" data-act="qAll" data-qm="own">Mỗi GV chỉ dạy môn của bộ môn mình</button><button class="sm" data-act="qAll" data-qm="all">Mọi GV được dạy mọi môn</button><button class="sm" data-act="copyPrev">Chép từ học kỳ trước</button></div>
   <div class="row" style="margin:0 0 8px">${C.uniq(dcs.map(k => S.courses[k].depts[0] || '')).map(d => { const [bg, bd] = deptCol(d); return `<span class="chip" style="background:${bg};border-color:${bd}">${esc(d || 'Chưa gán bộ môn')}</span>`; }).join('')}</div>
   <div class="tw mxw" style="max-height:72vh"><table class="t mx"><thead><tr><th class="stk">Giảng viên</th><th class="stk2">Chọn nhanh</th>${dcs.map(k => { const c = S.courses[k], [bg, bd] = deptCol(c.depts[0]); return `<th class="c mh" title="${esc(c.name)}" style="background:${bg};border-bottom:3px solid ${bd}"><span class="mn">${esc(abbr(c.name))}</span><small>${esc(c.depts.join(', ') || 'Chưa gán')} · ${esc(C.TYPE_NAME[c.type])}</small><button class="sm qk" data-act="pickT" data-ck="${esc(k)}" title="Chọn những ai dạy môn này">Chọn nhanh</button></th>`; }).join('')}</tr></thead><tbody>
   ${shownT.map(t => { const cur = rowMode(t); return `<tr data-row="${t.id}"><th class="stk">${esc(C.tName(t))}${t.ta ? ' <small class="muted">TG</small>' : ''}</th><td class="stk2"><select data-quick="${t.id}" aria-label="Chọn nhanh cho ${esc(C.tName(t))}">${opt('', 'Tuỳ chỉnh', cur)}${QUICK.map(([m, l]) => opt(m, l, cur)).join('')}${opt('pick', 'Chọn môn được dạy…', cur)}</select></td>${dcs.map(k => { const v = C.permOf(S, t.id, k), [bg] = deptCol(S.courses[k].depts[0]); return `<td style="background:color-mix(in srgb,${bg} 45%,transparent)"><select class="pm ${v === 'cam' ? 'cam' : v === 'uu' || v === 'chu' ? 'uu' : ''}" data-perm="${t.id}|${esc(k)}">${opt('duoc', 'Được', v)}${opt('uu', 'Ưu tiên', v)}${S.courses[k].type === 'da' ? opt('chu', 'Ưu tiên chủ trì', v) : ''}${opt('cam', 'Không', v)}</select></td>`; }).join('')}</tr>`; }).join('')}</tbody></table></div>` : `<p class="hint">${shownT.length ? 'Chưa có môn nào thuộc bộ lọc này (gán bộ môn cho môn ở bước 3).' : 'Cần có giảng viên và môn đã gán bộ môn (bước 3).'}</p>`}
  </section>
  ${taSection()}
  <section class="card"><h2>Không dạy chung một lớp đồ án</h2>
   ${S.pairs.map(([a, b], i) => `<div class="row" style="margin-bottom:6px">${pairSel(i, 0, a)} và ${pairSel(i, 1, b)}<button class="sm danger" data-act="delPair" data-i="${i}">Xoá</button></div>`).join('') || '<p class="hint">Chưa có cặp nào.</p>'}
   <button class="sm" data-act="addPair" ${ts.length < 2 ? 'disabled' : ''}>+ Thêm cặp</button>
  </section></div>`;
}
/* Trợ giảng: mỗi dòng là một GV chính, một trợ giảng và một môn cụ thể */
function taSection() {
  const ts = TS(), ks = Object.keys(S.courses).filter(k => S.sessions.some(s => s.ck === k)).sort((a, b) => S.courses[a].name.localeCompare(S.courses[b].name, 'vi'));
  const tsel = (i, f, v) => `<select data-ta="${i}|${f}">${opt('', '— chọn —', v || '')}${ts.map(t => opt(t.id, C.tName(t) + (t.ta ? ' (TG)' : ''), v || '')).join('')}</select>`;
  const csel = (i, v) => `<select data-ta="${i}|ck">${opt('', '— chọn môn —', v || '')}${ks.map(k => opt(k, S.courses[k].name, v || '')).join('')}</select>`;
  return `<section class="card"><h2>Trợ giảng <span class="hint">GV chính kèm trợ giảng hoặc GV thực tập, theo từng môn</span></h2>
   <p class="hint" style="margin-top:0">Khi GV chính được xếp vào một buổi của môn đó, trợ giảng tự đi theo. Trợ giảng không tính vào số GV cần của buổi, nhưng vẫn được kiểm tra trùng giờ và số tiết trong ngày. Giờ trợ giảng mặc định không tính vào tải; đặt tỉ lệ nếu trường có tính. Một cặp dạy nhiều môn thì thêm nhiều dòng.</p>
   ${S.tas.length ? `<div class="tw"><table class="t"><thead><tr><th>GV chính</th><th>Trợ giảng</th><th>Môn</th><th class="n">Tính giờ cho trợ giảng</th><th class="n">Số buổi</th><th></th></tr></thead><tbody>${S.tas.map((p, i) => { const n = S.sessions.filter(s => s.ck === p.ck && (S.asg[s.id] || []).some(a => a.t === p.main)).length; const bad = p.main && p.main === p.ta; return `<tr data-row="ta${i}"><td>${tsel(i, 'main', p.main)}</td><td>${tsel(i, 'ta', p.ta)}${bad ? ' <span class="red">trùng GV chính</span>' : ''}</td><td>${csel(i, p.ck)}</td><td class="n"><select data-ta="${i}|rate">${[['0', 'Không tính'], ['25', '25%'], ['50', '50%'], ['100', '100%']].map(([v, l]) => opt(v, l, String(Math.round((+p.rate || 0) * 100)))).join('')}</select></td><td class="n">${n}</td><td><button class="sm danger" data-act="delTA" data-i="${i}">Xoá</button></td></tr>`; }).join('')}</tbody></table></div>` : '<p class="hint">Chưa có cặp trợ giảng nào.</p>'}
   <button class="sm" data-act="addTA" title="Thêm cặp trợ giảng" ${ts.length < 2 || !ks.length ? 'disabled' : ''}>+ Thêm cặp trợ giảng</button>
  </section>`;
}
const QK_LABEL = { special: () => 'Dạy ' + C.low(S.special.name), chair: () => 'Được chủ trì ' + C.low(S.special.name), onlyDA: () => 'Chỉ dạy đồ án', ownDept: () => 'Chỉ dạy môn của bộ môn mình', bal: () => 'Cân tải' };
function qk(f) { return `<br><button class="sm qk" data-act="attrPick" data-f="${f}" title="Chọn nhanh các GV áp dụng">Chọn nhanh</button>`; }
function attrOn(t, f) { return f === 'special' ? t.special !== 'khong' : f === 'bal' ? t.bal !== false : !!t[f]; }
function openAttrPick(f) {
  openModal(`<h2>${esc(QK_LABEL[f]())}</h2><p class="hint">Tích chọn những giảng viên áp dụng.${f === 'special' ? ' Người đang “Ưu tiên” vẫn giữ Ưu tiên; bỏ chọn là Không dạy.' : ''}</p>
   <div class="row" style="margin-bottom:8px"><button class="sm" data-act="pkAll">Chọn tất cả</button><button class="sm" data-act="pkNone">Bỏ chọn tất cả</button></div>
   <div class="cks">${TS().map(t => `<label><input type="checkbox" class="pkT" value="${t.id}" ${attrOn(t, f) ? 'checked' : ''}> ${esc(C.tFull(t))}</label>`).join('')}</div>
   <div class="acts2"><button data-act="close">Huỷ</button><button class="pri" data-act="apSave" data-f="${f}">Lưu</button></div>`);
}
function saveAttrPick(f) {
  const on = new Set($$('.pkT').filter(x => x.checked).map(x => x.value));
  for (const t of S.teachers) { const v = on.has(t.id); if (f === 'special') t.special = v ? (t.special === 'uu' ? 'uu' : 'duoc') : 'khong'; else t[f] = v; }
  closeModal(); persist(); render();
}
function openPickT(ck) {
  const c = S.courses[ck];
  openModal(`<h2>Ai dạy ${esc(c.name)}?</h2><p class="hint">Chỉ những giảng viên được chọn mới dạy môn này; người khác chuyển thành Không. Người đang Ưu tiên vẫn giữ Ưu tiên.</p>
   <div class="row" style="margin-bottom:8px"><button class="sm" data-act="pkAll">Chọn tất cả</button><button class="sm" data-act="pkNone">Bỏ chọn tất cả</button></div>
   <div class="cks">${TS().map(t => `<label><input type="checkbox" class="pkT" value="${t.id}" ${C.permOf(S, t.id, ck) !== 'cam' ? 'checked' : ''}> ${esc(C.tFull(t))}${t.depts.length ? ' <small class="muted">' + esc(t.depts.join(', ')) + '</small>' : ''}</label>`).join('')}</div>
   <div class="acts2"><button data-act="close">Huỷ</button><button class="pri" data-act="pickTSave" data-ck="${esc(ck)}">Lưu</button></div>`);
}
function savePickT(ck) {
  const on = new Set($$('.pkT').filter(x => x.checked).map(x => x.value));
  for (const t of S.teachers) { const k = t.id + '|' + ck; if (!on.has(t.id)) S.perm[k] = 'cam'; else if (S.perm[k] === 'cam') delete S.perm[k]; }
  closeModal(); persist(); render();
}
function openPickC(tid) {
  const t = S.teachers.find(x => x.id === tid), ks = Object.keys(S.courses).sort((a, b) => S.courses[a].name.localeCompare(S.courses[b].name, 'vi'));
  const groups = [...S.depts, ''].map(d => [d, ks.filter(k => d ? S.courses[k].depts.includes(d) : !S.courses[k].depts.length)]).filter(x => x[1].length);
  openModal(`<h2>Môn ${esc(C.tName(t))} được dạy</h2><p class="hint">Môn không tích chuyển thành Không. Môn đang Ưu tiên vẫn giữ Ưu tiên.</p>
   <div class="row" style="margin-bottom:8px"><button class="sm" data-act="pkAll">Chọn tất cả</button><button class="sm" data-act="pkNone">Bỏ chọn tất cả</button></div>
   ${groups.map(([d, arr]) => `<h3 class="sh" style="font-size:14px;margin:10px 0 4px">${esc(d || 'Chưa gán bộ môn')}</h3><div class="cks">${arr.map(k => `<label><input type="checkbox" class="pkT" value="${esc(k)}" ${C.permOf(S, tid, k) !== 'cam' ? 'checked' : ''}> ${esc(S.courses[k].name)} <small class="muted">${esc(C.TYPE_NAME[S.courses[k].type])}</small></label>`).join('')}</div>`).join('')}
   <div class="acts2"><button data-act="close">Huỷ</button><button class="pri" data-act="pickCSave" data-t="${tid}">Lưu</button></div>`);
}
function savePickC(tid) {
  const on = new Set($$('.pkT').filter(x => x.checked).map(x => x.value));
  for (const k of Object.keys(S.courses)) { const key = tid + '|' + k; if (!on.has(k)) S.perm[key] = 'cam'; else if (S.perm[key] === 'cam') delete S.perm[key]; }
  closeModal(); persist(); render();
}
const QUICK = [['all', 'Dạy tất cả môn'], ['own', 'Chỉ môn của bộ môn'], ['da', 'Chỉ dạy đồ án'], ['lt', 'Chỉ môn lý thuyết'], ['none', 'Không dạy môn nào']];
const QUICK_MSG = { all: 'dạy tất cả môn', da: 'chỉ dạy đồ án', lt: 'chỉ dạy môn lý thuyết', own: 'chỉ dạy môn của bộ môn', none: 'không dạy môn nào' };
function quickOk(t, mode, k) { const c = S.courses[k]; return mode === 'all' ? true : mode === 'da' ? c.type === 'da' : mode === 'lt' ? c.type === 'lt' : mode === 'own' ? (!t.depts.length || c.depts.some(d => t.depts.includes(d))) : false; }
function rowMode(t) {
  const ks = Object.keys(S.courses); if (!ks.length) return '';
  const hit = QUICK.map(x => x[0]).filter(m => ks.every(k => (C.permOf(S, t.id, k) !== 'cam') === quickOk(t, m, k)));
  if (!hit.length) return '';
  const flag = t.onlyDA ? 'da' : t.ownDept ? 'own' : '';
  return hit.includes(flag) ? flag : hit.includes('all') ? 'all' : hit[0];
}
function applyQuick(t, mode) {
  for (const k of Object.keys(S.courses)) { const key = t.id + '|' + k; if (!quickOk(t, mode, k)) S.perm[key] = 'cam'; else if (S.perm[key] === 'cam') delete S.perm[key]; }
  t.onlyDA = mode === 'da'; t.ownDept = mode === 'own';
}
function quickPerm(tid, mode) {
  const t = S.teachers.find(x => x.id === tid); if (!t) return;
  if (mode === 'pick') return openPickC(tid);
  pushUndo(); applyQuick(t, mode);
  persist(); render();
  toast(C.tName(t) + ': ' + QUICK_MSG[mode] + '.');
}
async function quickAll(mode) {
  const ts = TS().filter(t => ui.dept === '*' || t.depts.includes(ui.dept));
  if (mode === 'own' && ts.some(t => !t.depts.length) && !(await ask('Có ' + ts.filter(t => !t.depts.length).length + ' giảng viên chưa gán bộ môn; những người này vẫn được dạy mọi môn. Áp dụng?', 'Áp dụng'))) return;
  pushUndo(); for (const t of ts) applyQuick(t, mode);
  persist(); render(); toast('Đã áp dụng cho ' + ts.length + ' giảng viên: ' + QUICK_MSG[mode] + '.');
}
function openCopyPrev() {
  const others = loadIdx().filter(x => x.id !== S.id);
  openModal(`<h2>Chép từ học kỳ trước</h2><p class="hint">Lấy “Môn được dạy”, các lựa chọn của giảng viên và (tuỳ chọn) kinh nghiệm phân công (lớp đặc biệt, chủ trì, chỉ dạy đồ án, chỉ dạy môn của bộ môn, cân tải, không dạy ca) từ hồ sơ của học kỳ trước. Giảng viên khớp theo họ tên hoặc tên gọi, môn khớp theo tên môn. Người và môn không khớp giữ nguyên.</p>
   ${others.length ? `<label class="form" style="display:block;margin-bottom:8px">Hồ sơ đã lưu trong máy<br><select id="prevSel">${others.map(x => opt(x.id, x.name, '')).join('')}</select></label><div class="acts2" style="justify-content:flex-start"><button class="pri" data-act="copyPrevSave">Chép từ hồ sơ này</button></div>` : '<p class="hint">Máy này chưa có hồ sơ nào khác.</p>'}
   <label style="display:block;margin:10px 0"><input type="checkbox" id="prevExp" checked> Lấy kinh nghiệm phân công: khi xếp tự động, ưu tiên GV đã dạy cùng môn, cùng lớp ở học kỳ đó</label>
   <p style="margin:12px 0 4px">Hoặc mở file hồ sơ (.json) của học kỳ trước:</p><label class="btn">Chọn file hồ sơ<input type="file" accept=".json,application/json" data-prevfile hidden></label>
   <div class="acts2"><button data-act="close">Huỷ</button></div>`);
}
function copyFromProfile(P) {
  const useExp = !!($('#prevExp') && $('#prevExp').checked);
  const key = x => C.fold(x || '');
  const tMap = new Map(); for (const t of P.teachers || []) { if (t.full) tMap.set('f:' + key(t.full), t); if (t.name) tMap.set('n:' + key(t.name), t); }
  const cMap = new Map(); for (const [k, c] of Object.entries(P.courses || {})) cMap.set(key(c.name), k);
  pushUndo(); let nt = 0, np = 0;
  for (const t of S.teachers) {
    const o = (t.full && tMap.get('f:' + key(t.full))) || (t.name && tMap.get('n:' + key(t.name))); if (!o) continue; nt++;
    for (const f of ['special', 'chair', 'onlyDA', 'ownDept', 'bal', 'adj']) if (o[f] !== undefined) t[f] = o[f];
    if (Array.isArray(o.noShift)) t.noShift = o.noShift.filter(i => i < S.shifts.length);
    for (const [k, c] of Object.entries(S.courses)) { const ok = cMap.get(key(c.name)); if (!ok) continue; const v = (P.perm || {})[o.id + '|' + ok]; const kk = t.id + '|' + k; if (v) S.perm[kk] = v; else delete S.perm[kk]; np++; }
  }
  let ne = 0;
  if (useExp) {
    const pt = new Map((P.teachers || []).map(t => [t.id, C.fold(t.full || t.name)])), exp = {};
    for (const s of P.sessions || []) { const l = (P.asg || {})[s.id]; if (!l || !l.length || s.excluded) continue; const k = C.expKey(P, s); exp[k] = C.uniq([...(exp[k] || []), ...l.map(a => pt.get(a.t)).filter(Boolean)]); }
    S.exp = exp; S.expFrom = (P.info && C.termLabel(P.info)) || 'học kỳ trước';
    ne = C.deptSess(S, '*').filter(s => exp[C.expKey(S, s)]).length;
  }
  closeModal(); persist(); render();
  toast((nt ? 'Đã chép cho ' + nt + ' giảng viên (' + np + ' ô môn được dạy).' : 'Không có giảng viên nào khớp tên với hồ sơ đó.') + (useExp ? ' Kinh nghiệm phân công: khớp ' + ne + ' buổi.' : ''), 6000);
}
function pairSel(i, k, v) { return `<select data-pair="${i}|${k}">${S.teachers.map(t => opt(t.id, C.tName(t), v)).join('')}</select>`; }
function abbr(n) { const w = C.norm(n).split(' '); return n.length <= 16 ? n : w.length > 3 ? w.map(x => /\d/.test(x) ? x : x[0].toUpperCase()).join('') : n.slice(0, 15) + '…'; }
function addTeacher(o) { const t = C.newTeacher(S, o); if (!t.name) t.name = uniqName(t.full); S.teachers.push(t); return t; }
function uniqName(full) { let n = C.norm(full).split(' ').slice(-1)[0] || 'GV'; if (S.teachers.some(t => t.name === n)) { const w = C.norm(full).split(' '); n = w.slice(-2).join(' '); } let k = 2, b = n; while (S.teachers.some(t => t.name === n)) n = b + ' ' + (k++); return n; }
async function importGV(file) {
  const wb = XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: 'array' });
  const rows = C.sheetRows(XLSX, wb.Sheets[wb.SheetNames[0]]).rows;
  let hr = rows.findIndex(r => r.some(v => /ho.*ten|^ten|giang vien/.test(C.fold(v))));
  const H = hr >= 0 ? rows[hr].map(C.fold) : [];
  const col = re => H.findIndex(h => re.test(h));
  const cFull = hr >= 0 ? Math.max(0, col(/ho.*ten|giang vien|^ten$/)) : 0, cDeg = col(/hoc vi|hoc ham/), cName = col(/ten goi|ten trong|viet tat/), cDept = col(/bo mon|nhom chuyen mon/), cExt = col(/co huu|thinh giang|loai/);
  let n = 0;
  for (const r of rows.slice(hr + 1)) {
    let full = C.norm(r[cFull]); if (!full || /^\d+$/.test(full)) continue;
    let deg = cDeg >= 0 ? C.norm(r[cDeg]) : '';
    const m = full.match(/^((?:GS\.?\s*TS\.?|PGS\.?\s*TS\.?|TS\.?|ThS\.?|CN\.?|KS\.?|KTS\.?)\s*)+/i);
    if (m) { if (!deg) deg = m[0].trim(); full = full.slice(m[0].length).trim(); }
    deg = C.DEGREES.find(d => d && C.fold(d).replace(/\s/g, '') === C.fold(deg).replace(/\s/g, '')) || '';
    if (S.teachers.some(t => C.fold(t.full) === C.fold(full))) continue;
    const dept = cDept >= 0 ? C.norm(r[cDept]) : ''; if (dept && !S.depts.includes(dept)) S.depts.push(dept);
    addTeacher({ full, deg, name: cName >= 0 ? C.norm(r[cName]) : '', depts: dept ? [dept] : (ui.dept !== '*' ? [ui.dept] : S.depts.slice(0, 1)), ext: cExt >= 0 && /thinh/.test(C.fold(r[cExt])) });
    n++;
  }
  persist(); render(); toast('Đã thêm ' + n + ' giảng viên.');
}
function openAddGV() {
  openModal(`<h2>Thêm giảng viên</h2><div class="form">
   <label>Họ và tên *<input type="text" id="gFull"></label><label>Học vị<select id="gDeg">${C.DEGREES.map(x => opt(x, x || '—', '')).join('')}</select></label>
   <label>Tên gọi trong TKB<input type="text" id="gName" placeholder="tự đặt nếu để trống"></label><label>Bộ môn<select id="gDept">${S.depts.map(d => opt(d, d, ui.dept)).join('')}</select></label>
   <label>Loại<select id="gExt">${opt('', 'Cơ hữu', '')}${opt('1', 'Thỉnh giảng', '')}</select></label></div>
   <div class="acts2"><button data-act="close">Huỷ</button><button class="pri" data-act="addGVSave">Thêm</button></div>`);
}

/* ================= 5 · Phân công (học theo bản HUCE) =================
   Trái: danh sách GV kéo thả. Giữa: lịch (theo tuần, theo ngày, phòng × ca, lớp, GV).
   Phải: kiểm tra luật. Ô “+ chọn GV” mở danh sách GV còn trống / bị trùng. */
const hueOf = id => { let h = 7; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; };
const ccolOf = ck => { const ks = Object.keys(S.courses).sort(); return CCOL[Math.max(0, ks.indexOf(ck)) % CCOL.length]; };
const lastKey = t => C.norm(t.full || t.name).split(' ').reverse().join(' ');
const TS = () => S.teachers.slice().sort((a, b) => lastKey(a).localeCompare(lastKey(b), 'vi'));
function palTeachers() { return TS().filter(t => ui.dept === '*' || !t.depts.length || t.depts.includes(ui.dept)); }
function visSessions(ws) {
  const q = C.fold(ui.q), tm = TM();
  let arr = S.sessions.filter(s => !s.excluded && s.mode !== 'event' && C.inDept(S, s, ui.dept) && (s.self || C.activeWeeks(S, s, ws).length));
  if (ui.fday) arr = arr.filter(s => s.day === +ui.fday);
  if (q) arr = arr.filter(s => C.fold(C.courseOf(S, s).name + ' ' + s.cls + ' ' + s.room + ' ' + (S.asg[s.id] || []).map(a => { const t = tm.get(a.t); return t ? t.name + ' ' + t.full : ''; }).join(' ')).includes(q));
  if (ui.prob) { const bad = new Set(A.iss.filter(i => i.l !== 'warn').flatMap(i => [i.s, ...(i.ss || [])]).filter(Boolean)); arr = arr.filter(s => bad.has(s.id) || missOf(s) > 0); }
  if (ui.mine && ui.selT) arr = arr.filter(s => (S.asg[s.id] || []).some(a => a.t === ui.selT));
  return arr;
}
function missOf(s) { const need = C.needOf(S, s); let m = 0; for (const u of C.unitsOf(S, s)) m += Math.max(0, need - (S.asg[s.id] || []).filter(a => u === '*' || a.group === u).length); return m; }
const vioOf = new Map();
function renderAssign() {
  const ws = curWeeks(), wk = ui.week === 'all' ? null : [+ui.week];
  vioOf.clear(); for (const i of A.iss) if (i.l === 'bad' && i.t) vioOf.set(i.t, (vioOf.get(i.t) || 0) + 1);
  const hol = holidayHits(ws);
  const views = [['week', 'Theo tuần'], ['day', 'Theo ngày'], ['room', 'Phòng × ca'], ['cls', 'Lớp'], ['gv', 'Giảng viên']];
  if (!views.some(v => v[0] === ui.pv)) ui.pv = 'week';
  const arr = visSessions(ws);
  let body = '';
  if (ui.pv === 'week') body = listView(arr, ws);
  else if (ui.pv === 'day') body = dayView(arr, ws, wk);
  else if (ui.pv === 'room') body = viewRoom(ws, wk);
  else if (ui.pv === 'cls') body = viewCls(ws, wk);
  else body = viewGV(ws, wk);
  const days = S.cal.days;
  return `<div class="asg3">
  <aside class="pal" id="pal">${palHTML()}</aside>
  <section class="mid">
   <div class="toolbar"><span class="grp"><span class="lab">Bộ môn</span><select data-ui="dept">${deptOpts(ui.dept)}</select></span>
    <button class="pri" data-act="auto" title="Mỗi lần bấm đưa ra một phương án: không trùng giờ, không vượt tiết trong ngày, cân tải. Buổi đã khoá giữ nguyên.">Xếp lịch tự động</button>
    <button data-act="fill" title="Chỉ điền vào chỗ còn thiếu GV, giữ nguyên chỗ đã xếp">Gợi ý chỗ trống</button>
    <button data-act="lockAll" title="Khoá các buổi đã có GV để xếp tự động không đổi">Khoá buổi đã xếp</button>
    <button data-act="addCourse">+ Thêm môn</button></div>
   <div class="toolbar"><span class="seg">${views.map(([v, l]) => `<button class="${ui.pv === v ? 'on' : ''}" data-pv="${v}">${l}</button>`).join('')}</span>
    <input type="search" data-ui="q" value="${esc(ui.q)}" placeholder="Tìm môn, lớp, phòng, giảng viên…" style="width:220px">
    ${ui.pv === 'room' ? `<span class="seg">${days.map(d => `<button class="${ui.day === d ? 'on' : ''}" data-day2="${d}">${C.thuShort(d)}</button>`).join('')}</span>` : `<select data-ui="fday" aria-label="Thứ">${opt('', 'Mọi thứ', ui.fday || '')}${days.map(d => opt(d, C.thuName(d), ui.fday || '')).join('')}</select>`}
    <select data-ui="block" aria-label="Block">${blockOpts(ui.block)}</select>
    ${ui.pv !== 'week' ? `<select data-ui="week" aria-label="Tuần">${opt('all', 'Cả block', ui.week)}${ws.map(w => opt(w, 'Tuần ' + w + (S.cal.w1 ? ' · ' + C.dm(weekDate(w)) : ''), ui.week)).join('')}</select>` : `<select data-ui="ord" aria-label="Thứ tự môn">${opt('file', 'Thứ tự theo file nhà trường', ui.ord)}${opt('name', 'Theo tên môn', ui.ord)}${opt('type', 'Đồ án trước, lý thuyết sau', ui.ord)}${opt('day', 'Theo thứ và ca', ui.ord)}</select>`}
    <label class="hint"><input type="checkbox" data-ui="prob" ${ui.prob ? 'checked' : ''}> Chỉ buổi có vấn đề</label>
    ${ui.selT ? `<label class="hint"><input type="checkbox" data-ui="mine" ${ui.mine ? 'checked' : ''}> Chỉ buổi của ${esc(C.tName(S.teachers.find(t => t.id === ui.selT)))}</label>` : ''}</div>
   ${selPanel(ws)}
   ${hol.length ? `<div class="banner"><b>Buổi rơi vào ngày nghỉ lễ:</b> <span>${holSummary(hol)} · ${hol.length} buổi. Các buổi này không tính trùng giờ, không tính tải.</span></div>` : ''}
   <div class="issbar">${issueBar()}</div>
   ${body}
  </section>
  <aside class="issp" id="issp">${issPanel()}</aside></div>`;
}
function palHTML() {
  const ts = palTeachers();
  const mx = Math.max(1, ...ts.map(t => A.load.get(t.id) || 0), ...ts.map(t => TG.get(t.id) || 0));
  const blk = t => { const m = A.byBlock.get(t.id) || new Map(); return S.cal.blocks.map((b, i) => (S.cal.blocks.length > 1 ? b.name.replace('Block ', 'B') + ' ' : '') + n1(m.get(i) || 0)).join(' · '); };
  return `<h2>Giảng viên <span class="badge">${ts.length}</span></h2>
   <p class="hint">Kéo tên vào buổi học để xếp. Kéo tên giữa các buổi để chuyển; giữ Ctrl khi thả để sao chép; thả lên tên khác để thay. Gỡ: kéo vào 🗑 hoặc bấm tên rồi nhấn Delete. Bấm đúp tên để đặt chủ trì. Bấm một GV ở đây để xem lịch và nút “+ tên” ở mỗi buổi. Vạch đen là tải mục tiêu.</p>
   <div class="tl">${ts.map(t => { const L = A.load.get(t.id) || 0, g = TG.get(t.id), nv = vioOf.get(t.id) || 0;
    return `<div class="tc ${t.ext ? 'g' : ''} ${ui.selT === t.id ? 'sel' : ''} ${nv ? 'tv' : ''}" draggable="true" tabindex="0" data-tc="${t.id}" style="--h:${hueOf(t.id)}" title="Kéo vào buổi học để xếp. Bấm để xem lịch riêng.">
     <span class="nm">${esc(C.tName(t))}</span><span class="ld">${nv ? `<b class="vb" title="${nv} vi phạm">${nv}</b> ` : ''}${n1(L)} tiết</span>
     <span class="bar"><i style="width:${(L / mx * 100).toFixed(1)}%"></i>${g ? `<b style="left:${(g / mx * 100).toFixed(1)}%"></b>` : ''}</span>
     <span class="sub">${esc(t.deg ? t.deg + ' ' : '')}${esc(t.full || '')}${t.depts.length ? ' · ' + esc(t.depts.join(', ')) : ''}${t.ext ? ' · thỉnh giảng' : t.ta ? ' · trợ giảng' : g ? ' · mục tiêu ~' + Math.round(g) : ''}${S.cal.blocks.length > 1 ? ' · ' + blk(t) : ''}</span></div>`; }).join('') || '<p class="hint">Chưa có giảng viên. Thêm ở bước 4.</p>'}</div>
   <div class="bin pbin" data-bin="1">🗑 Thả vào đây để gỡ</div>`;
}
function issPanel() {
  const c = { bad: 0, miss: 0, warn: 0 }; A.iss.forEach(i => c[i.l]++);
  const f = ui.issF || 'all', shown = A.iss.filter(i => f === 'all' || i.l === f);
  return `<h2>Kiểm tra luật</h2>
   <div class="sum"><div class="r"><b>${c.bad}</b><span>vi phạm</span></div><div class="a"><b>${A.miss}</b><span>chỗ thiếu GV</span></div><div><b>${c.warn}</b><span>lưu ý</span></div></div>
   <select data-ui="issF" aria-label="Lọc">${opt('all', 'Tất cả', f)}${opt('bad', 'Vi phạm', f)}${opt('miss', 'Thiếu GV', f)}${opt('warn', 'Lưu ý', f)}</select>
   ${shown.length ? `<ul class="iss">${shown.slice(0, 300).map(i => `<li class="${i.l}" ${i.s ? `data-go-s="${esc(i.s)}"` : ''} ${i.t ? `data-go-t="${i.t}"` : ''}>${esc(i.msg)}</li>`).join('')}</ul>` : '<p class="hint">Không có mục nào. Phân công hợp lệ.</p>'}
   <p class="hint">Không GV nào được trùng giờ. Mỗi GV dạy tối đa ${C.dayMax(S)} tiết một ngày (ngày học có ${C.dayPeriods(S)} tiết).</p>`;
}
function selPanel(ws) {
  if (!ui.selT) return '';
  const t = S.teachers.find(x => x.id === ui.selT); if (!t) { ui.selT = ''; return ''; }
  const list = S.sessions.filter(s => (S.asg[s.id] || []).some(a => a.t === t.id));
  const g = TG.get(t.id);
  return `<details class="sch" ${ui.selClosed ? '' : 'open'} data-seld><summary class="row" style="justify-content:space-between"><b>Lịch của ${esc(C.tFull(t))} · ${n1(A.load.get(t.id) || 0)} tiết${g ? ' (mục tiêu ~' + Math.round(g) + ')' : ''} · ${list.length} buổi</b><button class="sm" data-act="unsel">Bỏ chọn</button></summary>
   <p class="hint">Nút “+ ${esc(C.tName(t))}” xuất hiện ở mỗi buổi còn chỗ: xanh là rảnh và hợp lệ, vàng là được nhưng là ngoại lệ, đỏ mờ là trùng giờ hoặc phạm luật. Trên điện thoại, bấm nút đó thay cho kéo thả.</p>
   ${tkbGrid(list, ws, ui.week === 'all' ? null : [+ui.week], C.tName(t))}</details>`;
}
/* ô GV của một buổi: tên đã xếp, ô trống “+ chọn GV”, nút “+ tên” của GV đang chọn */
function slotsHTML(s) {
  const list = S.asg[s.id] || [], tm = TM(), units = C.unitsOf(S, s), need = C.needOf(S, s), lk = !!S.lock[s.id], allW = (s.weeks || []).length;
  const bad = new Set(A.iss.filter(i => i.l === 'bad' && i.t && (i.s === s.id || (i.ss || []).includes(s.id))).map(i => i.t));
  const chip = (a, i) => { const t = tm.get(a.t); const part = a.weeks && a.weeks.length && a.weeks.length < allW; return `<span class="ch ${a.role === 'chu' ? 'cr' : ''} ${bad.has(a.t) ? 'x' : ''} ${ui.chip && ui.chip.s === s.id && ui.chip.i === i ? 'pk' : ''}" ${lk ? '' : 'draggable="true"'} tabindex="0" data-chs="${esc(s.id)}" data-chi="${i}" style="--h:${hueOf(a.t)}" title="${esc(C.tFull(t))}${a.role === 'chu' ? ' · chủ trì' : ''}${part ? ' · dạy tuần ' + C.fmtWeeks(a.weeks) : ''}. Bấm để thay hoặc sửa tuần; bấm đúp để đặt chủ trì; Delete để gỡ.">${esc(C.tName(t))}${part ? '<small> t' + C.fmtWeeks(a.weeks) + '</small>' : ''}</span>`; };
  let h = '';
  for (const u of units) {
    const mine = list.map((a, i) => [a, i]).filter(([a]) => u === '*' || a.group === u || (!a.group && units.length > 1 && u === units[0]));
    if (units.length > 1) h += `<span class="gl">${esc(u.replace(/^.*\s/, 'N'))}:</span>`;
    h += mine.map(([a, i]) => chip(a, i) + C.tasOf(S, a.t, s.ck).map(p => tm.get(p.ta)).filter(Boolean).map(x => `<span class="tgchip" title="Trợ giảng đi theo ${esc(C.tName(tm.get(a.t)))}">+ TG ${esc(C.tName(x))}</span>`).join('')).join('');
    for (let k = mine.length; k < need; k++) h += `<button class="emp" data-sug="${esc(s.id)}" data-unit="${esc(u)}" ${lk ? 'disabled' : ''}>+ chọn GV</button>`;
    if (ui.selT && !lk && !list.some(a => a.t === ui.selT) && mine.length < need) { const f = C.fitOf(S, A, S.teachers.find(t => t.id === ui.selT), s); h += `<button class="qa ${f.l}" data-qa="${esc(s.id)}" data-unit="${esc(u)}" title="${esc([...f.why, ...f.why2].join('; ') || 'Rảnh, hợp lệ')}">+ ${esc(C.tName(S.teachers.find(t => t.id === ui.selT)))}</button>`; }
  }
  return h;
}
function toolsHTML(s) { const lk = !!S.lock[s.id]; return `<span class="tools"><button class="sm ic" data-lk="${esc(s.id)}" title="${lk ? 'Đã khoá, bấm để mở' : 'Khoá buổi này (xếp tự động sẽ không đổi)'}">${lk ? '🔒' : '🔓'}</button><span class="bin sm ic" data-bin="${esc(s.id)}" title="Kéo tên vào đây để gỡ khỏi buổi này">🗑</span><button class="sm ic" data-det="${esc(s.id)}" title="Chi tiết buổi: vai trò, tuần dạy, chia giờ">⋯</button></span>`; }
function sessOrder(arr) {
  if (ui.ord === 'name') return arr.sort((a, b) => C.courseOf(S, a).name.localeCompare(C.courseOf(S, b).name, 'vi') || a.day - b.day);
  if (ui.ord === 'type') { const o = { da: 0, st: 1, th: 2, ws: 3, lt: 4 }; return arr.sort((a, b) => o[C.courseOf(S, a).type] - o[C.courseOf(S, b).type] || C.courseOf(S, a).name.localeCompare(C.courseOf(S, b).name, 'vi')); }
  if (ui.ord === 'day') return arr.sort((a, b) => a.day - b.day || a.shift - b.shift || a.room.localeCompare(b.room, 'vi', { numeric: true }));
  return arr.sort((a, b) => S.sessions.indexOf(a) - S.sessions.indexOf(b));
}
/* Theo tuần: mỗi dòng một buổi (lớp học phần), mỗi cột một tuần, như tab “Xếp lịch theo tuần” của bản HUCE */
function listView(arr, ws) {
  if (!arr.length) return '<p class="hint">Không có buổi nào khớp bộ lọc.</p>';
  const tm = TM(), selS = ui.selT;
  const rows = sessOrder(arr.slice()).map((s, i) => {
    const ds = C.datesOf(S, s, ws), act = new Map(ds.map(d => [d.w, d])), first = ds.find(d => !d.hol), last = [...ds].reverse().find(d => !d.hol);
    const c = C.courseOf(S, s), units = C.unitsOf(S, s), need = C.needOf(S, s);
    const cells = ws.map(w => {
      if (s.self) return '<td class="w na"></td>';
      const d = act.get(w); if (!d) return '<td class="w na"></td>';
      if (d.hol) return `<td class="w hol" title="${esc(d.hol.name)}">Lễ</td>`;
      let miss = 0; const names = []; for (const u of units) { const cov = C.covering(S, s, w, u); miss += Math.max(0, need - cov.length); names.push(...cov.map(a => C.tName(tm.get(a.t)))); }
      return `<td class="w ${miss ? 'miss' : 'ok'}" title="Tuần ${w} · ${C.dmy(d.date)}${names.length ? ' · ' + esc(names.join(', ')) : ''}${miss ? ' · thiếu ' + miss + ' GV' : ''}">${w}</td>`;
    }).join('');
    const st = missOf(s) ? 'miss' : A.iss.some(q => q.l === 'bad' && (q.s === s.id || (q.ss || []).includes(s.id))) ? 'bad' : '';
    const mine = selS && (S.asg[s.id] || []).some(a => a.t === selS);
    return `<tr data-s="${esc(s.id)}" class="${st} ${mine ? 'mine' : ''} ${S.lock[s.id] ? 'lk' : ''} ${ui.flash === s.id ? 'flash' : ''}" style="--cw:${ccolOf(s.ck)}">
     <td class="n">${i + 1}</td><td class="cn"><b>${esc(c.name)}</b><span class="note">${esc(C.TYPE_NAME[c.type])} · ${need} GV${units.length > 1 ? '/nhóm' : ''} · ${esc(C.SPLIT_NAME[C.splitOf(S, c, s)])}${c.depts.length && S.depts.length > 1 ? ' · ' + esc(c.depts.join(', ')) : ''}</span></td>
     <td class="nowrap">${first ? C.dm(first.date) : s.self ? 'Tự xếp' : ''}</td>${cells}<td class="nowrap">${last ? C.dm(last.date) : ''}</td>
     <td>${esc(C.clsLabel(s, S))}${C.sessSpecial(S, s) ? ` <span class="badge guess">${esc(S.special.name)}</span>` : ''}</td>
     <td class="slots">${slotsHTML(s)}</td>
     <td class="c">${s.self ? '' : C.thuShort(s.day)}</td><td>${s.self ? '' : esc(shName(s.shift))}</td><td>${esc(s.room)}</td><td>${toolsHTML(s)}</td></tr>`;
  }).join('');
  return `<div class="tw tkw"><table class="tkb"><thead><tr><th>STT</th><th>Môn học</th><th>Bắt đầu</th>${ws.map(w => `<th class="wh">T${w}<br><small>${S.cal.w1 ? C.dm(weekDate(w)) : ''}</small></th>`).join('')}<th>Kết thúc</th><th>Lớp</th><th>Giảng viên</th><th>Thứ</th><th>Ca</th><th>Phòng</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
   <div class="legend"><span><i style="background:var(--tealbg)"></i>Đã đủ GV</span><span><i style="background:var(--badbg)"></i>Còn thiếu GV</span><span><i style="background:repeating-linear-gradient(45deg,var(--soft) 0 4px,var(--warnbg) 4px 8px)"></i>Ngày nghỉ lễ</span><span><i style="border-color:var(--red)"></i>Tên viền đỏ: phạm luật</span><span style="color:var(--red);font-weight:700">Tên đỏ: chủ trì</span></div>`;
}
function card(s, wk) {
  const c = C.courseOf(S, s), hols = C.datesOf(S, s, wk).filter(d => d.hol);
  const st = missOf(s) ? 'miss' : A.iss.some(q => q.l === 'bad' && (q.s === s.id || (q.ss || []).includes(s.id))) ? 'bad' : '';
  const mine = ui.selT && (S.asg[s.id] || []).some(a => a.t === ui.selT);
  return `<div class="scard ${st} ${mine ? 'mine' : ''} ${S.lock[s.id] ? 'lk' : ''} ${C.inDept(S, s, ui.dept) ? '' : 'other'} ${ui.flash === s.id ? 'flash' : ''}" data-s="${esc(s.id)}" style="--cw:${ccolOf(s.ck)}">
   <div class="ct"><b class="cnm">${esc(c.name)}</b>${toolsHTML(s)}</div>
   <div class="cls">${esc(C.clsLabel(s, S))} · ${s.self ? 'GV tự xếp lịch' : esc(shName(s.shift))} · ${esc(s.room)}${C.sessSpecial(S, s) ? ' · ' + esc(S.special.name) : ''} · cần ${C.needOf(S, s)} GV${C.unitsOf(S, s).length > 1 ? '/nhóm' : ''}</div>
   <div class="note">${esc(C.TYPE_NAME[c.type])} · tuần ${esc(C.fmtWeeks(C.activeWeeks(S, s, wk || curWeeks())))}${s.only ? ' · chỉ ' + s.only.map(C.dm).join(', ') : s.from ? ' · từ ' + C.dm(s.from) : ''}${hols.length ? ' · <span class="amber">lễ ' + hols.map(h => C.dm(h.date)).join(', ') + '</span>' : ''}</div>
   <div class="slots">${slotsHTML(s)}</div></div>`;
}
/* Theo ngày: lưới thứ × ca, như tab “Xếp lịch theo ngày” của bản HUCE */
function dayView(arr, ws, wk) {
  const list = arr.filter(s => !s.self && C.activeWeeks(S, s, wk || ws).length);
  const days = S.cal.days.filter(d => !ui.fday || d === +ui.fday);
  if (matchMedia('(max-width:760px)').matches) {
    let h = '<div class="wkm">';
    for (const d of days) { const ds = list.filter(s => s.day === d); if (!ds.length) continue; h += `<h3 class="gd">${C.thuName(d)}</h3>`; S.shifts.forEach((x, i) => { const cs = ds.filter(s => s.shift === i); if (cs.length) h += `<div class="gf">${esc(x.name)} · ${C.fmtTime(x.start)}–${C.fmtTime(x.end)}</div><div class="gcs">${cs.map(s => card(s, wk)).join('')}</div>`; }); }
    return h + '</div>';
  }
  return `<div class="wkw"><div class="wk" style="grid-template-columns:78px repeat(${days.length},minmax(200px,1fr))"><div class="hd">Ca</div>${days.map(d => { const dt = wk ? weekDate(wk[0], d) : ''; const h = dt && C.holidayOf(S, dt); return `<div class="hd">${C.thuName(d)}${dt ? ' · ' + C.dm(dt) : ''}${h ? ' · <span class="amber">' + esc(h.name) + '</span>' : ''}</div>`; }).join('')}
   ${S.shifts.map((x, i) => `<div class="hd th">${esc(x.name)}<br><small>${C.fmtTime(x.start)}–${C.fmtTime(x.end)}</small></div>${days.map(d => `<div class="c">${list.filter(s => s.day === d && s.shift === i).map(s => card(s, wk)).join('')}</div>`).join('')}`).join('')}</div></div>
   <p class="hint">Mỗi thẻ là một buổi học; màu vạch theo môn. ${list.length} buổi.</p>`;
}
function viewRoom(ws, wk) {
  const rooms = Object.keys(S.rooms), day = ui.day;
  const ss = S.sessions.filter(s => !s.self && !s.excluded && s.mode !== 'event' && s.day === day && C.activeWeeks(S, s, wk || ws).length);
  return `<div class="tw"><table class="rg"><thead><tr><th class="room">Phòng</th>${S.shifts.map(x => `<th>${esc(x.name)} · ${C.fmtTime(x.start)}–${C.fmtTime(x.end)}</th>`).join('')}</tr></thead><tbody>
   ${rooms.map(r => `<tr><th class="room">${esc(r)}</th>${S.shifts.map((x, i) => { const cs = ss.filter(s => s.room === r && s.shift === i); return `<td>${cs.map(s => card(s, wk)).join('') || '<span class="hint">—</span>'}</td>`; }).join('')}</tr>`).join('')}
  </tbody></table></div><p class="hint">${C.thuName(day)} · ${rooms.length} phòng. Thẻ mờ là môn không thuộc ${esc(deptLabel())}.</p>`;
}
function holidayHits(ws) { const r = []; for (const s of C.deptSess(S, ui.dept)) for (const d of C.datesOf(S, s, ws)) if (d.hol) r.push({ s: s.id, ...d }); return r; }
function holSummary(hol) {
  const by = new Map(); for (const h of hol) { const x = by.get(h.hol.name) || new Set(); x.add(h.date); by.set(h.hol.name, x); }
  return [...by.entries()].map(([n, ds]) => [...ds].sort().map(d => C.thuShort(C.thuOf(d)) + ' ' + C.dm(d)).join(', ') + ' (' + n + ')').join(' và ');
}
function issueBar() {
  const bad = A.iss.filter(i => i.l === 'bad').length;
  return `<div class="banner ${bad ? 'bad' : ''}"><b>${bad ? bad + ' vi phạm' : 'Không có vi phạm'}</b><span>· ${A.miss} chỗ còn thiếu GV · ${A.iss.filter(i => i.l === 'warn').length} lưu ý</span><button class="sm" data-act="issOpen">${ui.issOpen ? 'Ẩn' : 'Xem'}</button>${ui.issOpen ? `<div style="width:100%"><ul class="iss">${A.iss.slice(0, 200).map(i => `<li class="${i.l}" ${i.s ? `data-go-s="${esc(i.s)}"` : ''}>${esc(i.msg)}</li>`).join('')}</ul></div>` : ''}</div>`;
}
function gvTags(s, w) {
  const list = S.asg[s.id] || [], tm = TM();
  const cov = w == null ? list : list.filter(a => !a.weeks || !a.weeks.length || a.weeks.includes(w));
  return cov.map(a => `<span class="gvtag ${a.weeks && a.weeks.length && a.weeks.length < (s.weeks || []).length ? 'w2' : ''}">${a.group ? esc(a.group.replace(/^.*\s/, 'N')) + ': ' : ''}${esc(C.tName(tm.get(a.t)))}${C.tasOf(S, a.t, s.ck).map(p => tm.get(p.ta)).filter(Boolean).map(x => ' (TG: ' + esc(C.tName(x)) + ')').join('')}${a.weeks && a.weeks.length && a.weeks.length < (s.weeks || []).length ? ' · t' + C.fmtWeeks(a.weeks) : ''}${a.role === 'chu' ? ' · chủ trì' : ''}</span>`).join('');
}
let TKB_FOR = '';
function taFor(s) { if (!TKB_FOR) return ''; const tm = TM(); const m = (S.asg[s.id] || []).find(a => a.t !== TKB_FOR && C.tasOf(S, a.t, s.ck).some(p => p.ta === TKB_FOR)); return m ? `<small class="tgnote">Trợ giảng cho ${esc(C.tName(tm.get(m.t)))}</small>` : ''; }
function tkbGrid(list, ws, wk, title) {
  const days = S.cal.days, w = wk ? wk[0] : null;
  return `<div class="tw"><table class="tk"><thead><tr><th class="ca">${esc(title || '')}</th>${days.map(d => { const dt = w ? weekDate(w, d) : ''; const h = dt && C.holidayOf(S, dt); return `<th>${C.thuName(d)}${dt ? '<br><small>' + C.dm(dt) + (h ? ' · Lễ' : '') + '</small>' : ''}</th>`; }).join('')}</tr></thead><tbody>
   ${S.shifts.map((x, i) => `<tr><th class="ca">${esc(x.name)}<br><small class="muted">${C.fmtTime(x.start)}–${C.fmtTime(x.end)}</small></th>${days.map(d => { const dt = w ? weekDate(w, d) : ''; const h = dt && C.holidayOf(S, dt); const cs = list.filter(s => !s.self && s.day === d && s.shift === i && C.activeWeeks(S, s, wk || ws).length); return `<td class="${h ? 'hol' : ''}">${cs.map(s => { const c = C.courseOf(S, s); return `<div class="ev t-${c.type}" data-go-s="${esc(s.id)}"><b>${esc(c.name)}</b><small>${esc(C.clsLabel(s, S))} · ${esc(s.room)}${w ? '' : ' · tuần ' + C.fmtWeeks(C.activeWeeks(S, s, ws))}</small>${taFor(s)}${gvTags(s, w)}</div>`; }).join('')}</td>`; }).join('')}</tr>`).join('')}
  </tbody></table></div>`;
}
function viewCls(ws, wk) {
  const bases = C.uniq(S.sessions.filter(s => !s.excluded).flatMap(C.basesOf)).sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
  if (!ui.cls || !bases.includes(ui.cls)) ui.cls = bases[0] || '';
  const list = S.sessions.filter(s => !s.excluded && s.mode !== 'event' && C.basesOf(s).includes(ui.cls));
  const days = S.cal.days, w = wk ? wk[0] : null;
  return `<div class="toolbar"><span class="grp"><span class="lab">Lớp</span><select data-ui="cls">${bases.map(b => opt(b, b, ui.cls)).join('')}</select></span></div>
   <div class="wkw"><div class="wk" style="grid-template-columns:78px repeat(${days.length},minmax(190px,1fr))"><div class="hd">${esc(ui.cls)}</div>${days.map(d => `<div class="hd">${C.thuName(d)}${w ? ' · ' + C.dm(weekDate(w, d)) : ''}</div>`).join('')}
   ${S.shifts.map((x, i) => `<div class="hd th">${esc(x.name)}</div>${days.map(d => `<div class="c">${list.filter(s => s.day === d && s.shift === i && C.activeWeeks(S, s, wk || ws).length).map(s => card(s, wk)).join('')}</div>`).join('')}`).join('')}</div></div>`;
}
function viewGV(ws, wk) {
  if (!S.teachers.length) return '<p class="hint">Chưa có giảng viên (bước 4).</p>';
  const id = ui.selT || ui.me || TS()[0].id;
  const t = S.teachers.find(x => x.id === id) || TS()[0];
  const list = S.sessions.filter(s => (S.asg[s.id] || []).some(a => a.t === t.id && (!wk || !a.weeks || !a.weeks.length || a.weeks.includes(wk[0]))));
  const wkS = wk ? wk[0] : null;
  const real = list.reduce((acc, s) => acc + C.datesOf(S, s, wk || ws).filter(d => !d.hol && (S.asg[s.id] || []).some(a => a.t === t.id && (!a.weeks || !a.weeks.length || a.weeks.includes(d.w)))).length, 0);
  const mob = matchMedia('(max-width:760px)').matches;
  return `<div class="toolbar"><span class="grp"><span class="lab">Giảng viên</span><select data-gvpick>${TS().map(x => opt(x.id, C.tFull(x), t.id)).join('')}</select></span>
   <label><input type="checkbox" data-me="${t.id}" ${ui.me === t.id ? 'checked' : ''}> Đây là tôi</label>
   ${wkS ? `<button class="sm" data-wstep="-1">‹ Tuần trước</button><button class="sm" data-wstep="1">Tuần sau ›</button>` : '<span class="hint">Chọn một tuần để xem theo ngày.</span>'}</div>
   <p class="hint">${esc(C.tFull(t))} · ${wkS ? 'tuần ' + wkS + (S.cal.w1 ? ' (' + C.dmy(weekDate(wkS)) + ' – ' + C.dmy(C.addDays(weekDate(wkS), 6)) + ')' : '') : 'cả block'}: ${real} buổi thật dạy · ${n1(A.load.get(t.id) || 0)} tiết cả học kỳ.</p>
   ${mob && wkS ? mobileDay(t, list, wkS) : tkbGrid(list, ws, wk, C.tName(t))}`;
}
function mobileDay(t, list, w) {
  const d = ui.mday && S.cal.days.includes(ui.mday) ? ui.mday : S.cal.days[0];
  const dt = weekDate(w, d), h = C.holidayOf(S, dt);
  const per = S.shifts.map((x, i) => { const cs = list.filter(s => s.day === d && s.shift === i); return `<p class="kick" style="margin-top:10px">${esc(x.name)} · ${C.fmtTime(x.start)}–${C.fmtTime(x.end)}</p>${cs.map(s => { const c = C.courseOf(S, s), a = (S.asg[s.id] || []).find(q => q.t === t.id); const others = (S.asg[s.id] || []).filter(q => q.t !== t.id).map(q => C.tName(S.teachers.find(z => z.id === q.t))); return `<div class="ev t-${c.type}" data-go-s="${esc(s.id)}"><b>${esc(s.room)}</b> · ${esc(c.name)}<small>${esc(C.clsLabel(s, S))} · ${C.periodsOf(S, s)} tiết${a && a.role === 'chu' ? ' · chủ trì' : ''}${others.length ? ' · cùng ' + esc(others.join(', ')) : ''}${a && a.weeks && a.weeks.length ? ' · bạn dạy tuần ' + C.fmtWeeks(a.weeks) : ''}</small></div>`; }).join('') || '<p class="hint">Không có buổi</p>'}`; }).join('');
  const tot = S.shifts.reduce((acc, x, i) => acc + (list.some(s => s.day === d && s.shift === i) ? +x.periods : 0), 0);
  return `<div class="daychips">${S.cal.days.map(x => `<button class="dc ${x === d ? 'on' : ''}" data-mday="${x}"><span>${C.thuShort(x)}</span><b>${C.dm(weekDate(w, x)).slice(0, 2)}</b></button>`).join('')}</div>
   <div class="mcards">${h ? `<div class="banner">Ngày nghỉ: ${esc(h.name)}</div>` : ''}${per}</div>
   ${tot >= C.dayMax(S) ? `<div class="banner">Hôm nay ${tot} tiết, chạm giới hạn ${C.dayMax(S)} tiết.</div>` : ''}`;
}

/* ---- danh sách chọn GV (giống bản HUCE): xanh rảnh, vàng ngoại lệ, đỏ trùng giờ / phạm luật ---- */
function openSug(btn, sid, unit, repl) {
  const s = sessById(sid); if (!s) return;
  const pop = $('#pop'), ord = { ok: 0, warn: 1, bad: 2 };
  const ls = S.teachers.map(t => ({ t, f: C.fitOf(S, A, t, s, { skip: repl }) })).filter(x => x.f.l !== 'in');
  ls.sort((a, b) => ord[a.f.l] - ord[b.f.l] || (a.f.after - (TG.get(a.t.id) || a.f.after)) - (b.f.after - (TG.get(b.t.id) || b.f.after)));
  const grp = (l, title) => { const g = ls.filter(x => x.f.l === l); return g.length ? `<div class="pg">${title} · ${g.length}</div>` + g.map(x => `<button class="${x.f.l}" data-pick="${x.t.id}"><span><b>${esc(C.tName(x.t))}</b> <small>${esc(x.t.deg || '')} ${esc(x.t.full || '')}</small><br><small>${esc([...x.f.why, ...x.f.why2].join('; ') || 'Rảnh, được dạy')}${x.f.time && x.f.freeW.length ? ' · rảnh tuần ' + C.fmtWeeks(x.f.freeW) : ''}</small></span><small class="nowrap">${n1(x.f.load)} → ${n1(x.f.after)} tiết</small></button>`).join('') : ''; };
  const c = C.courseOf(S, s);
  pop.innerHTML = `<h4>${repl != null ? 'Thay ' + esc(C.tName(S.teachers.find(t => t.id === S.asg[sid][repl].t))) + ' ở' : 'Chọn GV cho'} ${esc(abbr(c.name))} · ${esc(C.clsLabel(s, S))}${unit && unit !== '*' ? ' · ' + esc(unit) : ''}</h4><p class="hint" style="margin:0 0 6px">${s.self ? 'GV tự xếp lịch' : esc(C.thuName(s.day) + ' · ' + shName(s.shift) + ' ' + C.shiftTime(S, s.shift) + ' · ' + s.room + ' · tuần ' + C.fmtWeeks(s.weeks))}</p>
   ${grp('ok', 'Rảnh, dùng được')}${grp('warn', 'Được, nhưng là ngoại lệ')}${grp('bad', 'Trùng giờ, vượt tiết hoặc phạm luật')}${ls.length ? '' : '<p class="hint">Chưa có giảng viên.</p>'}`;
  pop.dataset.s = sid; pop.dataset.unit = unit || ''; pop.dataset.repl = repl == null ? '' : repl; pop.hidden = false;
  placePop(btn);
}
function placePop(btn) { const pop = $('#pop'), r = btn.getBoundingClientRect(); pop.style.left = Math.max(8, Math.min(innerWidth - pop.offsetWidth - 8, r.left)) + 'px'; pop.style.top = Math.max(8, Math.min(innerHeight - pop.offsetHeight - 8, r.bottom + 6)) + 'px'; const f = pop.querySelector('button'); f && f.focus({ preventScroll: true }); }
const closePop = () => { const p = $('#pop'); if (p) p.hidden = true; };
function openChip(el) {
  const sid = el.dataset.chs, i = +el.dataset.chi, s = sessById(sid), a = (S.asg[sid] || [])[i]; if (!s || !a) return;
  const t = S.teachers.find(x => x.id === a.t), c = C.courseOf(S, s), units = C.unitsOf(S, s);
  ui.chip = { s: sid, i };
  const pop = $('#pop');
  pop.innerHTML = `<h4>${esc(C.tFull(t))}</h4><p class="hint" style="margin:0 0 6px">${esc(abbr(c.name))} · ${esc(C.clsLabel(s, S))}${s.self ? '' : ' · ' + esc(C.thuShort(s.day) + ' ' + shName(s.shift).toLowerCase() + ' · ' + s.room)}</p>
   ${s.self ? '' : `<label class="hint">Dạy các tuần <input type="text" id="pcW" value="${esc(a.weeks && a.weeks.length ? C.fmtWeeks(a.weeks).replace(/–/g, '-') : C.fmtWeeks(s.weeks).replace(/–/g, '-'))}" style="width:90px"></label> <button class="sm" data-pc="weeks">Áp dụng</button>`}
   ${units.length > 1 ? `<div style="margin-top:6px"><label class="hint">Nhóm <select id="pcG">${units.map(u => opt(u, u, a.group)).join('')}</select></label> <button class="sm" data-pc="group">Đổi nhóm</button></div>` : ''}
   <div class="row" style="margin-top:8px">${c.type === 'da' || (S.asg[sid] || []).length > 1 ? `<button class="sm" data-pc="chair">${a.role === 'chu' ? 'Bỏ chủ trì' : 'Đặt làm chủ trì'}</button>` : ''}<button class="sm" data-pc="repl">Thay người khác…</button><button class="sm danger" data-pc="rm">Gỡ khỏi buổi</button></div>`;
  pop.dataset.s = sid; pop.dataset.i = i; pop.hidden = false; placePop(el);
  paintChip();
}
function paintChip() { $$('#main .ch').forEach(e => e.classList.toggle('pk', !!(ui.chip && ui.chip.s === e.dataset.chs && ui.chip.i === +e.dataset.chi))); }

/* Xếp GV vào buổi (thêm, thay, chuyển). Không cho trùng giờ; vượt luật khác thì hỏi lại. */
function place(tid, sid, o = {}) {
  const s = sessById(sid), t = S.teachers.find(x => x.id === tid); if (!s || !t) return false;
  if (S.lock[sid]) { toast('Buổi này đã khoá. Bấm 🔒 để mở.'); return false; }
  const list = S.asg[sid] || [], units = C.unitsOf(S, s), need = C.needOf(S, s);
  if (o.from && o.from.s === sid) return false;
  if (o.from && S.lock[o.from.s]) o.copy = true;
  if (list.some((a, i) => a.t === tid && i !== o.repl)) { toast(C.tName(t) + ' đã có trong buổi này.'); return false; }
  let unit = o.unit && o.unit !== '*' ? o.unit : null;
  if (o.repl != null) unit = list[o.repl].group || null;
  else if (units.length > 1) { unit = unit && list.filter(a => a.group === unit).length < need ? unit : units.find(u => list.filter(a => a.group === u).length < need); if (!unit) { toast('Buổi đã đủ GV ở mọi nhóm. Thả lên tên người muốn thay.'); return false; } }
  else if (list.length >= need) { toast('Buổi đã đủ ' + need + ' GV. Thả lên tên người muốn thay.'); return false; }
  // đánh giá sau khi tạm bỏ GV ở buổi cũ (khi chuyển)
  const keep = snap();
  if (o.from && !o.copy) { const fl = S.asg[o.from.s]; if (fl) fl.splice(o.from.i, 1); }
  const A2 = o.from && !o.copy ? C.analyze(S, { dept: ui.dept }) : A;
  const f = C.fitOf(S, A2, t, s, { skip: o.repl });
  restoreSnap(keep);
  let weeks = null;
  if (f.time) {
    if (!f.freeW.length) { toast('Không xếp được ' + C.tName(t) + ': ' + f.why.join('; ') + '.', 5000); return false; }
    if (!o.ackTime) { ask(C.tName(t) + ' ' + f.why.join('; ') + '.\n\nXếp ' + C.tName(t) + ' dạy các tuần còn rảnh (tuần ' + C.fmtWeeks(f.freeW) + ')? Các tuần còn lại sẽ báo thiếu GV.', 'Xếp các tuần rảnh').then(ok => { if (ok) place(tid, sid, Object.assign({}, o, { ackTime: true })); }); return false; }
    weeks = f.freeW;
  }
  const rule = f.why.filter(x => !/^Trùng giờ|^Vượt/.test(x));
  if (rule.length && !o.ackRule) { const onlyPerm = rule.length === 1 && /^Không được dạy môn này$/i.test(rule[0]); ask(C.tName(t) + ': ' + rule.join('; ') + '.\n\nVẫn xếp? Buổi này sẽ hiện là vi phạm.', 'Vẫn xếp', onlyPerm ? 'Mở quyền dạy rồi xếp' : '').then(ok => { if (ok === 'alt') { pushUndo(); delete S.perm[t.id + '|' + s.ck]; place(tid, sid, Object.assign({}, o, { ackRule: true })); return; } if (ok) place(tid, sid, Object.assign({}, o, { ackRule: true })); }); return false; }
  pushUndo();
  const L = S.asg[sid] || (S.asg[sid] = []), c = C.courseOf(S, s);
  if (o.repl != null) {
    const old = L[o.repl];
    L[o.repl] = { t: tid, role: old.role, weeks, group: old.group };
    if (o.from && !o.copy) { const fl = S.asg[o.from.s]; if (fl && !fl.some(a => a.t === old.t)) fl[o.from.i] = Object.assign({}, fl[o.from.i], { t: old.t, weeks: null }); else if (fl) fl.splice(o.from.i, 1); }
  } else {
    const role = c.type === 'da' ? (L.some(a => a.role === 'chu' && (!unit || a.group === unit)) || (C.sessSpecial(S, s) && !t.chair && !L.length && false) ? 'hd' : 'chu') : '';
    L.push({ t: tid, role, weeks, group: unit });
    if (o.from && !o.copy) { const fl = S.asg[o.from.s]; if (fl) { const moved = fl.splice(o.from.i, 1)[0]; if (moved && moved.role === 'chu' && fl.length && C.courseOf(S, sessById(o.from.s)).type === 'da') fl[0].role = 'chu'; if (!fl.length) delete S.asg[o.from.s]; } }
  }
  ui.chip = null; ui.flash = sid;
  persist(); render();
  if (f.why2.length) toast('Đã xếp ' + C.tName(t) + '. Lưu ý: ' + f.why2.join('; '), 4200);
  return true;
}
function removeAt(sid, i) {
  if (S.lock[sid]) { toast('Buổi này đã khoá.'); return; }
  const L = S.asg[sid]; if (!L || !L[i]) return;
  pushUndo(); const [a] = L.splice(i, 1);
  if (a.role === 'chu' && L.length && C.courseOf(S, sessById(sid)).type === 'da') L[0].role = 'chu';
  if (!L.length) delete S.asg[sid];
  ui.chip = null; persist(); render(); toast('Đã gỡ ' + C.tName(S.teachers.find(t => t.id === a.t)) + '. Ctrl+Z để hoàn tác.');
}
function setChair(sid, i) {
  const L = S.asg[sid]; if (!L || !L[i] || S.lock[sid]) return;
  pushUndo(); const g = L[i].group; const was = L[i].role === 'chu';
  L.forEach(a => { if (a.group === g && a.role === 'chu') a.role = 'hd'; });
  L[i].role = was ? 'hd' : 'chu';
  persist(); render();
  const t = S.teachers.find(x => x.id === L[i].t), s = sessById(sid);
  if (!was && C.sessSpecial(S, s) && !t.chair) toast(C.tName(t) + ' làm chủ trì nhưng chưa được đánh dấu “Được chủ trì ' + C.low(S.special.name) + '”.', 4200);
}
/* tô các buổi theo mức phù hợp khi đang kéo một GV */
function markFit(tid) {
  const t = S.teachers.find(x => x.id === tid); if (!t) return;
  $$('#main [data-s]').forEach(el => { const s = sessById(el.dataset.s); if (!s) return; const f = C.fitOf(S, A, t, s); el.classList.add('fit-' + f.l); el.title = f.why.concat(f.why2).join('; ') || 'Rảnh, hợp lệ'; });
}
function clearFit() { $$('#main [data-s]').forEach(el => { el.classList.remove('fit-ok', 'fit-warn', 'fit-bad', 'fit-in', 'over'); el.removeAttribute('title'); }); }
function openDetail(sid) { ui.sel = sid; const s = sessById(sid); if (!s) return; openModal(`<div id="detP">${sessPanel(s)}</div><div class="acts2"><button data-act="close">Đóng</button></div>`); }
function refreshDetail() { const d = $('#detP'); if (d && ui.sel && !$('#modal').hidden) { const s = sessById(ui.sel); if (s) d.innerHTML = sessPanel(s); } }

/* bảng chi tiết một buổi: vai trò, tuần dạy, chia giờ, khoá */
function sessPanel(s) {
  const c = C.courseOf(S, s), list = S.asg[s.id] || [], tm = TM(), ws = s.weeks || [];
  const ds = C.datesOf(S, s), real = ds.filter(d => !d.hol), per = C.periodsOf(S, s), share = C.shareOf(S, s), units = C.unitsOf(S, s), need = C.needOf(S, s);
  const portion = new Map();
  for (const d of real) for (const u of units) { const cov = C.covering(S, s, d.w, u); let wsum = 0; cov.forEach(a => wsum += share === 'vaitro' ? (+S.ratio[s.id + '|' + a.t] || 1) : 1); for (const a of cov) portion.set(a.t + '|' + (a.group || ''), (portion.get(a.t + '|' + (a.group || '')) || 0) + (share === 'tuan' ? per : per * (share === 'vaitro' ? (+S.ratio[s.id + '|' + a.t] || 1) : 1) / (wsum || 1))); }
  if (s.self) for (const a of list) portion.set(a.t + '|' + (a.group || ''), list.length ? (share === 'tuan' ? per : per / list.length) : 0);
  return `<h2>${esc(c.name)} · ${esc(C.clsLabel(s, S))}</h2>
  <p class="hint" style="margin:0 0 4px">${s.self ? 'GV tự xếp lịch · ' + per + ' tiết cả học kỳ' : esc(C.thuName(s.day) + ' · ' + shName(s.shift) + ' ' + C.shiftTime(S, s.shift) + ' · ' + s.room + ' · tuần ' + C.fmtWeeks(ws))}${C.sessSpecial(S, s) ? ' · ' + esc(S.special.name) : ''}</p>
  <p class="hint" style="margin:0 0 8px">${s.self ? '' : real.length + ' buổi × ' + per + ' tiết = ' + real.length * per + ' tiết'}${ds.length > real.length ? ' (' + (ds.length - real.length) + ' buổi trùng lễ: ' + ds.filter(d => d.hol).map(d => C.dm(d.date) + ' ' + d.hol.name).join(', ') + ')' : ''} · ${C.TYPE_NAME[c.type]} · cần ${need} GV${units.length > 1 ? ' mỗi nhóm (' + units.length + ' nhóm)' : ''} · ${C.SPLIT_NAME[C.splitOf(S, c, s)]}</p>
  ${s.info && s.info.length ? `<p class="hint">Ghi chú: ${esc(s.info.join('; '))}</p>` : ''}
  <div class="tw"><table class="t"><thead><tr><th>GV</th><th>Vai trò</th>${units.length > 1 ? '<th>Nhóm</th>' : ''}${s.self ? '' : '<th>Tuần dạy</th>'}${share === 'vaitro' ? '<th>Tỉ lệ</th>' : ''}<th class="n">Tiết</th><th></th></tr></thead><tbody>
  ${list.map((a, i) => `<tr><td>${esc(C.tFull(tm.get(a.t)))}</td><td><select data-ar="${i}|role">${opt('', '—', a.role)}${opt('chu', 'Chủ trì', a.role)}${opt('hd', 'Hướng dẫn', a.role)}</select></td>${units.length > 1 ? `<td><select data-ar="${i}|group">${units.map(u => opt(u, u.replace(/^.*\s/, 'Nhóm '), a.group)).join('')}</select></td>` : ''}${s.self ? '' : `<td><input type="text" data-ar="${i}|weeks" value="${esc(a.weeks && a.weeks.length ? C.fmtWeeks(a.weeks).replace(/–/g, '-') : C.fmtWeeks(ws).replace(/–/g, '-'))}" style="width:80px"></td>`}${share === 'vaitro' ? `<td><input type="number" step="0.1" min="0" data-ratio="${a.t}" value="${esc(S.ratio[s.id + '|' + a.t] || 1)}" style="width:60px"></td>` : ''}<td class="n">${n1(portion.get(a.t + '|' + (a.group || '')) || 0)}</td><td><button class="sm danger" data-act="unasg" data-i="${i}">Gỡ</button></td></tr>`).join('') || `<tr><td colspan="6" class="hint">Chưa có GV. Đóng bảng này rồi bấm “+ chọn GV” hoặc kéo tên GV vào buổi.</td></tr>`}
  </tbody></table></div>
  <div class="row" style="margin:10px 0"><span class="hint">Chia giờ giữa các GV:</span><span class="seg">${[['deu', 'Đều'], ['vaitro', 'Theo vai trò'], ['tuan', 'Theo tuần']].map(([v, l]) => `<button class="${share === v ? 'on' : ''}" data-share="${v}">${l}</button>`).join('')}</span>
   <label><input type="checkbox" data-lock ${S.lock[s.id] ? 'checked' : ''}> Khoá buổi</label></div>
  <p class="hint">Đều: chia đều tiết của mỗi buổi cho các GV dạy tuần đó. Theo vai trò: chia theo tỉ lệ nhập ở cột Tỉ lệ. Theo tuần: mỗi GV tính đủ tiết của các tuần mình dạy.</p>
  ${s.manual ? `<div class="nextbar"><button class="sm danger" data-act="delManual">Xoá môn thêm tay này</button></div>` : ''}`;
}

/* ================= 6 · Tải giờ & xuất ================= */
function renderLoad() {
  const ws = curWeeks(), tm = TM(), ts = S.teachers.slice();
  const tg = TG, mine = C.deptSess(S, ui.dept);
  const real = A.sessReal;
  const vals = ts.filter(t => t.bal !== false && !t.ext).map(t => A.load.get(t.id) || 0), mean = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0, sd = vals.length ? Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length) : 0;
  const mode = ui.chart;
  const cks = Object.keys(S.courses).filter(k => ts.some(t => (A.byCourse.get(t.id) || new Map()).has(k)));
  const segs = t => {
    if (mode === 'course') { const m = A.byCourse.get(t.id) || new Map(); return cks.filter(k => m.has(k)).map((k, i) => [m.get(k), CCOL[cks.indexOf(k) % CCOL.length], S.courses[k].name]); }
    if (mode === 'block') { const m = A.byBlock.get(t.id) || new Map(); return [...m.keys()].sort().map((k, i) => [m.get(k), CCOL[i % CCOL.length], S.cal.blocks[k] ? S.cal.blocks[k].name : String(k)]); }
    const m = A.byType.get(t.id) || new Map(); return C.TYPES.filter(([k]) => m.has(k)).map(([k, l]) => [m.get(k), TYPE_COL[k], l]);
  };
  const legend = mode === 'course' ? cks.map(k => [CCOL[cks.indexOf(k) % CCOL.length], abbr(S.courses[k].name)]) : mode === 'block' ? S.cal.blocks.map((b, i) => [CCOL[i % CCOL.length], b.name]) : C.TYPES.map(([k, l]) => [TYPE_COL[k], l]);
  const mx = Math.max(1, ...ts.map(t => A.load.get(t.id) || 0), ...ts.map(t => tg.get(t.id) || 0));
  const pct = v => (v / mx * 100).toFixed(2) + '%';
  if (!ui.tkbGv || !ts.some(t => t.id === ui.tkbGv)) ui.tkbGv = ts[0] ? ts[0].id : '';
  const tSel = tm.get(ui.tkbGv);
  const byCourse = new Map(); for (const s of mine) { const a = byCourse.get(s.ck) || []; a.push(s); byCourse.set(s.ck, a); }
  const deptRows = S.depts.map(d => { const tt = ts.filter(t => t.depts.includes(d)); const L = tt.reduce((a, t) => a + (A.load.get(t.id) || 0), 0); return [d, tt.length, L, tt.length ? L / tt.length : 0]; });
  const plans = Object.keys(S.plans);
  if (!ui.cmpSel) ui.cmpSel = plans.slice(-3);
  const cmp = ui.cmpSel.filter(n => S.plans[n]);
  const cmpLoads = cmp.map(n => loadsOfPlan(n));
  const tkbWk = ui.tkbWeek === 'all' ? null : [+ui.tkbWeek];
  const tlist = tSel ? S.sessions.filter(s => (S.asg[s.id] || []).some(a => (a.t === tSel.id || C.tasOf(S, a.t, s.ck).some(p => p.ta === tSel.id)) && (!tkbWk || !a.weeks || !a.weeks.length || a.weeks.includes(tkbWk[0])))) : [];
  TKB_FOR = tSel ? tSel.id : '';
  return `<p class="kick">Tải giờ, kiểm tra và xuất</p><h1 class="pg">Tải giờ · ${esc(deptLabel())}</h1>
  <div class="toolbar"><span class="grp"><span class="lab">Bộ môn</span><select data-ui="dept">${deptOpts(ui.dept)}</select></span><span class="grp"><span class="lab">Phạm vi</span><select data-ui="block">${blockOpts(ui.block)}</select></span>${S.curPlan ? `<span class="badge">Đang xem ${esc(S.curPlan)}</span>` : ''}</div>
  <div class="stats">
   <div class="stat"><b>${mine.length}</b><span>buổi của bộ môn · ${real} buổi thật trong ${ws.length} tuần</span></div>
   <div class="stat ${A.miss ? 'warn' : ''}"><b>${A.miss}</b><span>chỗ còn thiếu GV</span></div>
   <div class="stat ${A.bad ? 'bad' : ''}"><b>${A.bad}</b><span>vi phạm nguyên tắc${A.warn ? ' · ' + A.warn + ' lưu ý' : ''}</span></div>
   <div class="stat"><b>${n1(A.demand)}</b><span>tiết cần dạy · TB ${n1(mean)} tiết mỗi GV cơ hữu</span></div>
  </div>
  ${A.iss.length ? `<section class="card"><h2>Kiểm tra</h2><ul class="iss" style="max-height:260px;overflow:auto">${A.iss.slice(0, 300).map(i => `<li class="${i.l}" ${i.s ? `data-selgo="${esc(i.s)}"` : ''}>${esc(i.msg)}</li>`).join('')}</ul></section>` : ''}
  <div class="grid2">
  ${!Object.values(S.asg).some(l => l && l.length) ? `<section class="card empty"><h2>Tải từng giảng viên</h2><p>Chưa có buổi nào được phân công. Sang bước 5 để xếp GV.</p><button class="pri" data-go="assign">Sang bước 5: Phân công</button></section>` : ''}
  <section class="card" ${!Object.values(S.asg).some(l => l && l.length) ? 'hidden' : ''}><h2>Tải từng giảng viên</h2>
   <div class="tw"><table class="t"><thead><tr><th>Giảng viên</th><th class="n">Buổi</th><th class="n">Tiết</th>${S.conv.on ? '<th class="n">Giờ quy đổi</th>' : ''}${S.tas.length ? '<th class="n">Giờ trợ giảng</th>' : ''}<th class="n">Mục tiêu</th><th class="n">Chênh</th></tr></thead><tbody>
   ${ts.map(t => { const L = A.load.get(t.id) || 0, g = tg.get(t.id); return `<tr class="${ui.tkbGv === t.id ? 'sel' : ''}"><td><a href="#" data-tkbgv="${t.id}">${esc(C.tFull(t))}</a>${t.ext ? ' <span class="hint">thỉnh giảng</span>' : t.ta ? ' <span class="hint">trợ giảng</span>' : ''}</td><td class="n">${A.nSess.get(t.id) || 0}</td><td class="n">${n1(L)}</td>${S.conv.on ? `<td class="n">${n1(A.conv.get(t.id) || 0)}</td>` : ''}${S.tas.length ? `<td class="n">${A.taLoad.get(t.id) ? n1(A.taLoad.get(t.id)) : ''}</td>` : ''}<td class="n">${g != null ? n1(g) : '—'}</td><td class="n ${g != null && L - g < -4 ? 'red' : ''}">${g != null ? (L - g > 0 ? '+' : '') + n1(L - g) : ''}</td></tr>`; }).join('')}
   </tbody></table></div><p class="hint">${S.conv.on ? 'Giờ quy đổi theo hệ số ở Hồ sơ trường.' : 'Chưa bật quy đổi giờ (Hồ sơ trường).'} Bấm tên GV để xem thời khoá biểu của người đó ở dưới.</p></section>
  <section class="card"><h2>Biểu đồ tải giờ <span class="seg">${[['type', 'Theo loại môn'], ['course', 'Theo môn'], ['block', 'Theo block']].map(([v, l]) => `<button class="sm ${mode === v ? 'on' : ''}" data-chart="${v}">${l}</button>`).join('')}</span></h2>
   <div class="legend">${legend.map(([c, l]) => `<span><i style="background:${c}"></i>${esc(l)}</span>`).join('')}<span><i style="border:0;border-left:2px dashed var(--ink);border-radius:0"></i>Mục tiêu</span></div>
   <div class="bars">${ts.map(t => { const v = A.load.get(t.id) || 0, g = tg.get(t.id); return `<div class="br"><button class="bl ${ui.tkbGv === t.id ? 'on' : ''}" data-tkbgv="${t.id}">${esc(C.tName(t))}</button><div class="trk">${segs(t).map(([x, c, l]) => `<i style="width:${pct(x)};background:${c}" title="${esc(l)}: ${n1(x)} tiết"></i>`).join('')}${g ? `<b class="tgt" style="left:${pct(g)}" title="Mục tiêu ${n1(g)}"></b>` : ''}</div><span class="bv">${n1(v)}</span></div>`; }).join('')}</div>
   <div class="axis"><span></span><div><span>0</span><span>${Math.round(mx / 2)}</span><span>${Math.round(mx)} tiết</span></div><span></span></div>
   <p class="hint">Trung bình ${n1(mean)} tiết mỗi GV cơ hữu, độ lệch chuẩn ${n1(sd)}.${ts.filter(t => !(A.load.get(t.id))).length ? ' ' + ts.filter(t => !(A.load.get(t.id))).map(C.tName).join(', ') + ' chưa có buổi nào.' : ''} Rê chuột lên đoạn màu để xem số tiết.</p></section>
  </div>
  <div class="grid2">
  <section class="card"><h2>Số lớp theo môn</h2><div class="tw" style="max-height:380px"><table class="t"><thead><tr><th>Môn</th><th class="n">Lớp học phần</th><th class="n">Buổi trong phạm vi</th><th>Giảng viên</th></tr></thead><tbody>
   ${[...byCourse.entries()].sort((a, b) => S.courses[a[0]].name.localeCompare(S.courses[b[0]].name, 'vi')).map(([k, arr]) => { const n = arr.reduce((a, s) => a + C.datesOf(S, s, ws).filter(d => !d.hol).length, 0), nh = arr.reduce((a, s) => a + C.datesOf(S, s, ws).filter(d => d.hol).length, 0); const gv = C.uniq(arr.flatMap(s => (S.asg[s.id] || []).map(a => C.tName(tm.get(a.t))))); const miss = arr.some(s => A.slots.has(s.id + '|*') || [...A.slots.keys()].some(x => x.startsWith(s.id + '|'))); return `<tr><td>${esc(S.courses[k].name)}</td><td class="n">${arr.length}</td><td class="n">${n}${nh ? ` <span class="hint">(${nh} trùng lễ)</span>` : ''}</td><td>${esc(gv.join(', '))}${miss ? ' <span class="red">còn thiếu</span>' : ''}</td></tr>`; }).join('')}
   </tbody></table></div></section>
  <section class="card"><h2>Tải theo bộ môn</h2><div class="tw"><table class="t"><thead><tr><th>Bộ môn</th><th class="n">GV</th><th class="n">Tiết</th><th class="n">TB mỗi GV</th></tr></thead><tbody>${deptRows.map(([d, n, L, m]) => `<tr><td>${esc(d)}</td><td class="n">${n}</td><td class="n">${n1(L)}</td><td class="n">${n1(m)}</td></tr>`).join('')}</tbody></table></div>
   <h3 class="sh" style="margin-top:14px">Phương án</h3>
   <div class="row"><input type="text" id="planName" placeholder="Tên phương án"><button class="sm" data-act="savePlan">Lưu phân công hiện tại</button></div>
   <div class="row" style="margin-top:6px">${plans.map(n => `<label class="chip ${cmp.includes(n) ? 't' : ''}"><input type="checkbox" data-cmp="${esc(n)}" ${cmp.includes(n) ? 'checked' : ''}> ${esc(n)} <button data-act="loadPlan" data-n="${esc(n)}" title="Mở phương án">Mở</button><button data-act="delPlan" data-n="${esc(n)}" title="Xoá">×</button></label>`).join('') || '<span class="hint">Chưa lưu phương án nào. Mỗi lần bấm “Xếp lịch tự động” sẽ lưu một phương án.</span>'}</div>
   ${cmp.length ? planDiffHTML(cmp) : ''}
   ${cmp.length ? `<div class="tw" style="margin-top:8px"><table class="t"><thead><tr><th>GV</th><th class="n">Hiện tại</th>${cmp.map(n => `<th class="n">${esc(n)}</th>`).join('')}</tr></thead><tbody>${ts.map(t => { const v = A.load.get(t.id) || 0; return `<tr><td>${esc(C.tName(t))}</td><td class="n">${n1(v)}</td>${cmpLoads.map(m => { const x = m.get(t.id) || 0; return `<td class="n ${Math.abs(x - v) > .05 ? 'amber' : ''}">${n1(x)}</td>`; }).join('')}</tr>`; }).join('')}</tbody></table></div>` : ''}
  </section></div>
  <section class="card"><h2>Thời khoá biểu từng giảng viên</h2>
   <div class="toolbar"><span class="row">${ts.map(t => `<button class="sm ${ui.tkbGv === t.id ? 'on' : ''}" data-tkbgv="${t.id}">${esc(C.tName(t))}</button>`).join('')}</span>
    <select data-ui="tkbWeek">${opt('all', 'Cả phạm vi', ui.tkbWeek)}${ws.map(w => opt(w, 'Tuần ' + w + (S.cal.w1 ? ' · ' + C.dmy(weekDate(w)) + ' – ' + C.dmy(C.addDays(weekDate(w), 6)) : ''), ui.tkbWeek)).join('')}</select></div>
   ${tSel ? tkbGrid(tlist, ws, tkbWk, C.tName(tSel)) + `<p class="hint">${esc(C.tFull(tSel))}: ${n1(A.load.get(tSel.id) || 0)} tiết trong phạm vi đang xem.</p>` : '<p class="hint">Chưa có giảng viên.</p>'}
  </section>
  <section class="card"><h2>Xuất</h2><div class="grid3">
   <div><h3 class="sh">Trả về mẫu của trường</h3><p class="hint">Điền cột Giảng viên vào đúng bảng ${S.src && S.src.kind === 'grid' ? 'phòng × buổi' : 'danh sách'} đã nhận, giữ sheet, tiêu đề và định dạng.</p>
    <label class="hint">Ghi tên GV <select data-ui="nameFmt">${opt('full', 'Học vị + họ tên (ThS. Lê Thị Vy)', ui.nameFmt || 'full')}${opt('short', 'Tên gọi trong TKB', ui.nameFmt)}</select></label>
    <div class="nextbar" style="justify-content:flex-start"><button class="pri" data-act="exportTpl" ${S.src && S.src.b64 ? '' : 'disabled'}>Xuất Excel theo mẫu trường</button></div></div>
   <div><h3 class="sh">Báo cáo tải giờ</h3><p class="hint">Một file Excel gồm bảng tải giờ, danh sách phân công và thời khoá biểu từng giảng viên.</p><div class="nextbar" style="justify-content:flex-start"><button data-act="exportRpt">Xuất báo cáo Excel</button></div></div>
   <div><h3 class="sh">Lưu file hồ sơ trường</h3><p class="hint">Một file riêng cho mỗi trường, gồm thông tin chung, mẫu nhập, danh mục và phân công. Mở lại được khi không có mạng.</p><div class="nextbar" style="justify-content:flex-start"><button data-act="saveProf">Lưu file hồ sơ</button></div></div>
  </div></section>`;
}
function planAsg(n) { try { return JSON.parse(S.plans[n]).asg || {}; } catch (e) { return {}; } }
function planDiff(names) {
  const tm = TM(), list = names.map(planAsg), cur = S.asg, rows = [];
  for (const s of visSessions()) {
    const show = l => (l[s.id] || []).map(a => C.tName(tm.get(a.t)) + (a.group ? ' (' + a.group.replace(/^.*\s/, 'N') + ')' : '')).sort().join(', ');
    const vals = [show(cur), ...list.map(show)];
    if (new Set(vals).size > 1) rows.push([s, vals]);
  }
  return rows;
}
function planDiffHTML(names) {
  const rows = planDiff(names), n = visSessions().length;
  return `<h3 class="sh" style="margin-top:10px">Các buổi có phân công khác nhau (${rows.length}/${n} buổi)</h3>${rows.length ? `<div class="tw" style="max-height:320px"><table class="t"><thead><tr><th>Buổi</th><th>Hiện tại</th>${names.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.slice(0, 200).map(([s, v]) => `<tr><td><button class="lnk" data-selgo="${s.id}">${esc(C.sessShort(S, s))}</button></td>${v.map(x => `<td>${esc(x || '—')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="hint">Các phương án đang chọn giống hệt phân công hiện tại.</p>'}`;
}
function loadsOfPlan(n) { const keep = snap(); restoreSnap(S.plans[n]); const B = C.analyze(S, { dept: ui.dept, weeks: ui.block !== 'all' ? curWeeks() : null }); restoreSnap(keep); return B.load; }

/* ================= xuất file ================= */
const b64ToBuf = b64 => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; };
const bufToB64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const DL = (() => { try { return window.claude && typeof window.claude.use === 'function' ? window.claude.use('downloads').catch(() => null) : null; } catch (e) { return null; } })();
const inFrame = (() => { try { return window.top !== window; } catch (e) { return true; } })();
function linkDownload(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
async function download(data, name, type) {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const ns = DL ? await DL : null;
  if (ns) {
    try { await ns.save({ filename: name, data: blob }); return 'saved'; }
    catch (e) {
      const c = e && e.code;
      if (c === 'declined') { toast('Đã huỷ tải file.'); return 'declined'; }
      if (c === 'rate_limited') { toast('Đang có một hộp tải file mở. Xong hộp đó rồi bấm lại.', 5000); return 'declined'; }
      if (c === 'host_unavailable') { toast('Ứng dụng này không lưu được file. Mở trang trên trình duyệt hoặc máy tính để tải.', 7000); return 'declined'; }
      if (c === 'too_large') { toast('File quá lớn để tải ở đây. Dùng bản HTML offline.', 7000); return 'declined'; }
    }
  }
  linkDownload(blob, name);
  if (inFrame && !ns) toast('Nếu file không tải về, hãy mở bản HTML offline (XepTKB_NhieuTruong_v6.html) để xuất.', 7000);
  return 'link';
}
const fileBase = () => (S.info.school || 'truong').replace(/[\\/:*?"<>|]+/g, '').trim();
async function exportTemplate() {
  const cells = C.exportCells(S, ui.nameFmt || 'full'), name = S.src.fileName.replace(/\.(xlsx|xlsm|xls|csv)$/i, '') + ' - co GV.xlsx';
  const isX = /\.(xlsx|xlsm)$/i.test(S.src.fileName); let r = '';
  try {
    if (isX && window.ExcelJS) {
      const wb = new ExcelJS.Workbook(); await wb.xlsx.load(b64ToBuf(S.src.b64));
      for (const c of cells) { const ws = wb.getWorksheet(c.sheet); if (ws) ws.getCell(c.row + 1, c.col + 1).value = c.value; }
      r = await download(await wb.xlsx.writeBuffer(), name, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    } else {
      const wb = XLSX.read(new Uint8Array(b64ToBuf(S.src.b64)), { type: 'array' });
      for (const c of cells) { const ws = wb.Sheets[c.sheet]; if (!ws) continue; const ref = XLSX.utils.encode_cell({ r: c.row, c: c.col }); ws[ref] = { t: 's', v: c.value }; const rg = XLSX.utils.decode_range(ws['!ref']); if (c.col > rg.e.c) { rg.e.c = c.col; ws['!ref'] = XLSX.utils.encode_range(rg); } }
      r = await download(new Blob([XLSX.write(wb, { type: 'array', bookType: 'xlsx' })]), name);
      if (r !== 'declined') toast('File gốc không phải .xlsx nên định dạng ô có thể không giữ được.');
    }
    if (r !== 'declined') toast('Đã xuất ' + cells.filter(c => c.value).length + ' ô có GV.');
  } catch (e) { toast('Không xuất được: ' + e.message); }
}
async function exportReport() {
  const wb = new ExcelJS.Workbook(), tm = TM(), ws = curWeeks();
  const head = (sh, arr) => { const r = sh.addRow(arr); r.font = { bold: true }; r.eachCell(c => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE3F0F1' } }; c.border = { bottom: { style: 'thin' } }; }); };
  const s1 = wb.addWorksheet('Tải giờ');
  s1.addRow([S.info.school + ' · ' + C.termLabel(S.info) + ' · ' + deptLabel()]).font = { bold: true, size: 13 };
  head(s1, ['Giảng viên', 'Học vị', 'Bộ môn', 'Buổi', 'Tiết', 'Giờ quy đổi', 'Mục tiêu', 'Chênh']);
  for (const t of S.teachers) { const L = A.load.get(t.id) || 0, g = TG.get(t.id); s1.addRow([t.full || t.name, t.deg, t.depts.join(', '), A.nSess.get(t.id) || 0, +L.toFixed(1), +(A.conv.get(t.id) || 0).toFixed(1), g != null ? +g.toFixed(1) : '', g != null ? +(L - g).toFixed(1) : '']); }
  (s1.columns || []).forEach((c, i) => c.width = [28, 10, 18, 8, 10, 12, 10, 10][i]);
  const s2 = wb.addWorksheet('Phân công');
  head(s2, ['Môn', 'Loại', 'Lớp · nhóm', 'Thứ', 'Ca', 'Phòng', 'Tuần', 'Giảng viên', 'Ghi chú']);
  for (const s of C.deptSess(S, ui.dept)) s2.addRow([C.courseOf(S, s).name, C.TYPE_NAME[C.courseOf(S, s).type], C.clsLabel(s, S), s.self ? '' : C.thuName(s.day), s.self ? 'Tự xếp' : shName(s.shift), s.room, C.fmtWeeks(s.weeks), C.gvText(S, s, 'full'), (s.info || []).join('; ')]);
  (s2.columns || []).forEach((c, i) => c.width = [36, 11, 20, 9, 8, 14, 10, 40, 30][i]);
  const s3 = wb.addWorksheet('TKB từng GV');
  for (const t of S.teachers) {
    const list = S.sessions.filter(s => !s.self && (S.asg[s.id] || []).some(a => a.t === t.id));
    if (!list.length) continue;
    s3.addRow([C.tFull(t) + ' · ' + n1(A.load.get(t.id) || 0) + ' tiết']).font = { bold: true, size: 12 };
    head(s3, ['Ca', ...S.cal.days.map(C.thuName)]);
    S.shifts.forEach((x, i) => { const r = s3.addRow([x.name + ' ' + C.fmtTime(x.start) + '–' + C.fmtTime(x.end), ...S.cal.days.map(d => list.filter(s => s.day === d && s.shift === i).map(s => { const a = S.asg[s.id].find(q => q.t === t.id); return C.courseOf(S, s).name + ' · ' + C.clsLabel(s, S) + ' · ' + s.room + ' · tuần ' + C.fmtWeeks(a.weeks && a.weeks.length ? a.weeks : s.weeks); }).join('\n'))]); r.alignment = { wrapText: true, vertical: 'top' }; });
    s3.addRow([]);
  }
  (s3.columns || []).forEach((c, i) => c.width = i ? 30 : 18);
  const pn = Object.keys(S.plans);
  if (pn.length) {
    const s4 = wb.addWorksheet('So sánh giờ dạy'), loads = pn.map(n => loadsOfPlan(n));
    head(s4, ['Giảng viên', 'Hiện tại', ...pn]);
    for (const t of S.teachers) s4.addRow([t.full || t.name, +(A.load.get(t.id) || 0).toFixed(1), ...loads.map(m => +(m.get(t.id) || 0).toFixed(1))]);
    s4.addRow([]);
    const rows = planDiff(pn); s4.addRow(['Các buổi có phân công khác nhau: ' + rows.length + '/' + visSessions().length]).font = { bold: true };
    head(s4, ['Buổi', 'Hiện tại', ...pn]);
    for (const [ss, v] of rows) s4.addRow([C.sessShort(S, ss), ...v]);
    (s4.columns || []).forEach((c, i) => c.width = i ? 22 : 40);
  }
  download(await wb.xlsx.writeBuffer(), fileBase() + ' - tai gio ' + (C.termLabel(S.info)).replace(/\s+/g, ' ') + '.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}
async function saveProfileFile() { const r = await download(C.serialize(S), (fileBase() || 'ho-so-truong').replace(/\s+/g, '-') + '.json', 'application/json'); if (r === 'saved') toast('Đã lưu file hồ sơ.'); }

/* ================= nhập file PĐT ================= */
async function doImport(file) {
  try {
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(new Uint8Array(buf), { type: 'array', cellDates: false });
    const imp = C.importWorkbook(S, XLSX, wb, file.name);
    if (imp.kind === 'unknown') { toast(imp.error, 6000); return; }
    if (S.sessions.some(s => !s.manual) && !(await ask('Thay dữ liệu của file cũ (' + (S.src ? S.src.fileName : '') + ') bằng file mới? Phân công ở các buổi trùng vị trí được giữ lại.', 'Thay dữ liệu'))) return;
    C.applyImport(S, imp, bufToB64(buf));
    persist(); ui.view = 'import'; render();
    toast('Đọc được ' + imp.sessions.length + ' buổi từ ' + file.name + '.');
  } catch (e) { console.error(e); toast('Không đọc được file: ' + e.message, 6000); }
}
function bindDrop() {
  const d = $('#drop'); if (!d) return;
  d.ondragover = e => { e.preventDefault(); d.classList.add('over'); }; d.ondragleave = () => d.classList.remove('over');
  d.ondrop = e => { e.preventDefault(); d.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) doImport(f); };
}

/* ================= sự kiện ================= */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-v],[data-go],[data-act],[data-selgo],[data-pv],[data-day2],[data-share],[data-chart],[data-tkbgv],[data-ask],[data-m],[data-wstep],[data-mday]');
  if (!el) { return; }
  if (el.closest('#modal') && e.target === $('#modal')) { closeModal(); return; }
  const d = el.dataset;
  if (d.v) return go(d.v);
  if (d.go) return go(d.go);
  if (d.m) { if (d.m === 'cal') { ui.view = 'assign'; ui.pv = 'gv'; ui.week = ui.week === 'all' ? String(curWeeks()[0] || 1) : ui.week; } else go(d.m === 'assign' ? 'assign' : d.m === 'load' ? 'load' : 'profile'); return render(); }
  if (d.pv) { ui.pv = d.pv; return render(); }
  if (d.day2) { ui.day = +d.day2; return render(); }
  if (d.mday) { ui.mday = +d.mday; return render(); }
  if (d.wstep) { const ws = curWeeks(); const i = ws.indexOf(+ui.week) + +d.wstep; if (ws[i]) ui.week = String(ws[i]); return render(); }
  if (d.selgo) { goSess(d.selgo); return; }
  if (d.share) { const s = sessById(ui.sel); if (s) commit(() => { S.share[s.id] = d.share; }, true); return; }
  if (d.chart) { ui.chart = d.chart; return render(); }
  if (d.tkbgv) { e.preventDefault(); ui.tkbGv = d.tkbgv; return render(); }
  if (d.ask) { const a = C.askList(S).find(x => x.key === d.ask); if (a) { C.answerAsk(S, a, d.ans); persist(); render(); } return; }
  const act = d.act;
  const A_ = {
    close: closeModal,
    undo, redo,
    async newProf() { if (!(await ask('Tạo hồ sơ trường mới? Hồ sơ hiện tại vẫn được giữ trong máy này.', 'Tạo hồ sơ mới'))) return; S = C.newProfile(); C.refreshHolidays(S); undoS = []; redoS = []; ui.view = 'home'; persist(); render(); },
    openProf() { const id = $('#selProf').value; if (openProfile(id)) { ui.view = 'home'; ui.sel = null; persist(); render(); toast('Đã mở hồ sơ ' + (S.info.school || '')); } },
    async delProf() { const id = $('#selProf').value; const x = loadIdx().find(q => q.id === id); if (!x || !(await ask('Xoá hồ sơ “' + x.name + '” khỏi trình duyệt của máy này? File hồ sơ đã lưu ra ngoài không bị ảnh hưởng.', 'Xoá'))) return; localStorage.removeItem(LS_P + id); saveIdx(loadIdx().filter(q => q.id !== id)); if (S.id === id) { S = C.newProfile(); C.refreshHolidays(S); } persist(); render(); },
    saveProf: saveProfileFile,
    async delShift() { const i = +d.i; if (!(await ask('Xoá ca ' + S.shifts[i].name + '?', 'Xoá'))) return; S.shifts.splice(i, 1); persist(); render(); },
    addShift() { const last = S.shifts[S.shifts.length - 1]; S.shifts.push({ name: 'Ca ' + (S.shifts.length + 1), start: last ? C.hm(C.toMin(last.end) + 30) : '07:30', end: '', periods: +S.info.periodsPerShift || 4 }); persist(); render(); },
    addBlk() { const b = S.cal.blocks[S.cal.blocks.length - 1]; const len = b ? b.to - b.from + 1 : 7; S.cal.blocks.push({ name: 'Block ' + (S.cal.blocks.length + 1), from: (b ? b.to : 0) + 1, to: (b ? b.to : 0) + len }); S.cal.nWeeks = Math.max(S.cal.nWeeks, S.cal.blocks[S.cal.blocks.length - 1].to); C.refreshHolidays(S); persist(); render(); },
    delBlk() { S.cal.blocks.splice(+d.i, 1); persist(); render(); },
    addHol() { S.holidays.push({ name: 'Ngày nghỉ riêng', from: S.cal.w1 || '', to: S.cal.w1 || '' }); S.holUser = true; persist(); render(); },
    delHol() { S.holidays.splice(+d.i, 1); S.holUser = true; persist(); render(); },
    resetHol() { S.holUser = false; C.refreshHolidays(S); persist(); render(); toast('Đã tạo lại danh sách ngày nghỉ lễ.'); },
    addDm() { S.rules.dayMax.push({ day: C.dayPeriods(S), max: Math.ceil(C.dayPeriods(S) / 2) }); persist(); render(); },
    delDm() { S.rules.dayMax.splice(+d.i, 1); persist(); render(); },
    addDept() { let n = 'Bộ môn ' + (S.depts.length + 1); while (S.depts.includes(n)) n += '*'; S.depts.push(n); persist(); render(); },
    async delDept() { const x = S.depts[+d.i]; if (!(await ask('Xoá ' + x + '? Các môn và giảng viên sẽ bỏ gán bộ môn này.', 'Xoá'))) return; S.depts.splice(+d.i, 1); for (const c of Object.values(S.courses)) c.depts = c.depts.filter(q => q !== x); for (const t of S.teachers) t.depts = t.depts.filter(q => q !== x); if (ui.dept === x) ui.dept = '*'; persist(); render(); },
    fix() { openFix(d.id); }, fixSave() { saveFix(d.id); },
    acceptImport() { if (C.pendingImport(S).total) return; S.importOK = true; C.finalizeSessions(S); persist(); go('courses'); },
    addCourse: openAddCourse, addCourseSave: saveAddCourse,
    addGV: openAddGV,
    addGVSave() { const full = C.norm($('#gFull').value); if (!full) { toast('Cần họ và tên.'); return; } addTeacher({ full, deg: $('#gDeg').value, name: C.norm($('#gName').value), depts: [$('#gDept').value].filter(Boolean), ext: !!$('#gExt').value }); closeModal(); persist(); render(); },
    async delGV() { const t = S.teachers.find(x => x.id === d.id); if (!t) return; const n = Object.values(S.asg).filter(l => l.some(a => a.t === t.id)).length; if (!(await ask('Xoá ' + (t.full || t.name) + '?' + (n ? ' GV đang có ' + n + ' buổi được phân công, các phân công này cũng bị xoá.' : ''), 'Xoá'))) return; pushUndo(); S.teachers = S.teachers.filter(x => x.id !== t.id); for (const k of Object.keys(S.asg)) S.asg[k] = S.asg[k].filter(a => a.t !== t.id); S.pairs = S.pairs.filter(p => !p.includes(t.id)); persist(); render(); },
    attrPick() { openAttrPick(d.f); }, apSave() { saveAttrPick(d.f); },
    pickT() { openPickT(d.ck); }, pickTSave() { savePickT(d.ck); }, pickCSave() { savePickC(d.t); },
    addTA() { const ta = S.teachers.find(t => t.ta) || S.teachers[1] || S.teachers[0]; S.tas.push({ main: '', ta: ta ? ta.id : '', ck: '', rate: 0 }); persist(); render(); }, delTA() { S.tas.splice(+d.i, 1); persist(); render(); },
    qAll() { quickAll(d.qm); }, copyPrev() { openCopyPrev(); }, copyPrevSave() { const id = $('#prevSel').value; try { const t = localStorage.getItem(LS_P + id); if (!t) return toast('Không đọc được hồ sơ này.'); copyFromProfile(C.upgrade(JSON.parse(t))); } catch (x) { toast('Không đọc được: ' + x.message, 5000); } },
    pkAll() { $$('.pkT').forEach(x => x.checked = true); }, pkNone() { $$('.pkT').forEach(x => x.checked = false); },
    addPair() { S.pairs.push([S.teachers[0].id, S.teachers[1].id]); persist(); render(); },
    delPair() { S.pairs.splice(+d.i, 1); persist(); render(); },
    unsel() { ui.selT = ''; ui.mine = false; render(); },
    unasg() { const s = sessById(ui.sel); if (!s) return; removeAt(s.id, +d.i); },
    async delManual() { const s = sessById(ui.sel); if (!s || !(await ask('Xoá môn thêm tay này?', 'Xoá'))) return; S.sessions = S.sessions.filter(x => x.id !== s.id); delete S.asg[s.id]; ui.sel = null; closeModal(); persist(); render(); },
    auto() { runAuto(false); }, fill() { runAuto(true); }, stopSolve() { stopSolve(); }, applySugg() { applySugg(); }, planRestart() { S.planSeq = null; closeModal(); persist(); runAuto(false); },
    lockAll() { pushUndo(); let n = 0; for (const s of C.deptSess(S, ui.dept)) if ((S.asg[s.id] || []).length) { S.lock[s.id] = true; n++; } persist(); render(); toast('Đã khoá ' + n + ' buổi đã có GV.'); },
    issOpen() { ui.issOpen = !ui.issOpen; render(); },
    savePlan() { const n = C.norm($('#planName').value) || nextPlanName(); S.plans[n] = snap(); S.curPlan = n; ui.cmpSel = C.uniq([...(ui.cmpSel || []), n]); persist(); render(); toast('Đã lưu ' + n + '.'); },
    loadPlan() { pushUndo(); restoreSnap(S.plans[d.n]); S.curPlan = d.n; persist(); render(); toast('Đang xem ' + d.n + '.'); },
    delPlan() { delete S.plans[d.n]; if (S.curPlan === d.n) S.curPlan = ''; persist(); render(); },
    exportTpl: exportTemplate, exportRpt: exportReport,
    theme() { const r = document.documentElement, m = r.dataset.mode === 'dark' ? 'light' : 'dark'; r.dataset.mode = m; try { localStorage.setItem('tkbm-theme', m); } catch (x) { } }
  };
  if (A_[act]) { e.preventDefault(); A_[act](); }
});
async function setDeptCount(n) {
  n = Math.max(1, Math.min(20, Math.round(n) || 1));
  while (S.depts.length < n) { let k = S.depts.length + 1, nm = 'Bộ môn ' + k; while (S.depts.includes(nm)) nm = 'Bộ môn ' + (++k); S.depts.push(nm); }
  if (S.depts.length > n) {
    const gone = S.depts.slice(n); if (!(await ask('Bỏ ' + gone.join(', ') + '? Các môn và giảng viên đang thuộc nhóm này sẽ chuyển về “Chưa gán”' + (n === 1 ? ', rồi tự thuộc ' + S.depts[0] : '') + '.', 'Bỏ'))) return;
    S.depts = S.depts.slice(0, n);
    for (const c of Object.values(S.courses)) c.depts = c.depts.filter(q => !gone.includes(q));
    for (const t of S.teachers) t.depts = t.depts.filter(q => !gone.includes(q));
    if (gone.includes(ui.dept)) ui.dept = '*';
  }
  C.applySingleDept(S);
}
/* thao tác ở tab Phân công: bấm GV, ô chọn GV, tên trong buổi, danh sách bật lên, kéo thả */
let DRAG = null, CLK = null;
function goSess(sid) {
  if (ui.view !== 'assign') ui.view = 'assign';
  const s = sessById(sid); if (!s) return;
  if (!visSessions(curWeeks()).includes(s)) { ui.q = ''; ui.fday = ''; ui.prob = false; ui.mine = false; if (!C.inDept(S, s, ui.dept)) ui.dept = '*'; }
  if (ui.pv !== 'week' && ui.pv !== 'day') ui.pv = 'week';
  ui.flash = sid; render();
  const el = $$('#main [data-s]').find(x => x.dataset.s === sid);
  if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
document.addEventListener('click', e => {
  const t = e.target;
  if (!t.closest('#pop') && !t.closest('[data-sug],[data-chs]') && !$('#pop').hidden) { closePop(); if (ui.chip) { ui.chip = null; paintChip(); } }
  const pick = t.closest('#pop [data-pick]');
  if (pick) { e.stopPropagation(); const pop = $('#pop'), sid = pop.dataset.s, repl = pop.dataset.repl === '' ? null : +pop.dataset.repl; closePop(); place(pick.dataset.pick, sid, { unit: pop.dataset.unit, repl }); return; }
  const pc = t.closest('#pop [data-pc]');
  if (pc) {
    e.stopPropagation();
    const pop = $('#pop'), sid = pop.dataset.s, i = +pop.dataset.i, L = S.asg[sid] || [], a = L[i], s = sessById(sid);
    if (!a || !s) return;
    const k = pc.dataset.pc;
    if (k === 'rm') { closePop(); removeAt(sid, i); return; }
    if (k === 'chair') { closePop(); setChair(sid, i); return; }
    if (k === 'repl') { openSug(pc, sid, a.group || '*', i); return; }
    if (S.lock[sid]) { toast('Buổi này đã khoá.'); return; }
    if (k === 'weeks') {
      const ws = C.parseWeeks($('#pcW').value).filter(w => (s.weeks || []).includes(w));
      if (!ws.length) { toast('Tuần không hợp lệ. Ví dụ: 1-4 hoặc 1,3,5.'); return; }
      const nw = ws.length < (s.weeks || []).length ? ws : null;
      const keep = snap(); S.asg[sid][i].weeks = nw;
      const A2 = C.analyze(S, { dept: ui.dept }); const clash = A2.iss.find(q => q.l === 'bad' && q.t === a.t && (q.ss || []).includes(sid));
      restoreSnap(keep);
      if (clash) { toast('Không đổi được: ' + clash.msg, 5000); return; }
      pushUndo(); S.asg[sid][i].weeks = nw; closePop(); persist(); render(); return;
    }
    if (k === 'group') { pushUndo(); S.asg[sid][i].group = $('#pcG').value; closePop(); persist(); render(); return; }
    return;
  }
  const tc = t.closest('#pal [data-tc]');
  if (tc) { e.stopPropagation(); ui.selT = ui.selT === tc.dataset.tc ? '' : tc.dataset.tc; if (!ui.selT) ui.mine = false; render(); return; }
  const sug = t.closest('[data-sug]');
  if (sug) { e.stopPropagation(); openSug(sug, sug.dataset.sug, sug.dataset.unit); return; }
  const qa = t.closest('[data-qa]');
  if (qa) { e.stopPropagation(); place(ui.selT, qa.dataset.qa, { unit: qa.dataset.unit }); return; }
  const lk = t.closest('[data-lk]');
  if (lk) { e.stopPropagation(); pushUndo(); if (S.lock[lk.dataset.lk]) delete S.lock[lk.dataset.lk]; else S.lock[lk.dataset.lk] = true; persist(); render(); return; }
  const det = t.closest('[data-det]');
  if (det) { e.stopPropagation(); openDetail(det.dataset.det); return; }
  const gs = t.closest('[data-go-s]');
  if (gs && !t.closest('#modal')) { e.stopPropagation(); goSess(gs.dataset.goS); return; }
  const gt = t.closest('[data-go-t]');
  if (gt) { e.stopPropagation(); ui.selT = gt.dataset.goT; render(); return; }
  const chip = t.closest('[data-chs]');
  if (chip) { e.stopPropagation(); clearTimeout(CLK); CLK = setTimeout(() => openChip(chip), 230); return; }
}, true);
document.addEventListener('dblclick', e => { const chip = e.target.closest && e.target.closest('[data-chs]'); if (!chip) return; clearTimeout(CLK); closePop(); setChair(chip.dataset.chs, +chip.dataset.chi); });
document.addEventListener('dragstart', e => {
  const c = e.target.closest && e.target.closest('[data-tc],[data-chs]'); if (!c) return;
  if (c.dataset.chs && S.lock[c.dataset.chs]) { e.preventDefault(); return; }
  const tid = c.dataset.tc || ((S.asg[c.dataset.chs] || [])[+c.dataset.chi] || {}).t;
  if (!tid) return;
  DRAG = { t: tid, from: c.dataset.chs ? { s: c.dataset.chs, i: +c.dataset.chi } : null };
  if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'copyMove'; try { e.dataTransfer.setData('text/plain', tid); } catch (x) { } }
  setTimeout(() => markFit(tid), 0);
});
document.addEventListener('dragend', () => { DRAG = null; clearFit(); });
document.addEventListener('dragover', e => {
  if (!DRAG) return;
  const t = e.target.closest && e.target.closest('[data-bin],[data-s],#pal'); if (!t) return;
  e.preventDefault();
  $$('.over').forEach(x => { if (x !== t) x.classList.remove('over'); }); t.classList.add('over');
});
document.addEventListener('drop', e => {
  if (!DRAG) return;
  e.preventDefault(); const d = DRAG; DRAG = null; clearFit();
  if (e.target.closest('[data-bin],#pal')) { if (d.from) removeAt(d.from.s, d.from.i); else toast('Kéo tên từ trong buổi học vào 🗑 để gỡ.'); return; }
  const host = e.target.closest('[data-s]'); if (!host) return;
  const chip = e.target.closest('[data-chs]');
  const repl = chip && chip.dataset.chs === host.dataset.s ? +chip.dataset.chi : null;
  place(d.t, host.dataset.s, { repl, from: d.from, copy: e.ctrlKey || e.altKey || e.metaKey });
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Delete' || e.key === 'Backspace') && !/input|textarea|select/i.test(e.target.tagName || '')) {
    const f = document.activeElement; let c = ui.chip;
    if (f && f.dataset && f.dataset.chs) c = { s: f.dataset.chs, i: +f.dataset.chi };
    if (c) { e.preventDefault(); closePop(); removeAt(c.s, c.i); }
  }
  if (e.key === 'Enter' && e.target.dataset && e.target.dataset.tc) e.target.click();
});

/* ===== bộ giải chính xác HiGHS (nhúng sẵn, chạy offline) ===== */
let HW = null, HJOB = null, OPT_RUN = false;
const CANCEL = { cancel: true };
function highsLoaderText() { const e = document.getElementById('highsLoader'); return e ? e.textContent : ''; }
function wasmBin() { const b = atob(window.HIGHS_WASM_B64 || ''), bin = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) bin[i] = b.charCodeAt(i); return bin; }
async function getHighs() {
  if (window.__highs) return window.__highs;
  if (!window.HighsModule || !window.HIGHS_WASM_B64) throw new Error('Không có bộ giải');
  const bin = wasmBin();
  window.__highs = await window.HighsModule({ instantiateWasm: (imports, cb) => { WebAssembly.instantiate(bin, imports).then(r => cb(r.instance)); return {}; } });
  return window.__highs;
}
async function getWorker() {
  if (HW) return HW;
  if (typeof Worker === 'undefined' || typeof Blob === 'undefined' || !highsLoaderText()) throw new Error('no worker');
  const src = highsLoaderText().replace('window.HighsModule=Module', 'self.HighsModule=Module');
  const wsrc = ';self.onmessage=async e=>{const d=e.data;try{if(d.init){const bin=new Uint8Array(d.bin);self.H=await self.HighsModule({instantiateWasm:(imports,cb)=>{WebAssembly.instantiate(bin,imports).then(r=>cb(r.instance));return{}}});postMessage({ready:1})}else{postMessage({res:self.H.solve(d.lp,d.opt)})}}catch(err){postMessage({err:String(err&&err.message||err)})}}';
  const url = URL.createObjectURL(new Blob([src, wsrc], { type: 'text/javascript' }));
  const w = new Worker(url), bin = wasmBin();
  await new Promise((res, rej) => { const to = setTimeout(() => rej(new Error('worker timeout')), 20000); w.onmessage = e => { clearTimeout(to); e.data.ready ? res() : rej(new Error(e.data.err || 'init')); }; w.onerror = e => { clearTimeout(to); rej(e); }; w.postMessage({ init: 1, bin: bin.buffer }, [bin.buffer]); });
  HW = w; return w;
}
async function solveLP(lp, o) {
  let w = null; try { w = await getWorker(); } catch (e) { HW = null; }
  if (!w) { const H = await getHighs(); await new Promise(r => setTimeout(r, 20)); if (STOPPED) throw CANCEL; return H.solve(lp, o); }
  return new Promise((res, rej) => { HJOB = { rej }; w.onmessage = e => { HJOB = null; e.data.err ? rej(new Error(e.data.err)) : res(e.data.res); }; w.onerror = e => { HJOB = null; HW = null; rej(e); }; w.postMessage({ lp, opt: o }); });
}
let STOPPED = false;
function stopSolve() { STOPPED = true; if (HJOB) { const j = HJOB; HJOB = null; try { HW && HW.terminate(); } catch (e) { } HW = null; j.rej(CANCEL); } }
function showProg(t, f) { const el = $('#prog'); if (!el) return; el.hidden = false; $('#progT').textContent = t; $('#progB').style.width = Math.round((f || 0) * 100) + '%'; }
function hideProg() { const el = $('#prog'); if (el) el.hidden = true; }
function planKey() {
  const k = JSON.stringify([ui.dept, S.lock, S.teachers.map(t => [t.id, t.special, t.chair, t.onlyDA, t.ownDept, t.bal, t.adj, t.target, t.ext, t.noShift, t.depts]), S.perm, S.pairs, S.rules, Object.keys(S.courses).map(c => [c, S.courses[c].type, S.courses[c].nGV, S.courses[c].split, S.courses[c].depts]), S.sessions.length, Object.keys(S.exp || {}).length]);
  let h = 0; for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) | 0; return h + ':' + k.length;
}
const sameSol = (a, b) => a.length === b.length && (() => { const x = new Set(a); return b.every(k => x.has(k)); })();
function nextPlanName() { let i = 1; while (S.plans['Phương án ' + i]) i++; return 'Phương án ' + i; }
async function runAuto(fillOnly) {
  if (!S.teachers.length) { toast('Chưa có giảng viên (bước 4).'); return; }
  if (!C.deptSess(S, ui.dept).length) { toast('Chưa có môn nào thuộc ' + deptLabel() + ' (bước 3).'); return; }
  if (OPT_RUN) return; OPT_RUN = true; STOPPED = false;
  pushUndo(); const before = JSON.stringify(S.asg);
  let PS = null; if (!fillOnly) { const key = planKey(); PS = S.planSeq; if (!PS || PS.key !== key) PS = S.planSeq = { key, n: 0, sols: [] }; }
  showProg('Đang tải bộ giải chính xác…', .03);
  await new Promise(r => setTimeout(r, 30));
  let r = null, how = 'exact';
  try {
    await getHighs();
    r = await C.smartAssign(S, solveLP, { dept: ui.dept, mode: fillOnly ? 'fill' : 'all', cuts: PS ? PS.sols : null, budget: fillOnly ? 12000 : 20000, seed: (Date.now() % 997) + 1, onProgress: showProg, stopped: () => STOPPED, isCancel: e => e === CANCEL });
  } catch (e) {
    if (e === CANCEL) { S.asg = JSON.parse(before); undoS.pop(); hideProg(); OPT_RUN = false; persist(); render(); toast('Đã dừng. Phân công giữ nguyên như trước.'); return; }
    console.warn(e); how = 'greedy';
    S.asg = JSON.parse(before); showProg('Đang dò tìm nhanh…', .5); await new Promise(q => setTimeout(q, 30));
    const g = C.autoAssign(S, { dept: ui.dept, fillOnly, iters: fillOnly ? 8 : 24, seed: Date.now() % 1000 }); r = C.planScore(S, ui.dept);
    r.sol = []; for (const s of C.deptSess(S, ui.dept)) for (const a of S.asg[s.id] || []) r.sol.push(a.t + '\u0001' + s.id + '|' + (a.group || '*'));
  }
  hideProg(); OPT_RUN = false;
  if (!fillOnly) {
    if (PS.n && PS.sols.some(x => sameSol(x, r.sol))) { S.asg = JSON.parse(before); undoS.pop(); persist(); render(); showExhausted(PS); return; }
    PS.n++; PS.sols.push(r.sol); if (PS.sols.length > 20) PS.sols.shift();
    const n = nextPlanName(); S.plans[n] = snap(); S.curPlan = n;
  }
  persist(); render();
  const reg = S.teachers.filter(t => t.bal !== false && !t.ext).map(t => C.analyze(S, { dept: ui.dept }).load.get(t.id) || 0);
  toast((fillOnly ? 'Đã điền chỗ trống' : 'Đã lưu ' + S.curPlan) + (how === 'greedy' ? ' (dò tìm nhanh, máy này không chạy được bộ giải chính xác)' : '') + ': ' + (r.miss ? 'còn ' + r.miss + ' chỗ thiếu GV' : 'đủ người') + ', ' + (r.bad ? r.bad + ' vi phạm' : 'không trùng giờ, không phạm luật') + '. Ctrl+Z để quay lại.' + (!fillOnly && how !== 'greedy' ? ' Bấm lần nữa để xem phương án khác.' : ''), 7000);
  if (r.miss || r.bad) diagnose(how !== 'greedy');
}
function showExhausted(PS) {
  openModal(`<h2>Đã kiểm tra hết các khả năng</h2><p>Đã đưa ra <b>${PS.n}</b> phương án khác nhau. Bộ giải không tìm thêm được phương án nào khác tốt bằng trong thời gian cho phép.</p>
   <p class="hint">Các phương án đã lưu ở tab Tải giờ (tên “Phương án 1”, “Phương án 2”…), mở lại hoặc so sánh ở đó. Đổi luật, ma trận, khoá buổi hoặc danh mục GV sẽ bắt đầu lại từ phương án 1.</p>
   <div class="acts2"><button data-act="planRestart">Bắt đầu lại từ phương án 1</button><button class="pri" data-act="close">Đã hiểu</button></div>`);
}
let SUGG = null;
async function diagnose(exact) {
  const A = C.analyze(S, { dept: ui.dept }), tm = TM();
  const bad = A.iss.filter(i => i.l === 'bad');
  const miss = visSessions().filter(s => missOf(s) > 0);
  let h = `<h2>Chưa xếp trọn được</h2><p class="hint">Bộ giải đã thử các cách xếp theo luật hiện tại. Dưới đây là chỗ còn vướng và lý do, để bạn chỉnh ma trận, mở khoá hoặc xếp tay.</p>`;
  if (bad.length) h += `<h3 class="sh">${bad.length} vi phạm còn lại</h3><ul class="hint">${bad.slice(0, 15).map(i => `<li>${esc(i.msg)}${(i.ss || [i.s]).some(x => x && S.lock[x]) ? ' <b>(buổi khoá)</b>' : ''}</li>`).join('')}</ul>`;
  for (const s of miss.slice(0, 8)) {
    const rows = TS().filter(t => !(S.asg[s.id] || []).some(a => a.t === t.id)).map(t => ({ t, f: C.fitOf(S, A, t, s) }));
    h += `<h3 class="sh">${esc(C.sessShort(S, s))}: thiếu ${missOf(s)} GV</h3><div class="tw"><table class="t"><tbody>${rows.map(r => `<tr><td>${esc(C.tFull(r.t))}</td><td class="${r.f.l === 'bad' ? 'red' : r.f.l === 'warn' ? 'amber' : ''}">${esc(r.f.why.join('; ') || ('Được' + (r.f.why2.length ? ' (' + r.f.why2.join('; ') + ')' : '')))}</td></tr>`).join('')}</tbody></table></div>`;
  }
  if (miss.length > 8) h += `<p class="hint">… và ${miss.length - 8} buổi khác.</p>`;
  SUGG = null;
  if (miss.length && exact) {
    openModal(h + `<p class="hint" id="suggWait">Đang tìm cách nới luật ít nhất để xếp đủ người…</p><div class="acts2"><button class="pri" data-act="close">Đã hiểu</button></div>`);
    try {
      const M = C.buildExact(S, { dept: ui.dept, mode: 'fill', relax: true });
      const res = await solveLP(M.lp, { time_limit: 15, mip_rel_gap: 0, mip_abs_gap: 20, output_flag: false });
      const Q = JSON.parse(JSON.stringify({ asg: S.asg })); const r = C.readExact(Object.assign({}, S, { asg: Q.asg }), M, res, false);
      SUGG = r; 
      if (r.notes.length) h += `<h3 class="sh">Cách nới luật ít nhất để xếp đủ người${r.miss ? ' (vẫn thiếu ' + r.miss + ' chỗ)' : ''}</h3><p class="hint">Bộ giải tìm được phương án không trùng giờ, chỉ cần nới các luật sau trong ma trận hoặc thuộc tính giảng viên:</p><ul>${r.notes.slice(0, 30).map(n => `<li>${esc(n)}</li>`).join('')}</ul><p class="hint">Bấm “Xếp theo gợi ý” để áp dụng ngay; các chỗ nới luật hiện đỏ để bạn duyệt, rồi sửa luật tương ứng nếu đồng ý.</p>`;
      else h += `<p class="hint">Nới luật cũng không xếp thêm được: số giảng viên rảnh vào các giờ này không đủ. Có thể thêm giảng viên, giảm số GV của môn, hoặc cho GV dạy một phần các tuần.</p>`;
    } catch (e) { if (e !== CANCEL) console.warn(e); }
  }
  openModal(h + `<div class="acts2">${SUGG && SUGG.notes.length ? '<button data-act="applySugg">Xếp theo gợi ý</button>' : ''}<button class="pri" data-act="close">Đã hiểu</button></div>`);
}
function applySugg() { if (!SUGG) return; pushUndo(); for (const [sid, l] of SUGG.assign) { if (l.length) S.asg[sid] = l; else delete S.asg[sid]; } SUGG = null; closeModal(); persist(); render(); toast('Đã xếp theo gợi ý. Các chỗ nới luật hiện đỏ để bạn duyệt.', 6000); }

document.addEventListener('change', e => {
  const el = e.target, d = el.dataset, v = el.type === 'checkbox' ? el.checked : el.value;
  FLASHKEY = elKey(el);
  if ((el.id === 'fPdt' || el.id === 'fPdtM') && el.files[0]) return doImport(el.files[0]);
  if (el.id === 'fGV' && el.files[0]) return importGV(el.files[0]);
  if (d.prevfile !== undefined && el.files && el.files[0]) { el.files[0].text().then(t => { try { copyFromProfile(C.deserialize(t)); } catch (x) { toast('Không mở được: ' + x.message, 5000); } }); return; }
  if (d.openfile !== undefined && el.files && el.files[0]) { el.files[0].text().then(async t => { try { const p = C.deserialize(t); const ex = loadIdx().some(x => x.id === p.id); if (ex && !(await ask('Hồ sơ này đã có trong máy. Ghi đè bằng nội dung trong file?', 'Ghi đè'))) return; S = p; undoS = []; redoS = []; persist(); ui.view = 'home'; render(); toast('Đã mở hồ sơ ' + (S.info.school || '')); } catch (x) { toast('Không mở được: ' + x.message, 5000); } }); return; }
  if (d.ui) { ui[d.ui] = el.type === 'checkbox' ? el.checked : v; if (d.ui === 'block') ui.week = 'all'; return render(); }
  if (d.info) { const k = d.info; const old = S.info[k]; S.info[k] = el.type === 'number' ? +v : v; if (['shiftsPerDay', 'periodsPerShift', 'periodMin'].includes(k) && String(old) !== String(v)) { S.shifts = C.makeShifts(S.info); toast('Đã đặt lại giờ các ca theo ' + S.info.periodsPerShift + ' tiết/ca, ' + S.info.periodMin + ' phút/tiết.'); } if (k === 'year') C.refreshHolidays(S); persist(); return render(); }
  if (d.sh) { const [i, f] = d.sh.split('|'); S.shifts[+i][f] = f === 'periods' ? +v : v; if (f === 'start' && !S.shifts[+i].fromFile && S.shifts[+i].name !== 'Tối') S.shifts[+i].end = C.hm(C.toMin(v) + (+S.shifts[+i].periods) * (+S.info.periodMin || 50)); persist(); return render(); }
  if (d.cal) { S.cal[d.cal] = d.cal === 'nWeeks' ? +v : v; if (d.cal === 'w1') S.cal.w1Guess = false; if (d.cal === 'nWeeks' && S.cal.blocks.length === 1) S.cal.blocks[0].to = +v; C.refreshHolidays(S); C.finalizeSessions(S); persist(); return render(); }
  if (d.blk) { const [i, f] = d.blk.split('|'); S.cal.blocks[+i][f] = f === 'name' ? v : +v; S.cal.nWeeks = Math.max(...S.cal.blocks.map(b => b.to)); C.refreshHolidays(S); persist(); return render(); }
  if (d.day) { const x = +d.day; S.cal.days = v ? C.uniq([...S.cal.days, x]).sort() : S.cal.days.filter(q => q !== x); persist(); return render(); }
  if (d.hol) { const [i, f] = d.hol.split('|'); S.holidays[+i][f] = v; if (f === 'from' && !S.holidays[+i].to) S.holidays[+i].to = v; S.holUser = true; persist(); return render(); }
  if (d.conv) { S.conv[d.conv] = el.type === 'checkbox' ? el.checked : +v; persist(); return render(); }
  if (d.convk) { S.conv.rows[d.convk].k = +v; persist(); return render(); }
  if (d.convs) { S.conv.rows[d.convs].share = v; persist(); return render(); }
  if (d.room) { const [r, f] = d.room.split('|'); S.rooms[r][f] = v; persist(); return render(); }
  if (d.dm) { const [i, f] = d.dm.split('|'); S.rules.dayMax[+i][f] = +v; persist(); return render(); }
  if (d.rule) { S.rules[d.rule] = el.type === 'checkbox' ? el.checked : v === '' ? '' : +v; persist(); return render(); }
  if (d.dept) { const i = +d.dept, old = S.depts[i], nw = C.norm(v); if (!nw || S.depts.includes(nw)) return render(); S.depts[i] = nw; for (const c of Object.values(S.courses)) c.depts = c.depts.map(q => q === old ? nw : q); for (const t of S.teachers) t.depts = t.depts.map(q => q === old ? nw : q); if (ui.dept === old) ui.dept = nw; persist(); return render(); }
  if (d.sp) { S.special[d.sp] = v; persist(); return render(); }
  if (d.spm) { if (v) S.special.marked[d.spm] = true; else delete S.special.marked[d.spm]; persist(); return render(); }
  if (d.major) { S.majors[d.major] = C.norm(v); persist(); return render(); }
  if (d.ndept !== undefined) { setDeptCount(+v).then(() => { persist(); render(); }); return; }
  if (d.cdsel) { S.courses[d.cdsel].depts = v ? [v] : []; persist(); return render(); }
  if (d.ttype) { const t = S.teachers.find(q => q.id === d.ttype); if (t) { t.ext = v === 'tg'; t.ta = v === 'ta'; if (t.ta) t.bal = false; } persist(); return render(); }
  if (d.ta && d.ta.includes('|')) { const [i, f] = d.ta.split('|'); const p = S.tas[+i]; if (p) p[f] = f === 'rate' ? Math.max(0, Math.min(100, +v || 0)) / 100 : v; persist(); return render(); }
  if (d.tdsel) { const t = S.teachers.find(q => q.id === d.tdsel); if (t) t.depts = v ? [v] : []; persist(); return render(); }
  if (d.cdept) { const [k, x] = d.cdept.split('|'); const c = S.courses[k]; c.depts = v ? C.uniq([...c.depts, x]) : c.depts.filter(q => q !== x); persist(); return render(); }
  if (d.cname) { S.courses[d.cname].name = C.norm(v); S.courses[d.cname].userName = true; persist(); return render(); }
  if (d.ctype) { S.courses[d.ctype].type = v; persist(); return render(); }
  if (d.cngv) { S.courses[d.cngv].nGV = Math.max(1, +v || 1); persist(); return render(); }
  if (d.csplit) { S.courses[d.csplit].split = v; persist(); return render(); }
  if (d.tf) { const [id, f] = d.tf.split('|'); const t = S.teachers.find(x => x.id === id); if (!t) return; if (f === 'ext') t.ext = !!v; else if (f === 'name') { const nv = C.norm(v); if (!nv) return render(); t.name = nv; } else t[f] = el.type === 'checkbox' ? el.checked : f === 'full' ? C.norm(v) : v; persist(); return render(); }
  if (d.tdept) { const [id, x] = d.tdept.split('|'); const t = S.teachers.find(q => q.id === id); t.depts = v ? C.uniq([...t.depts, x]) : t.depts.filter(q => q !== x); persist(); return render(); }
  if (d.tns) { const [id, k] = d.tns.split('|'); const t = S.teachers.find(q => q.id === id); t.noShift = v ? C.uniq([...(t.noShift || []), +k]) : (t.noShift || []).filter(q => q !== +k); persist(); return render(); }
  if (d.quick !== undefined) { if (v) quickPerm(d.quick, v); return; }
  if (d.perm) { const [id, k] = d.perm.split('|'); if (v === 'duoc') delete S.perm[id + '|' + k]; else S.perm[id + '|' + k] = v; const t = S.teachers.find(x => x.id === id); if (t && v !== 'cam') { if (t.onlyDA && !quickOk(t, 'da', k)) t.onlyDA = false; if (t.ownDept && !quickOk(t, 'own', k)) t.ownDept = false; } persist(); return render(); }
  if (d.pair) { const [i, k] = d.pair.split('|'); S.pairs[+i][+k] = v; persist(); return render(); }
  if (d.ar) { const s = sessById(ui.sel); if (!s) return; const [i, f] = d.ar.split('|'); pushUndo(); const a = S.asg[s.id][+i]; if (f === 'weeks') { const ws = C.parseWeeks(v).filter(w => (s.weeks || []).includes(w)); a.weeks = ws.length && ws.length < (s.weeks || []).length ? ws : null; } else a[f] = v; persist(); return render(); }
  if (d.ratio) { S.ratio[ui.sel + '|' + d.ratio] = +v || 1; persist(); return render(); }
  if (d.lock !== undefined && ui.sel) { pushUndo(); if (v) S.lock[ui.sel] = true; else delete S.lock[ui.sel]; persist(); return render(); }
  if (d.cmp) { ui.cmpSel = v ? C.uniq([...(ui.cmpSel || []), d.cmp]) : (ui.cmpSel || []).filter(x => x !== d.cmp); return render(); }
  if (d.gvpick !== undefined) { ui.selT = v; return render(); }
  if (d.me) { ui.me = v ? d.me : ''; try { localStorage.setItem('tkbm-me-' + S.id, ui.me); } catch (x) { } return render(); }
});
document.addEventListener('input', e => { const d = e.target.dataset; if (d.ui === 'q') { ui.q = e.target.value; clearTimeout(renderQ.h); renderQ.h = setTimeout(() => { render(); const q = $('input[data-ui=q]'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }, 250); } });
function renderQ() { }
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('#pop').hidden) { closePop(); ui.chip = null; paintChip(); } else if (!$('#modal').hidden) closeModal(); else if (ui.selT) { ui.selT = ''; render(); } }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); e.shiftKey ? redo() : undo(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); redo(); }
});
$('#modal').addEventListener('click', e => { if (e.target === $('#modal')) closeModal(); });
addEventListener('resize', () => { clearTimeout(render.rz); render.rz = setTimeout(() => { if (ui.view === 'assign' && ui.pv === 'gv') render(); }, 200); });

/* ================= khởi động ================= */
try { const m = localStorage.getItem('tkbm-theme'); if (m) document.documentElement.dataset.mode = m; } catch (e) { }
const cur = (() => { try { return localStorage.getItem(LS_CUR); } catch (e) { return null; } })();
if (!(cur && openProfile(cur))) { S = C.newProfile(); C.refreshHolidays(S); }
try { ui.me = localStorage.getItem('tkbm-me-' + S.id) || ''; } catch (e) { }
if (S.importOK) ui.view = 'assign';
render();
window.__tkb = { get S() { return S; }, set S(v) { S = v; }, ui, render, C };
})();
