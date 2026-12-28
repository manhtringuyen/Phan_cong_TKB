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
  click($('[data-act=auto]')); await sleep(4000);
