// Giả lập khung artifact: confirm/alert bị chặn, tải file qua claude.use('downloads')
const { JSDOM, VirtualConsole } = require('jsdom'), fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '../dist/XepTKB_NhieuTruong_v6.html'), 'utf8');
const vc = new VirtualConsole(); const errs = [];
vc.on('jsdomError', e => { errs.push(e.message); console.log('JSDOM ERR', (e.message || '').slice(0, 200)); });
const saved = []; let mode = 'ok';
const dom = new JSDOM(html, { runScripts: 'dangerously', url: 'https://local.test/', pretendToBeVisual: true, virtualConsole: vc,
  beforeParse(w) {
    w.matchMedia = () => ({ matches: false, addListener() { }, removeListener() { } }); w.scrollTo = () => { }; w.WebAssembly = WebAssembly;
    w.confirm = () => { throw new Error('confirm() được gọi'); }; w.alert = () => { throw new Error('alert() được gọi'); };
    w.claude = { use: async n => n === 'downloads' ? { save: async ({ filename, data }) => { if (mode === 'decline') throw { code: 'declined', message: 'no' }; saved.push([filename, data.size || data.length]); return { status: 'saved' }; } } : null };
  } });
const w = dom.window, doc = w.document; let linkDl = 0;
w.URL.createObjectURL = () => { linkDl++; return 'blob:x'; }; w.URL.revokeObjectURL = () => { };
const click = el => { if (!el) throw new Error('missing element'); el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); };
const change = (el, v) => { el.value = v; el.dispatchEvent(new w.Event('change', { bubbles: true })); };
const $ = q => doc.querySelector(q), $$ = q => [...doc.querySelectorAll(q)];
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await sleep(300);
  const T = w.__tkb, S = () => T.S;
  change($('[data-info=school]'), 'Trường B');
  const buf = fs.readFileSync(path.join(__dirname, 'Bang phan phong 7 tuan dau ki II NH 2026-2027.xlsx'));
  const file = new w.File([buf], 'Bang phan phong.xlsx'); file.arrayBuffer = async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
  const inp = $('#fPdt'); Object.defineProperty(inp, 'files', { value: [file] }); inp.dispatchEvent(new w.Event('change', { bubbles: true }));
  await sleep(2000);
  console.log('nhập file:', S().sessions.length, 'buổi');
  // hộp hỏi trong trang: Huỷ thì giữ, Đồng ý thì xoá
  T.ui.view = 'profile'; T.render(); await sleep(10);
  const n0 = S().shifts.length;
  click($('[data-act=delShift]')); await sleep(10);
  const box = $('.modal.ask'); console.log('hộp hỏi hiện:', !!box, box && box.querySelector('.askmsg').textContent);
  click($('.modal.ask [data-askv="0"]')); await sleep(10);
  console.log('bấm Huỷ: số ca', S().shifts.length, '=', n0, 'hộp đóng', !$('.modal.ask'));
  click($('[data-act=delShift]')); await sleep(10);
  doc.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(10);
  console.log('Esc: số ca', S().shifts.length, 'hộp đóng', !$('.modal.ask'));
  // lưu hồ sơ qua capability downloads
  click($('[data-act=saveProf]')); await sleep(50);
  console.log('lưu hồ sơ:', JSON.stringify(saved), 'tải kiểu link:', linkDl, 'toast:', $('#toast').textContent);
  mode = 'decline'; click($('[data-act=saveProf]')); await sleep(50);
  console.log('người xem từ chối: toast', $('#toast').textContent, 'link', linkDl);
  mode = 'ok';
  // xuất theo mẫu trường (sau khi gợi ý GV)
  T.ui.view = 'import'; T.render(); await sleep(10);
  for (let g = 0; g < 20; g++) { const b = $$('[data-act=fix]').find(x => x.textContent === 'Xử lý'); if (!b) break; click(b); await sleep(20); const sid = $('[data-act=fixSave]').dataset.id; const s = S().sessions.find(x => x.id === sid); if (s.mode === 'event') change($('#fxMode'), 'event'); click($('[data-act=fixSave]')); await sleep(20); }
  for (const b of $$('[data-ask][data-ans=gop]')) { const k = b.dataset.ask; click($$('[data-ask][data-ans=gop]').find(x => x.dataset.ask === k)); await sleep(10); }
  click($('[data-act=acceptImport]')); await sleep(20); console.log('importOK', S().importOK);
  T.ui.view = 'load'; T.render(); await sleep(10);
  const ex = $$('[data-act]').filter(b => /exportTpl|exportRpt/.test(b.dataset.act)).map(b => b.dataset.act);
  console.log('nút xuất:', ex.join(','));
  for (const a of ex) { const b = $('[data-act=' + a + ']'); if (b && !b.disabled) { click(b); await sleep(1500); } }
  console.log('sau xuất:', JSON.stringify(saved.slice(1)), 'link', linkDl);
  console.log('lỗi', errs.length);
  process.exit(0);
})().catch(e => { console.log('TEST FAIL', e && e.stack || e); process.exit(1); });
