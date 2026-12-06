---
title: AI chấm nói và viết tiếng Anh, giáo viên chỉ soát bài khó
client: Sản phẩm EdTech (thông tin khách hàng được bảo mật)
summary: Một AI agent chấm bài nói và bài viết theo rubric cố định, đưa bằng chứng cho từng điểm số và tự chuyển cho giáo viên những bài nó chưa đủ chắc chắn. Học viên nhận phản hồi ngay khi nộp.
role: Thiết kế hệ thống AI, lập trình
period: "2024"
status: Dự án bảo mật
stack: [GPT-4, Claude, Whisper, React]
facts:
  - { value: "4 kỹ năng", label: "chấm tự động, gồm cả nói và viết" }
  - { value: "Vài giây", label: "để có phản hồi, thay vì vài ngày chờ giáo viên chấm" }
preview: speaking
mock: true
service: ai
order: 4
prb:
  problem: "Bài nói và viết chờ nhiều ngày mới có điểm."
  built: "AI agent chấm theo rubric, chuyển bài khó cho giáo viên."
  result: "Phản hồi trong vài giây; 4 kỹ năng chấm tự động."
---

## Bối cảnh

Luyện thi tiếng Anh 4 kỹ năng nghẽn ở khâu chấm. Phần nghe và đọc chấm được bằng đáp án, nhưng phần nói và viết cần giáo viên. Học viên nộp bài rồi chờ nhiều ngày mới có phản hồi, còn giáo viên dành phần lớn thời gian cho những bài chấm theo lối mòn.

## Hệ thống AI tôi xây

- **Sinh đề đọc:** LLM sinh đề theo đúng định dạng và độ khó của đề thi thật.
- **Chấm nói:**
  - Whisper chép lời bài nói.
  - Một lớp riêng đánh giá phát âm và độ trôi chảy.
  - LLM chấm từng tiêu chí theo rubric cố định. Mỗi điểm số kèm bằng chứng lấy từ chính bài làm, và một câu ví dụ đã sửa.
- **Chấm viết:** LLM chấm theo cùng một rubric cố định, phản hồi theo từng tiêu chí.

## Rào chắn: AI biết lúc nào phải nhường giáo viên

Hệ thống không đưa điểm số như thể chắc chắn trong mọi trường hợp. Bài nào mô hình chưa đủ tin cậy, ví dụ chép lời không rõ hay phát âm khó đánh giá, sẽ được đánh dấu và đưa vào hàng chờ của giáo viên. Rubric giữ cố định và hiển thị cùng điểm, nên mỗi điểm số đều giải thích được.

## Kết quả

- Học viên nhận phản hồi chi tiết ngay sau khi nộp.
- Giáo viên chỉ còn soát những bài bị đánh dấu.

## Doanh nghiệp nhận được gì

Một trung tâm đào tạo có thể mở luyện nói và viết cho mọi học viên, phản hồi tức thì, mà không tăng số giáo viên. Giáo viên dành thời gian cho đúng những bài cần con người. Bộ rubric và ngưỡng tin cậy do trung tâm quyết định, và có thể điều chỉnh khi đối chiếu với điểm giáo viên chấm.

