# ReFind AI

**Lost something? Let AI help you find it.**

An intelligent, cross-platform lost-and-found network powered by multimodal AI, computer vision, machine learning, and secure recovery workflows.

![Status](https://img.shields.io/badge/Status-Early%20Development-orange)
![Python](https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Platforms](https://img.shields.io/badge/Platforms-Web%20%7C%20Android%20%7C%20iOS-0F766E)

## Overview

ReFind AI is an intelligent lost-and-found platform designed to automatically connect people who have lost their belongings with those who have found them.

Unlike traditional lost-and-found systems that rely on manual searches and fragmented announcements, ReFind AI is designed to combine visual recognition, semantic understanding, geographical intelligence, and machine learning to identify potential matches and notify users automatically.

The public website and Android and iOS app foundations use one FastAPI backend. The separately deployed private administrator portal will share the same API and PostgreSQL database. Shared user accounts and a dedicated administrator Keycloak client with mandatory MFA are planned. [Private administrator portal](admin/README.md)

**Current status** · The Python 3.12 and FastAPI service runs locally and exposes liveness, database readiness, status, and OpenAPI documentation. Local Docker PostgreSQL, PostGIS, pgvector, and Alembic are available. The public website provides information pages, app availability, and development placeholders. The mobile foundation provides Expo navigation, onboarding, service checks, and development placeholders. The private admin portal, identity, business tables, and AI features remain planned. [Mobile setup](mobile/README.md) [Website setup](web/README.md) [Backend setup](backend/README.md)

## Planned Features

- **Intelligent AI Matching** — Automatically identify potential matches using visual, semantic, geographical, and temporal information.
- **Multimodal Reporting** — Report lost and found items using images, text, voice, or video.
- **Automatic Notifications** — Receive potential match alerts without repeatedly opening the application.
- **Secure Communication** — Enable private messaging between item owners and finders.
- **Ownership Verification** — AI-assisted verification with human approval to prevent fraudulent claims.
- **Object Fingerprinting** — Identify individual objects through distinctive physical characteristics.
- **Multilingual Support** — Support English, Tamil, and Sinhala.
- **Cross-Platform Access** — Access the platform through web, Android, and iOS.
- **Privacy Protection** — Protect personal information, sensitive media, and ownership evidence.
- **Intelligent Recovery** — Coordinate secure item handovers and verified recovery.

## Planned Recovery Flow

1. Users submit lost or found item reports.
2. The multimodal AI engine extracts relevant item characteristics.
3. Visual and semantic embeddings are generated and indexed.
4. The matching engine retrieves and ranks potential matches.
5. Relevant users receive automatic notifications.
6. Ownership is assessed through private verification.
7. Users communicate securely and arrange a safe handover.
8. Verified recovery outcomes may contribute to future model improvement with user consent.

A high AI matching score represents a potential match, not proof of ownership.

## Proposed System Architecture

The website and mobile app share user identity. The private portal uses a separate authentication client and a dedicated administrative API namespace on the shared backend. [Architecture](docs/architecture.md)

## Technology Stack

| Component | Technology |
| --- | --- |
| Web Application | Next.js, React, TypeScript |
| Web UI | Tailwind CSS, shadcn/ui |
| Mobile Application | React Native, Expo |
| Private Admin Portal | Independent Next.js, React, TypeScript, Tailwind CSS, and shadcn/ui application |
| Mobile UI | NativeWind, Expo Router |
| Backend | Python, FastAPI |
| Authentication | Keycloak and OpenID Connect with separate user-facing and administrator clients |
| Primary Database | PostgreSQL with Docker Compose locally, SQLAlchemy, and Alembic |
| Vector Search | pgvector |
| Geospatial Intelligence | PostGIS |
| Caching | Redis |
| Message Broker | RabbitMQ |
| Media Storage | AWS S3 |
| Computer Vision | YOLO, OpenCV |
| Multimodal Embeddings | CLIP / SigLIP |
| Visual Feature Extraction | DINOv2 |
| Deep Learning | PyTorch, Siamese Neural Network |
| Machine Learning | XGBoost, Scikit-learn |
| Explainable AI | SHAP |
| Speech Recognition | Whisper |
| Agentic AI | LangGraph |
| Tool Integration | MCP |
| Real-Time Communication | FastAPI WebSockets |
| Mobile Notifications | Expo Push Service |
| Web Notifications | Web Push, Service Workers |
| MLOps | MLflow |
| AgentOps | LangSmith |
| Containerization | Docker |
| CI/CD | GitHub Actions |
| Cloud Infrastructure | AWS |
| Mobile Deployment | Expo EAS |

## AI and Machine Learning

ReFind AI aims to move beyond conventional object recognition toward instance-level object identification, enabling the system to distinguish individual physical objects with similar appearances.

| AI Component | Responsibility |
| --- | --- |
| YOLO | Object detection and localization |
| CLIP / SigLIP | Cross-modal image and text matching |
| DINOv2 | Detailed visual feature extraction |
| Siamese Neural Network | Instance-level object identification |
| XGBoost | Intelligent candidate ranking |
| Whisper | Multilingual speech recognition |
| SHAP | Explainable matching decisions |
| LangGraph | Intelligent recovery orchestration |
| Anomaly Detection | Suspicious claim identification |
| Active Learning | Model improvement using verified feedback |

Custom models will be evaluated against pretrained models and weighted similarity baselines using precision, recall, F1-score, Recall@K, and retrieval latency.

Training and evaluation datasets will be separated by physical object identity to prevent data leakage.

## Repository Structure

```text
ReFind-AI/
├── web/                    # Next.js web application
├── mobile/                 # React Native mobile application
├── admin/                  # Planned private administrator portal
├── backend/                # FastAPI backend services
├── packages/
│   ├── api-client/         # Shared API client
│   ├── types/              # Shared API contract types
│   └── validation/         # Reusable runtime validation
├── ml/                     # AI models and training pipelines
├── agents/                 # Agentic AI workflows
├── mcp_servers/            # MCP tool integrations
├── data/                   # Dataset documentation
├── infrastructure/         # Local PostgreSQL and planned cloud infrastructure
├── tests/                  # Integration and end-to-end tests
├── docs/                   # Technical documentation
├── scripts/                # Development automation
├── .github/workflows/      # Backend, web, and mobile CI
├── .editorconfig           # Shared editor defaults
├── .env.example            # Environment configuration template
├── .gitignore
├── AGENTS.md               # Mandatory development workflow
├── CONTRIBUTING.md
├── SECURITY.md
└── README.md
```

## Privacy and Security

ReFind AI follows a privacy-by-design approach to protect user information throughout the recovery process.

Planned security mechanisms include:

- Secure authentication and authorization.
- Role-based and object-level access control.
- Encrypted network communication and data storage.
- Private media storage with controlled access.
- Personal information detection and redaction.
- Location privacy and metadata sanitization.
- Secure private messaging.
- Fraud prevention and ownership verification.
- User consent for AI model training.
- Account deletion and data retention controls.
- Security monitoring and audit logging.

Personal contact information and private ownership evidence will not be publicly disclosed.

## Development Roadmap

Steps 1 through 5 establish the repository, backend service, PostgreSQL, public website, and mobile foundations. Essential administrative security, moderation, and auditing must be verified before public beta. [Development roadmap](docs/development-roadmap.md)

## Getting Started

Clone the repository.

```bash
git clone https://github.com/arrathikan/ReFind-AI.git
cd ReFind-AI
```

From the repository root, run the backend with uv.

```bash
cd backend
uv sync --locked
uv run python -m app
```

The default API address is `http://127.0.0.1:8000`. For database readiness, configure the local Compose passwords, start and bootstrap PostgreSQL, and apply Alembic migrations. The host database address is `127.0.0.1:5434`. [Database startup](infrastructure/database/README.md#prerequisites-and-startup) · [Backend settings and migrations](backend/README.md#database-settings) · [Documentation](docs/README.md)

Never commit credentials, private datasets, model secrets, or user-uploaded media to the repository.

To start the public website from the repository root, install Node.js 26 LTS and run:

```bash
cd web
npm ci
npm run dev
```

Open `http://localhost:3000`. The site can be browsed with the backend stopped. [Website setup and testing](web/README.md)

From the repository root, run the Expo app with Node.js 26 LTS.

```bash
cd mobile
npm ci
npm start
```

Use SDK 58-compatible Expo Go or the platform simulator tooling. [Mobile setup and API addresses](mobile/README.md#install-and-start)

## Application Availability

| Platform | Status |
| --- | --- |
| Website | Public foundation available for local development |
| Android | Mobile foundation available for local development |
| iOS | Mobile foundation available for local development |

The planned Download App page will show official Google Play and Apple App Store links and QR codes when the corresponding listings are live. [Website pages](docs/requirements.md#website-pages)

## Contributing

Contributions, suggestions, and issue reports are welcome.

Follow the repository workflow and use the private reporting process for security issues. [Contributing](CONTRIBUTING.md) · [Mandatory Git workflow](AGENTS.md) · [Security policy](SECURITY.md)

## Author

**Aravinthan Arrathikasarma**

AI Undergraduate | University of Moratuwa

[GitHub](https://github.com/arrathikan) · [LinkedIn](https://www.linkedin.com/in/aravinthan-arrathikasarma/)

---

<p align="center">
  <strong>ReFind AI</strong><br>
  Connecting people. Recovering what matters.
</p>
