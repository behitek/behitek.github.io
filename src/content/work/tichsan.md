---
title: Hệ thống tự thu thập dữ liệu mỗi ngày và tự viết báo cáo tuần
client: Tích Sản, chuyên trang dữ liệu quỹ mở của luyencode.net
summary: Mỗi tối, hệ thống tự lấy NAV, quy mô, biểu phí của các quỹ mở và tin tức từ 4 nguồn báo, lưu lại rồi dựng lại website. Cuối tuần, báo cáo thị trường tự viết từ dữ liệu đó. Không ai phải chép số liệu bằng tay.
role: Thiết kế, lập trình toàn bộ, vận hành
period: 09/2026 – nay
status: Đang chạy
url: https://tichsan.luyencode.net/thi-truong/
stack: [Astro, Preact, uPlot, Node.js, GitHub Actions, Cloudflare Pages, Pagefind]
facts:
  - { value: "73", label: "quỹ mở được theo dõi, dữ liệu cập nhật mỗi ngày" }
  - { value: "2 lần/ngày", label: "thu thập tin từ 9 chuyên mục của 4 trang báo, tự gắn chủ đề" }
  - { value: "0", label: "bước làm tay để ra báo cáo tuần" }
preview: report
service: tools
mock: false
previewNote: "Dựng lại trang báo cáo thật bằng HTML/CSS, với số liệu thật của tuần 48/2026."
order: 9
prb:
  problem: "Cập nhật số liệu và viết báo cáo tuần bằng tay."
  built: "Thu thập tự động mỗi tối, báo cáo tuần tự viết từ dữ liệu."
  result: "73 quỹ theo dõi hằng ngày; 0 bước làm tay ra báo cáo."
---

## Việc làm tay mỗi tuần

Theo dõi khoảng 70 quỹ mở nghĩa là mỗi ngày phải ghi lại giá trị tài sản ròng (NAV), quy mô quỹ, biểu phí, đọc tin từ vài trang báo. Cuối tuần, ai đó gom lại thành một bản tóm tắt: nhóm quỹ nào tăng, nhóm nào giảm, quỹ nào lập đỉnh mới, tin gì đáng chú ý. Đó là việc bảng tính và sao chép, lặp lại mỗi tuần, và mỗi lần chép là một lần có thể sai.

## Công cụ tôi làm

- **Bộ thu thập chạy theo lịch.** 19:30 mỗi tối, hệ thống lấy dữ liệu quỹ: danh sách quỹ (kể cả quỹ đã ngừng), NAV, quy mô theo kỳ, lịch sử biểu phí, danh mục đầu tư hằng tháng. Tin tức lấy hai lần mỗi ngày, lúc 8\:00 và 19\:30, từ 9 chuyên mục của CafeF, Vietstock, VnEconomy và VnExpress, rồi tự gắn chủ đề theo quy tắc.
- **Lưu lại thứ nguồn không giữ.** Nguồn dữ liệu chỉ trả kỳ báo cáo mới nhất, nên hệ thống tự lưu lịch sử. Mỗi lần thu thập là một lần ghi vào kho dữ liệu, có nhật ký thay đổi.
- **Tự dựng lại website.** Mỗi lần dữ liệu mới được ghi, website được build lại và đưa lên Cloudflare. Nếu nguồn lỗi, hệ thống giữ bản dữ liệu gần nhất, website không bao giờ hỏng vì nguồn.
- **Báo cáo tuần tự viết.** Báo cáo được dựng lại từ lịch sử NAV mỗi lần build: trung vị theo nhóm quỹ, số quỹ tăng và giảm, quỹ lập đỉnh mới, quỹ tăng và giảm nhiều nhất, tin đáng chú ý, biểu đồ 12 tuần. Một tuần được tính là xong khi đã có NAV phiên thứ Sáu.

Tuần 48/2026, báo cáo tổng hợp từ NAV của 69 quỹ: quỹ cổ phiếu trung vị giảm 3,34% (không quỹ nào tăng trong 33 quỹ), quỹ trái phiếu trung vị tăng 0,16%. Không ai viết tay câu nào trong đó.

## Doanh nghiệp nhận được gì

Báo cáo nào được làm lại từ cùng một nguồn mỗi tuần đều có thể tự chạy: giá nhập hàng, tồn kho, giá của đối thủ, tin trong ngành. Dữ liệu được lấy đúng giờ, lưu lại có lịch sử, báo cáo tự ra và gửi đi. Nhân viên đọc và quyết định, thay vì chép số.

## Không có máy chủ phải trông

Lịch chạy là GitHub Actions, website là trang tĩnh trên Cloudflare Pages, tìm kiếm dùng chỉ mục tĩnh dựng sẵn lúc build. Không có máy chủ riêng nào phải thuê, vá lỗi hay khởi động lại.
