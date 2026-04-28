# SkillSwap — Product Requirements (PRD)

## Original Problem Statement
Build a full-stack web application "SkillSwap" — a credit-based skill exchange platform (no real money). Users sign up, list skills they teach and want to learn (with levels), search teachers, send/accept session requests, schedule sessions with a manual meeting link, complete sessions (credits transfer learner → teacher), leave 1-5 star reviews, message each other in real-time, and receive notifications.

## User Personas
- **Learner** — wants to learn a new skill from someone in the community using their credits.
- **Teacher** — has skills to share, earns credits by teaching others.
- **Both** — most users do both.

## Core Requirements (static)
- Email + password JWT auth
- 5 starting credits, 1 credit per session
- Skill levels: Beginner, Intermediate, Advanced
- Request → Accept/Reject → Schedule → Complete → Review lifecycle
- Notifications + real-time chat (polling)
- Manual paste of meeting link (Zoom/Google Meet)

## Architecture
- **Frontend**: React 19 + react-router-dom + Tailwind + Shadcn + Phosphor icons + Sonner toasts. Neo-Brutalist design (Work Sans + IBM Plex Sans, hard borders, solid drop shadows, pastel palette).
- **Backend**: FastAPI + Motor + JWT (PyJWT) + bcrypt. All routes prefixed `/api`. UUIDs, no ObjectId leakage.
- **DB**: MongoDB (collections: users, requests, sessions, reviews, notifications, messages).

## What's Implemented (Feb 2026)
- Auth (register/login/logout/me) — JWT token via header + httpOnly cookie
- Profile/Settings (bio, experience, teach_skills, learn_skills)
- Teacher search (skill + level), teacher detail with reviews
- Send/inbox/sent requests, accept/reject
- Schedule session with datetime, duration, meeting link
- Mark session complete → credit transfer
- Reviews (1-5 stars + comment), updates teacher rating
- Notifications (push + read-all)
- Messages + conversations list (poll every 4s)
- Landing page + responsive sidebar+topbar layout
- 30/30 backend tests pass; frontend E2E flow verified

## Backlog
### P1
- Real-time chat via WebSockets (currently 4s polling)
- Email/web push notifications
- Calendar conflict detection on scheduling
- Session reminders before start time
- Brute-force lockout on /auth/login

### P2
- Profile avatar upload (object storage)
- Password reset flow
- Skill tags / categories with curated taxonomy
- Public teacher leaderboard
- Bulk credit purchase / referral bonuses
- Admin moderation panel

## Test Credentials
See `/app/memory/test_credentials.md`. Tests create ephemeral users automatically.
