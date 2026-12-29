# Phan_cong_TKB

Công cụ phân công giảng dạy: **Xếp TKB nhiều trường, bản 6**.

Công cụ phân công giảng viên vào lịch phòng học mà Phòng Đào tạo đã xếp, dùng được cho nhiều trường. Mỗi trường khai báo thông tin chung (số ca, số tiết/ca, giờ bắt đầu, thời lượng tiết, bộ môn, ngày lễ, quy đổi giờ) và lưu thành một file hồ sơ riêng.

- **Dùng ngay:** mở `index.html` bằng Chrome, Edge hoặc Firefox. Không cần mạng: thư viện đọc/ghi Excel và bộ giải HiGHS đã nhúng sẵn (khoảng 7 MB).
- **Hướng dẫn:** xem `HUONG_DAN.md`.

## Mockup giao diện

Thư mục `mockup/` giữ mẫu giao diện đã duyệt ngày 29/12/2026 (10 màn, 44 tình huống) và ghi chú thay đổi cho bản 6 (`mockup/ghi-chu-code-v6.md`).

## Mã nguồn

- `src/core.js`: đọc file của Phòng Đào tạo, lịch, ngày lễ, luật phân công, tải giờ, xuất lại đúng mẫu.
- `src/exact.js`: bài toán quy hoạch nguyên cho bộ giải HiGHS (đủ người, không trùng giờ, không quá số tiết trong ngày, cân tải trong bộ môn, chủ trì đồ án), so với cách chọn nhanh và giải lại từng phần.
- `src/ui.js`, `src/style.css`: giao diện.
- `vendor/`: bộ giải HiGHS bản WebAssembly (giấy phép MIT), lấy từ công cụ phân công của NCM Lý thuyết và Lịch sử Kiến trúc trước đây (công cụ cũ vẫn còn trong lịch sử của repo).
- `build.js`: ghép tất cả thành một file HTML.

Dựng lại:

```
npm install
node build.js
```

File dựng ra nằm ở `dist/XepTKB_NhieuTruong_v6.html` (chép đè lên `index.html` nếu muốn cập nhật bản dùng ngay).

## Kiểm thử

Các bài thử trong `test/` chạy với node và jsdom. Chúng cần một file lịch phân phòng thật đặt trong `test/`; file mẫu của trường dùng khi phát triển không đưa lên đây vì là dữ liệu của trường đó.
