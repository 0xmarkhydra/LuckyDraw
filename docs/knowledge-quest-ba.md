# Knowledge Quest · Luật chơi và nghiệm thu

Áp dụng cho Archimedes Books, chiến dịch `ssss`. Thể lệ Word và phản hồi mới của khách thay thế những phần tương ứng trong đề xuất AB_fix2. Không dùng luật Candy Match để tính điểm Quest.

## Một lượt chơi

Chọn một trong bốn miền, xác nhận SĐT và thể lệ lần đầu. Mỗi SĐT được 5 lượt/ngày, tính theo lúc bắt đầu, làm mới lúc 0h giờ Việt Nam. Tải lại cùng tab khôi phục ván; chơi lại chọn miền mới và dùng mã phiên cũ, không phải nhập lại SĐT. Không mở hai lượt đồng thời. Đồng hồ 90 giây theo máy chủ, không dừng khi mất mạng hoặc có hiệu ứng.

Bốn miền dùng chung luật và bảng điểm. Khám Phá: 8 nước hợp lệ. Tư Duy: tạo sách Toán. Sáng Tạo: ghép T/L hoặc combo từ 3. Chinh Phục: 1.500 điểm, không gợi ý. Nhiệm vụ không cộng điểm xếp hạng.

## Tạo và dùng vật phẩm

Đổi hai ô kề cạnh trên bàn 8 × 8. Cần có ít nhất ba hình cùng loại thẳng hàng hoặc đổi một vật phẩm đặc biệt. Ghép chéo không được tính.

| Nước ghép | Kết quả | Khi đổi với ô bên cạnh |
|---|---|---|
| 3 hình | 30 điểm | Không tạo vật phẩm |
| 4 thẳng | 60 điểm, sách xanh | Xóa hàng hoặc cột theo hướng mũi tên |
| 5 thẳng | 100 điểm, sách đỏ | Xóa loại hình thường được chọn |
| L hoặc dấu cộng 5 ô | 120 điểm, sách vàng | Nổ vùng 3 × 3, giới hạn trong bàn |
| T 5 ô, cả 4 hướng, hoặc cụm từ 6 ô cùng loại nối cạnh có hàng ghép hợp lệ | 120 điểm, cú Reka | Nổ cả 64 ô, rơi bàn mới, không kết thúc lượt |
| Hai nhóm riêng 3+3, 3+4 hoặc 4+4 trong cùng nước đổi | 60, 90 hoặc 120 điểm, một búa Archi | Kéo búa hoặc chạm búa rồi chọn ô bất kỳ để phá tất cả ô cùng loại với ô đích |

Hai nhóm riêng ưu tiên búa, không cộng số ô để tặng cú. Hai đợt rơi liên tiếp không tạo búa. Nước dùng vật phẩm không tạo vật phẩm mới tính 10 điểm/ô xóa, mỗi ô chỉ tính một lần. Reka cộng 30 điểm mỗi cú kích hoạt. Ví dụ: một cú đơn lẻ 640 + 30 = 670 trước combo; búa và 9 ô đích = 100. Vật phẩm đặc biệt trúng đòn có thể kích hoạt tiếp. Đợt rơi thứ 2, 3, 4 trở đi thưởng lần lượt 20, 40, 60 điểm mỗi đợt.

## Nhịp hiệu ứng

- Reka: cú phóng lớn, hai sóng sáng xanh lan ra, âm trầm hai nhịp. Ô nổ theo ba đợt ngắn. Bàn mới rơi xuống, có thể nối combo.
- Búa: vung rồi đập, vòng sáng vàng, tiếng va và âm cao. Chỉ nhóm bị phá nổ; ô khác giữ nguyên hoặc rơi lấp chỗ trống.
- Pha nổ 560 ms, rơi 135 ms. Hiện điểm dưới nhãn, không che đồng hồ. Không cộng thời gian. Tôn trọng tắt âm và giảm chuyển động. Máy chủ tính điểm độc lập với hoạt ảnh.

## Xếp hạng và kiểm tra

Chỉ lượt hết giờ mới lên bảng. Mỗi SĐT một hạng, lấy điểm cao nhất xuyên ngày; bằng điểm ưu tiên đạt sớm. Bảng chung ẩn danh. Điểm hiện tại và kỷ lục có thể khác nhau.

- Chạy `node scripts/test-quest.mjs` để kiểm tra tạo vật phẩm, T bốn hướng, phá bàn, phá cùng loại, combo và tính lại điểm.
- Trên demo với bàn kiểm thử: seed 2236 đổi ô 51/50 rồi 58/59; seed 2 đổi 42/43 rồi 51/50 (đánh số từ 0). Kiểm tra 64 và 10 ô nổ tương ứng, đồng hồ vẫn chạy.
- Kiểm tra thêm: đổi ngược chiều, tắt âm, giảm chuyển động, hết giờ giữa combo, tải lại, đổi miền, qua 0h và bảng xếp hạng sau chốt.

## Điểm còn mở sau rà soát

- Demo có 3–2–1; chiến dịch tính giờ ngay khi máy chủ mở lượt. Cần đồng bộ mốc bắt đầu trước khi thêm đếm ngược để không mất 3 giây.
- Bảng chung tải lại nhưng hạng cá nhân lấy ở lần truy vấn trạng thái gần nhất; có thể đánh dấu nhầm dòng “Bạn” khi hạng đổi. Cần cập nhật cùng thời điểm.
- Cấu hình 5 lượt/ngày áp dụng riêng cho ssss. Không mặc định chiến dịch mới có cùng hạn mức.
- Đề xuất gốc có tìm kiếm, trạng thái xác minh và nhật ký xử lý bất thường; màn quản trị Quest chưa đủ các mục này.
- Cú đơn đạt gần 45% mục tiêu miền 4. Nên đo tỷ lệ tạo cú và phân bố điểm trước khi điều chỉnh. Không hồi tố kết quả cũ.
