# Product requirements

The public website serves its homepage, information pages, app availability, and development placeholders for reporting and search. Product workflows remain planned. The backend foundation provides HTTP liveness, database readiness, status, and API documentation. Local PostgreSQL infrastructure and migration tracking are available. [Public website routes](../web/README.md#routes)

## Applications

| Application | Planned responsibilities |
| --- | --- |
| Public website (`web/`) | Responsive Next.js site for lost and found reporting, AI matches, private messages, ownership verification, app downloads, profiles, and privacy settings. The institution dashboard is limited to assigned institutions. |
| Mobile application (`mobile/`) | React Native and Expo for Android and iOS. Use the same user account as the website, with automatic AI match notifications, real-time communication, and secure recovery. |
| Private administrator portal (`admin/`) | Independently deployed Next.js app using Tailwind CSS and shadcn/ui. Provide a dedicated MFA-protected staff login and role-based access. Provision administrator accounts through a controlled process. Keep administrator links and controls out of the website and mobile app. |

All three applications will use the same FastAPI backend and PostgreSQL database.

## User-facing requirements

| Area | Planned acceptance criteria |
| --- | --- |
| Shared registration and access | A person who registers on web can sign in on Android or iOS with the same identity, and vice versa. Authorized reports, messages, notifications with read state, and recovery history are accessible across platforms. |
| Reporting | Users can submit lost and found item reports with text, images, voice, or video. The interface asks for media and location permissions when needed and supports approximate location sharing. |
| Search and matching | Users can search eligible public report details. The shared AI pipeline ranks possible matches using item features, location, and time. Users can review match suggestions and provide feedback. |
| Notifications | Users can opt in to browser and mobile push and manage preferences. The website and mobile app show a synchronized notification history. Push payloads contain minimal information. |
| Private messaging | Authorized participants can exchange real-time private messages and recover conversation state after reconnecting. Include abuse reporting and blocking controls. |
| Verification and recovery | Claimants submit private ownership evidence. Authorized humans approve or reject claims, record their decisions, and support safe handover and recovery tracking. AI scores can support review. |
| Localization | Support English, Tamil, and Sinhala throughout onboarding, reporting, navigation, and notifications. Evaluate multilingual matching and voice transcription by language. |
| Privacy and account control | Users can manage consent and visibility and request account deletion. Staff access is scoped and audited. |
| Research and automation | Evaluate custom machine learning and deep learning models, plus human-supervised LangGraph workflows that use scoped MCP tools. |

[Privacy and security requirements](privacy-and-security.md) · [System architecture](architecture.md)

## Website pages

| Page | Access | Purpose |
| --- | --- | --- |
| Home | Public | Explain the service and link to reporting, searching, and app availability. |
| About | Public | Describe ReFind AI and its intended use. |
| How It Works | Public | Explain reporting, potential matches, verification, and recovery. |
| Report Lost Item | Signed in | Create and submit a lost item report. |
| Report Found Item | Signed in | Create and submit a found item report. |
| Search | Public | Search public report summaries, including coarse locations. |
| AI Matches | Signed in | Review and respond to potential matches for authorized reports. |
| My Reports | Signed in | Manage reports and view claims and recovery history. |
| Notifications | Signed in | See alerts and synchronize their read state. |
| Messages | Signed in | Access authorized real-time conversations. |
| Profile | Signed in | Manage account details and language preferences. |
| Privacy Settings | Signed in | Manage consent, visibility, notification permissions, and account deletion. |
| Download App | Public | Show release status and publish official Google Play and Apple App Store links with QR codes once each listing is live. |
| Institution Dashboard | Authorized `INSTITUTION` users | Manage reports and recovery workflows within assigned institutions. |

## Private administrator portal

| Area | Planned acceptance criteria |
| --- | --- |
| Statistics and AI quality | Authorized staff can view platform statistics and monitor AI matching performance. |
| Users and institutions | Authorized staff can manage users and institutions, warn, suspend, or ban users, and request permanent account deletion under the retention and approval policy. |
| Content moderation | Staff can review reported content and remove or restore eligible lost and found posts. Removed posts are excluded from public search, AI matching, notifications, and active recovery. |
| Ownership and fraud review | Authorized staff can review suspicious ownership claims, monitor fraud signals, and record human decisions with evidence access restricted. |
| Permissions and audit | Authorized `SUPER_ADMIN` accounts can grant or revoke portal privileges. Authorized audit viewers can review protected administrative events. |
| Access and confirmation | Staff are provisioned through a controlled process, sign in with MFA, and have role and object access checked by FastAPI. High-risk actions require confirmation. Access tests cover invalid authentication, insufficient permissions, and blocked self-escalation. |

[Administrative roles and API](architecture.md#administrative-identity-and-api) · [Administrator portal security](privacy-and-security.md#administrator-portal-security)
