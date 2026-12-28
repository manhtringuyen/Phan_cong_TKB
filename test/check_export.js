const ExcelJS = require('exceljs');
(async () => {
  const a = new ExcelJS.Workbook(); await a.xlsx.readFile(process.argv[2]);
  const b = new ExcelJS.Workbook(); await b.xlsx.readFile(process.argv[3]);
  let filled = 0, diffs = 0;
  a.eachSheet(ws => {
    const wb2 = b.getWorksheet(ws.name);
    console.log(ws.name, 'merges', JSON.stringify(ws.model.merges), '->', JSON.stringify(wb2.model.merges), 'A1 font', JSON.stringify(wb2.getCell('A1').font), 'B4 fill', JSON.stringify(wb2.getCell('B4').fill && wb2.getCell('B4').fill.fgColor), 'colC', wb2.getColumn(3).width);
    ws.eachRow({ includeEmpty: true }, (row, r) => row.eachCell({ includeEmpty: true }, (c, k) => {
      const v2 = wb2.getCell(r, k).value;
      if (String(c.value ?? '') !== String(v2 ?? '')) { diffs++; if (diffs <= 6) console.log('  diff', ws.name, c.address, JSON.stringify(c.value), '->', JSON.stringify(v2)); }
    }));
    wb2.eachRow((row, r) => row.eachCell((c, k) => { if (!ws.getCell(r, k).value && c.value) { filled++; if (filled <= 8) console.log('  new', ws.name, c.address, JSON.stringify(c.value)); } }));
  });
  console.log('filled new cells', filled, 'changed existing', diffs);
})();
