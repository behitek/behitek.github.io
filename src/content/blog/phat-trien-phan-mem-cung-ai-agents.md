---
title: "Làm phần mềm cùng AI agents mà không mất kiểm soát"
description: "Quy trình tôi dùng để một người làm được khối lượng của một nhóm: viết yêu cầu trước, mỗi tiêu chí có test mang đúng mã, agent làm trên nhánh riêng, người review và giữ cửa production."
date: 2026-11-30
language: "vi"
category: "Engineering"
tags: ["AI agents", "Claude Code", "quy trình", "testing", "AI in SDLC"]
---

Hai tháng gần đây tôi làm hai hệ thống cùng lúc: nền tảng khoá học cho một trung tâm dạy lập trình, đang chạy production, và bản viết lại của [Luyện Code](/projects/luyencode). Gộp lại là khoảng 6.800 commit, hơn 1.700 file test và hơn 70 tài liệu yêu cầu. Một người không gõ được chừng đó code. Tôi làm được nhờ AI agents.

Nhưng "cho AI viết code" là cách nhanh nhất để có một đống code không ai hiểu. Bài này nói về phần quan trọng hơn: **quy trình giữ cho agent đi đúng đường.**

## Nguyên tắc 1: tài liệu yêu cầu là nguồn sự thật

Agent giỏi làm theo chỉ dẫn. Nó tệ ở việc đoán ý bạn. Nên trước khi có dòng code nào, mỗi chức năng có một tài liệu yêu cầu (BRD) theo một khung cố định:

- **Quy tắc nghiệp vụ** (`BR-LRN01-08`: chỉ đúng số tiền mới được mở khoá).
- **Yêu cầu chức năng**, mỗi yêu cầu có **tiêu chí chấp nhận** đo được.
- **Use case** và sơ đồ luồng.
- **Câu hỏi còn mở**: cái gì chưa rõ thì ghi ra, không để agent tự quyết.

Sau BRD là tài liệu thiết kế kỹ thuật (SRS), rồi chia thành các **increment**: những lát cắt dọc 1–3 ngày, mỗi lát giao được một thứ người dùng thấy được.

Với một nhóm người, phần giấy tờ này thường bị xem là thủ tục. Với agent, nó là **bộ nhớ dài hạn**. Phiên làm việc nào cũng bắt đầu bằng việc đọc đúng tài liệu, nên hôm nay agent không quên thứ hôm qua đã quyết.

## Nguyên tắc 2: mỗi tiêu chí chấp nhận có một test mang đúng mã

```ts
it('TC-LRN01-07 holds a payment with the wrong amount and grants nothing', async () => {
  // ...
});
```

Một script truy vết đọc toàn bộ tài liệu và toàn bộ test, rồi báo: tiêu chí nào chưa có test, test nào trỏ tới tiêu chí không tồn tại. Một increment chưa được tính là xong khi báo cáo truy vết còn lỗ hổng mới.

Cách này giải quyết nỗi sợ lớn nhất khi dùng AI: **code chạy được nhưng làm sai yêu cầu.** Agent không tự đánh dấu "xong" được. Chỉ test theo tiêu chí mới quyết định chuyện đó.

## Nguyên tắc 3: agent làm trên nhánh riêng, người giữ cửa merge

Ở Luyện Code bản mới, tôi chạy 6–8 agent song song. Mỗi agent:

1. Nhận một hạng mục đã đủ điều kiện bắt đầu (các phần nó phụ thuộc đã merge).
2. Làm trong **git worktree riêng**, nên không giẫm chân nhau.
3. Chạy toàn bộ kiểm tra local: format, lint, type check, unit, integration, e2e, ngân sách hiệu năng.
4. Mở pull request kèm **ảnh chụp màn hình desktop và di động 360 px** của mọi màn hình liên quan.

Không agent nào tự merge. Phiên chính đọc diff, xem ảnh, chạy lại cổng chất lượng rồi mới merge. Code chạm tới sandbox chấm bài, đăng nhập hay thanh toán còn phải qua một lượt **review bảo mật riêng**.

Ảnh chụp màn hình bắt buộc nghe có vẻ thừa, nhưng nó bắt được những lỗi test không bắt: chữ tiếng Việt bị cắt dấu, nút bị đẩy ra ngoài màn hình 360 px, khoảng trắng vô lý.

## Nguyên tắc 4: production cần người xác nhận, không ngoại lệ

Deploy, rollback, migration, khôi phục dữ liệu, sửa tay trong database: mọi thao tác trên production đều phải có người xác nhận, **mỗi lần một thao tác**. Script deploy tự chặn nếu thiếu xác nhận. Agent đề xuất đúng câu lệnh rồi dừng lại chờ.

Thông tin đăng nhập, địa chỉ IP, tên máy chủ chỉ nằm trong một file không được commit. Tài liệu chỉ nhắc tên biến, không bao giờ chép giá trị.

## Nguyên tắc 5: CI chạy local, nên luôn chạy

Cả hai dự án không dùng CI trên GitHub vì nó tốn tiền với repo riêng tư. Thay vào đó, một lệnh `ci:local` chạy mọi thứ trên máy: test, build, kiểm tra tài liệu, quét bí mật, kiểm tra giấy phép thư viện, so hợp đồng API. Pull request phải ghi kết quả lần chạy đó.

Ích lợi phụ: agent tự chạy được đúng lệnh đó, nên nó sửa lỗi của chính mình trước khi tôi phải nhìn thấy.

## Những gì vẫn khó

- **Quyết định sản phẩm.** Agent không biết phụ huynh sẽ phản ứng thế nào với một banner, hay giáo viên có cần một nút hay không. Những câu hỏi về tiền, pháp lý, trẻ em, thương hiệu luôn về tay người.
- **Review là nút thắt.** Khi 8 agent cùng mở PR, tốc độ của cả hệ thống bằng tốc độ đọc diff của tôi. Tài liệu tốt và PR nhỏ giúp nhiều hơn mọi mẹo prompt.
- **Thiết kế giao diện.** Agent làm theo design system rất tốt, nhưng design system phải do người dựng trước: màu, chữ, khoảng cách, quy tắc ý nghĩa màu.

## Điều này có ý nghĩa gì với khách hàng

Một dự án vừa và nhỏ trước đây cần 3–5 người: phân tích nghiệp vụ, backend, frontend, QA, vận hành. Với quy trình này, bạn làm việc với **một người chịu trách nhiệm từ đầu tới cuối**, nhận bản chạy được mỗi tuần, và có tài liệu, test, ảnh chụp cho mọi thay đổi để người khác tiếp quản được nếu cần.

Nếu bạn đang cân nhắc một dự án mà báo giá của các công ty phần mềm làm bạn chùn tay, [hãy gửi tôi một đoạn mô tả](mailto:hello@behitek.com?subject=Trao%20%C4%91%E1%BB%95i%20d%E1%BB%B1%20%C3%A1n). Tôi sẽ trả lời bằng một bản phạm vi cụ thể, không phải một con số chung chung.
