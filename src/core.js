/* Công cụ thời khoá biểu nhiều trường — phần lõi (không phụ thuộc giao diện).
   Chạy được trong trình duyệt và trong node (để kiểm thử). */
(function (root) {
'use strict';
const C = {};

/* ============ tiện ích ============ */
const norm = s => (s == null ? '' : String(s)).normalize('NFC').replace(/[\u00a0\s]+/g, ' ').trim();
const low = s => norm(s).toLowerCase();
const fold = s => low(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
const p2 = n => String(n).padStart(2, '0');
const uniq = a => [...new Set(a)];
C.norm = norm; C.low = low; C.fold = fold; C.p2 = p2; C.uniq = uniq;

/* Ngày lưu dạng chuỗi 'YYYY-MM-DD', tính theo UTC để không lệch múi giờ */
const D = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const ISO = t => { const x = new Date(t); return x.getUTCFullYear() + '-' + p2(x.getUTCMonth() + 1) + '-' + p2(x.getUTCDate()); };
const addDays = (s, n) => ISO(D(s) + n * 864e5);
const diffDays = (a, b) => Math.round((D(a) - D(b)) / 864e5);
const thuOf = s => { const w = new Date(D(s)).getUTCDay(); return w === 0 ? 8 : w + 1; }; // Thứ 2..7, CN = 8
const dm = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) : '';
const dmy = s => s ? dm(s) + '/' + s.slice(0, 4) : '';
C.addDays = addDays; C.diffDays = diffDays; C.thuOf = thuOf; C.dm = dm; C.dmy = dmy; C.ISO = ISO; C.D = D;
const thuName = t => t === 8 ? 'Chủ nhật' : 'Thứ ' + t;
const thuShort = t => t === 8 ? 'CN' : 'T' + t;
C.thuName = thuName; C.thuShort = thuShort;

/* Danh sách tuần dạng "1-4, 7" */
function fmtWeeks(ws) {
  if (!ws || !ws.length) return '';
  const a = uniq(ws).sort((x, y) => x - y), out = [];
  let s = a[0], p = a[0];
  for (let i = 1; i <= a.length; i++) {
    if (a[i] === p + 1) { p = a[i]; continue; }
    out.push(s === p ? '' + s : s + '–' + p); s = p = a[i];
  }
  return out.join(', ');
}
function parseWeeks(t) {
  t = norm(t); if (!t) return [];
  // dạng chuỗi ký tự kiểu "1234567---0123" (HUCE): mỗi ký tự là một tuần
  if (/^[0-9\-_.\s]{8,}$/.test(t) && !/[,;]/.test(t) && !/\d\s*-\s*\d/.test(t.replace(/-{2,}/g, ''))) {
    const s = t.replace(/\s/g, ''), r = [];
    for (let i = 0; i < s.length; i++) if (/\d/.test(s[i])) r.push(i + 1);
    return r;
  }
  const r = [];
  for (const part of t.split(/[,;]+/)) {
    const m = part.match(/(\d+)\s*[-–—]\s*(\d+)/);
    if (m) { for (let i = +m[1]; i <= +m[2]; i++) r.push(i); continue; }
    const n = part.match(/\d+/); if (n) r.push(+n[0]);
  }
  return uniq(r).sort((a, b) => a - b);
}
C.fmtWeeks = fmtWeeks; C.parseWeeks = parseWeeks;

/* ============ âm lịch (thuật toán Hồ Ngọc Đức, múi giờ +7) ============ */
const INT = Math.floor;
function jdFromDate(dd, mm, yy) { const a = INT((14 - mm) / 12), y = yy + 4800 - a, m = mm + 12 * a - 3; let jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045; if (jd < 2299161) jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083; return jd; }
function jdToDate(jd) { let a, b, c; if (jd > 2299160) { a = jd + 32044; b = INT((4 * a + 3) / 146097); c = a - INT((b * 146097) / 4); } else { b = 0; c = jd + 32082; } const d = INT((4 * c + 3) / 1461), e = c - INT((1461 * d) / 4), m = INT((5 * e + 2) / 153); return [e - INT((153 * m + 2) / 5) + 1, m + 3 - 12 * INT(m / 10), b * 100 + d - 4800 + INT(m / 10)]; }
function newMoon(k) { const T = k / 1236.85, T2 = T * T, T3 = T2 * T, dr = Math.PI / 180; let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3; Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr); const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3, Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3, F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3; let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M); C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr); C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr); C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr)); C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M)); C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr)); C1 = C1 + 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M)); const dt = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3 : -0.000278 + 0.000265 * T + 0.000262 * T2; return Jd1 + C1 - dt; }
function sunLong(jdn) { const T = (jdn - 2451545.0) / 36525, T2 = T * T, dr = Math.PI / 180, M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2, L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2; let DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M); DL += (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M); let L = (L0 + DL) * dr; L = L - Math.PI * 2 * INT(L / (Math.PI * 2)); return L; }
const TZ = 7;
const getSunLong = d => INT(sunLong(d - 0.5 - TZ / 24) / Math.PI * 6);
const getNewMoonDay = k => INT(newMoon(k) + 0.5 + TZ / 24);
function lunarMonth11(yy) { const off = jdFromDate(31, 12, yy) - 2415021, k = INT(off / 29.530588853); let nm = getNewMoonDay(k); if (getSunLong(nm) >= 9) nm = getNewMoonDay(k - 1); return nm; }
function leapOffset(a11) { const k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5); let last = 0, i = 1, arc = getSunLong(getNewMoonDay(k + i)); do { last = arc; i++; arc = getSunLong(getNewMoonDay(k + i)); } while (arc !== last && i < 14); return i - 1; }
function lunarToSolar(ld, lm, ly) {
  let a11, b11;
  if (lm < 11) { a11 = lunarMonth11(ly - 1); b11 = lunarMonth11(ly); } else { a11 = lunarMonth11(ly); b11 = lunarMonth11(ly + 1); }
  const k = INT(0.5 + (a11 - 2415021.076998695) / 29.530588853);
  let off = lm - 11; if (off < 0) off += 12;
  if (b11 - a11 > 365) { const lo = leapOffset(a11); if (off >= lo) off += 1; }
  const [d, m, y] = jdToDate(getNewMoonDay(k + off) + ld - 1);
  return y + '-' + p2(m) + '-' + p2(d);
}
C.lunarToSolar = lunarToSolar;

/* Ngày nghỉ lễ Việt Nam cho các năm dương lịch đã cho */
function vnHolidays(years) {
  const out = [];
  for (const y of years) {
    out.push({ name: 'Tết Dương lịch', from: y + '-01-01', to: y + '-01-01' });
    const tet = lunarToSolar(1, 1, y);
    out.push({ name: 'Tết Âm lịch', from: addDays(tet, -2), to: addDays(tet, 4), note: 'mùng 1 là ' + dmy(tet) });
    const gt = lunarToSolar(10, 3, y);
    out.push({ name: 'Giỗ Tổ Hùng Vương', from: gt, to: gt, note: '10/3 âm lịch' });
    out.push({ name: 'Giải phóng miền Nam, Quốc tế Lao động', from: y + '-04-30', to: y + '-05-01' });
    out.push({ name: 'Quốc khánh', from: y + '-09-01', to: y + '-09-02', note: '2/9 và một ngày liền kề' });
    if (y >= 2026) out.push({ name: 'Ngày Văn hoá Việt Nam', from: y + '-11-24', to: y + '-11-24' });
  }
  return out.sort((a, b) => a.from.localeCompare(b.from));
}
C.vnHolidays = vnHolidays;

/* ============ hồ sơ trường ============ */
const TYPES = [['lt', 'Lý thuyết'], ['th', 'Thực hành'], ['da', 'Đồ án'], ['st', 'Sáng tác'], ['ws', 'Workshop']];
const TYPE_NAME = Object.fromEntries(TYPES);
const DEGREES = ['', 'CN.', 'ThS.', 'TS.', 'PGS. TS.', 'GS. TS.'];
const ROOM_TYPES = [['lt', 'Lý thuyết'], ['hh', 'Hình hoạ'], ['may', 'Phòng máy'], ['xuong', 'Xưởng'], ['ngoai', 'Ngoài trời'], ['lms', 'Học trực tuyến']];
C.TYPES = TYPES; C.TYPE_NAME = TYPE_NAME; C.DEGREES = DEGREES; C.ROOM_TYPES = ROOM_TYPES;

const hm = (m) => p2(INT(m / 60)) + ':' + p2(m % 60);
const toMin = s => { const m = String(s || '').match(/(\d{1,2})\s*[h:]\s*(\d{0,2})/i); return m ? (+m[1]) * 60 + (+m[2] || 0) : null; };
C.hm = hm; C.toMin = toMin;
const fmtTime = s => { const m = toMin(s); return m == null ? '' : INT(m / 60) + 'h' + p2(m % 60); };
C.fmtTime = fmtTime;

/* Sinh danh sách ca theo thông tin chung: số ca/ngày, số tiết/ca, phút/tiết.
   6 tiết/ca: sáng 6h30, chiều 12h30; 4 tiết/ca: sáng 7h30, chiều 13h00; tối 18h30–21h30. */
function makeShifts(info) {
  const n = Math.max(1, +info.shiftsPerDay || 3), p = Math.max(1, +info.periodsPerShift || 4), len = +info.periodMin || 50;
  const starts = p >= 6 ? ['06:30', '12:30', '18:30'] : p === 5 ? ['07:00', '12:45', '18:30'] : ['07:30', '13:00', '18:30'];
  const names = ['Sáng', 'Chiều', 'Tối'];
  const out = [];
  for (let i = 0; i < n; i++) {
    const name = n > 3 ? 'Ca ' + (i + 1) : names[i], start = n > 3 ? hm(Math.max(toMin('07:00') + i * (p * len + 15) + (i >= Math.ceil(n / 2) ? 75 : 0), 0)) : starts[i];
    const end = name === 'Tối' ? '21:30' : hm(toMin(start) + p * len);
    out.push({ name, start, end, periods: p });
  }
  return out;
}
C.makeShifts = makeShifts;

function newProfile() {
  const info = { school: '', unit: '', year: '2026-2027', term: '2', block: '', daysPerWeek: 6, shiftsPerDay: 3, periodsPerShift: 4, periodMin: 50 };
  return {
    app: 'xep-tkb-nhieu-truong', v: 1, id: 'p' + Date.now().toString(36),
    info,
    cal: { w1: '', w1Guess: false, nWeeks: 7, blocks: [{ name: 'Block 1', from: 1, to: 7 }], days: [2, 3, 4, 5, 6, 7], offWeeks: '' },
    shifts: makeShifts(info),
    holidays: [], holUser: false,
    conv: { on: false, rows: { lt: { k: 1, share: 'tuan' }, th: { k: 1, share: 'tuan' }, da: { k: 1, share: 'deu' }, st: { k: 1, share: 'deu' }, ws: { k: 1, share: 'tuan' } }, online: 1 },
    rooms: {},
    rules: { dayMax: [{ day: 18, max: 9 }, { day: 12, max: 8 }], otherMax: '', nDA: 3, balance: true, maxLT: '' },
    special: { name: 'Lớp đặc biệt', pattern: '', marked: {} },
    majors: {},
    depts: ['Bộ môn 1'],
    courses: {},
    merges: { course: {}, group: {}, ask: {} },
    teachers: [], perm: {}, pairs: [], tas: [],
    src: null,
    sessions: [],
    asg: {}, lock: {}, share: {}, ratio: {},
    plans: {}, curPlan: '',
    importOK: false
  };
}
C.newProfile = newProfile;

/* bổ sung trường thiếu khi mở hồ sơ cũ */
function upgrade(p) {
  const d = newProfile();
  for (const k of Object.keys(d)) if (p[k] === undefined) p[k] = d[k];
  for (const k of Object.keys(d.info)) if (p.info[k] === undefined) p.info[k] = d.info[k];
  for (const k of Object.keys(d.cal)) if (p.cal[k] === undefined) p.cal[k] = d.cal[k];
  for (const k of Object.keys(d.rules)) if (p.rules[k] === undefined) p.rules[k] = d.rules[k];
  for (const k of Object.keys(d.merges)) if (!p.merges[k]) p.merges[k] = {};
  if (!p.conv.rows) p.conv = d.conv;
  for (const t of p.teachers) { if (!t.depts) t.depts = []; if (!t.noShift) t.noShift = []; if (t.ta === undefined) t.ta = false; }
  const tm = { 'học kỳ i': '1', 'học kỳ ii': '2', 'học kỳ hè': '3', 'hk1': '1', 'hk2': '2', 'hk3': '3' }; const tl = low(p.info.term);
  if (!['1', '2', '3'].includes(p.info.term)) p.info.term = tm[tl] || (/iii|hè|3/.test(tl) ? '3' : /ii|2/.test(tl) ? '2' : '1');
  if (!Array.isArray(p.tas)) p.tas = [];
  applySingleDept(p);
  return p;
}
C.upgrade = upgrade;

/* tổng số tiết của một ngày và giới hạn tiết dạy của một GV trong ngày */
const dayPeriods = P => P.shifts.reduce((s, x) => s + (+x.periods || 0), 0);
function dayMax(P) {
  const n = dayPeriods(P), r = (P.rules.dayMax || []).find(x => +x.day === n);
  if (r) return +r.max;
  if (+P.rules.otherMax > 0) return +P.rules.otherMax;
  return Math.ceil(n / 2);
}
C.dayPeriods = dayPeriods; C.dayMax = dayMax;
function shiftLabel(P, i) { const s = P.shifts[i]; return s ? s.name : 'Ca ' + (i + 1); }
function shiftTime(P, i) { const s = P.shifts[i]; return s ? fmtTime(s.start) + '–' + fmtTime(s.end) : ''; }
function periodRange(P, i) { let a = 1; for (let k = 0; k < i; k++) a += +P.shifts[k].periods || 0; return [a, a + (+P.shifts[i].periods || 0) - 1]; }
C.shiftLabel = shiftLabel; C.shiftTime = shiftTime; C.periodRange = periodRange;

/* ============ lịch, tuần, block ============ */
const dateOf = (P, w, thu) => P.cal.w1 ? addDays(P.cal.w1, (w - 1) * 7 + (thu - 2)) : '';
const weekOf = (P, date) => P.cal.w1 ? INT(diffDays(date, P.cal.w1) / 7) + 1 : 0;
C.dateOf = dateOf; C.weekOf = weekOf;
function blockWeeks(P, b) {
  if (b === 'all' || b == null || b === '') { const n = Math.max(P.cal.nWeeks || 0, ...P.cal.blocks.map(x => +x.to || 0)); return range(1, n); }
  const x = P.cal.blocks[+b]; return x ? range(+x.from, +x.to) : [];
}
const range = (a, b) => { const r = []; for (let i = a; i <= b; i++) r.push(i); return r; };
C.blockWeeks = blockWeeks; C.range = range;
function offWeeks(P) { return parseWeeks(P.cal.offWeeks || ''); }

function holidayOf(P, date) {
  if (!date) return null;
  for (const h of P.holidays || []) if (h.from && date >= h.from && date <= (h.to || h.from)) return h;
  return null;
}
C.holidayOf = holidayOf;
function refreshHolidays(P) {
  if (P.holUser && P.holidays.length) return;
  const ws = blockWeeks(P, 'all');
  if (!P.cal.w1) { const y = +(P.info.year || '').slice(0, 4) || new Date().getFullYear(); P.holidays = vnHolidays([y, y + 1]); return; }
  const a = P.cal.w1, b = addDays(P.cal.w1, ws.length * 7 + 6);
  const ys = range(+a.slice(0, 4), +b.slice(0, 4));
  const y0 = +(P.info.year || '').slice(0, 4); if (y0 && !ys.includes(y0)) ys.unshift(y0);
  if (y0 && !ys.includes(y0 + 1)) ys.push(y0 + 1);
  P.holidays = vnHolidays(ys);
}
C.refreshHolidays = refreshHolidays;

/* ============ đọc mã lớp, ghi chú ============ */
/* "K33ĐH 4,5" -> [{base:'K33ĐH', groups:['4','5']}]; "K34NT2+K34TT" -> 2 phần; "K34KTN1,N2" -> nhóm N1,N2 */
function parseClassCell(raw, splitGroups = true) {
  const t = norm(raw);
  if (!t) return { parts: [], ok: false };
  const parts = [];
  for (let p of t.split(/\s*\+\s*/)) {
    p = p.replace(/\s*,\s*/g, ',').trim(); if (!p) continue;
    if (!/\d/.test(p) || !/^[A-Za-zĐđ]*\d/.test(p.replace(/\s/g, ''))) return { parts: [], ok: false };
    let m = splitGroups && p.match(/^(.*?[A-Za-zÀ-ỹĐđ])\s*((?:N?\d+)(?:\s*,\s*N?\d+)*)$/);
    if (m && /\d/.test(m[1])) parts.push({ base: m[1].replace(/\s+/g, ''), groups: m[2].split(',').map(x => x.trim()).filter(Boolean) });
    else parts.push({ base: p.replace(/\s+/g, ''), groups: [] });
  }
  return { parts, ok: parts.length > 0 };
}
C.parseClassCell = parseClassCell;
function classMeta(base) {
  const m = base.match(/^([A-Za-z]*\d+)([A-Za-zÀ-ỹĐđ]+)/);
  return m ? { khoa: m[1], major: m[2] } : { khoa: '', major: base };
}
C.classMeta = classMeta;
const MAJOR_GUESS = { KT: 'Kiến trúc', 'ĐH': 'Đồ hoạ', DH: 'Đồ hoạ', NT: 'Nội thất', TT: 'Thời trang', QH: 'Quy hoạch', KD: 'Kiến trúc', XD: 'Xây dựng' };
C.MAJOR_GUESS = MAJOR_GUESS;

/* Tách tên môn và ghi chú trong ngoặc */
function splitSubject(raw) {
  let t = norm(raw), notes = [];
  t = t.replace(/\(([^()]*)\)?/g, (_, x) => { if (norm(x)) notes.push(norm(x)); return ' '; });
  let groups = [];
  const g = t.match(/\s*-\s*(N\d+(?:\s*,\s*N\d+)*)\s*$/);
  if (g) { groups = g[1].split(',').map(x => x.trim()); t = t.slice(0, g.index); }
  return { name: norm(t).replace(/[\s:;,.\-–]+$/, ''), notes, groups };
}
C.splitSubject = splitSubject;

/* năm cho ngày "dd/mm" theo năm học "2026-2027": tháng >= 8 thuộc năm đầu */
function yearFor(P, mm) {
  const y0 = +(P.info.year || '').slice(0, 4) || new Date().getFullYear();
  if (P.cal.w1) { // chọn năm sao cho gần khung học kỳ nhất
    const c = [y0, y0 + 1].map(y => [y, Math.abs(diffDays(y + '-' + p2(mm) + '-15', P.cal.w1))]).sort((a, b) => a[1] - b[1]);
    return c[0][0];
  }
  return mm >= 8 ? y0 : y0 + 1;
}
function datesIn(P, text) {
  const r = []; const re = /(\d{1,2})\s*\/\s*(\d{1,2})(?:\s*\/\s*(\d{2,4}))?/g; let m;
  while ((m = re.exec(text))) {
    const d = +m[1], mo = +m[2]; if (d < 1 || d > 31 || mo < 1 || mo > 12) continue;
    let y = m[3] ? +m[3] : yearFor(P, mo); if (y < 100) y += 2000;
    r.push(y + '-' + p2(mo) + '-' + p2(d));
  }
  return r;
}
C.datesIn = datesIn;

/* Hiểu một ghi chú: trả về {from, only:[...], online:[...], shiftW, students, review, info} */
function readNote(P, note) {
  const f = fold(note), ds = datesIn(P, note), r = { text: note };
  const lui = f.match(/lui\s*(\d+)\s*tuan/); if (lui) { r.shiftW = +lui[1]; r.review = 'Lùi ' + lui[1] + ' tuần: buổi học nằm ở các tuần sau'; }
  const sv = f.match(/(\d+)\s*(sinh vien|sv)\b/); if (sv) r.students = +sv[1];
  if (/online|truc tuyen/.test(f)) {
    const ng = f.match(/nhom\s*([\w,\s]+?)\s*hoc\s*(online|truc tuyen)/);
    if (ng) { r.onlineGroups = ng[1].split(/[,\s]+/).filter(Boolean); r.review = 'Nhóm ' + ng[1].trim() + ' học online, các nhóm khác học tại lớp?'; }
    else if (ds.length) { r.online = ds; r.review = 'Online ngày ' + ds.map(dm).join(', ') + '; các tuần khác học thế nào?'; }
    else { r.mode = 'online'; }
    return r;
  }
  if (ds.length && /(tu|bat dau)\b/.test(f.replace(/\d+\s*\/\s*\d+(\s*\/\s*\d+)?/g, ' '))) { r.from = ds[0]; return r; }
  if (ds.length && /chi hoc|chi\b/.test(f)) { r.only = ds; return r; }
  const rest = f.replace(/\d{1,2}\s*\/\s*\d{1,2}(\s*\/\s*\d{2,4})?/g, ' ').replace(/\bngay\b|\bva\b|[,;.\s]+/g, ' ').trim();
  if (ds.length && !rest) { r.only = ds; return r; }
  if (ds.length) { r.info = 'Ghi chú ngày ' + ds.map(dm).join(', '); r.infoDates = ds; }
  return r;
}
C.readNote = readNote;

/* ============ đọc workbook ============ */
function sheetRows(XLSX, ws) {
  if (!ws || !ws['!ref']) return { rows: [], r0: 0, c0: 0 };
  const rg = XLSX.utils.decode_range(ws['!ref']);
  const rows = [];
  for (let r = 0; r <= rg.e.r; r++) {
    const row = [];
    for (let c = 0; c <= rg.e.c; c++) {
      const cell = ws[XLSX.utils.encode_cell({ r, c })];
      row.push(cell ? norm(cell.w != null ? cell.w : cell.v) : '');
    }
    rows.push(row);
  }
  return { rows, r0: 0, c0: 0 };
}
C.sheetRows = sheetRows;

const SHIFT_RE = /^(sang|chieu|toi|ca\s*\d)/;
function shiftHeader(t) {
  const f = fold(t); if (!SHIFT_RE.test(f)) return null;
  const name = norm(t).replace(/\(.*$/, '').trim();
  const tm = t.match(/(\d{1,2})\s*[h:]\s*(\d{0,2})\s*[-–]\s*(\d{1,2})\s*[h:]\s*(\d{0,2})/i);
  return { name: name.charAt(0).toUpperCase() + name.slice(1).toLowerCase(), start: tm ? hm(+tm[1] * 60 + (+tm[2] || 0)) : '', end: tm ? hm(+tm[3] * 60 + (+tm[4] || 0)) : '' };
}
function dayFromText(t) {
  const f = fold(t);
  if (/chu\s*nhat|\bcn\b/.test(f)) return 8;
  const m = f.match(/thu\s*(\d)/); return m && +m[1] >= 2 && +m[1] <= 7 ? +m[1] : 0;
}

/* Nhận diện kiểu file: lưới phòng × buổi hoặc danh sách dòng */
function detectGridSheet(rows, sheetName) {
  for (let r = 0; r < Math.min(rows.length, 20); r++) {
    const row = rows[r]; let roomCol = -1; const blocks = [];
    row.forEach((v, c) => { const f = fold(v); if (roomCol < 0 && /^phong/.test(f)) roomCol = c; const sh = shiftHeader(v); if (sh) blocks.push(Object.assign({ col: c }, sh)); });
    if (roomCol < 0 || !blocks.length) continue;
    const sub = rows[r + 1] || [];
    const width = Math.max(...rows.map(x => x.length));
    blocks.forEach((b, i) => {
      const end = i + 1 < blocks.length ? blocks[i + 1].col : Math.min(width, b.col + 3);
      let cls = -1, subj = -1, gv = -1;
      for (let c = b.col; c < Math.max(end, b.col + 3); c++) {
        const f = fold(sub[c]);
        if (cls < 0 && /lop/.test(f)) cls = c; else if (subj < 0 && /mon|hoc phan/.test(f)) subj = c; else if (gv < 0 && /giang vien|^gv/.test(f)) gv = c;
      }
      b.cls = cls >= 0 ? cls : b.col; b.subj = subj >= 0 ? subj : b.col + 1; b.gv = gv >= 0 ? gv : b.col + 2;
    });
    let day = dayFromText(sheetName);
    if (!day) for (let k = 0; k < r; k++) { day = dayFromText(rows[k].join(' ')); if (day) break; }
    return { headerRow: r, subRow: fold(sub.join(' ')).match(/lop|mon/) ? r + 1 : r, roomCol, blocks, day };
  }
  return null;
}
const LIST_KEYS = {
  code: /^(ma\s*(hp|hoc phan|mon)|ma lop hp|ma lhp)/, course: /(ten\s*(hoc phan|mon|hp)|^hoc phan$|^mon hoc$|^ten mon)/, cls: /^(lop|ma lop|lop hoc|ten lop|nhom lop)/,
  day: /^thu\b|^ngay hoc|^thu hoc/, per: /^tiet|^ca\b|^ca hoc/, weeks: /^tuan|^tuan hoc/, room: /^phong/, gv: /(giang vien|^gv|can bo giang)/, cnt: /^so tiet/
};
function detectListSheet(rows) {
  let best = null;
  for (let r = 0; r < Math.min(rows.length, 25); r++) {
    const map = {}; let score = 0;
    rows[r].forEach((v, c) => { const f = fold(v); for (const [k, re] of Object.entries(LIST_KEYS)) if (map[k] == null && re.test(f)) { map[k] = c; score++; break; } });
    if (map.course != null && map.day != null && score >= 4 && (!best || score > best.score)) best = { headerRow: r, map, score, header: rows[r].slice() };
  }
  return best;
}
function detectWorkbook(XLSX, wb) {
  const sheets = wb.SheetNames.map(n => ({ name: n, ...sheetRows(XLSX, wb.Sheets[n]) }));
  const grid = sheets.map(s => ({ s, g: detectGridSheet(s.rows, s.name) })).filter(x => x.g && x.g.day);
  if (grid.length) return { kind: 'grid', sheets: grid.map(x => ({ name: x.s.name, rows: x.s.rows, g: x.g })) };
  const list = sheets.map(s => ({ s, l: detectListSheet(s.rows) })).filter(x => x.l).sort((a, b) => b.l.score - a.l.score);
  if (list.length) return { kind: 'list', sheets: [{ name: list[0].s.name, rows: list[0].s.rows, l: list[0].l }] };
  return { kind: 'unknown', sheets: [] };
}
C.detectWorkbook = detectWorkbook;

function guessType(name) {
  const f = fold(name);
  if (/do an|datn|tot nghiep/.test(f)) return 'da';
  if (/^sang tac|^st\b/.test(f)) return 'st';
  if (/workshop|thuc te|thuc tap/.test(f)) return 'ws';
  if (/hinh hoa|ky hoa|ve ghi|thuc hanh|tin hoc|ve ky thuat|ghep mau|ky thuat the hien|co so tao hinh|luat xa gan|nghe thuat chu|trien khai ban ve/.test(f)) return 'th';
  return 'lt';
}
C.guessType = guessType;

/* ============ dựng danh sách buổi học từ file ============ */
function buildFromGrid(P, det, fileName) {
  const sessions = [], rooms = [], shiftsSeen = [];
  for (const sh of det.sheets) {
    const { g, rows } = sh;
    g.blocks.forEach((b, i) => { if (!shiftsSeen[i]) shiftsSeen[i] = { name: b.name, start: b.start, end: b.end }; });
    const mapped = new Set(g.blocks.flatMap(b => [b.cls, b.subj, b.gv])); mapped.add(g.roomCol);
    for (let r = g.subRow + 1; r < rows.length; r++) {
      const row = rows[r], room = norm(row[g.roomCol]);
      if (!room) continue;
      if (!rooms.includes(room)) rooms.push(room);
      const taken = new Set();
      g.blocks.forEach((b, bi) => {
        const cls = norm(row[b.cls]), subj = norm(row[b.subj]), gv = norm(row[b.gv]);
        if (!cls && !subj) return;
        taken.add(bi);
        sessions.push(mkSession(P, { sheet: sh.name, row: r, day: g.day, shift: bi, room, cls, subj, gv, col: { cls: b.cls, subj: b.subj, gv: b.gv } }));
      });
      // ô nằm lệch ra ngoài các cột đã biết
      const stray = []; row.forEach((v, c) => { if (!mapped.has(c) && norm(v)) stray.push(c); });
      if (stray.length) {
        const s0 = stray[0];
        let bi = -1; g.blocks.forEach((b, i) => { if (b.cls <= s0) bi = i; });
        if (bi >= 0 && taken.has(bi)) bi = g.blocks.findIndex((b, i) => !taken.has(i) && b.cls > s0);
        if (bi < 0) bi = g.blocks.findIndex((b, i) => !taken.has(i));
        const cls = norm(row[s0]), subj = norm(row[s0 + 1]), gv = norm(row[s0 + 2]), extra = stray.filter(c => c > s0 + 2).map(c => norm(row[c])).join(' ');
        const s = mkSession(P, { sheet: sh.name, row: r, day: g.day, shift: Math.max(0, bi), room, cls, subj: subj + (extra ? ' (' + extra + ')' : ''), gv, col: { cls: s0, subj: s0 + 1, gv: s0 + 2 } });
        s.flag = 'shift'; s.flagMsg = 'Dữ liệu nằm lệch sang cột ' + colName(s0) + '–' + colName(s0 + 2 + (extra ? 1 : 0)) + '; mình hiểu là ca ' + (P.shifts[s.shift] ? P.shifts[s.shift].name.toLowerCase() : s.shift + 1) + '.';
        s.resolved = false;
        sessions.push(s);
      }
    }
  }
  return { sessions, rooms, shiftsSeen };
}
function colName(c) { let s = ''; c++; while (c > 0) { const m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = INT((c - 1) / 26); } return s; }
C.colName = colName;

function mkSession(P, o) {
  const pc = parseClassCell(o.cls, o.splitGroups !== false);
  const sp = splitSubject(o.subj);
  const s = {
    id: o.id || (o.sheet + '!R' + (o.row + 1) + 'C' + (o.col.cls + 1)),
    src: { sheet: o.sheet, row: o.row, col: o.col },
    day: o.day, shift: o.shift, room: o.room,
    cls: norm(o.cls), parts: pc.parts, subj: norm(o.subj), name: sp.name || norm(o.subj) || norm(o.cls),
    notes: sp.notes, gvRaw: o.gv || '',
    weeks: o.weeks || null, only: null, from: null, online: null, onlineGroups: null, students: null,
    mode: 'tt', flag: null, flagMsg: '', resolved: true, excluded: false, info: []
  };
  if (sp.groups.length && s.parts.length === 1 && !s.parts[0].groups.length) s.parts[0].groups = sp.groups;
  if (!pc.ok) { s.flag = 'review'; s.flagMsg = norm(o.cls) ? '“' + norm(o.cls) + '” không phải mã lớp; có thể là sự kiện (hội đồng, sinh hoạt…)' : 'Không có mã lớp'; s.resolved = false; s.mode = 'event'; }
  for (const n of sp.notes) {
    const r = readNote(P, n);
    if (r.students) s.students = r.students;
    if (r.from) s.from = r.from;
    if (r.only) s.only = (s.only || []).concat(r.only);
    if (r.online) s.online = r.online;
    if (r.onlineGroups) s.onlineGroups = r.onlineGroups;
    if (r.mode === 'online') s.mode = 'online';
    if (r.shiftW) s.shiftW = r.shiftW;
    if (r.info) s.info.push(n);
    if (r.review && !s.flag) { s.flag = 'review'; s.flagMsg = r.review; s.resolved = false; }
    else if (r.review && s.flag) s.flagMsg += '. ' + r.review;
    if (!r.from && !r.only && !r.online && !r.onlineGroups && !r.shiftW && !r.students && r.mode !== 'online' && !r.info) s.info.push(n);
  }
  if (/\blms\b|online|truc tuyen/.test(fold(o.room))) s.mode = s.mode === 'event' ? 'event' : 'online';
  return s;
}
C.mkSession = mkSession;

function buildFromList(P, det) {
  const sh = det.sheets[0], { l, rows } = sh, m = l.map, sessions = [], rooms = [];
  for (let r = l.headerRow + 1; r < rows.length; r++) {
    const row = rows[r], g = k => m[k] != null ? norm(row[m[k]]) : '';
    const course = g('course'); if (!course) continue;
    const day = (() => { const v = g('day'); if (/^\d$/.test(v)) return +v; return dayFromText('thứ ' + v) || dayFromText(v); })();
    if (!day) continue;
    // tiết -> ca
    const per = g('per'); let shift = 0;
    const pm = per.match(/(\d+)\s*[-–]\s*(\d+)/) || per.match(/(\d+)/);
    if (pm) { const a = +pm[1]; let acc = 0; for (let i = 0; i < P.shifts.length; i++) { const n = +P.shifts[i].periods || 0; if (a <= acc + n) { shift = i; break; } acc += n; shift = i; } }
    else { const f = fold(per); const i = P.shifts.findIndex(x => f.includes(fold(x.name))); if (i >= 0) shift = i; }
    const room = g('room'); if (room && !rooms.includes(room)) rooms.push(room);
    const s = mkSession(P, { sheet: sh.name, row: r, day, shift, room, cls: g('cls'), subj: course, gv: g('gv'), col: { cls: m.cls ?? -1, subj: m.course, gv: m.gv ?? -1 }, splitGroups: false, weeks: g('weeks') ? parseWeeks(g('weeks')) : null });
    s.id = sh.name + '!R' + (r + 1);
    s.code = g('code'); s.per = per;
    sessions.push(s);
  }
  return { sessions, rooms, shiftsSeen: [] };
}

/* Đoán Thứ Hai của tuần 1 từ các ngày ghi trong file (ngày phải khớp thứ của buổi học) */
function guessW1(P, sessions) {
  const cands = [];
  for (const s of sessions) {
    const ds = [].concat(s.from ? [s.from] : [], s.only || [], s.online || [], ...(s.info || []).map(n => datesIn(P, n)));
    for (const d of ds) if (thuOf(d) === s.day) cands.push(addDays(d, -(s.day - 2)));
  }
  if (!cands.length) return null;
  cands.sort();
  return { w1: cands[0], dates: uniq(cands).length, n: cands.length };
}
C.guessW1 = guessW1;

/* Nhập file: trả về đối tượng nhập (chưa ghi vào hồ sơ) */
function importWorkbook(P, XLSX, wb, fileName) {
  const det = detectWorkbook(XLSX, wb);
  if (det.kind === 'unknown') return { kind: 'unknown', error: 'Không nhận ra cấu trúc bảng. Công cụ cần một bảng có cột Phòng và các ca (Sáng, Chiều…), hoặc một danh sách có cột Môn, Lớp, Thứ.' };
  const r = det.kind === 'grid' ? buildFromGrid(P, det, fileName) : buildFromList(P, det);
  const nw = fold(String(fileName || '') + ' ' + (det.sheets[0].rows.slice(0, 3).flat().join(' '))).match(/(\d+)\s*tuan/);
  return { kind: det.kind, det, fileName, ...r, weeksGuess: nw ? +nw[1] : null };
}
C.importWorkbook = importWorkbook;

/* Ghi kết quả nhập vào hồ sơ */
function applyImport(P, imp, b64) {
  const keepManual = P.sessions.filter(s => s.manual);
  if (imp.kind === 'grid' && imp.shiftsSeen.length) {
    imp.shiftsSeen.forEach((x, i) => {
      if (!P.shifts[i]) P.shifts[i] = { name: x.name, start: x.start, end: x.end, periods: +P.info.periodsPerShift || 4 };
      else { P.shifts[i].name = x.name || P.shifts[i].name; if (x.start) P.shifts[i].start = x.start; if (x.end) P.shifts[i].end = x.end; P.shifts[i].fromFile = true; }
    });
  }
  if (imp.weeksGuess && imp.kind === 'grid') { P.cal.nWeeks = imp.weeksGuess; if (P.cal.blocks.length === 1) P.cal.blocks[0].to = imp.weeksGuess; }
  if (!P.cal.w1 || P.cal.w1Guess) { const g = guessW1(P, imp.sessions); if (g) { P.cal.w1 = g.w1; P.cal.w1Guess = true; } }
  refreshHolidays(P);
  for (const room of imp.rooms) if (!P.rooms[room]) P.rooms[room] = guessRoom(room);
  const oldIds = new Set(P.sessions.map(s => s.id));
  P.sessions = imp.sessions.concat(keepManual);
  const ids = new Set(P.sessions.map(s => s.id));
  for (const k of Object.keys(P.asg)) if (!ids.has(k)) delete P.asg[k];
  // phân công có sẵn trong file (cột GV) được giữ làm ghi chú
  P.src = { fileName: imp.fileName, kind: imp.kind, b64: b64 || null, at: new Date().toISOString(), sheets: imp.det.sheets.map(s => ({ name: s.name, g: s.g ? { headerRow: s.g.headerRow, subRow: s.g.subRow, roomCol: s.g.roomCol, day: s.g.day, blocks: s.g.blocks } : null, l: s.l || null })) };
  P.importOK = false;
  finalizeSessions(P);
  for (const k of Object.keys(P.merges.ask)) if (!askList(P).some(a => a.key === k)) { /* giữ quyết định cũ */ }
  return { replaced: oldIds.size };
}
C.applyImport = applyImport;

function guessRoom(name) {
  const f = fold(name);
  if (/lms|online|truc tuyen/.test(f)) return { type: 'lms', clash: false };
  if (/ngoai troi/.test(f)) return { type: 'ngoai', clash: false };
  if (/may|tin hoc/.test(f)) return { type: 'may', clash: true };
  if (/\bhh\b|hinh hoa/.test(f)) return { type: 'hh', clash: true };
  if (/xuong|cn may|\bcn\b/.test(f)) return { type: 'xuong', clash: true };
  return { type: 'lt', clash: true };
}

/* tính tuần học, môn học cho từng buổi */
function finalizeSessions(P) {
  const all = blockWeeks(P, 0).length ? blockWeeks(P, 0) : range(1, P.cal.nWeeks || 1);
  for (const s of P.sessions) {
    if (s.self) continue;
    if (!s.weeksUser) {
      let ws = s.weeks && s.weeks.length && P.src && P.src.kind === 'list' ? s.weeks.slice() : all.slice();
      if (s.shiftW) ws = ws.map(w => w + s.shiftW);
      if (s.from && P.cal.w1) { const w0 = weekOf(P, s.from); ws = ws.filter(w => w >= w0); }
      if (s.only && P.cal.w1) ws = uniq(s.only.map(d => weekOf(P, d)));
      s.weeks = ws;
    }
    s.ck = courseKey(P, s.name);
  }
  ensureCourses(P);
}
C.finalizeSessions = finalizeSessions;

/* ============ môn học, gộp tên ============ */
const ckRaw = name => low(name).replace(/[“”"]/g, '').replace(/\s*&\s*/g, ' & ');
function courseKey(P, name) { let k = ckRaw(name), n = 0; while (P.merges.course[k] && n++ < 10) k = P.merges.course[k]; return k; }
C.courseKey = courseKey;
function ensureCourses(P) {
  const seen = new Map();
  for (const s of P.sessions) {
    if (!s.ck || s.mode === 'event' || s.excluded) continue;
    const m = seen.get(s.ck) || new Map(); m.set(s.name, (m.get(s.name) || 0) + 1); seen.set(s.ck, m);
  }
  for (const [k, m] of seen) {
    const name = [...m.entries()].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)[0][0];
    if (!P.courses[k]) {
      const type = guessType(name), nGV = type === 'da' ? (+P.rules.nDA || 3) : 1;
      P.courses[k] = { name, type, nGV, split: 'auto', depts: P.depts.length === 1 ? [P.depts[0]] : [] };
    } else if (!P.courses[k].userName) P.courses[k].name = name;
  }
}
C.ensureCourses = ensureCourses;
/* chỉ một nhóm chuyên môn/bộ môn: mọi môn và mọi GV chưa gán thuộc nhóm đó */
function applySingleDept(P) {
  if (P.depts.length !== 1) return;
  const d = P.depts[0];
  for (const c of Object.values(P.courses)) if (!c.depts.length) c.depts = [d];
  for (const t of P.teachers) if (!t.depts.length) t.depts = [d];
}
C.applySingleDept = applySingleDept;
function splitOf(P, c, s) {
  if (c.split && c.split !== 'auto') return c.split;
  if (['da', 'st', 'th'].includes(c.type) && s && groupsOf(s).length > 1) return 'nhom';
  return (+c.nGV || 1) > 1 ? 'cung' : 'tuan';
}
C.splitOf = splitOf;
function autoSplit(P, c) {
  if (['da', 'st', 'th'].includes(c.type) && P.sessions.some(s => s.ck === Object.keys(P.courses).find(k => P.courses[k] === c) && groupsOf(s).length > 1)) return 'nhom';
  return (+c.nGV || 1) > 1 ? 'cung' : 'tuan';
}
C.autoSplit = autoSplit;
const SPLIT_NAME = { tuan: 'Theo tuần', cung: 'Cùng buổi', nhom: 'Theo nhóm' };
C.SPLIT_NAME = SPLIT_NAME;

/* nhóm của một buổi (sau khi gộp tên nhóm) */
function groupsOf(s, P) {
  const r = [];
  for (const p of s.parts || []) {
    if (p.groups.length) for (const g of p.groups) r.push(p.base + ' ' + groupName(P, p.base, g));
  }
  return r;
}
function groupName(P, base, g) { const k = base + '|' + g; return P && P.merges && P.merges.group[k] ? P.merges.group[k] : g; }
C.groupsOf = groupsOf; C.groupName = groupName;
function clsLabel(s, P) {
  if (!s.parts || !s.parts.length) return s.cls || '';
  return s.parts.map(p => p.base + (p.groups.length ? ' nhóm ' + p.groups.map(g => groupName(P, p.base, g)).join(', ') : '')).join(' + ');
}
C.clsLabel = clsLabel;
function basesOf(s) { return (s.parts || []).map(p => p.base); }
C.basesOf = basesOf;

/* Các câu hỏi xác nhận (gộp tên môn, gộp nhóm) */
function askList(P) {
  const out = [];
  const names = new Map(); // key -> {name, n}
  for (const s of P.sessions) { if (s.manual) continue; const k = ckRaw(s.name); const x = names.get(k) || { name: s.name, n: 0 }; x.n++; names.set(k, x); }
  const keys = [...names.keys()];
  for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
    const a = keys[i], b = keys[j], A = names.get(a), B = names.get(b);
    let why = '';
    if (fold(a) === fold(b)) why = 'dấu';
    else if (abbrevOf(A.name, B.name) || abbrevOf(B.name, A.name)) why = 'viết tắt';
    if (!why) continue;
    // tên chuẩn: tên đầy đủ (không viết tắt) hoặc tên dùng nhiều hơn
    let to = b, from = a;
    if (why === 'viết tắt') { if (abbrevOf(B.name, A.name)) { to = a; from = b; } }
    else if (A.n > B.n || (A.n === B.n && a < b)) { to = a; from = b; }
    const key = 'c|' + [a, b].sort().join('|');
    out.push({ key, kind: 'course', from, to, fromName: names.get(from).name, toName: names.get(to).name, why, q: why === 'viết tắt' ? `“${names.get(from).name}” là viết tắt của “${names.get(to).name}”?` : `“${names.get(from).name}” và “${names.get(to).name}”: gộp thành một môn?` });
  }
  // nhóm: '1' và 'N1' trong cùng lớp
  const gs = new Map();
  for (const s of P.sessions) for (const p of s.parts || []) for (const g of p.groups) { const set = gs.get(p.base) || new Set(); set.add(g); gs.set(p.base, set); }
  for (const s of P.sessions) for (const p of s.parts || []) if (!p.groups.length) { /* lớp viết liền số: K34KT1 */ }
  for (const [base, set] of gs) {
    for (const g of set) {
      const m = g.match(/^[A-Za-z]+(\d+)$/); if (!m || !set.has(m[1])) continue;
      const key = 'g|' + base + '|' + g;
      out.push({ key, kind: 'group', base, from: g, to: m[1], q: `“${base}${m[1]}” và “${base}${g}” có phải cùng một nhóm?` });
    }
  }
  return out;
}
C.askList = askList;
function abbrevOf(shortName, longName) {
  const s = norm(shortName).split(' '), l = norm(longName).split(' ');
  const ab = s[0]; if (!/^[A-ZĐ]{2,4}$/.test(ab)) return false;
  for (let k = 2; k <= 4; k++) {
    if (l.length < k) break;
    const ini = l.slice(0, k).map(w => w[0]).join('').toUpperCase();
    if (fold(ini) === fold(ab) && fold(l.slice(k).join(' ')) === fold(s.slice(1).join(' '))) return true;
  }
  return false;
}
function answerAsk(P, a, ans) {
  P.merges.ask[a.key] = ans;
  if (a.kind === 'course') { if (ans === 'gop') P.merges.course[a.from] = a.to; else delete P.merges.course[a.from]; }
  if (a.kind === 'group') { const k = a.base + '|' + a.from; if (ans === 'gop') P.merges.group[k] = a.to; else delete P.merges.group[k]; }
  finalizeSessions(P);
  // xoá môn không còn buổi nào
  const used = new Set(P.sessions.map(s => s.ck));
  for (const k of Object.keys(P.courses)) if (!used.has(k) && !P.courses[k].manual) delete P.courses[k];
}
C.answerAsk = answerAsk;

function pendingImport(P) {
  const rev = P.sessions.filter(s => s.flag && !s.resolved).length;
  const ask = askList(P).filter(a => !P.merges.ask[a.key]).length;
  return { rev, ask, total: rev + ask };
}
C.pendingImport = pendingImport;

/* ============ ngày học thật của một buổi ============ */
function activeWeeks(P, s, weeksFilter) {
  if (s.excluded || s.self) return [];
  const off = offWeeks(P);
  let ws = (s.weeks || []).filter(w => !off.includes(w));
  if (weeksFilter) ws = ws.filter(w => weeksFilter.includes(w));
  return ws;
}
C.activeWeeks = activeWeeks;
/* trả về [{w, date, hol}] */
function datesOf(P, s, weeksFilter) {
  return activeWeeks(P, s, weeksFilter).map(w => { const date = dateOf(P, w, s.day); return { w, date, hol: holidayOf(P, date) }; });
}
C.datesOf = datesOf;

/* ============ giảng viên ============ */
function newTeacher(P, o = {}) {
  let i = P.teachers.length + 1, id; do { id = 't' + (i++); } while (P.teachers.some(t => t.id === id));
  return Object.assign({ id, full: '', deg: '', name: '', depts: P.depts.length ? [P.depts[0]] : [], ext: false, org: '', special: 'duoc', chair: false, onlyDA: false, ownDept: false, bal: true, adj: 'giu', target: '', noShift: [] }, o);
}
C.newTeacher = newTeacher;
const tName = t => t ? (t.name || lastName(t.full) || t.id) : '?';
function lastName(full) { const w = norm(full).split(' '); return w.length > 1 ? w.slice(-1)[0] : w[0] || ''; }
const tFull = t => t ? ((t.deg ? t.deg + ' ' : '') + (t.full || t.name)) : '';
C.tName = tName; C.tFull = tFull;
function isSpecial(P, base) {
  if (P.special.marked[base]) return true;
  const pat = norm(P.special.pattern); if (!pat) return false;
  return pat.split(/[,;]+/).map(norm).filter(Boolean).some(x => base.includes(x));
}
C.isSpecial = isSpecial;
const sessSpecial = (P, s) => basesOf(s).some(b => isSpecial(P, b));
C.sessSpecial = sessSpecial;
const permOf = (P, tid, ck) => P.perm[tid + '|' + ck] || 'duoc';
C.permOf = permOf;
/* trợ giảng đi theo GV chính ở một môn cụ thể */
function tasOf(P, tid, ck) { return (P.tas || []).filter(p => p.main === tid && p.ck === ck && p.ta && p.ta !== tid); }
C.tasOf = tasOf;
function courseOf(P, s) { return P.courses[s.ck] || { name: s.name, type: 'lt', nGV: 1, split: 'auto', depts: [] }; }
C.courseOf = courseOf;
const deptSess = (P, dept) => P.sessions.filter(s => !s.excluded && s.mode !== 'event' && inDept(P, s, dept));
function inDept(P, s, dept) { const c = P.courses[s.ck]; if (!c) return !!s.self; if (!dept || dept === '*') return true; return c.depts.includes(dept); }
C.deptSess = deptSess; C.inDept = inDept;

/* ============ phân công và tải giờ ============ */
/* một "đơn vị" là cả buổi, hoặc từng nhóm nếu chia theo nhóm */
function unitsOf(P, s) { const c = courseOf(P, s); if (splitOf(P, c, s) === 'nhom') { const g = groupsOf(s, P); if (g.length > 1) return g; } return ['*']; }
C.unitsOf = unitsOf;
function needOf(P, s) { const c = courseOf(P, s); return Math.max(1, +c.nGV || 1); }
C.needOf = needOf;
function shareOf(P, s) { if (P.share[s.id]) return P.share[s.id]; const c = courseOf(P, s); const r = P.conv.rows[c.type]; return (r && r.share) || (c.type === 'da' || c.type === 'st' ? 'deu' : 'tuan'); }
C.shareOf = shareOf;
const periodsOf = (P, s) => s.self ? (+s.periods || 0) : (+((P.shifts[s.shift] || {}).periods) || 0);
C.periodsOf = periodsOf;
function covering(P, s, w, unit) {
  return (P.asg[s.id] || []).filter(a => (!a.weeks || !a.weeks.length || a.weeks.includes(w)) && (unit === '*' || !a.group || a.group === unit));
}
C.covering = covering;
function coefOf(P, s) {
  if (!P.conv.on) return 1;
  const c = courseOf(P, s), r = P.conv.rows[c.type] || { k: 1 };
  return (+r.k || 1) * (s.mode === 'online' ? (+P.conv.online || 1) : 1);
}

/* Phân tích toàn bộ: tải, vi phạm, chỗ thiếu */
function analyze(P, opt = {}) {
  const weeksF = opt.weeks || null, dept = opt.dept || '*';
  const TM = new Map(P.teachers.map(t => [t.id, t]));
  const A = { taLoad: new Map(), load: new Map(), conv: new Map(), byType: new Map(), byCourse: new Map(), byBlock: new Map(), nSess: new Map(), occ: new Map(), dayLoad: new Map(), iss: [], miss: 0, holHits: [], sessReal: 0, demand: 0, slots: new Map() };
  const add = (m, k, v) => m.set(k, (m.get(k) || 0) + v);
  const addIn = (m, k, k2, v) => { let x = m.get(k); if (!x) m.set(k, x = new Map()); x.set(k2, (x.get(k2) || 0) + v); };
  const blockOfW = w => { const i = P.cal.blocks.findIndex(b => w >= b.from && w <= b.to); return i < 0 ? '?' : i; };
  for (const s of P.sessions) {
    if (s.excluded || s.mode === 'event') continue;
    const c = courseOf(P, s), mine = inDept(P, s, dept), asg = P.asg[s.id] || [];
    if (!mine && !asg.length) continue;
    const per = periodsOf(P, s), share = shareOf(P, s), units = unitsOf(P, s), need = needOf(P, s), k = coefOf(P, s);
    if (s.self) {
      const ts = asg.map(a => a.t); const each = ts.length ? (share === 'tuan' ? per : per / ts.length) : 0;
      for (const id of ts) { add(A.load, id, each); add(A.conv, id, each * k); addIn(A.byType, id, c.type, each); addIn(A.byCourse, id, s.ck, each); addIn(A.byBlock, id, 'tự xếp', each); add(A.nSess, id, 1); }
      if (mine) { A.demand += per; if (!ts.length) { A.miss++; A.iss.push({ l: 'miss', s: s.id, msg: c.name + ' (GV tự xếp lịch) chưa có GV' }); } }
      continue;
    }
    const counted = new Set();
    for (const { w, date, hol } of datesOf(P, s, weeksF)) {
      if (hol) { if (mine) A.holHits.push({ s: s.id, w, date, hol }); continue; }
      if (mine) A.sessReal++;
      for (const u of units) {
        const cov = covering(P, s, w, u);
        if (mine) { A.demand += share === 'tuan' ? per * need : per; }
        if (mine && cov.length < need) { A.miss += need - cov.length; const key = s.id + '|' + u; A.slots.set(key, (A.slots.get(key) || 0) + 1); }
        let wsum = 0; for (const a of cov) wsum += share === 'vaitro' ? (+P.ratio[s.id + '|' + a.t] || 1) : 1;
        for (const a of cov) {
          const portion = share === 'tuan' ? per : per * (share === 'vaitro' ? (+P.ratio[s.id + '|' + a.t] || 1) : 1) / (wsum || 1);
          add(A.load, a.t, portion); add(A.conv, a.t, portion * k); addIn(A.byType, a.t, c.type, portion); addIn(A.byCourse, a.t, s.ck, portion); addIn(A.byBlock, a.t, blockOfW(w), portion);
          counted.add(a.t);
          // chiếm chỗ theo thời gian (GV có mặt cả ca, dù chia giờ)
          const ok = date + '|' + s.shift, key = a.t + '|' + ok;
          let arr = A.occ.get(key); if (!arr) A.occ.set(key, arr = []); if (!arr.includes(s.id)) arr.push(s.id);
          const dk = a.t + '|' + date; let dd = A.dayLoad.get(dk); if (!dd) A.dayLoad.set(dk, dd = new Map()); dd.set(s.shift, per);
          for (const p of tasOf(P, a.t, s.ck)) {
            const tk = p.ta + '|' + ok; let ta = A.occ.get(tk); if (!ta) A.occ.set(tk, ta = []); if (!ta.includes(s.id)) ta.push(s.id);
            const tdk = p.ta + '|' + date; let td = A.dayLoad.get(tdk); if (!td) A.dayLoad.set(tdk, td = new Map()); td.set(s.shift, per);
            add(A.taLoad, p.ta, per); if (+p.rate > 0) { add(A.load, p.ta, portion * p.rate); add(A.conv, p.ta, portion * p.rate * k); }
          }
        }
      }
    }
    for (const id of counted) add(A.nSess, id, 1);
  }
  for (const [k, v] of A.slots) { const [sid, u] = k.split('|'); const s = P.sessions.find(x => x.id === sid); A.iss.push({ l: 'miss', s: sid, msg: sessTitle(P, s) + (u !== '*' ? ' · ' + u : '') + ': thiếu GV ở ' + v + ' buổi' }); }
  // trùng giờ
  const clash = new Map();
  for (const [key, arr] of A.occ) if (arr.length > 1) { const [tid, date, sh] = key.split('|'); const g = tid + '|' + thuOf(date) + '|' + sh + '|' + arr.slice().sort().join(','); const x = clash.get(g) || { tid, sh: +sh, arr, dates: [] }; x.dates.push(date); clash.set(g, x); }
  for (const x of clash.values()) A.iss.push({ l: 'bad', t: x.tid, s: x.arr[0], ss: x.arr, msg: tName(TM.get(x.tid)) + ' trùng giờ ' + thuName(thuOf(x.dates[0])) + ' ca ' + shiftLabel(P, x.sh).toLowerCase() + ' (' + (x.dates.length > 3 ? x.dates.length + ' tuần, từ ' + dm(x.dates.sort()[0]) : x.dates.sort().map(dm).join(', ')) + '): ' + x.arr.map(id => sessShort(P, P.sessions.find(q => q.id === id))).join(' và ') });
  // vượt tiết trong ngày
  const mx = dayMax(P);
  const over = new Map();
  for (const [k, m] of A.dayLoad) { const tot = [...m.values()].reduce((a, b) => a + b, 0); if (tot > mx) { const [tid, date] = k.split('|'); const g = tid + '|' + thuOf(date) + '|' + tot; const x = over.get(g) || { tid, tot, dates: [] }; x.dates.push(date); over.set(g, x); } }
  for (const x of over.values()) A.iss.push({ l: 'bad', t: x.tid, msg: tName(TM.get(x.tid)) + ' dạy ' + x.tot + ' tiết ' + thuName(thuOf(x.dates[0])) + ' (' + (x.dates.length > 3 ? x.dates.length + ' tuần, từ ' + dm(x.dates.sort()[0]) : x.dates.sort().map(dm).join(', ')) + '), vượt mức ' + mx + ' tiết một ngày', dates: x.dates });
  // luật theo GV
  for (const s of P.sessions) {
    const asg = P.asg[s.id]; if (!asg || !asg.length || s.excluded) continue;
    const c = courseOf(P, s), sp = sessSpecial(P, s);
    for (const a of asg) {
      const t = TM.get(a.t); if (!t) { A.iss.push({ l: 'bad', s: s.id, msg: sessTitle(P, s) + ': GV không còn trong danh mục' }); continue; }
      for (const why of ruleBreaks(P, t, s, c, sp, a)) A.iss.push({ l: why.l, t: t.id, s: s.id, msg: tName(t) + ' · ' + sessShort(P, s) + ': ' + why.m });
    }
    if (c.type === 'da' && asg.length > 1) for (const [x, y] of P.pairs) if (asg.some(a => a.t === x) && asg.some(a => a.t === y)) A.iss.push({ l: 'bad', s: s.id, msg: tName(TM.get(x)) + ' và ' + tName(TM.get(y)) + ' không dạy chung một lớp đồ án: ' + sessShort(P, s) });
    if (sp && c.type === 'da' && asg.length) { const ch = asg.find(a => a.role === 'chu'); if (!ch) A.iss.push({ l: 'warn', s: s.id, msg: sessShort(P, s) + ': chưa chọn người chủ trì' }); else if (!(TM.get(ch.t) || {}).chair) A.iss.push({ l: 'warn', s: s.id, msg: sessShort(P, s) + ': người chủ trì chưa được đánh dấu “Được chủ trì ' + low(P.special.name) + '”' }); }
  }
  // số lớp của một môn lý thuyết mỗi GV
  A.clsBy = new Map();
  for (const s of P.sessions) { if (s.excluded || s.mode === 'event') continue; for (const a of P.asg[s.id] || []) { const k = a.t + '|' + s.ck; let x = A.clsBy.get(k); if (!x) A.clsBy.set(k, x = new Set()); x.add(classKey(P, s)); } }
  const cap = ltCap(P);
  if (cap) for (const [k, set] of A.clsBy) { const [tid, ck] = k.split('|'); const c = P.courses[ck]; if (c && c.type === 'lt' && set.size > cap) A.iss.push({ l: 'bad', t: tid, msg: tName(TM.get(tid)) + ' dạy ' + set.size + ' lớp ' + c.name + ', quá ' + cap + ' lớp một môn lý thuyết' }); }
  for (const h of A.holHits) { /* thông tin */ }
  A.bad = A.iss.filter(i => i.l === 'bad').length; A.warn = A.iss.filter(i => i.l === 'warn').length;
  return A;
}
C.analyze = analyze;

function ruleBreaks(P, t, s, c, sp, a) {
  const r = [];
  if (permOf(P, t.id, s.ck) === 'cam') r.push({ l: 'bad', m: 'không được dạy môn này' });
  if (t.onlyDA && c.type !== 'da') r.push({ l: 'bad', m: 'chỉ dạy đồ án' });
  if (t.ownDept && c.depts.length && t.depts.length && !t.depts.some(d => c.depts.includes(d))) r.push({ l: 'bad', m: 'chỉ dạy môn của bộ môn mình' });
  if (sp && t.special === 'khong') r.push({ l: 'bad', m: 'không dạy ' + low(P.special.name) });
  if (!s.self && (t.noShift || []).includes(s.shift) && c.type === 'lt' && s.mode !== 'online') r.push({ l: 'warn', m: 'không dạy ca ' + shiftLabel(P, s.shift).toLowerCase() });
  return r;
}
C.ruleBreaks = ruleBreaks;

function classKey(P, s) { return s.ck + '#' + fold(clsLabel(s, P)); }
C.classKey = classKey;
/* khoá "kinh nghiệm": theo tên môn và tên lớp, để dùng được giữa hai học kỳ */
function expKey(P, s) { return fold(courseOf(P, s).name) + '#' + fold(clsLabel(s, P)); }
C.expKey = expKey;
const ltCap = P => +P.rules.maxLT > 0 ? +P.rules.maxLT : 0;
C.ltCap = ltCap;
function sessTitle(P, s) { if (!s) return '?'; return s.self ? courseOf(P, s).name + ' · ' + clsLabel(s, P) : thuName(s.day) + ' · ' + shiftLabel(P, s.shift) + ' · ' + s.room + ' · ' + courseOf(P, s).name; }
function sessShort(P, s) { if (!s) return '?'; return courseOf(P, s).name + ' ' + (s.parts && s.parts.length ? s.parts.map(p => p.base).join('+') : s.cls) + (s.self ? '' : ' (' + thuShort(s.day) + ' ' + shiftLabel(P, s.shift).toLowerCase() + ')'); }
C.sessTitle = sessTitle; C.sessShort = sessShort;

/* GV có rảnh và được dạy buổi s (ở các tuần ws) không; trả về lý do nếu không */
function canTake(P, A, t, s, ws, opt = {}) {
  const c = courseOf(P, s), sp = sessSpecial(P, s), why = [];
  for (const b of ruleBreaks(P, t, s, c, sp, {})) if (b.l === 'bad' || opt.strict) why.push(b.m);
  if (s.self) return why;
  const mx = dayMax(P), per = periodsOf(P, s);
  for (const { w, date, hol } of datesOf(P, s)) {
    if (hol || (ws && !ws.includes(w))) continue;
    const occ = A.occ.get(t.id + '|' + date + '|' + s.shift);
    if (occ && occ.some(id => id !== s.id)) { why.push('trùng giờ ' + dm(date) + ' (' + occ.filter(id => id !== s.id).map(id => sessShort(P, P.sessions.find(x => x.id === id))).join(', ') + ')'); break; }
    const dl = A.dayLoad.get(t.id + '|' + date); const cur = dl ? [...dl.entries()].filter(([k]) => +k !== +s.shift).reduce((x, [, v]) => x + v, 0) : 0;
    if (cur + per > mx) { why.push('ngày ' + dm(date) + ' đã dạy ' + cur + ' tiết, thêm buổi này sẽ vượt ' + mx); break; }
    let taBad = false;
    for (const p of tasOf(P, t.id, s.ck)) {
      const o2 = A.occ.get(p.ta + '|' + date + '|' + s.shift); if (o2 && o2.some(id => id !== s.id)) { why.push('trợ giảng ' + tName(P.teachers.find(q => q.id === p.ta)) + ' trùng giờ ' + dm(date)); taBad = true; break; }
      const d2 = A.dayLoad.get(p.ta + '|' + date); const c2 = d2 ? [...d2.entries()].filter(([k]) => +k !== +s.shift).reduce((x, [, v]) => x + v, 0) : 0;
      if (c2 + per > mx) { why.push('trợ giảng ' + tName(P.teachers.find(q => q.id === p.ta)) + ' vượt ' + mx + ' tiết ngày ' + dm(date)); taBad = true; break; }
    }
    if (taBad) break;
  }
  if (c.type === 'da') for (const [x, y] of P.pairs) { const o = x === t.id ? y : y === t.id ? x : null; if (o && (P.asg[s.id] || []).some(a => a.t === o)) why.push('không dạy chung với ' + tName(P.teachers.find(q => q.id === o))); }
  const cap = ltCap(P);
  if (cap && c.type === 'lt' && A.clsBy) { const set = A.clsBy.get(t.id + '|' + s.ck) || new Set(); if (!set.has(classKey(P, s)) && set.size >= cap) why.push('đã dạy ' + set.size + ' lớp môn này'); }
  return why;
}
C.canTake = canTake;

/* Mức phù hợp của GV t với buổi s, theo cách làm của bản HUCE:
   ok = rảnh và được dạy; warn = được nhưng là ngoại lệ; bad = trùng giờ, vượt tiết/ngày hoặc phạm luật.
   freeW: các tuần GV không bị trùng giờ hay vượt tiết (để gán dạy một phần các tuần). */
function fitOf(P, A, t, s, opt = {}) {
  const list = (P.asg[s.id] || []).filter((a, i) => i !== opt.skip);
  if (list.some(a => a.t === t.id)) return { l: 'in', why: ['Đã có trong buổi này'], why2: [], freeW: [], time: false, load: A.load.get(t.id) || 0 };
  const c = courseOf(P, s), sp = sessSpecial(P, s), why = [], why2 = [];
  for (const b of ruleBreaks(P, t, s, c, sp, {})) (b.l === 'bad' ? why : why2).push(b.m.charAt(0).toUpperCase() + b.m.slice(1));
  if (c.depts.length && t.depts.length && !t.depts.some(d => c.depts.includes(d))) why2.push('Khác bộ môn (' + t.depts.join(', ') + ')');
  if (sp && c.type === 'da' && !t.chair && !list.some(a => a.role === 'chu')) why2.push('Chưa được chủ trì ' + low(P.special.name));
  if (c.type === 'da') for (const [x, y] of P.pairs) { const o = x === t.id ? y : y === t.id ? x : null; if (o && list.some(a => a.t === o)) why.push('Không dạy chung với ' + tName(P.teachers.find(q => q.id === o))); }
  const cap = ltCap(P);
  if (cap && c.type === 'lt' && A.clsBy) { const set = A.clsBy.get(t.id + '|' + s.ck) || new Set(); if (!set.has(classKey(P, s)) && set.size >= cap) why.push('Đã dạy ' + set.size + ' lớp môn này (tối đa ' + cap + ')'); }
  const freeW = [], clash = new Map(), over = [], taClash = []; let act = 0;
  const mx = dayMax(P), per = periodsOf(P, s);
  if (!s.self) for (const { w, date, hol } of datesOf(P, s)) {
    if (hol) continue; act++;
    let bad = false;
    const occ = (A.occ.get(t.id + '|' + date + '|' + s.shift) || []).filter(id => id !== s.id);
    for (const id of occ) { const x = clash.get(id) || []; x.push(w); clash.set(id, x); bad = true; }
    const dl = A.dayLoad.get(t.id + '|' + date); const cur = dl ? [...dl.entries()].filter(([k]) => +k !== +s.shift).reduce((x, [, v]) => x + v, 0) : 0;
    if (!occ.length && cur + per > mx) { over.push(date); bad = true; }
    for (const p of tasOf(P, t.id, s.ck)) {
      const o2 = (A.occ.get(p.ta + '|' + date + '|' + s.shift) || []).filter(id => id !== s.id);
      const d2 = A.dayLoad.get(p.ta + '|' + date); const c2 = d2 ? [...d2.entries()].filter(([k]) => +k !== +s.shift).reduce((x, [, v]) => x + v, 0) : 0;
      if (o2.length || c2 + per > mx) { taClash.push(tName(P.teachers.find(q => q.id === p.ta)) + ' ' + dm(date)); bad = true; }
    }
    if (!bad) freeW.push(w);
  }
  for (const [id, ws] of clash) { const o = P.sessions.find(q => q.id === id); why.push('Trùng giờ ' + sessShort(P, o) + (ws.length >= act ? ' (cả ' + ws.length + ' tuần)' : ' (tuần ' + fmtWeeks(ws) + ')')); }
  if (over.length) why.push('Vượt ' + mx + ' tiết/ngày (' + over.slice(0, 3).map(dm).join(', ') + (over.length > 3 ? '… ' + over.length + ' ngày' : '') + ')');
  if (taClash.length) why.push('Trợ giảng bận: ' + uniq(taClash).slice(0, 3).join(', ') + (taClash.length > 3 ? '…' : ''));
  const need = needOf(P, s), share = shareOf(P, s);
  const add = s.self ? per : act * (share === 'tuan' ? per : per / Math.max(1, need));
  return { l: why.length ? 'bad' : why2.length ? 'warn' : 'ok', why: uniq(why), why2: uniq(why2), freeW, time: clash.size > 0 || over.length > 0 || taClash.length > 0, ruleBad: why.length - clash.size - (over.length ? 1 : 0) > 0, load: (A.load.get(t.id) || 0), after: (A.load.get(t.id) || 0) + add };
}
C.fitOf = fitOf;

/* ============ tải mục tiêu ============ */
const F_ADJ = { giam: .88, giu: 1, tang: 1.12 };
function targets(P, A) {
  const m = new Map(); let rest = A.demand, fs = 0;
  for (const t of P.teachers) {
    if (+t.target > 0) { m.set(t.id, +t.target); rest -= +t.target; continue; }
    if (t.bal === false || t.ext || t.ta) { rest -= A.load.get(t.id) || 0; continue; }
    fs += F_ADJ[t.adj] || 1;
  }
  const base = fs ? Math.max(0, rest) / fs : 0;
  for (const t of P.teachers) if (!m.has(t.id) && t.bal !== false && !t.ext && !t.ta) m.set(t.id, base * (F_ADJ[t.adj] || 1));
  return m;
}
C.targets = targets;
/* tải mục tiêu theo từng bộ môn (cân tải trong bộ môn): GV thuộc nhiều bộ môn nhận phần chia đều */
function targetsDept(P, A) {
  if ((P.depts || []).length <= 1) return targets(P, A);
  const m = new Map(), F = t => F_ADJ[t.adj] || 1, free = t => !(+t.target > 0) && t.bal !== false && !t.ext && !t.ta;
  for (const t of P.teachers) if (+t.target > 0) m.set(t.id, +t.target);
  for (const d of P.depts) {
    const Ad = analyze(P, { dept: d }); let rest = Ad.demand, fs = 0;
    const mem = P.teachers.filter(t => t.depts.includes(d));
    for (const t of mem) { const k = 1 / Math.max(1, t.depts.length); if (+t.target > 0) rest -= +t.target * k; else if (!free(t)) rest -= (Ad.load.get(t.id) || 0); else fs += F(t) * k; }
    const base = fs ? Math.max(0, rest) / fs : 0;
    for (const t of mem) if (free(t)) m.set(t.id, (m.get(t.id) || 0) + base * F(t) / Math.max(1, t.depts.length));
  }
  for (const t of P.teachers) if (free(t) && !t.depts.length && !m.has(t.id)) m.set(t.id, 0);
  return m;
}
C.targetsDept = targetsDept;

/* ============ gợi ý tự động ============ */
function rng(seed) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 1e6) / 1e6; }; }
function autoAssign(P, opt = {}) {
  const dept = opt.dept || '*', fillOnly = !!opt.fillOnly, iters = opt.iters || 24;
  const sess = deptSess(P, dept).filter(s => !P.lock[s.id]);
  const keep = JSON.stringify(P.asg);
  const cand = s => { const c = courseOf(P, s); return P.teachers.filter(t => !t.ta && (!c.depts.length || !t.depts.length || t.depts.some(d => c.depts.includes(d)))); };
  let best = null;
  for (let it = 0; it < iters; it++) {
    P.asg = JSON.parse(keep);
    if (!fillOnly) for (const s of sess) delete P.asg[s.id];
    const rnd = rng(1 + it * 7919 + (opt.seed || 0));
    const order = sess.slice().sort((a, b) => cand(a).length - cand(b).length + (rnd() - .5) * (it ? 6 : 0));
    let A = analyze(P, { dept });
    const tg = targets(P, A);
    for (const s of order) {
      const c = courseOf(P, s), need = needOf(P, s), units = unitsOf(P, s);
      for (const u of units) {
        let cur = (P.asg[s.id] || []).filter(a => u === '*' || a.group === u);
        while (cur.length < need) {
          const ok = cand(s).filter(t => !cur.some(a => a.t === t.id) && !(P.asg[s.id] || []).some(a => a.t === t.id) && !canTake(P, A, t, s, null).length);
          if (!ok.length) break;
          const needChair = c.type === 'da' && sessSpecial(P, s) && !(P.asg[s.id] || []).some(a => a.role === 'chu' && (u === '*' || a.group === u));
          const ex = P.exp && P.exp[expKey(P, s)]; const sc = t => { const L = A.load.get(t.id) || 0, g = tg.get(t.id) || 1; const pm = permOf(P, t.id, s.ck); return (L / Math.max(1, g)) - (pm === 'uu' || pm === 'chu' ? .5 : 0) - (needChair && t.chair ? 2 : 0) - (c.type === 'da' && pm === 'chu' ? .3 : 0) - (ex && ex.includes(fold(t.full || t.name)) ? .4 : 0) + (t.special === 'uu' && sessSpecial(P, s) ? -.3 : 0) + (t.ext ? .3 : 0) + rnd() * (it ? .35 : .01); };
          ok.sort((a, b) => sc(a) - sc(b));
          const t = ok[0], list = P.asg[s.id] || (P.asg[s.id] = []);
          const role = c.type === 'da' && !list.some(a => a.role === 'chu' && (u === '*' || a.group === u)) && (!sessSpecial(P, s) || t.chair) ? 'chu' : (c.type === 'da' ? 'hd' : '');
          list.push({ t: t.id, role, weeks: null, group: u === '*' ? null : u });
          cur.push(list[list.length - 1]);
          quickAdd(P, A, s, t.id, need);
        }
      }
    }
    for (const s of order) { const c = courseOf(P, s), l = P.asg[s.id]; if (c.type !== 'da' || !l || !l.length) continue; for (const u of unitsOf(P, s)) { const g = l.filter(a => u === '*' || a.group === u); if (g.length && !g.some(a => a.role === 'chu')) { const sp = sessSpecial(P, s); const ch = g.find(a => !sp || (P.teachers.find(t => t.id === a.t) || {}).chair) || g[0]; ch.role = 'chu'; } } }
    A = analyze(P, { dept });
    const tg2 = targets(P, A), dev = P.teachers.filter(t => tg2.has(t.id)).map(t => ((A.load.get(t.id) || 0) - tg2.get(t.id)) ** 2);
    const score = A.miss * 1000 + A.bad * 300 + A.warn * 20 + Math.sqrt(dev.reduce((a, b) => a + b, 0) / Math.max(1, dev.length));
    if (!best || score < best.score) best = { score, asg: JSON.stringify(P.asg), miss: A.miss, bad: A.bad };
  }
  P.asg = JSON.parse(best.asg);
  return best;
}
C.autoAssign = autoAssign;
/* cập nhật nhanh chỗ bận và tải sau khi thêm một GV (dùng khi gợi ý tự động) */
function quickAdd(P, A, s, tid, need) {
  const per = periodsOf(P, s), share = shareOf(P, s), portion = share === 'tuan' ? per : per / Math.max(1, need);
  if (A.clsBy) { const k = tid + '|' + s.ck; let x = A.clsBy.get(k); if (!x) A.clsBy.set(k, x = new Set()); x.add(classKey(P, s)); }
  if (s.self) { A.load.set(tid, (A.load.get(tid) || 0) + portion); return; }
  for (const { date, hol } of datesOf(P, s)) {
    if (hol) continue;
    A.load.set(tid, (A.load.get(tid) || 0) + portion);
    const key = tid + '|' + date + '|' + s.shift; let arr = A.occ.get(key); if (!arr) A.occ.set(key, arr = []); if (!arr.includes(s.id)) arr.push(s.id);
    const dk = tid + '|' + date; let dd = A.dayLoad.get(dk); if (!dd) A.dayLoad.set(dk, dd = new Map()); dd.set(s.shift, per);
    for (const p of tasOf(P, tid, s.ck)) { const tk = p.ta + '|' + date + '|' + s.shift; let ta = A.occ.get(tk); if (!ta) A.occ.set(tk, ta = []); if (!ta.includes(s.id)) ta.push(s.id); const tdk = p.ta + '|' + date; let td = A.dayLoad.get(tdk); if (!td) A.dayLoad.set(tdk, td = new Map()); td.set(s.shift, per); }
  }
}

/* ============ xuất trả lại đúng mẫu ============ */
function gvText(P, s, fmt) {
  const list = P.asg[s.id] || []; if (!list.length) return '';
  const TM = new Map(P.teachers.map(t => [t.id, t]));
  const nm = a => { const t = TM.get(a.t); return fmt === 'short' ? tName(t) : tFull(t); };
  const allW = s.weeks || [];
  const byGroup = new Map();
  for (const a of list) { const g = a.group || '*'; if (!byGroup.has(g)) byGroup.set(g, []); byGroup.get(g).push(a); }
  const taT = a => { const l = tasOf(P, a.t, s.ck).map(p => TM.get(p.ta)).filter(Boolean); return l.length ? ' (TG: ' + l.map(t => fmt === 'short' ? tName(t) : tFull(t)).join(', ') + ')' : ''; };
  const one = arr => arr.map(a => nm(a) + taT(a) + (a.weeks && a.weeks.length && a.weeks.length < allW.length ? ' (tuần ' + fmtWeeks(a.weeks) + ')' : '') + (a.role === 'chu' && arr.length > 1 ? ' (chủ trì)' : '')).join(', ');
  if (byGroup.size === 1 && byGroup.has('*')) return one(list);
  return [...byGroup.entries()].map(([g, arr]) => (g === '*' ? '' : g.replace(/^.*\s/, 'N') + ': ') + one(arr)).join('; ');
}
C.gvText = gvText;
/* các ô cần ghi: [{sheet,row,col,value}] (row/col tính từ 0) */
function exportCells(P, fmt) {
  const out = [];
  for (const s of P.sessions) {
    if (s.manual || !s.src || s.src.col.gv == null || s.src.col.gv < 0) continue;
    const v = gvText(P, s, fmt);
    if (v || s.gvRaw) out.push({ sheet: s.src.sheet, row: s.src.row, col: s.src.col.gv, value: v || s.gvRaw });
  }
  return out;
}
C.exportCells = exportCells;

/* ============ lưu / mở ============ */
function serialize(P) { return JSON.stringify(P, null, 1); }
function deserialize(txt) { const o = JSON.parse(txt); if (!o || o.app !== 'xep-tkb-nhieu-truong') throw new Error('Đây không phải file hồ sơ của công cụ này'); return upgrade(o); }
C.serialize = serialize; C.deserialize = deserialize;
/* nhãn học kỳ: "HK2 2026-2027 · Block 1" */
function termLabel(info) { if (!info) return ''; return ('HK' + (info.term || '') + ' ' + (info.year || '') + (info.block ? ' · ' + info.block : '')).trim(); }
function yearOptions(cur) { const y = new Date().getFullYear(), out = []; for (let i = y - 3; i <= y + 2; i++) out.push(i + '-' + (i + 1)); if (cur && !out.includes(cur)) out.unshift(cur); return out; }
C.termLabel = termLabel; C.yearOptions = yearOptions;

if (typeof module !== 'undefined' && module.exports) module.exports = C; else root.TKB = C;
})(typeof window !== 'undefined' ? window : globalThis);
