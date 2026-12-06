---
title: "Viết lại một online judge hơn 34.000 tài khoản: một server Go, một PostgreSQL, không gì khác"
description: "Vì sao bản viết lại của Luyện Code bỏ Redis, Elasticsearch và Kubernetes, để PostgreSQL làm luôn hàng đợi, tìm kiếm và pub/sub, và cả hệ thống tính cả máy chấm vừa 2,5 GB RAM."
date: 2026-11-30
language: "vi"
category: "Engineering"
tags: ["Go", "PostgreSQL", "kiến trúc", "online judge", "River"]
---

[Luyện Code](/projects/luyencode) là online judge miễn phí tôi vận hành từ 2020: hơn 34.000 tài khoản, 25 trường và câu lạc bộ dùng để dạy, cao điểm 145 bài nộp trong một phút. Không có đội hạ tầng, không có ngân sách cloud. Khi quyết định viết lại, ràng buộc đầu tiên tôi đặt ra không phải tính năng mà là chi phí: **toàn bộ hệ thống phải chạy trên một VPS ở Việt Nam, tối đa 6 vCPU.**

Bài này nói về những lựa chọn kiến trúc đến từ ràng buộc đó. Chúng áp dụng được cho hầu hết sản phẩm của doanh nghiệp vừa và nhỏ ở Việt Nam, nơi hoá đơn máy chủ hằng tháng quan trọng hơn khả năng phục vụ một triệu người dùng.

## Đếm tiến trình trước khi đếm tính năng

Một kiến trúc "chuẩn" cho hệ thống kiểu này thường gồm: API server, worker, Redis cho hàng đợi và cache, Elasticsearch cho tìm kiếm, một message broker cho thời gian thực, và Kubernetes để điều phối tất cả. Mỗi thành phần nghe đều hợp lý. Gộp lại thì là sáu thứ phải theo dõi, sao lưu, nâng cấp và hiểu khi nó hỏng lúc 2 giờ sáng.

Bản mới có đúng hai loại tiến trình lâu dài: **một server Go** và **một PostgreSQL**. Máy chấm là các worker riêng, nhưng chúng chỉ kéo việc qua HTTPS và không bao giờ chạm vào database.

## PostgreSQL làm bốn việc

**Hàng đợi công việc: River.** Gửi email, dựng báo cáo PDF, tính rating sau contest đều là job trong PostgreSQL. Ưu điểm lớn nhất không phải chuyện bớt một dịch vụ, mà là **transaction**: tạo bài nộp và xếp job chấm trong cùng một transaction, nên không bao giờ có bài nộp "mồ côi" vì Redis và database lệch nhau.

**Tìm kiếm toàn văn.** Hàng nghìn bài tập với tiêu đề và đề bài tiếng Việt. `tsvector` cộng chỉ mục GIN đủ nhanh, và kết quả luôn khớp với dữ liệu vì nó nằm cùng chỗ.

**Pub/sub cho thời gian thực.** `LISTEN/NOTIFY` đẩy sự kiện tới server Go, server đẩy tiếp xuống trình duyệt qua server-sent events. Bảng xếp hạng contest và kết quả chấm cập nhật trực tiếp mà không cần broker riêng. Một bài thử tải phát tin nhắn tới 2.000 người đang online cho thấy lần giao cuối cùng mất 0,16 giây.

**Dữ liệu chính.** Tất nhiên. Truy vấn danh sách lớp 5.000 thành viên có p95 là 9 ms.

## Go cho server, sinh code cho phần nhàm chán

Server viết bằng Go với Huma cho REST. OpenAPI 3.1 được **sinh từ code**, rồi client TypeScript và schema Zod của frontend lại được **sinh từ OpenAPI**. Đổi một trường ở backend thì frontend báo lỗi kiểu ngay khi build. Một bước kiểm tra hợp đồng API (oasdiff) chặn các thay đổi phá vỡ client cũ.

Truy vấn SQL viết tay, `sqlc` sinh code Go có kiểu. Không ORM. Với một hệ thống mà hiệu năng của vài truy vấn quyết định trải nghiệm, nhìn thấy đúng câu SQL đang chạy đáng giá hơn sự tiện lợi.

## Máy chấm: an toàn trước, nhanh sau

Code của học sinh là code không tin được. Mỗi bài chạy trong sandbox go-judge với giới hạn CPU, bộ nhớ, tiến trình và file. Mỗi ngôn ngữ có một image dựng lại được. Một bộ test tương thích chạy mọi ngôn ngữ qua các ca biên: tràn bộ nhớ, vòng lặp vô hạn, fork bomb, đọc file hệ thống.

Cổng quan trọng nhất khi chuyển hệ thống: **bài đã AC ở bản cũ thì phải vẫn AC ở bản mới, bài sai vẫn phải sai.** Đổi máy chấm mà làm thay đổi kết quả của học sinh là mất niềm tin ngay lập tức.

## Ngân sách hiệu năng là test, không phải lời hứa

Mỗi ngân sách là một test có thể làm build thất bại:

- Trang làm bài: tối đa **150 KB JavaScript nén**. Một lần đo ra 150,6 KB và bản build bị chặn lại cho tới khi gọn lại.
- Danh sách bài tập: p95 **300 ms**.
- Sự kiện thời gian thực: p95 dưới **1 giây**.
- Lighthouse kiểm tra LCP, CLS, TBT trên các trang công khai.

Học sinh dùng máy phòng lab cũ và điện thoại giá rẻ. Ngân sách không có test đi kèm sẽ bị vượt từng chút một, không ai để ý.

## Kết quả

Ở mức cao điểm hiện tại, **toàn bộ hệ thống, tính cả máy chấm, vừa khoảng 2,5 GB RAM**, phục vụ 14.000–50.000 bài nộp mỗi tháng. Những thứ cần mở rộng toàn cầu (CDN, lưu file tĩnh, chống bot) giao cho Cloudflare. Phần còn lại nằm gọn trên một máy chủ đặt tại Việt Nam, gần người dùng, và dữ liệu cá nhân của học sinh ở lại trong nước.

## Bài học cho sản phẩm của bạn

Nếu bạn đang trả tiền cho năm dịch vụ cloud để chạy một sản phẩm vài nghìn người dùng, rất có thể bạn đang trả cho độ phức tạp chứ không phải cho quy mô. Một server viết cẩn thận cộng một PostgreSQL được cấu hình đúng sẽ đi rất xa, và rẻ hơn nhiều.

Đó cũng là một trong những việc tôi làm trong mảng [cứu sản phẩm đang chạy](/#services-rescue): đọc hạ tầng hiện tại, đo, rồi đề xuất cắt những gì không cần.
