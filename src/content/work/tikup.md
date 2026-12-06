---
title: Extension Chrome đăng video hàng loạt, gắn đúng sản phẩm cho từng video
client: TikUp, công cụ cho đội vận hành shop online
summary: Người vận hành chuẩn bị video, mô tả và mã sản phẩm một lần cho cả lô. Extension đăng lần lượt từng video ngay trong trình duyệt họ đang dùng, đọc lại mọi giá trị trước khi bấm đăng, và dừng ngay khi có gì không khớp.
role: Viết đặc tả, thiết kế giao diện, lập trình toàn bộ
period: 06/2026 – nay
status: Phiên bản 2.0.4, đang dùng nội bộ
stack: [Chrome Extension (Manifest V3), JavaScript, Service worker, Content script, File System Access API, node:test + jsdom]
facts:
  - { value: "16", label: "bước đăng tự động cho mỗi video, mỗi bước có trạng thái riêng" }
  - { value: "279", label: "file test tự động, chạy không cần mạng hay tài khoản thật" }
  - { value: "10", label: "tài liệu đặc tả viết trước khi lập trình" }
preview: extension
service: tools
mock: false
previewNote: "Bảng điều khiển của TikUp đăng một hàng video. Tên shop và mã sản phẩm thật đã được ẩn."
order: 7
prb:
  problem: "Đăng từng video bằng tay, dễ gắn nhầm sản phẩm."
  built: "Extension Chrome đăng cả lô, đọc lại giá trị trước khi bấm đăng."
  result: "16 bước tự động mỗi video; 279 file test tự động."
---

## Việc làm tay mỗi ngày

Một người vận hành đăng nhiều video ngắn mỗi ngày cho vài gian hàng. Mỗi video cần mô tả, hashtag và **đúng sản phẩm** đi kèm. Làm tay thì một video mất vài phút điền form. Sai một mã sản phẩm là khách bấm vào và thấy hàng khác, ngay trên gian hàng thật.

## Công cụ tôi làm

Một extension Chrome chạy trong chính hồ sơ Chrome người vận hành dùng hằng ngày, với tài khoản họ đã đăng nhập sẵn. Không cần cài phần mềm khác, không cần máy riêng.

- **Chuẩn bị một lần cho cả lô.** Video đặt trong một thư mục làm việc. Tên tệp dạng `3_ao-thun-basic_SP1042.mp4`: số đầu là thứ tự đăng, phần cuối là mã sản phẩm. Mô tả lấy từ mẫu theo nhóm hàng, sửa riêng từng video được.
- **Đúng sản phẩm cho đúng video.** Danh mục sản phẩm nhập từ file CSV. Extension chỉ gắn sản phẩm khớp đúng mã trong tên tệp, không bao giờ chọn đại.
- **Đọc lại trước khi đăng.** Sau khi điền, extension đọc lại mô tả, sản phẩm, quyền riêng tư và lịch đăng từ trang. Một giá trị không khớp là dừng, không bấm đăng.
- **Biết rõ video nào xong, video nào lỗi.** Bảng hàng đợi hiện trạng thái từng video. Video lỗi ghi rõ bước nào hỏng và lưu lại bằng chứng: trang đã hiện gì lúc đó.
- **Không mất dữ liệu.** Hàng đợi, kết quả và lịch sử lưu ngay trong thư mục làm việc. Đóng trình duyệt, mở lại vẫn còn nguyên.

## Doanh nghiệp nhận được gì

Nhân viên làm phần cần con người: chọn video, viết mô tả. Phần lặp lại (điền form, gắn sản phẩm, bấm đăng, ghi kết quả) do công cụ làm, và công cụ không đoán. Khi trang đăng đổi giao diện, công cụ dừng an toàn và chỉ ra chỗ cần sửa, thay vì đăng sai lên gian hàng.

## Cách làm

- Bản đầu là ứng dụng desktop. Bản hiện tại chuyển thành extension để chạy ngay trong trình duyệt của người dùng.
- Trước khi viết code, tôi viết mười tài liệu đặc tả cho mười nhóm chức năng. Ở chỗ tài liệu không nói rõ, hành vi của bản desktop là chuẩn.
- Test chạy bằng `node:test` và jsdom trên các mẫu HTML của trang đăng, nên không cần mạng hay tài khoản thật.
- Trong vài tuần chạy thật, trang đăng đổi giao diện nhiều lần. Mỗi lần như vậy, bằng chứng lưu lại giúp sửa đúng chỗ trong ngày.
