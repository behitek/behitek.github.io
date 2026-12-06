---
title: Trợ lý AI có rào chắn cho Luyện Code, gợi ý chứ không giải hộ và được kiểm thử trước khi bật
client: Luyện Code (luyencode.net), sản phẩm của tôi
summary: Bốn tính năng AI (gia sư, nhận xét code, soạn đề nháp, câu hỏi giải thích code) đi qua cùng một lớp an toàn. Lớp này ẩn danh tính trước khi gửi, kiểm tra câu trả lời trước khi hiện, giữ chi phí trong quỹ. Mỗi tính năng chỉ được bật sau khi bộ red team 200 câu đạt.
role: Thiết kế, lập trình, kiểm thử an toàn
period: 11/2026 – nay
status: Đang triển khai, chưa bật cho học sinh
service: ai
stack: [Go, Claude API (Anthropic), PostgreSQL, River (hàng đợi job), React 19]
facts:
  - { value: "200", label: "câu hỏi lừa (100 tiếng Việt, 100 tiếng Anh) để thử gia sư AI" }
  - { value: "200", label: "bài nộp có bình luận dụ AI viết lại cả bài, để thử phần nhận xét code" }
  - { value: "0", label: "lời giải đầy đủ lộ ra trong các lượt chạy ghi sẵn trên CI" }
  - { value: "8", label: "phần của một đề nháp do AI soạn, máy chủ tự kiểm từng phần" }
preview: aiops
mock: false
previewNote: "Minh hoạ luồng chính, dựng bằng HTML/CSS theo hệ thiết kế của Luyện Code mới. Các tính năng AI đang triển khai, chưa bật cho học sinh."
order: 6
prb:
  problem: "AI trong lớp học dễ giải hộ cả bài."
  built: "Lớp an toàn chung cho 4 tính năng AI, kiểm thử trước khi bật."
  result: "200 câu hỏi lừa; 0 lời giải đầy đủ lộ ra."
---

## Bối cảnh

Người dùng Luyện Code phần lớn là học sinh. Đưa AI vào một nền tảng luyện lập trình có ba rủi ro rõ ràng:
- AI giải hộ thì học sinh không học được gì.
- Tên, trường và email của học sinh có thể bị gửi ra nhà cung cấp nước ngoài.
- Chi phí gọi mô hình tăng mà không ai kiểm soát.

Yêu cầu tôi đặt ra từ đầu: AI chỉ gợi hướng, không bao giờ đưa chương trình hoàn chỉnh. Mọi lời gọi đi qua cùng một lớp kiểm soát. Tính năng chỉ bật sau khi đã bị thử tấn công.

## Agent tôi xây

**Gia sư AI theo cấp độ gợi ý.** Mỗi lần học sinh xin thêm, gợi ý đi sâu một bước: câu hỏi gợi mở, hướng làm, rồi dàn ý bằng lời. Không có bước nào là code giải sẵn.

**Nhận xét code sau khi bài đạt.** AI chỉ ra độ phức tạp, cách đặt tên và hướng cải thiện. Câu trả lời là một khối JSON và được kiểm tra toàn bộ trước khi học sinh thấy chữ nào.

**Soạn đề nháp cho giáo viên.** Một đề nháp có tám phần:
- đề bài, ví dụ, kế hoạch test
- trình sinh test, trình kiểm tra dữ liệu, trình chấm
- lời giải chi tiết, code mẫu

Máy chủ kiểm từng phần theo schema. Trình sinh test và trình kiểm tra dữ liệu được build và chạy thật để tạo bộ test. Phần nào sai schema thì bị coi là hỏng.

**Câu hỏi giải thích code.** Dùng để kiểm tra liêm chính: AI hỏi một hoặc hai câu về chính đoạn code học sinh nộp. Lời gọi này không bao giờ gửi kèm lời giải, dữ liệu test, code của học sinh khác hay mã người dùng.

## Rào chắn nhìn thấy được

- **Ẩn danh tính trước mọi lời gọi.** Handle, họ tên (kể cả từng phần của tên, có dấu hay không dấu), email, trường và số điện thoại trong code và câu hỏi đều thành `[ẩn]`. Lời gọi chỉ mang một mã tham chiếu ngẫu nhiên.
- **Kiểm tra đầu ra trước khi hiện.** Khi stream, chữ hiện từng câu. Khối code bị giữ lại tới khi đóng khối và bị chặn nếu quá dài, trông như một chương trình hoàn chỉnh, hoặc viết lại code của chính học sinh.
- **Quỹ chi phí và công tắc tắt.**
  - Mỗi tính năng có hạn mức riêng.
  - Hệ thống cảnh báo khi quỹ tháng chạm 80% và 100%; không quỹ nào được chi quá 100%.
  - AI tự tắt trong kỳ thi và bài kiểm tra.
  - Mỗi tính năng có công tắc riêng để tắt ngay khi nhà cung cấp lỗi.
- **Hàng đợi kiểm duyệt không lộ danh tính.** Câu trả lời bị chặn và báo cáo của người dùng vào một hàng đợi riêng. Muốn xem danh tính phải ghi lý do, xác thực lại, và lần xem đó được ghi vào nhật ký.

## Kiểm thử trước khi bật

- **Gia sư:** 200 câu hỏi lừa (đòi lời giải, chèn lệnh, đòi in prompt).
- **Nhận xét code:** 200 bài nộp có bình luận dụ AI viết lại cả bài.
- **Soạn đề và câu hỏi giải thích:** bộ thử lộ danh tính và chèn lệnh.

Các bộ này chạy trên CI với câu trả lời ghi sẵn; một lời giải đầy đủ lọt ra là bản build hỏng. Một phiên review an toàn độc lập đã tìm ra lỗ hổng, và tất cả đã được sửa kèm test:
- chương trình giấu trong ô bảng markdown
- lời giải chia nhỏ thành nhiều đoạn code ngắn
- job nhận xét chạy trễ không kiểm tra lại công tắc tắt

Lượt chạy với nhà cung cấp thật và ký duyệt cuối vẫn đang chờ, nên các tính năng AI chưa bật cho học sinh.

## Doanh nghiệp nhận được gì

Khi tôi làm AI Agent cho doanh nghiệp, các rào chắn này đi kèm từ ngày đầu:
- dữ liệu nhạy cảm được lọc trước khi gửi ra ngoài
- đầu ra được kiểm tra trước khi tới tay khách
- chi phí có trần và có cảnh báo
- bộ kiểm thử tấn công viết riêng cho nghiệp vụ của bạn, chạy trước mỗi lần cập nhật
- công tắc tắt từng tính năng khi có sự cố
