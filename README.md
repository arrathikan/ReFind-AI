# ReFind AI

**Lost something? Let AI help you find it.**

An intelligent, cross-platform lost-and-found network powered by multimodal AI, computer vision, machine learning, and secure recovery workflows.

![Status](https://img.shields.io/badge/Status-Early%20Development-orange)
![Python](https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Platforms](https://img.shields.io/badge/Platforms-Web%20%7C%20Android%20%7C%20iOS-0F766E)

## Overview

ReFind AI is an intelligent lost-and-found platform designed to automatically connect people who have lost their belongings with those who have found them.

Unlike traditional lost-and-found systems that rely on manual searches and fragmented announcements, ReFind AI combines visual recognition, semantic understanding, geographical intelligence, and machine learning to identify potential matches and notify users automatically.

The platform provides a unified experience across web, Android, and iOS through a shared backend, database, and AI matching engine.

## Key Features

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

## How It Works

1. Users submit lost or found item reports.
2. The multimodal AI engine extracts relevant item characteristics.
3. Visual and semantic embeddings are generated and indexed.
4. The matching engine retrieves and ranks potential matches.
5. Relevant users receive automatic notifications.
6. Ownership is assessed through private verification.
7. Users communicate securely and arrange a safe handover.
8. Verified recovery outcomes may contribute to future model improvement with user consent.

A high AI matching score represents a potential match, not proof of ownership.

## System Architecture

```mermaid
flowchart TD
    WEB[Web Application]
    MOBILE[Mobile Application]

    WEB --> API[FastAPI Backend]
    MOBILE --> API

    WEB --> AUTH[Keycloak Authentication]
    MOBILE --> AUTH
    API --> AUTH

    API --> DB[(PostgreSQL)]
    API --> STORAGE[(AWS S3)]
    API --> CACHE[(Redis)]
    API --> QUEUE[RabbitMQ]

    DB --- GEO[PostGIS]
    DB --- VECTOR[pgvector]

    QUEUE --> AI[Multimodal AI Engine]

    AI --> VISION[Computer Vision]
    AI --> TEXT[Semantic Processing]
    AI --> VOICE[Speech Processing]
    AI --> VIDEO[Video Processing]

    VISION --> MATCH[Intelligent Matching Engine]
    TEXT --> MATCH
    VOICE --> MATCH
    VIDEO --> MATCH

    MATCH --> VECTOR
    MATCH --> ML[Machine Learning Ranking]
    ML --> AGENTS[Agentic AI Workflow]

    AGENTS --> VERIFY[Ownership Verification]
    AGENTS --> NOTIFY[Notification Service]

    NOTIFY --> WEB
    NOTIFY --> MOBILE

    VERIFY --> CHAT[Secure Communication]
    CHAT --> RECOVERY[Verified Item Recovery]
```

## Technology Stack

| Component | Technology |
| --- | --- |
| Web Application | Next.js, React, TypeScript |
| Web UI | Tailwind CSS, shadcn/ui |
| Mobile Application | React Native, Expo |
| Mobile UI | NativeWind, Expo Router |
| Backend | Python, FastAPI |
| Authentication | Keycloak, OpenID Connect |
| Primary Database | PostgreSQL |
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
| Real-Time Communication | WebSockets |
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
├── backend/                # FastAPI backend services
├── packages/               # Shared TypeScript packages
├── ml/                     # AI models and training pipelines
├── agents/                 # Agentic AI workflows
├── mcp_servers/            # MCP tool integrations
├── data/                   # Dataset documentation
├── infrastructure/         # Docker and cloud infrastructure
├── tests/                  # Integration and end-to-end tests
├── docs/                   # Technical documentation
├── scripts/                # Development automation
├── .github/                # CI/CD workflows
├── .env.example            # Environment configuration template
├── .gitignore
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

| Phase | Description |
| --- | --- |
| 01 | Project foundation and repository architecture |
| 02 | Backend and database initialization |
| 03 | Web application development |
| 04 | Mobile application development |
| 05 | Authentication and security |
| 06 | Lost and found reporting |
| 07 | Background processing and notifications |
| 08 | Computer vision and vector search |
| 09 | Multimodal and multilingual AI |
| 10 | Custom machine learning and deep learning |
| 11 | Secure communication and item recovery |
| 12 | Agentic AI and MCP integration |
| 13 | Advanced AI features |
| 14 | MLOps, evaluation and security testing |
| 15 | Cloud deployment |
| 16 | Website and mobile application release |

## Getting Started

Clone the repository:

```bash
git clone https://github.com/arrathikan/ReFind-AI.git
cd ReFind-AI
```

Service-specific installation instructions, environment configuration, and execution commands will be documented as the corresponding modules are implemented.

Never commit credentials, private datasets, model secrets, or user-uploaded media to the repository.

## Application Availability

| Platform | Status |
| --- | --- |
| Website | Planned |
| Android | Planned |
| iOS | Planned |

Official website and application download links will be provided after release.

## Contributing

Contributions, suggestions, and issue reports are welcome.

Please follow the development guidelines in `CONTRIBUTING.md` and the security policies in `SECURITY.md` once available.

## Project Status

ReFind AI is currently in early development. The architecture, technologies, and features described in this repository represent the planned implementation.

## Author

**Aravinthan Arrathikasarma**

AI Undergraduate | University of Moratuwa

[GitHub](https://github.com/arrathikan) · [LinkedIn](https://www.linkedin.com/in/aravinthan-arrathikasarma/)

---

<p align="center">
  <strong>ReFind AI</strong><br>
  Connecting people. Recovering what matters.
</p>