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
   ${hol.length ? `<div class="banner"><b>Buổi rơi vào ngày nghỉ lễ:</b> <span>${holSummary(hol)}. Các buổi này không tính giờ.</span></div>` : ''}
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
     <span class="sub">${esc(t.deg ? t.deg + ' ' : '')}${esc(t.full || '')}${t.ext ? ' · thỉnh giảng' : g ? ' · mục tiêu ~' + Math.round(g) : ''}${t.depts.length && S.depts.length > 1 ? ' · ' + esc(t.depts.join(', ')) : ''}${S.cal.blocks.length > 1 ? ' · ' + blk(t) : ''}</span></div>`; }).join('') || '<p class="hint">Chưa có giảng viên. Thêm ở bước 4.</p>'}</div>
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
    h += mine.map(([a, i]) => chip(a, i)).join('');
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
  return `<div class="card ${st} ${mine ? 'mine' : ''} ${S.lock[s.id] ? 'lk' : ''} ${C.inDept(S, s, ui.dept) ? '' : 'other'} ${ui.flash === s.id ? 'flash' : ''}" data-s="${esc(s.id)}" style="--cw:${ccolOf(s.ck)}">
   <div class="ct"><b class="cnm">${esc(c.name)}</b>${toolsHTML(s)}</div>
   <div class="cls">${esc(C.clsLabel(s, S))} · ${esc(s.room)}${C.sessSpecial(S, s) ? ' · ' + esc(S.special.name) : ''}</div>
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
  return cov.map(a => `<span class="gvtag ${a.weeks && a.weeks.length && a.weeks.length < (s.weeks || []).length ? 'w2' : ''}">${a.group ? esc(a.group.replace(/^.*\s/, 'N')) + ': ' : ''}${esc(C.tName(tm.get(a.t)))}${a.weeks && a.weeks.length && a.weeks.length < (s.weeks || []).length ? ' · t' + C.fmtWeeks(a.weeks) : ''}${a.role === 'chu' ? ' · chủ trì' : ''}</span>`).join('');
}
function tkbGrid(list, ws, wk, title) {
  const days = S.cal.days, w = wk ? wk[0] : null;
  return `<div class="tw"><table class="tk"><thead><tr><th class="ca">${esc(title || '')}</th>${days.map(d => { const dt = w ? weekDate(w, d) : ''; const h = dt && C.holidayOf(S, dt); return `<th>${C.thuName(d)}${dt ? '<br><small>' + C.dm(dt) + (h ? ' · Lễ' : '') + '</small>' : ''}</th>`; }).join('')}</tr></thead><tbody>
   ${S.shifts.map((x, i) => `<tr><th class="ca">${esc(x.name)}<br><small class="muted">${C.fmtTime(x.start)}–${C.fmtTime(x.end)}</small></th>${days.map(d => { const dt = w ? weekDate(w, d) : ''; const h = dt && C.holidayOf(S, dt); const cs = list.filter(s => !s.self && s.day === d && s.shift === i && C.activeWeeks(S, s, wk || ws).length); return `<td class="${h ? 'hol' : ''}">${cs.map(s => { const c = C.courseOf(S, s); return `<div class="ev t-${c.type}" data-go-s="${esc(s.id)}"><b>${esc(c.name)}</b><small>${esc(C.clsLabel(s, S))} · ${esc(s.room)}${w ? '' : ' · tuần ' + C.fmtWeeks(C.activeWeeks(S, s, ws))}</small>${gvTags(s, w)}</div>`; }).join('')}</td>`; }).join('')}</tr>`).join('')}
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
    if (!confirm(C.tName(t) + ' ' + f.why.join('; ') + '.\n\nXếp ' + C.tName(t) + ' dạy các tuần còn rảnh (tuần ' + C.fmtWeeks(f.freeW) + ')? Các tuần còn lại sẽ báo thiếu GV.')) return false;
    weeks = f.freeW;
  }
  const rule = f.why.filter(x => !/^Trùng giờ|^Vượt/.test(x));
  if (rule.length && !confirm(C.tName(t) + ': ' + rule.join('; ') + '.\n\nVẫn xếp? Buổi này sẽ hiện là vi phạm.')) return false;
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
