# Công cụ thời khoá biểu nhiều trường — bản 6 (29/12/2026)

Bản 6 (`XepTKB_NhieuTruong_v6.html`): giao diện theo mockup Trí duyệt ngày 29/12/2026.
- **Bảng không nhảy khi sửa:** sửa một ô thì trang giữ nguyên chỗ cuộn và ô đang chọn, thứ tự dòng không đổi, dòng vừa sửa tô sáng khoảng 2 giây. Bảng môn mặc định theo thứ tự trong file nhà trường, có thể chọn theo tên môn.
- **Khung các mục hiện đúng kiểu:** bản 3–5 có lỗi làm mọi khung bị thu nhỏ như thẻ buổi học; bản 6 đã tách riêng.
- **Hồ sơ trường:** Năm học, Học kỳ (1, 2, 3) và Block (Block 1, Block 2) là ba ô riêng. Hồ sơ cũ ghi “Học kỳ II” tự đổi sang Học kỳ 2.
- **Màn 3:** bảng Ngành · khoá · lớp · nhóm có tiêu đề cột, nằm trên bảng môn; bảng môn giãn hết chiều rộng.
- **Màn 4:** bảng giảng viên vừa màn hình, các nút Chọn nhanh thẳng hàng, ô lọc theo bộ môn ngay dưới tiêu đề cột Bộ môn (lọc cả bảng GV và bảng Môn được dạy). Ô Đơn vị công tác chỉ hiện với Thỉnh giảng. Trong bảng Môn được dạy, cột Giảng viên đứng yên khi cuộn ngang; môn cùng bộ môn đứng cạnh nhau và cùng màu.
- **Trợ giảng:** loại GV mới “Trợ giảng / thực tập”; bảng Trợ giảng gồm GV chính, trợ giảng, một môn cụ thể và cách tính giờ (mặc định không tính, chọn được 25%, 50%, 100%). Khi GV chính được xếp vào buổi của môn đó, trợ giảng tự đi theo; trợ giảng không tính vào số GV cần, nhưng vẫn được kiểm tra trùng giờ và số tiết trong ngày, kể cả khi xếp tự động. Phân công hiện “+ TG tên”, Tải giờ có cột Giờ trợ giảng, TKB của trợ giảng ghi “Trợ giảng cho …”, file xuất ghi “GV A (TG: TG 1)”.
- **Phân công:** thẻ buổi ghi ca và số GV cần (mỗi nhóm), dải ngày lễ nói rõ các buổi đó không tính trùng giờ và tải; danh sách GV ghi bộ môn và thỉnh giảng/trợ giảng.
- **Tải giờ khi chưa xếp ai** và **mở lần đầu trên điện thoại** có màn riêng.

Bản 5 (`XepTKB_NhieuTruong_v5.html`, khoảng 7 MB): có bộ giải chính xác HiGHS như bản HUCE, nhúng sẵn nên vẫn chạy offline.
- **Xếp lịch tự động:** bộ giải tìm phương án đủ người, không trùng giờ, không quá số tiết trong ngày, cân tải trong từng bộ môn, có người chủ trì ở buổi đồ án, ưu tiên GV được đánh dấu “Ưu tiên”. Kết quả luôn được so với cách chọn nhanh và giải lại từng phần cho tốt dần, khoảng 20 giây. Mỗi lần bấm ra một phương án khác, tự lưu “Phương án 1, 2…”; hết cách khác thì công cụ báo. Có thanh tiến trình và nút Dừng (dừng là giữ nguyên phân công cũ).
- **Gợi ý chỗ trống:** giữ người đã xếp đúng luật, chỉ giải các buổi còn thiếu hoặc đang vi phạm.
- **Chưa xếp trọn được:** hộp báo chỗ còn vướng, lý do của từng GV, và cách nới luật ít nhất để xếp đủ người; nút “Xếp theo gợi ý” áp dụng ngay, chỗ nới luật hiện đỏ để duyệt.
- **Luật mới:** tối đa số lớp của một môn lý thuyết mỗi GV (Hồ sơ trường, để trống là không giới hạn); “Ưu tiên chủ trì” trong ma trận cho môn đồ án.
- **Lấy kinh nghiệm học kỳ trước:** trong “Chép từ học kỳ trước”, tích ô kinh nghiệm phân công để bộ giải ưu tiên GV đã dạy cùng môn, cùng lớp.
- **Xếp tay GV không được dạy môn:** hộp hỏi có thêm nút “Mở quyền dạy rồi xếp”.
- **So sánh phương án:** tab Tải giờ liệt kê các buổi có phân công khác nhau; file báo cáo Excel có thêm sheet “So sánh giờ dạy”.
- Nếu trình duyệt không chạy được bộ giải chính xác, công cụ tự chuyển sang cách dò tìm nhanh và báo rõ.

Bản 4 (`XepTKB_NhieuTruong_v4.html`): danh mục giảng viên có “Chọn nhanh” như bản HUCE. Mỗi cột Dạy lớp đặc biệt, Được chủ trì, Chỉ dạy đồ án, Chỉ dạy môn của bộ môn, Cân tải có nút Chọn nhanh để tích nhiều GV một lần. Bảng “Môn được dạy” giãn hết chiều rộng; mỗi hàng có ô Chọn nhanh (Dạy tất cả môn, Chỉ môn của bộ môn, Chỉ dạy đồ án, Chỉ môn lý thuyết, Không dạy môn nào), sửa tay một ô thì hàng về “Tuỳ chỉnh”; dưới tên mỗi môn có bộ môn và nút Chọn nhanh để chọn ai dạy môn đó; trên bảng có nút áp dụng cho cả bảng và “Chép từ học kỳ trước” (lấy từ hồ sơ khác trong máy hoặc file hồ sơ .json). Ô “Xác nhận thông tin” ở bước 2 đổi sang nền trắng, viền cam, nhãn “Bắt buộc” màu cam như mockup.

Bản 3 (`XepTKB_NhieuTruong_v3.html`): tab Phân công làm lại theo bản HUCE. Bên trái là danh sách giảng viên (tải, vạch mục tiêu, số vi phạm), kéo tên vào buổi học để xếp, kéo giữa các buổi để chuyển (Ctrl để sao chép), thả lên tên khác để thay, kéo vào 🗑 để gỡ, bấm đúp để đặt chủ trì. Ô “+ chọn GV” mở danh sách chia ba nhóm: rảnh dùng được, được nhưng là ngoại lệ, trùng giờ / vượt tiết / phạm luật (ghi rõ trùng buổi nào, tuần nào). Bấm một GV để xem lịch riêng và nút “+ tên” tô màu ở mỗi buổi. Xem theo tuần, theo ngày, phòng × ca, lớp, giảng viên; mặc định hiện mọi bộ môn. Bên phải là bảng kiểm tra luật. Không cho xếp trùng giờ; nếu chỉ trùng vài tuần thì hỏi có xếp dạy các tuần còn rảnh không.

Bản 2 (`XepTKB_NhieuTruong_v2.html`): Hồ sơ trường khai báo số nhóm chuyên môn/bộ môn giảng dạy trong kỳ và tên từng nhóm; chỉ một nhóm thì mọi môn và mọi GV mặc định thuộc nhóm đó. Cột bộ môn ở bảng môn (bước 3) và bảng giảng viên (bước 4) là menu chọn. Bản 1 (`XepTKB_NhieuTruong.html`) và bản 2 giữ nguyên.

## Dùng
Mở `XepTKB_NhieuTruong_v6.html` bằng Chrome, Edge hoặc Firefox. Không cần mạng: thư viện đọc và ghi Excel đã nhúng sẵn trong file.

1. **Tổng quan:** khai báo tên trường, năm học, học kỳ, số ngày học/tuần, số ca/ngày, số tiết/ca, phút/tiết (mặc định 50). Giờ bắt đầu ca tự đặt theo chuẩn: 4 tiết/ca → 7h30 và 13h00; 6 tiết/ca → 6h30 và 12h30; ca tối 18h30–21h30. Kéo file Excel của Phòng Đào tạo vào ô tải file.
2. **Hồ sơ trường:** Thứ Hai tuần 1 (tự đoán từ ngày ghi trong file), block, ngày học, ca, ngày nghỉ lễ (tự tính Tết Âm lịch và Giỗ Tổ theo âm lịch), quy đổi giờ (tuỳ chọn), phòng, giới hạn tiết/ngày (18 tiết → 9, 12 tiết → 8, số khác trường tự đặt), danh sách bộ môn.
3. **Nhập file:** tự nhận diện lưới phòng × buổi hoặc danh sách dòng. Phải xử lý hết ô “Cần xem”, ô “Lệch cột” và các câu hỏi gộp tên mới sang được bước 3.
4. **Lớp · nhóm · môn:** gán môn cho bộ môn, sửa loại môn, số GV mỗi buổi, cách chia GV; thêm môn (kể cả “GV tự xếp lịch”).
5. **Giảng viên:** danh mục (học vị, tên gọi, bộ môn, cơ hữu/thỉnh giảng, lớp đặc biệt, chủ trì, chỉ đồ án, cân tải, tải mục tiêu, không dạy ca), ma trận môn được dạy, cặp không dạy chung đồ án. Nhập được từ Excel.
6. **Phân công:** xem Phòng × ca, Theo tuần, Lớp, Giảng viên; chọn block, tuần; bấm ô để gán GV, chia tuần, chia nhóm, chia giờ (Đều / Theo vai trò / Theo tuần); Gợi ý tự động, Điền chỗ trống, Khoá. Không cho trùng giờ, báo vượt tiết/ngày, báo buổi rơi vào ngày lễ.
7. **Tải giờ & xuất:** thẻ tổng hợp, danh sách vi phạm, bảng tải, biểu đồ (theo loại môn / môn / block), số lớp theo môn, tải theo bộ môn, phương án và so sánh, TKB từng GV. Xuất Excel theo đúng mẫu trường (chỉ điền cột Giảng viên, giữ định dạng), xuất báo cáo, lưu file hồ sơ `.json`.

Hồ sơ tự lưu trong trình duyệt của máy; mỗi trường một hồ sơ. Bấm “Lưu hồ sơ” để có file mang sang máy khác. File của Phòng Đào tạo được giữ trong hồ sơ để xuất lại đúng mẫu.

## Mã nguồn
- `src/core.js`: đọc file, mô hình buổi học, âm lịch, kiểm tra luật, tải giờ, gợi ý tự động, ô cần ghi khi xuất. Chạy được trong node.
- `src/ui.js`, `src/style.css`: giao diện.
- `build.js`: ghép thành một file HTML (cần `npm install xlsx@0.18.5 exceljs@4.4.0`).
- `test/`: file mẫu dựng lại từ bản .txt của Bảng phân phòng 7 tuần, và các script kiểm thử (`t1.js`, `t_list.js`, `t_rules.js`, `t_perf.js`, `ui_test.js` chạy giao diện trong jsdom).
