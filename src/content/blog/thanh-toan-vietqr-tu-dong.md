---
title: "Thanh toán VietQR tự xác nhận: từ mã QR tới mở khoá học trong 2 phút"
description: "Cách tôi làm thanh toán chuyển khoản tự động cho một nền tảng khoá học: tự sinh mã VietQR theo chuẩn NAPAS, nhận webhook ngân hàng, đối chiếu lại với API và xử lý sáu tình huống tiền về sai."
date: 2026-11-30
language: "vi"
category: "Web"
tags: ["VietQR", "thanh toán", "webhook", "Next.js", "PostgreSQL"]
---

Phần lớn khách hàng Việt Nam thích chuyển khoản hơn quẹt thẻ. Với một trung tâm đào tạo, điều đó thường có nghĩa là: tư vấn qua Zalo, gửi số tài khoản, chờ phụ huynh chụp màn hình biên lai, nhân viên mở app ngân hàng đối soát, rồi mới gửi link khoá học. Mỗi đơn mất 10 tới 30 phút công, và hay sai vào đúng ngày đông khách.

Khi xây nền tảng cho một trung tâm dạy lập trình, tôi đặt mục tiêu: **95% đơn được mở khoá học trong vòng 2 phút sau khi tiền về, không cần ai bấm nút.** Bài này kể cách làm, và những chỗ dễ sai mà tài liệu của các cổng thanh toán ít khi nhắc tới.

:::note
Luồng thanh toán trong bài đã được xây và kiểm thử bằng bản giả lập ngân hàng. Thời điểm bật cho học viên do trung tâm quyết định.
:::

## Kiến trúc tổng thể

```text
Người mua ──quét QR──▶ App ngân hàng ──chuyển khoản──▶ Tài khoản của trung tâm
                                                         │
                         SePay theo dõi biến động số dư ◀┘
                                     │ webhook có chữ ký
                                     ▼
              LMS: xác thực ─▶ gọi lại API SePay ─▶ đối chiếu ─▶ mở khoá học
```

Không có cổng thẻ, nên không mất 2–3% phí giao dịch. Tiền vào thẳng tài khoản của trung tâm. Hệ thống chỉ cần biết **khi nào tiền về, bao nhiêu, cho đơn nào**.

## Bước 1: tự sinh mã VietQR, không cần dịch vụ bên ngoài

VietQR là mã QR theo chuẩn EMVCo mà NAPAS định nghĩa cho chuyển khoản liên ngân hàng. Nhiều người gọi API của bên thứ ba để lấy ảnh QR. Không cần: payload chỉ là một chuỗi TLV (mã trường, độ dài, giá trị) cộng mã kiểm tra CRC-16 ở cuối.

```ts
const tlv = (id: string, value: string) => `${id}${String(value.length).padStart(2, '0')}${value}`;

export function buildVietQr({ bankBin, accountNo, amountVnd, reference }: VietQrInput) {
  const merchant =
    tlv('00', 'A000000727') +                              // NAPAS
    tlv('01', tlv('00', bankBin) + tlv('01', accountNo)) + // ngân hàng + số tài khoản
    tlv('02', 'QRIBFTTA');                                 // dịch vụ: chuyển tới tài khoản
  const body =
    tlv('00', '01') + tlv('01', '12') +  // phiên bản, QR động (có số tiền)
    tlv('38', merchant) +
    tlv('53', '704') +                   // VND
    tlv('54', String(amountVnd)) +
    tlv('58', 'VN') +
    tlv('62', tlv('08', reference)) +    // nội dung chuyển khoản
    '6304';
  return body + crc16Ccitt(body);        // CRC-16/CCITT-FALSE, 4 ký tự hex
}
```

Vì tự sinh, tôi viết được hàm `parseVietQr` ngược lại và test vòng tròn: sinh, đọc lại, so từng trường. Một bài test đơn giản bắt được lỗi độ dài trường mà chỉ nhìn ảnh QR sẽ không bao giờ thấy.

## Bước 2: mã tham chiếu phải sống sót qua app ngân hàng

Mỗi lần thanh toán có một mã tham chiếu riêng, đặt sẵn trong nội dung chuyển khoản. Thiết kế của tôi: `LMS` + 8 ký tự Crockford base32 sinh từ 40 bit ngẫu nhiên. Bỏ các chữ I, L, O, U để không ai đọc nhầm `0` với `O` hay `1` với `I` khi phải gõ tay.

Điều cần lường trước: **app ngân hàng có thể sửa nội dung chuyển khoản của bạn.** Có app chèn dấu cách, có app thêm dấu gạch, có app ghép tên người gửi vào trước. Nên khi đối chiếu, tôi chuẩn hoá trước rồi mới tìm:

```ts
const normalize = (content: string) => content.toUpperCase().replace(/[\s._-]+/g, '');
const findReference = (content: string) => /LMS[0-9A-HJKMNP-TV-Z]{8}/.exec(normalize(content))?.[0] ?? null;
```

## Bước 3: đừng tin webhook, hãy hỏi lại

Webhook có chữ ký là cần, nhưng chưa đủ. Mỗi khi nhận thông báo "có tiền về", hệ thống **gọi lại API của nhà cung cấp** để lấy giao dịch đó lần nữa, rồi so năm trường: mã giao dịch, chiều tiền, số tiền, số tài khoản, nội dung. Lệch bất kỳ trường nào thì không mở khoá học, chỉ ghi lại để nhân viên xem.

Cách này chặn được cả webhook giả lẫn lỗi phía nhà cung cấp, đổi lại chỉ tốn thêm một lời gọi API cho mỗi đơn.

Ngoài ra:

- **Idempotent theo mã giao dịch.** Nhà cung cấp gửi lại webhook là chuyện bình thường. Ràng buộc unique trong PostgreSQL đảm bảo một giao dịch chỉ được xử lý một lần.
- **Khoá dòng khi đối chiếu.** Đơn hàng và yêu cầu thanh toán được `SELECT ... FOR UPDATE` trong cùng transaction, để hai webhook tới cùng lúc không cùng mở khoá.
- **Phần việc chậm chạy sau.** Gửi email xác nhận, cấp quyền khoá học, thông báo cho phụ huynh đi qua hàng đợi, nên webhook trả lời ngay trong vài chục mili giây.

## Bước 4: sáu kiểu tiền về sai

Phần này mới là phần tốn thời gian. Luật đối chiếu của tôi rất hẹp: **chỉ khi đúng mã, đúng số tiền (không chênh một đồng), và chuyển trước giờ hết hạn** thì mới tự mở khoá. Mọi trường hợp khác đều được giữ lại kèm lý do, không cấp gì:

| Tình huống | Lý do giữ | Ai xử lý |
| --- | --- | --- |
| Chuyển trùng lần hai | `duplicate` | Nhân viên hoàn tiền |
| Đơn đã huỷ mà tiền vẫn về | `order_cancelled` | Nhân viên liên hệ |
| Chuyển sau khi yêu cầu hết hạn | `late` | Nhân viên xác nhận giá còn đúng |
| Sai số tiền | `wrong_amount` | Nhân viên, yêu cầu vẫn mở để chuyển bù |
| Người khác đã mua khoá này cho học viên | `already_owned` | Nhân viên hoàn hoặc đổi khoá |
| Không tìm thấy mã tham chiếu | không khớp đơn | Nhân viên gán tay |

Vì sao không "dễ dãi" một chút, ví dụ chấp nhận lệch vài nghìn đồng? Vì mỗi ngoại lệ tự động là một lỗ hổng đối soát cuối tháng. Mục tiêu là **không bao giờ cấp nhầm**. Còn những ca hiếm thì một màn hình rõ ràng cho nhân viên xử lý trong 30 giây là đủ.

Một chi tiết nhỏ: có ngân hàng chỉ gửi **ngày** giao dịch mà không có giờ. Khi đó hệ thống lấy thời điểm nhận thông báo làm giờ thanh toán, để luật "chuyển trước giờ hết hạn" vẫn áp dụng được.

## Dự phòng và đo đạc

- **Nhà cung cấp dự phòng.** Bộ điều hợp thanh toán là một interface. SePay là chính, payOS là phương án thay thế, và có một bản giả lập để test end-to-end mà không cần tiền thật.
- **Đo độ trễ thật.** Một script đo khoảng cách từ giờ ngân hàng ghi nhận tới giờ khoá học được mở, để biết mục tiêu 2 phút có đang đạt hay không, thay vì đoán.
- **Màn hình cho nhân viên.** Danh sách giao dịch đang giữ, lý do, và nút xử lý. Không ai phải mở app ngân hàng để đối soát nữa.

## Tóm lại

Thanh toán chuyển khoản tự động không khó ở phần "nhận webhook". Nó khó ở chỗ thế giới thật lộn xộn: người mua chuyển thiếu, chuyển muộn, chuyển hai lần, app ngân hàng sửa nội dung. Thiết kế đúng là **tự động hoá thật chặt trường hợp chuẩn, và đưa mọi ngoại lệ về một chỗ có tên, có lý do, có người xử lý.**

Nếu bạn đang chốt đơn qua Zalo và đối soát bằng mắt, đây là một trong những thay đổi hoàn vốn nhanh nhất. [Gửi tôi website của bạn](/#proposal), tôi sẽ nói cụ thể nên làm thế nào cho mô hình của bạn.
