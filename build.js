// Ghép thành một file HTML chạy offline
const fs = require('fs'), path = require('path');
const rd = p => fs.readFileSync(path.join(__dirname, p), 'utf8');
const lib = p => fs.readFileSync(require.resolve(p), 'utf8').replace(/<\/script/gi, '<\\/script');
const ver = 'bản 6 · ' + new Date().toISOString().slice(0, 10);
const html = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Xếp TKB nhiều trường</title>
<meta name="claude:search" content="Công cụ xếp thời khoá biểu và phân công giảng viên dùng cho nhiều trường đại học. Người dùng nhập bảng phân phòng của phòng đào tạo, khai báo giảng viên và bộ môn, rồi gán giảng viên vào từng buổi học bằng kéo thả, có cảnh báo trùng giờ và ngày lễ. Có thống kê tải giờ, biểu đồ, lịch từng giảng viên và xuất lại vào mẫu Excel của trường. Giống một phần mềm lập lịch giảng dạy chạy trong trình duyệt.">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect x='4' y='8' width='56' height='52' rx='9' fill='%23fff' stroke='%230b5d63' stroke-width='4'/%3E%3Cpath d='M4 18a9 9 0 0 1 9-9h38a9 9 0 0 1 9 9v6H4z' fill='%230b5d63'/%3E%3Crect x='14' y='32' width='10' height='8' rx='2' fill='%23c47a12'/%3E%3Crect x='28' y='32' width='10' height='8' rx='2' fill='%230b5d63'/%3E%3Crect x='42' y='32' width='10' height='8' rx='2' fill='%232f6db5'/%3E%3Crect x='14' y='45' width='10' height='8' rx='2' fill='%238a3fa0'/%3E%3C/svg%3E">
<style>${rd('src/style.css')}</style>
</head>
<body>
<header class="top">
 <div class="brand"><b>Công cụ thời khoá biểu</b><span id="sub"></span></div>
 <nav class="tabs" id="tabs"></nav>
 <div class="acts"><button id="bUndo" data-act="undo" title="Hoàn tác (Ctrl+Z)">↶</button><button id="bRedo" data-act="redo" title="Làm lại (Ctrl+Y)">↷</button><label class="btn">Mở hồ sơ<input type="file" accept=".json,application/json" data-openfile hidden></label><button data-act="saveProf">Lưu hồ sơ</button><button data-act="theme" title="Sáng / tối">◐</button></div>
</header>
<main id="main"></main>
<footer class="foot">Công cụ thời khoá biểu nhiều trường · ${ver} · chạy offline, dữ liệu chỉ nằm trong máy này và trong file hồ sơ bạn lưu.</footer>
<nav class="mnav" id="mnav"><button data-m="cal">📅<span>Lịch</span></button><button data-m="assign">✎<span>Phân công</span></button><button data-m="load">▤<span>Tải giờ</span></button><button data-m="profile">⚙<span>Hồ sơ</span></button></nav>
<div id="modal" class="modal" hidden role="dialog" aria-modal="true"><div class="box" id="mbox"></div></div>
<div id="pop" class="pop" hidden></div>
<div id="toast" role="status"></div>
<div id="prog" class="modal prog" hidden role="alertdialog" aria-modal="true"><div class="box"><h3 id="progT">Đang giải…</h3><div class="pbar"><i id="progB"></i></div><p class="hint">Bộ giải chính xác HiGHS tìm phương án không trùng giờ, không phạm luật, cân tải. Thường mất khoảng 20 giây.</p><div class="acts2"><button data-act="stopSolve">Dừng</button></div></div></div>
<script>${lib('xlsx/dist/xlsx.full.min.js')}</script>
<script>${lib('exceljs/dist/exceljs.min.js')}</script>
<script id="highsLoader">${rd('vendor/highs-loader.js')}</script>
<script>${rd('vendor/highs-wasm.js')}</script>
<script>${rd('src/core.js')}</script>
<script>${rd('src/exact.js')}</script>
<script>${rd('src/ui.js')}</script>
</body>
</html>`;
const out = path.join(__dirname, 'dist', 'XepTKB_NhieuTruong_v6.html');
fs.writeFileSync(out, html.replace(/\uFFFD/g, "\\uFFFD"));
console.log(out, (html.length / 1024 / 1024).toFixed(2) + ' MB');
