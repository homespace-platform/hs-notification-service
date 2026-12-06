<div align="center">

# HomeSpace Notification Service

**Thông báo trong ứng dụng, thời gian thực, push và email.**

**Tiếng Việt** · [English](README.md)

![NestJS 12](https://img.shields.io/badge/NestJS%2012-2563eb?style=flat-square) ![TypeScript](https://img.shields.io/badge/TypeScript-2563eb?style=flat-square) ![MongoDB](https://img.shields.io/badge/MongoDB-2563eb?style=flat-square) ![Kafka](https://img.shields.io/badge/Kafka-2563eb?style=flat-square) ![Firebase](https://img.shields.io/badge/Firebase-2563eb?style=flat-square) ![Last commit](https://img.shields.io/github/last-commit/homespace-platform/hs-notification-service?style=flat-square&label=last%20commit) ![Commits](https://img.shields.io/github/commit-activity/t/homespace-platform/hs-notification-service?style=flat-square&label=commits) [![CI](https://img.shields.io/github/actions/workflow/status/homespace-platform/hs-notification-service/publish-image.yml?style=flat-square&label=build)](https://github.com/homespace-platform/hs-notification-service/actions)

</div>

---

## Tổng quan

Nhận sự kiện nghiệp vụ từ Kafka và gửi đến người dùng (MongoDB `homespace_notification`, cổng `8085`). Lưu feed riêng từng người kèm số chưa đọc và tùy chọn, đẩy realtime qua Socket.IO, push qua Firebase và email qua Resend.

## Tính năng chính

- **Kafka consumer** — kiểm tra envelope, thử lại và topic dead-letter.
- **Feed trong ứng dụng** — danh sách, số chưa đọc, đã đọc/xóa và tùy chọn.
- **Thời gian thực** — gửi qua Socket.IO.
- **Push và email** — Firebase Cloud Messaging và Resend kèm template.
- **Công cụ admin** — phát thông báo và thống kê sức khỏe gửi.

## Vai trò trong hệ thống

| | |
|---|---|
| **Cổng / điểm truy cập** | `8085` |
| **Phụ thuộc** | MongoDB, Kafka, Firebase, Resend, Eureka |
| **Được dùng bởi** | Web, Mobile and Admin via the gateway; WebSocket at `notification.homespace.id.vn` |
| **Triển khai** | Docker image → Dokploy Application |

### Kiến trúc

```mermaid
flowchart LR
    web["Web<br/>Next.js"] & mobile["Mobile<br/>Expo"] & admin["Admin<br/>React + Vite"] --> gw["API Gateway<br/>:8080"]
    gw --> core["Core API<br/>:8081"] & ai["AI Service<br/>:8084"] & chat["Chat<br/>:8082"] & news["News<br/>:8083"] & notif["Notification<br/>:8085"]
    gw -. discovery .-> eureka["Discovery<br/>:8761"]
    kc["Keycloak"] -. JWT .-> gw
    core --> pg[("PostgreSQL")] & redis[("Redis")]
    core --> chain["Smart contracts<br/>Sepolia"]
    ai --> pgv[("pgvector")] & mongo[("MongoDB")]
    ai -. price model .- ml["Machine learning lab"]
    chat & news & notif --> mongo
    core & chat & news & kc --> kafka{{"Kafka"}} --> notif
    classDef cur fill:#2563eb,stroke:#1e3a8a,color:#fff,stroke-width:3px
    class notif cur
```

## Công nghệ

| Hạng mục | Công nghệ |
|---|---|
| Language | TypeScript 6, Node.js ≥ 22 |
| Framework | NestJS 12, Socket.IO |
| Data | MongoDB (Mongoose), Kafka |
| Delivery | Firebase Admin (FCM), Resend |

## Bắt đầu

**Yêu cầu:** Node.js ≥ 22, MongoDB và Kafka từ `hs-infra`; tạo sẵn topic Kafka.

**Chạy local**

```bash
cp .env.example .env.dev
npm ci
npm run start:dev
```

**Kiểm thử và build**

```bash
npm test
npm run test:backend
```

## Cấu hình

Xem `.env.example` và `docs/SETUP_AND_TEST.md`: MongoDB, Eureka, shared secret, topic Kafka, thông tin Firebase (tùy chọn đến khi bật push), khóa Resend.

## Cấu trúc thư mục

| Đường dẫn | Mô tả |
|---|---|
| `src/` | Các module NestJS |
| `mail-preview/` | Xem trước template email |
| `test/` | Test |
| `docs/` | Hướng dẫn cài đặt, Kafka, realtime, push và email |

## Tài liệu

- [Cài đặt và kiểm thử](docs/SETUP_AND_TEST.md)
- [Kiểm thử Kafka](docs/KAFKA_TESTING.md)
- [Cài đặt push](docs/PUSH_SETUP.md)
- [Email với Resend](docs/EMAIL_RESEND.md)
- [Admin phát thông báo](docs/ADMIN_BROADCAST_TESTING.md)
- [Ghi chú phát triển gốc](docs/DEV_NOTES.md)

## Repo liên quan

[`hs-core-api`](https://github.com/homespace-platform/hs-core-api) · [`hs-chat-service`](https://github.com/homespace-platform/hs-chat-service) · [`hs-news-service`](https://github.com/homespace-platform/hs-news-service) · [`hs-infra`](https://github.com/homespace-platform/hs-infra)

---

<div align="center">

Thuộc **[Nền tảng HomeSpace](https://github.com/homespace-platform)**

</div>
