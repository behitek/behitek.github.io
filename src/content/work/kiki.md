---
title: Trợ lý giọng nói tiếng Việt, nghe đúng số, ngày giờ và địa chỉ
client: Zalo Group (VNG)
summary: Chuẩn hoá văn bản hai chiều cho nhận dạng và tổng hợp giọng nói tiếng Việt, cải thiện mô hình ngôn ngữ và làm cho dịch vụ suy luận ổn định hơn trên Kubernetes, cho một trợ lý ảo hàng triệu người dùng.
role: AI Engineer
period: 2019 – 2022
status: Đã ra mắt
stack: [Python, PyTorch, Kubernetes, ASR, TTS, Language model]
facts:
  - { value: "+12%", label: "độ chính xác nhận dạng giọng nói nhờ chuẩn hoá văn bản" }
  - { value: "−15%", label: "lỗi dịch vụ suy luận trên production" }
preview: voice
mock: true
previewNote: "Luồng xử lý một câu lệnh giọng nói, từ nghe đến trả lời. Sản phẩm thuộc về khách hàng nên hình không mang thương hiệu gốc; số đo thật của dự án nằm ở phần Kết quả."
service: ai
order: 5
prb:
  problem: "Trợ lý giọng nói đọc sai số, ngày giờ và địa chỉ."
  built: "Chuẩn hoá văn bản hai chiều cho nhận dạng và tổng hợp giọng nói."
  result: "+12% độ chính xác ASR; −15% lỗi dịch vụ."
---

## Bối cảnh

Nhận dạng giọng nói trả về chữ đúng như người nói: "đặt báo thức sáu giờ ba mươi sáng mai". Nhưng để hiểu và thực hiện, trợ lý cần dạng viết: 06:30, ngày mai. Khi đọc lại câu trả lời thì cần chiều ngược lại. Mỗi lỗi chuyển đổi ở giữa thành một hành động sai hoặc một câu đọc nghe vụng.

## Hệ thống AI tôi làm

- **Chuẩn hoá văn bản hai chiều cho tiếng Việt:** số, ngày tháng, giờ, đơn vị, viết tắt, từ mượn.
  - Sau nhận dạng: chuyển từ dạng nói sang dạng viết.
  - Trước tổng hợp giọng nói: chuyển ngược lại.
- **Các hướng đã thử và so sánh:**
  - Luật chuyển đổi hữu hạn trạng thái (FST).
  - Mô hình sinh chuỗi tinh chỉnh (mBART, BARTpho).
  - Khôi phục dấu câu và chữ hoa bằng gán nhãn chuỗi.
- **Mô hình ngôn ngữ cho nhận dạng giọng nói.**
- **Dịch vụ suy luận AI trên Kubernetes:** tìm và xử lý nguồn lỗi trên production.
- **Dữ liệu và đánh giá:** thu thập, làm sạch dữ liệu, đánh giá mô hình trước mỗi lần cập nhật.

## Đo lường

Mỗi thay đổi được đánh giá bằng số đo trước khi lên production. Chuẩn hoá văn bản giúp độ chính xác nhận dạng tăng 12%. Phần tối ưu dịch vụ suy luận giảm 15% lỗi trên production.

Cùng giai đoạn này: giải Nhì VLSP 2019 (nhận dạng giọng nói tiếng Việt) và vô địch AI4VN 2019.

## Doanh nghiệp nhận được gì

Một voicebot, tổng đài tự động hay trợ lý giọng nói tiếng Việt:
- Nghe đúng số điện thoại, ngày giờ, địa chỉ.
- Chỉ thực hiện khi đủ tin cậy, và hỏi lại khi chưa chắc.
- Từng khâu được đo thời gian và theo dõi lỗi, nên biết chậm ở đâu, sai ở đâu.

