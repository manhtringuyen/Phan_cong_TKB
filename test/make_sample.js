// Dựng lại file .xlsx mẫu của trường B từ bản .txt (để kiểm thử đọc và xuất lại)
const ExcelJS = require('exceljs'), fs = require('fs');
const txt = fs.readFileSync(process.argv[2], 'utf8');
const wb = new ExcelJS.Workbook();
const parts = txt.split(/^## Sheet: /m).slice(1);
for (const p of parts) {
  const lines = p.split('\n'); const name = lines[0].trim();
  const ws = wb.addWorksheet(name);
  const body = lines.slice(1).filter(l => !/^\.\.\. \(truncated/.test(l));
  while (body.length && !body[0].trim()) body.shift();
  while (body.length && !body[body.length - 1].trim()) body.pop();
  body.forEach((l, i) => { const cells = l.split('\t'); cells.forEach((v, c) => { if (v !== '') ws.getCell(i + 1, c + 1).value = v; }); });
  ws.mergeCells('A1:G1'); ws.mergeCells('A2:G2'); ws.mergeCells('B3:D3'); ws.mergeCells('E3:G3');
  ws.getCell('A1').font = { bold: true, size: 14, color: { argb: 'FFC00000' } };
  for (let r = 3; r <= body.length; r++) for (let c = 1; c <= 7; c++) ws.getCell(r, c).border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
  ws.getRow(3).font = { bold: true }; ws.getRow(4).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF2CC' } };
  ws.columns.forEach((col, i) => col.width = [14, 14, 34, 18, 14, 34, 18][i] || 12);
}
wb.xlsx.writeFile(process.argv[3]).then(() => console.log('ok', process.argv[3]));
