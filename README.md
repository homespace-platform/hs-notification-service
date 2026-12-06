<div align="center">

# HomeSpace Notification Service

**In-app, real-time, push and email notifications.**

**English** · [Tiếng Việt](README.vi.md)

![NestJS 12](https://img.shields.io/badge/NestJS%2012-2563eb?style=flat-square) ![TypeScript](https://img.shields.io/badge/TypeScript-2563eb?style=flat-square) ![MongoDB](https://img.shields.io/badge/MongoDB-2563eb?style=flat-square) ![Kafka](https://img.shields.io/badge/Kafka-2563eb?style=flat-square) ![Firebase](https://img.shields.io/badge/Firebase-2563eb?style=flat-square) ![Last commit](https://img.shields.io/github/last-commit/homespace-platform/hs-notification-service?style=flat-square&label=last%20commit) ![Commits](https://img.shields.io/github/commit-activity/t/homespace-platform/hs-notification-service?style=flat-square&label=commits) [![CI](https://img.shields.io/github/actions/workflow/status/homespace-platform/hs-notification-service/publish-image.yml?style=flat-square&label=build)](https://github.com/homespace-platform/hs-notification-service/actions)

</div>

---

## Overview

Consumes domain events from Kafka and delivers them to users (`homespace_notification` in MongoDB, port `8085`). It stores a per-user feed with unread counts and preferences, pushes updates over Socket.IO, sends mobile/web push through Firebase and emails through Resend.

## Key features

- **Kafka consumer** — validated envelopes, retries and dead-letter topic.
- **In-app feed** — list, unread count, read/delete and preferences.
- **Real-time** — Socket.IO delivery.
- **Push and email** — Firebase Cloud Messaging and Resend with templates.
- **Admin tools** — broadcast and delivery health aggregates.

## Role in the platform

| | |
|---|---|
| **Port / endpoint** | `8085` |
| **Depends on** | MongoDB, Kafka, Firebase, Resend, Eureka |
| **Used by** | Web, Mobile and Admin via the gateway; WebSocket at `notification.homespace.id.vn` |
| **Deployment** | Docker image → Dokploy Application |

### Architecture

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

## Tech stack

| Layer | Technology |
|---|---|
| Language | TypeScript 6, Node.js ≥ 22 |
| Framework | NestJS 12, Socket.IO |
| Data | MongoDB (Mongoose), Kafka |
| Delivery | Firebase Admin (FCM), Resend |

## Getting started

**Prerequisites:** Node.js ≥ 22, MongoDB and Kafka from `hs-infra`; Kafka topics created beforehand.

**Run locally**

```bash
cp .env.example .env.dev
npm ci
npm run start:dev
```

**Test and build**

```bash
npm test
npm run test:backend
```

## Configuration

See `.env.example` and `docs/SETUP_AND_TEST.md`: MongoDB, Eureka, shared secret, Kafka topics, Firebase credentials (optional until push is configured), Resend key.

## Project structure

| Path | Description |
|---|---|
| `src/` | NestJS modules |
| `mail-preview/` | Email template previews |
| `test/` | Tests |
| `docs/` | Setup, Kafka, realtime, push and email guides |

## Documentation

- [Setup and testing](docs/SETUP_AND_TEST.md)
- [Kafka testing](docs/KAFKA_TESTING.md)
- [Push setup](docs/PUSH_SETUP.md)
- [Email with Resend](docs/EMAIL_RESEND.md)
- [Admin broadcast](docs/ADMIN_BROADCAST_TESTING.md)
- [Original development notes](docs/DEV_NOTES.md)

## Related repositories

[`hs-core-api`](https://github.com/homespace-platform/hs-core-api) · [`hs-chat-service`](https://github.com/homespace-platform/hs-chat-service) · [`hs-news-service`](https://github.com/homespace-platform/hs-news-service) · [`hs-infra`](https://github.com/homespace-platform/hs-infra)

---

<div align="center">

Part of **[HomeSpace Platform](https://github.com/homespace-platform)**

</div>
