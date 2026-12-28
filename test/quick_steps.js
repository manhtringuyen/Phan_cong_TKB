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
    const cell = $$('[data-perm]').find(x => x.dataset.perm === tq2.id + '|' + ltk);
    if (cell) { change(cell, 'duoc'); await sleep(10); console.log('sửa tay 1 ô → hàng hiện:', JSON.stringify($$('[data-quick]').find(x => x.dataset.quick === tq2.id).value), 'onlyDA', tq2.onlyDA); }
    change($$('[data-quick]').find(x => x.dataset.quick === tq2.id), 'none'); await sleep(10);
    console.log('“không dạy môn nào”: số môn Không', Object.entries(S().perm).filter(([k, v]) => k.startsWith(tq2.id + '|') && v === 'cam').length, '/', Object.keys(S().courses).length);
    click($$('[data-act=qAll]').find(x => x.dataset.m === 'all')); await sleep(10);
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
    click($$('[data-act=qAll]').find(x => x.dataset.m === 'all')); await sleep(10);
    t0.chair = false;
  }
