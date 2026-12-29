# Ghi chú cho phần code bản 6 (từ góp ý của Trí trên mockup, 29/12/2026)

Mockup mẫu: https://claude.ai/artifact/XUerohitkx9ZDTTVdPMZ7n (bản 1798559500-47db).
Bản xuất: xep-tkb/mockup/Mockup_XepTKB_29-12/ (từng màn + 44 tình huống, file gốc trong nguon_dc/), Mockup_XepTKB_29-12.zip, Mockup_XepTKB_29-12_tat_ca.html.
Mã nguồn bản 5: xep-tkb/multi/src (ui.js, core.js, exact.js, assign_part.js, style.css).

Mục nào ghi "Trí đã duyệt" là Trí đã nhắn "Tốt rồi" trên mockup. Mục ghi "chờ Trí" chưa chốt; làm theo mặc định nêu ở đó, để dễ đổi.

## 1. Hồ sơ trường và Thông tin chung (Trí đã duyệt)
- Tách "Năm học, học kỳ" thành 3 ô chọn riêng: Năm học (2025-2026 / 2026-2027 / 2027-2028…), Học kỳ (1, 2, 3), Block (Block 1, Block 2).
- Áp dụng ở cả Hồ sơ trường (màn 1) và khung Khai báo thông tin chung (Tổng quan). Bỏ kiểu "Học kỳ I/II/hè".
- Dữ liệu hồ sơ cũ có "HK2 2026-2027" → tách tự động sang 3 trường mới khi mở file.

## 2. Màn 3 Lớp · nhóm · môn (Trí đã duyệt)
- Khung "Ngành · khoá · lớp · nhóm" chuyển từ cột bên thành một bảng rộng hết màn, nằm trên bảng môn.
  Cột: Mã ngành | Tên ngành (ô sửa được, có chip "suy đoán" khi công cụ tự đoán) | Khoá · lớp | Nhóm | Ghi chú.
- Bảng môn rộng hết màn, không cuộn ngang: table-layout fixed, bỏ min-width và khung overflow, cột theo % 5 / 18 / 8 / 8 / 11 / 8 / 12 / 12 / 18.

## 3. Bảng không được "nhảy" khi sửa (áp dụng mọi bảng sửa được)
Nguyên nhân ở bản 5: render() dựng lại cả #main nên mất vị trí cuộn và con trỏ; renderCourses sắp môn có bộ môn lên trước
(`sort((a,b)=>(S.courses[b].depts.length>0)-(S.courses[a].depts.length>0)||…)`), nên đổi data-cdsel là dòng chạy đi chỗ khác.
- Sửa một ô thì chỉ cập nhật ô/dòng đó tại chỗ, không dựng lại cả màn.
- Nếu buộc phải dựng lại: giữ scrollTop/scrollLeft của trang và của khung bảng, giữ ô đang được chọn (focus).
- Thứ tự dòng ổn định: không sắp lại theo giá trị vừa sửa. Chỉ sắp khi người dùng bấm tiêu đề cột hoặc nút sắp xếp.
- Tô sáng dòng vừa sửa khoảng 2 giây.
- Kiểm tra ở: bảng môn (màn 3), bảng GV và ma trận Môn được dạy (màn 4), bảng Trợ giảng, bảng ca học và tiết, phân công.

## 4. Màn 4 Giảng viên — bảng GV (Trí đã duyệt)
- Ô "Đơn vị công tác" chỉ hiện khi Loại GV là Thỉnh giảng; Cơ hữu thì ẩn hẳn (không chỉ làm mờ).
- Bảng vừa khít chiều rộng màn hình, không cuộn ngang: table-layout fixed, 14 cột theo % 3 / 11 / 7 / 7 / 8 / 9 / 7 / 7 / 7 / 7 / 7 / 6 / 8 / 6, ô nhập width 100%.
- Tiêu đề cột căn đáy (vertical-align: bottom) để mọi nút "Chọn nhanh" nằm ngang một hàng.
- Nhãn "Không dạy ca" (Sáng / Chiều / Tối) xếp dọc để cột hẹp.
- Bộ lọc "Lọc: tất cả / Bộ môn 1 / Bộ môn 2 / … / Chưa gán" đặt ngay dưới tiêu đề cột "Nhóm chuyên môn/Bộ môn". Lọc cả bảng GV và ma trận Môn được dạy.
- Bỏ khung "Ví dụ hộp Chọn nhanh".
- Thêm lựa chọn "Trợ giảng / thực tập" vào ô Loại GV (xem mục 6).

## 5. Màn 4 — ma trận Môn được dạy (Trí đã duyệt)
- Cột Giảng viên cố định bên trái khi cuộn ngang qua các môn:
  `th:first-child, td:first-child { position: sticky; left: 0; z-index: 2; background: #fff; box-shadow: inset -1px 0 0 #C9C8C2 }`.
- Các môn xếp theo nhóm bộ môn, mỗi bộ môn một màu cố định: tiêu đề màu đậm hơn, ô nhạt hơn.
  Mẫu: BM1 tiêu đề #DCE6FA viền trên #2457C5, ô #F5F8FE; BM2 tiêu đề #FBE3D2 viền trên #D9692A, ô #FEF7F2. Bộ môn thứ 3 trở đi lấy màu tiếp theo trong bảng màu, không lặp.
- Tiêu đề môn căn đáy để các nút "Chọn nhanh"/"Chọn GV" ngang nhau.
- Mockup có 9 môn mẫu (thêm Đồ án 1, Cơ sở thẩm mỹ 2, Hình họa 2, Kiến trúc nhập môn) để thử độ rộng; min-width ma trận 1500px, cuộn ngang trong khung, cột GV đứng yên.
- Đề xuất chưa chốt: khi nhiều môn, có thể đổi tiêu đề môn sang chữ dọc và ô chọn thu gọn Đ / Ư / K (Được / Ưu tiên / Không) để vừa màn không cần cuộn. Chưa làm nếu Trí chưa duyệt.

## 6. Trợ giảng (chức năng mới; phần mặc định chờ Trí)
Trí: "Bổ sung chức năng Trợ giảng dành cho 1 giảng viên chính và một giảng viên thực tập hoặc trợ giảng", "Có môn học cụ thể kèm theo".
- Khung "Trợ giảng" ở màn 4, bảng: GV chính | Trợ giảng | Môn học | Tính giờ cho trợ giảng | Xoá. Nút "+ Thêm cặp trợ giảng".
- Môn học là một môn cụ thể (không có "mọi môn"). Một trợ giảng theo nhiều môn thì mỗi môn một dòng.
- Người trợ giảng là một GV trong danh mục, Loại = "Trợ giảng / thực tập".
- Mặc định đang đề xuất (chờ Trí chốt):
  1. Không tính vào số GV của buổi (buổi cần 2 GV thì vẫn cần 2 GV chính).
  2. Giờ trợ giảng mặc định không tính; mỗi cặp chọn: Không tính / 25% / 50% / 100% giờ buổi.
  3. Vẫn kiểm tra trùng giờ và giới hạn tiết/ngày cho người trợ giảng.
  4. Trợ giảng tự đi theo GV chính ở mọi buổi của môn đó; GV chính đổi buổi thì trợ giảng đổi theo.
- Hiển thị ở các bước sau:
  - Phân công: chip "+ TG 1" viền tím nét đứt, chữ nghiêng, cạnh tên GV chính.
  - Tải giờ: thêm cột "Giờ trợ giảng".
  - TKB từng người: buổi của trợ giảng ghi "Trợ giảng cho GV A".
  - File xuất: ô ghi "GV A (TG: TG 1)".

## 7. Màu khung Xác nhận thông tin
- Nền trắng, viền #E9C9A8, chữ tối (không dùng nền xám #8a8f96 chữ trắng). Badge bắt buộc màu cam cảnh báo #FCEEE3 / #9A3F06.

## 8. 44 tình huống làm mẫu kiểm tra
Mockup có 44 khung "Tình huống" (A1–A10 khởi đầu, hồ sơ, nhập file; B1–B9 thêm môn, hộp thoại GV; C1–C10 phân công; D1–D11 bộ giải, phương án, xuất; E1–E4 điện thoại).
Mỗi khung có chip: "Có trong v5", "Có trong v5, đề xuất sửa" (C1, D11, E1) hoặc "Đề xuất". Bản 6 nên khớp từng khung; khung "Đề xuất" là phần mới.
Riêng A1 đã sửa theo mục 1 (Năm học / Học kỳ / Block).

## 9. Chưa làm được ở đây
- Chưa xem được mockup chạy trong trình duyệt thật từ phiên thiết kế; nên mở thử bản 6 ở độ rộng 1280px và trên điện thoại.
