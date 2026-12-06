---
title: "Chấm website như chấm code: 16 bài kiểm tra tôi chạy trước khi gửi đề xuất"
description: "Máy chấm website tôi dùng khi viết đề xuất kiểm tra những gì, vì sao từng mục ảnh hưởng tới doanh thu của doanh nghiệp nhỏ, và cách tôi xây nó trên một Cloudflare Worker."
date: 2026-11-30
language: "vi"
category: "Web"
tags: ["SEO", "hiệu năng", "Cloudflare Workers", "audit", "doanh nghiệp nhỏ"]
---

Tôi đã viết một online judge: học sinh nộp code, máy chấm chạy trên bộ test và trả về `AC` (đúng), `WA` (sai) hay `TLE` (quá thời gian). Sáu năm vận hành [Luyện Code](/projects/luyencode) dạy tôi một điều: **phản hồi nhanh và cụ thể làm người ta sửa bài nhanh hơn mọi lời khuyên chung chung.**

Nên khi bắt đầu nhận dự án cho doanh nghiệp, tôi làm một máy chấm cho website: nhập tên miền, khoảng 10 giây sau có kết quả cho 16 bài kiểm tra. Bài này giải thích từng bài kiểm tra, và vì sao chúng là những thứ đầu tiên tôi xem khi một khách hàng gửi website.

:::note
Máy chấm này không còn chạy công khai trên trang chủ. Giờ tôi dùng nó nội bộ, như một phần đầu vào khi viết **đề xuất cải thiện website** bằng tay: cả kỹ thuật lẫn tính năng còn thiếu. Bạn [gửi website ở trang chủ](/#proposal) và nhận đề xuất miễn phí trong 2 ngày làm việc.
:::

## Vì sao không dùng Lighthouse hay PageSpeed?

Chúng rất tốt, và tôi vẫn dùng khi làm việc chi tiết. Nhưng với chủ doanh nghiệp, chúng có hai vấn đề: điểm số trừu tượng (63/100 nghĩa là gì?) và quá nhiều mục kỹ thuật không liên quan tới việc bán hàng. Máy chấm này cố ý hẹp: **chỉ kiểm tra những thứ một người không rành kỹ thuật cũng hiểu vì sao cần sửa.**

## 16 bài kiểm tra

### Nhóm 1: khách có vào được không

1. **Máy chủ trả lời.** Trang chủ trả về HTTP 200. Nghe hiển nhiên, nhưng tôi từng gặp website trả 500 cho bot mà vẫn hiển thị bình thường trên trình duyệt, nên Google không index được.
2. **HTTPS và chuyển hướng.** Có HTTPS thôi chưa đủ: bản `http://` phải tự chuyển sang `https://`. Nếu không, ai gõ tay tên miền sẽ thấy cảnh báo "Không bảo mật".
3. **Thời gian máy chủ phản hồi.** Từ lúc gửi yêu cầu tới lúc có byte đầu tiên, đo từ máy chủ Cloudflare gần Việt Nam. Trên 800 ms là `TLE`. Lý do thường gặp: hosting giá rẻ đặt ở nước ngoài, WordPress không có cache, hoặc trang chủ gọi chục truy vấn database.
4. **Dung lượng HTML.** Trên 250 KB là `TLE`. Thủ phạm hay gặp: page builder nhét toàn bộ CSS vào trang, hoặc mã nhúng của chục plugin.

### Nhóm 2: Google có hiểu không

5. **Tiêu đề trang.** 10–70 ký tự. Đây là dòng chữ xanh trên kết quả tìm kiếm. Rất nhiều website để "Trang chủ" hoặc "Home".
6. **Mô tả meta.** 50–170 ký tự. Không có thì Google tự cắt một đoạn bất kỳ trên trang, thường là menu.
7. **Dữ liệu cấu trúc (JSON-LD).** Cho Google biết bạn là cửa hàng, phòng khám hay trung tâm đào tạo, kèm địa chỉ, giờ mở cửa, đánh giá. Đây là cách có kết quả tìm kiếm "giàu" hơn đối thủ.
8. **robots.txt và sitemap.** Giúp Google tìm hết các trang, nhất là trang sản phẩm mới.
9. **Khai báo ngôn ngữ.** `<html lang="vi">`. Thiếu nó, Chrome có thể đề nghị "Dịch trang này" với chính khách Việt của bạn.

### Nhóm 3: khách có liên hệ được không

10. **Hiển thị trên điện thoại.** Thẻ viewport. Thiếu nó, trang trên di động bị thu nhỏ như bản máy tính. Với khách Việt, phần lớn lượt truy cập đến từ điện thoại.
11. **Ảnh xem trước khi chia sẻ.** Thẻ `og:title` và `og:image`. Khi khách gửi link website cho nhau qua Zalo hay Facebook, đây là thứ quyết định link trông chuyên nghiệp hay trống trơn.
12. **Kênh liên hệ nhanh.** Nút Zalo, số điện thoại bấm được, hoặc khung chat. Với doanh nghiệp nhỏ ở Việt Nam, đây thường là kênh chốt đơn chính, vậy mà rất hay thiếu trên bản di động.
13. **Đo lường.** GA4, Cloudflare Web Analytics, Facebook Pixel hay bất kỳ công cụ nào. Không đo thì không biết quảng cáo có hiệu quả không.

### Nhóm 4: chi tiết nhỏ nói lên sự chỉn chu

14. **Mô tả ảnh (alt).** Giúp Google Hình ảnh hiểu sản phẩm, và giúp người khiếm thị dùng trình đọc màn hình.
15. **Favicon.** Biểu tượng trên tab trình duyệt và trên kết quả tìm kiếm trên di động.
16. **HSTS.** Tiêu đề bảo mật bắt trình duyệt luôn dùng HTTPS. Bật được bằng một công tắc trên Cloudflare.

## Cách máy chấm được xây

Toàn bộ chạy trong một Cloudflare Worker, cùng Worker phục vụ website này:

```ts
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname === '/api/audit') return handleAudit(req, ctx);
    return env.ASSETS.fetch(req); // phần còn lại là trang tĩnh Astro
  },
};
```

Vài quyết định đáng kể:

**Không cho chấm địa chỉ nội bộ.** Một công cụ "nhập URL, máy chủ đi tải" là lời mời cho tấn công SSRF. Máy chấm chỉ nhận tên miền công khai ở cổng mặc định, từ chối địa chỉ IP, `localhost` và các đuôi mạng nội bộ. Nó tự đi theo từng bước chuyển hướng (tối đa 5) và **kiểm tra lại từng điểm đến**, vì một tên miền công khai có thể chuyển hướng vào địa chỉ nội bộ.

**Giới hạn mọi thứ.** Mỗi lần tải tối đa 9 giây và 1,5 MB HTML. Các lần tải phụ (robots.txt, sitemap, favicon, bản http) chạy song song với giới hạn 5 giây.

**Cache theo tên miền 10 phút.** Ai chia sẻ link kết quả cho đồng nghiệp sẽ thấy ngay, và máy chủ của khách không bị gọi liên tục.

**Đọc HTML bằng biểu thức chính quy, có chủ đích.** Một parser HTML đầy đủ an toàn hơn về lý thuyết, nhưng ở đây mọi kiểm tra chỉ cần biết "thẻ này có hay không". Biểu thức chính quy cho kết quả đúng trên hầu hết website thật, và Worker chạy trong vài mili giây CPU.

## Giới hạn của máy chấm

Nó chỉ đọc **trang chủ** và **HTML gốc**. Website dựng hoàn toàn bằng JavaScript phía trình duyệt có thể bị chấm oan ở vài mục, vì máy chấm không chạy JavaScript. Nó không đo tốc độ tải ảnh, không kiểm tra nội dung có thuyết phục không, không thử luồng mua hàng.

Đó là phần tôi làm bằng tay khi viết đề xuất: mở website trên điện thoại thật, thử mua một món, đọc mã nguồn nếu bạn cho phép, xem còn thiếu tính năng gì để bán được hàng, rồi gửi lại danh sách việc cần làm xếp theo ảnh hưởng tới doanh thu.

[Gửi website của bạn để nhận đề xuất miễn phí](/#proposal).
