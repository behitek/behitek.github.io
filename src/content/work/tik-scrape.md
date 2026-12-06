---
title: Ứng dụng máy tính biến danh sách link thành ảnh sản phẩm đã đặt tên
client: Công cụ tải ảnh sản phẩm cho người bán hàng online
summary: Dán danh sách link hoặc mở file Excel, bấm Bắt đầu. Ứng dụng lấy toàn bộ ảnh của từng bài đăng dạng ảnh, người dùng bấm chọn ảnh cần dùng, rồi lưu thành JPEG đặt tên theo mã sản phẩm kèm file products.csv.
role: Lập trình toàn bộ, đóng gói bộ cài Windows
period: 06/2026 – 11/2026
status: Phiên bản 1.2.0
url: https://github.com/behitek/tik-scrape
stack: [Python, PySide6 (Qt), Playwright, openpyxl, Pillow, PyInstaller, NSIS]
facts:
  - { value: "4", label: "cách lấy ảnh dự phòng nhau khi trang đổi cấu trúc" }
  - { value: "1 bộ cài", label: "cho Windows, tự chuẩn bị trình duyệt ở lần chạy đầu" }
  - { value: "1 file CSV", label: "mã sản phẩm, tên sản phẩm và tên ảnh, sẵn để nhập vào danh mục" }
preview: desktop
service: tools
mock: false
previewNote: "Cửa sổ ứng dụng khi tải một danh sách link. Link và mã sản phẩm thật đã được ẩn."
order: 8
prb:
  problem: "Tải ảnh sản phẩm từng link bằng tay."
  built: "Ứng dụng máy tính lấy ảnh, đặt tên theo mã sản phẩm."
  result: "4 cách lấy ảnh dự phòng nhau; 1 file CSV sẵn để nhập."
---

## Việc làm tay mỗi ngày

Người bán hàng lấy ảnh sản phẩm từ các bài đăng dạng ảnh để làm danh mục và đăng lại trên kênh của mình. Làm tay nghĩa là mở từng bài, lưu từng ảnh, đổi tên từng file, rồi gõ lại mã sản phẩm vào bảng tính. Vài chục sản phẩm là mất cả buổi, và rất dễ đặt nhầm tên.

## Công cụ tôi làm

Một ứng dụng Windows cho người không rành kỹ thuật, làm đúng một việc trong một cửa sổ:

1. **Nạp danh sách.** Dán link vào ô, hoặc bấm "Nhập từ file…" để mở file `.txt` hay Excel có cột `url` và cột `prefix` cho mã sản phẩm. Ứng dụng có file Excel mẫu.
2. **Bắt đầu.** Ứng dụng mở lần lượt từng link và lấy toàn bộ ảnh của bài đăng. Thanh tiến độ báo đang ở link thứ mấy. Link nào lỗi thì bấm "Chạy lại lỗi" để chạy lại riêng những link đó.
3. **Chọn ảnh.** Mỗi link là một hàng: tên sản phẩm, mã sản phẩm, ô tiền tố và dải ảnh thu nhỏ. Bấm vào ảnh để chọn, rê chuột để xem ảnh lớn.
4. **Lưu.** Bấm "Lưu đã chọn": ảnh được lưu thành `tien-to_001.jpg`, `tien-to_002.jpg`… kèm `products.csv` gồm mã sản phẩm, tên sản phẩm và danh sách tên ảnh.

## Bền khi trang thay đổi

Ảnh được lấy theo bốn cách, cách sau dự phòng cho cách trước: dữ liệu nhúng sẵn trong trang, dữ liệu đọc qua JavaScript của trang, quét mã nguồn trang, và đọc thẳng từ khung trình chiếu. Trang đổi cấu trúc ở một chỗ thì ứng dụng vẫn chạy.

Việc lấy và tải ảnh chạy ở luồng riêng, nên danh sách dài vẫn cuộn và chọn ảnh mượt trong lúc ứng dụng đang tải.

## Doanh nghiệp nhận được gì

Một nhân viên không cần biết kỹ thuật biến danh sách link thành bộ ảnh đã đặt tên đúng mã và một file CSV sẵn để nhập vào danh mục. Việc cả buổi còn vài phút bấm chọn.

## Đóng gói để chỉ việc cài

PyInstaller đóng ứng dụng thành file chạy, NSIS tạo bộ cài có thông tin phiên bản. Lần chạy đầu, ứng dụng tự chuẩn bị trình duyệt cần thiết. Người dùng không phải cài Python hay gõ lệnh nào.
