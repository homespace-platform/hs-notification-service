# Hợp đồng thuê & Đặt cọc (contract)

`index.ts` export `contractEmails` (eventType -> EmailSpec, tất cả OPT_IN). Mẫu `.hbs` nhóm theo luồng: signing-needed, fully-signed, amendment, renewal, termination, settlement, complaint, digest.
`format.ts`: định dạng ngày (giờ Asia/Ho_Chi_Minh) và tiền vi-VN; chỉ các khóa dữ liệu trong allowlist mới được in ra email.
Với `AGREEMENT_FULLY_SIGNED`, email đặt cọc đính kèm bản PDF hợp đồng cọc đã ký. Email thuê đính kèm bản PDF hợp đồng thuê cùng bản cọc của chính hồ sơ đó nếu có. Nội dung email phản ánh số tệp thực gửi.
