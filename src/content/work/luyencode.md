---
title: Nâng cấp một nền tảng đang chạy mà không dừng nó lại
client: Luyện Code (luyencode.net), sản phẩm của tôi
summary: luyencode.net chạy từ 2020 với hơn 34.000 tài khoản, 2,4 triệu bài nộp và 25 trường, câu lạc bộ dùng để dạy. Tôi viết lại toàn bộ với thiết kế mới, chạy tốt trên điện thoại, có ngân sách tốc độ kiểm tra tự động, và một kế hoạch chuyển đổi giữ nguyên dữ liệu và tài khoản cũ.
role: Người sáng lập, lập trình viên duy nhất, vận hành
period: 2020 – nay
status: Chuyển sang bản mới trong đêm 18/12/2026
url: https://luyencode.net
cover: /images/work/lcoj-new.webp
coverMobile: /images/work/lcoj-new-m.webp
stack: [Go, PostgreSQL 17, River, React 19, Vite, Refine, go-judge, Docker Compose, Caddy, Cloudflare Tunnel + R2 + Turnstile]
facts:
  - { value: "34.000+", label: "tài khoản chuyển sang bản mới, giữ nguyên mật khẩu" }
  - { value: "2,4 triệu", label: "bài nộp và 7.625 bài tập được di chuyển" }
  - { value: "≤ 150 KB", label: "JavaScript trên trang làm bài, kiểm tra trước mỗi lần gộp code" }
  - { value: "2,5 GB", label: "RAM cho toàn hệ thống mới lúc cao điểm, tính cả máy chấm" }
preview: judge
service: web
mock: false
previewNote: "Minh hoạ dựng lại bằng HTML/CSS từ hai trang chủ thật: bản đang chạy và bản viết lại. Ảnh chụp thật ở bên dưới."
order: 2
featured: true
prb:
  problem: "Hệ thống cũ khó dùng trên điện thoại và không được phép ngừng."
  built: "Viết lại toàn bộ, chuyển đổi không mất dữ liệu hay tài khoản."
  result: "≤ 150 KB JavaScript trên trang làm bài; 2,5 GB RAM cả hệ thống."
---

## Bối cảnh

Luyện Code là online judge tôi dựng và tự vận hành từ 2020: học sinh viết code, máy chấm chạy bộ test và trả kết quả trong vài giây. Hệ thống có hơn 34.000 tài khoản, 7.625 bài tập và 2,4 triệu bài nộp. 25 tổ chức (trường THCS, THPT chuyên, đại học, câu lạc bộ) dùng nó làm lớp học, và giáo viên của họ tự soạn 77% số bài tập. Phút đông nhất có 145 bài nộp.

Bản đang chạy dựng trên giao diện của mã nguồn mở DMOJ. Nó chấm tốt, nhưng có ba điểm yếu:

- Thanh điều hướng tiếng Anh và trang dày đặc chữ, làm cho máy tính bàn. Học sinh mới, nhất là học sinh dùng điện thoại, khó biết phải bấm vào đâu.
- Không có lớp học. Giáo viên phải dùng "tổ chức" thay lớp, không có sổ điểm, không có chế độ thi.
- Khó sửa thêm mà không đụng vào phần đang chạy ổn.

<div class="callout">Đây là tình huống của nhiều doanh nghiệp: hệ thống cũ vẫn đem lại người dùng mỗi ngày, nên không thể tắt đi làm lại.</div>

## Ràng buộc

- Hệ thống cũ vẫn phục vụ học sinh mỗi ngày: không được ngừng lâu, không được mất dữ liệu.
- Một người làm: không có đội hạ tầng, không có ngân sách cloud.
- Học sinh dùng điện thoại và máy trường cũ: trang phải nhẹ.

## Cách tiếp cận

**Thiết kế lại từ người dùng thật.** Hệ thống thiết kế LCOJ Pass có màu, chữ, khoảng cách và linh kiện thống nhất. Mỗi màn hình trả lời năm câu hỏi của người mới: tôi đang ở đâu, bấm gì tiếp, từ này nghĩa là gì, bấm xong thì sao, sai thì sửa thế nào. Mọi bố cục dùng được từ màn hình 360 px và không phụ thuộc rê chuột.

**Tốc độ có ngân sách, không phải lời hứa.** Trang làm bài tối đa 150 KB JavaScript nén trước khi trình soạn code tải. Một bài test tự động đo con số này trước mỗi lần gộp code, cùng với Lighthouse cho tốc độ hiện nội dung. Một lần đo ra 150,6 KB và thay đổi đó bị chặn lại; trang hiện ở mức 146,5 KB.

**Viết lại phần lõi cho gọn.** Một server Go, một PostgreSQL làm luôn hàng đợi, tìm kiếm và thông báo thời gian thực. Không Kubernetes, không Redis. Toàn bộ hệ thống, tính cả máy chấm, vừa khoảng 2,5 GB RAM ở mức cao điểm hiện tại.

### Kiến trúc

<ol class="arch" aria-label="Sơ đồ kiến trúc">
<li><b>Cloudflare</b>Tunnel, R2, Turnstile</li>
<li class="hot"><b>Server Go</b>REST, SSE, tệp tĩnh</li>
<li class="hot"><b>PostgreSQL</b>Dữ liệu, hàng đợi River, tìm kiếm, LISTEN/NOTIFY</li>
<li><b>Máy chấm</b>go-judge, 15 ngôn ngữ; kéo việc qua HTTPS, không chạm database</li>
</ol>

### Chuyển đổi mà không mất gì

- Toàn bộ dữ liệu thật đã được nạp thử vào bản mới, gồm 135.387 test case (48 GB). Mỗi lần diễn tập chạy từ đầu vào một database trống và được đối chiếu số liệu.
- Mật khẩu cũ vẫn đăng nhập được, rồi tự nâng lên chuẩn mã hoá Argon2id ở lần đăng nhập đầu.
- Máy chấm mới chấm lại bài cũ mỗi đêm. Mỗi kết quả khác bản cũ phải có lời giải thích (ví dụ: bộ test đã sửa sau khi bài được chấm Đúng) trước khi máy chấm mới được bật.
- Chuyển đổi chạy trong một đêm, có thông báo trước trên mọi trang. Bản cũ được giữ 90 ngày: nếu có sự cố, tên miền trỏ ngược về bản cũ.

## Kết quả

- Bản phát hành đầu tiên (2026.12.19) chạy nhanh trên điện thoại từ 360 px, giải thích lỗi chạy chương trình bằng tiếng Việt, có đăng nhập "Máy dùng chung" cho phòng máy trường và đăng nhập bằng mã gửi qua email cho học sinh không dùng Google.
- Bản mới đang chạy với toàn bộ dữ liệu thật trên môi trường thử nghiệm kín. Chuyển đổi chính thức vào đêm 18/12/2026, có đêm dự phòng 19/12.
- Tính năng cho giáo viên (lớp học, bảng tin lớp, bảng theo dõi học tập, thư viện đề thi) mở dần tới tháng 2/2027, cùng khoá Python cơ bản có bài giảng hoạt hình và nút xem code chạy từng bước.
