---
title: Trợ lý hỏi đáp trên kho tài liệu doanh nghiệp, trả lời có trích dẫn hoặc nói không biết
client: Dự án doanh nghiệp (thông tin khách hàng được bảo mật)
summary: Nhân viên hỏi bằng lời thường, trợ lý tìm trong PDF, Office, ảnh và video nội bộ rồi trả lời kèm trích dẫn đúng đoạn. Không tìm được nguồn thì nói không biết. Bước tìm kiếm không tốn lời gọi LLM nhờ Inverted HyDE.
role: Kiến trúc AI, trưởng nhóm kỹ thuật
period: 2023 – 2025
status: Đã bàn giao
service: ai
stack: [FastAPI, LangGraph, GPT-4V, ChromaDB, BM25, Cross-encoder re-rank]
facts:
  - { value: "4 loại", label: "tài liệu: PDF, Office, ảnh, video" }
  - { value: "0", label: "lời gọi LLM khi tìm kiếm, nhờ Inverted HyDE" }
  - { value: "100%", label: "câu trả lời kèm trích dẫn nguồn" }
preview: rag
mock: true
order: 3
prb:
  problem: "Nhân viên mất nhiều thời gian tìm trong kho tài liệu."
  built: "Trợ lý hỏi đáp trả lời kèm trích dẫn, không có nguồn thì nói không biết."
  result: "100% câu trả lời có trích dẫn; 0 lời gọi LLM khi tìm kiếm."
---

## Bối cảnh

Nhân viên hỏi bằng ngôn ngữ đời thường, còn tài liệu nội bộ viết bằng ngôn ngữ quy trình. Tìm theo từ khoá thì trượt. Tìm kiếm vector thông thường cũng trượt, vì câu hỏi và đoạn văn "không giống nhau". Một trợ lý trả lời trôi chảy nhưng sai quy chế thì còn nguy hiểm hơn không có trợ lý.

## Agent tôi xây

- **Đọc mọi định dạng, giữ cấu trúc.** PDF, Office, ảnh và video được tách theo chương, mục, bảng thay vì cắt đều theo số ký tự, để đoạn trả về còn đủ ngữ cảnh.
- **Inverted HyDE.** Thay vì bắt LLM viết "tài liệu giả định" cho mỗi câu hỏi lúc chạy (chậm, tốn tiền), hệ thống sinh trước các câu hỏi giả định cho từng đoạn văn lúc lập chỉ mục. Tìm kiếm trở thành so khớp câu hỏi với câu hỏi. Chi tiết ở [bài blog về Inverted HyDE](/blog/inverted-hyde).
- **Tìm kiếm lai:** vector kết hợp BM25, sau đó xếp hạng lại bằng cross-encoder.

## Rào chắn

- **Chỉ trả lời từ kho tài liệu.** Mỗi ý trong câu trả lời trích đúng đoạn và tài liệu nguồn, để người hỏi bấm vào kiểm tra được.
- **Không có nguồn thì nói không biết.** Trợ lý không đoán, và chỉ cho người hỏi nơi có thể hỏi tiếp.
- **Các bước tìm kiếm hiện ra cho người dùng.** Mỗi câu trả lời cho thấy tìm ở đâu, bước nào mất bao lâu, đoạn nào được chọn.

## Kết quả

Truy vấn dưới một giây trên kho tài liệu nhiều định dạng. Bước tìm kiếm không tốn lời gọi LLM, và người dùng kiểm tra được mọi câu trả lời.

## Doanh nghiệp nhận được gì

Tôi làm trợ lý tài liệu cho doanh nghiệp theo cùng cách:
- **Chạy thử 2 tuần trên tài liệu thật.** Có bộ câu hỏi kiểm thử do chính nhân viên của bạn viết.
- **Bảng đo cho từng câu trả lời:** đúng hay sai, có trích dẫn không, mất bao lâu, tốn bao nhiêu.
- **Rào chắn rõ ràng:** chỉ dùng tài liệu của bạn, không đủ căn cứ thì nói không biết.

Giao diện trong hình là bản minh hoạ dựng lại với công ty và tài liệu giả, vì dự án thật được bảo mật.
