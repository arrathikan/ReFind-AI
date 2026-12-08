# Product requirements

All product capabilities on this page are planned. The FastAPI foundation currently provides HTTP liveness, status, and API documentation.

| Area | Planned acceptance criteria |
| --- | --- |
| Shared registration and access | A person who registers on web can sign in on Android or iOS with the same identity, and vice versa. Authorized reports, messages, notifications with read state, and recovery history are accessible across platforms. |
| Reporting | Users can submit lost and found item reports with text, images, voice, or video. The interface asks for media and location permissions when needed and supports approximate location sharing. |
| Search and matching | Users can search eligible public report details. The shared AI pipeline ranks possible matches using item features, location, and time. Users can review match suggestions and provide feedback. |
| Notifications | Users can opt in to browser and mobile push and manage preferences. Both clients show a synchronized notification history. Push payloads contain minimal information. |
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
| Administration Dashboard | Authorized staff | Handle moderation, abuse escalation, and audited operational tasks. |
| Institution Dashboard | Authorized institution staff | Manage reports and recovery workflows scoped to the staff member's institution. |
