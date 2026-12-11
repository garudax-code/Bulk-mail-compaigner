# Spectent Mailer

Standalone full-stack bulk email campaign tool.

- **Frontend:** React 18 + Vite + TypeScript + React-Quill (rich text)
- **Backend:** Express + Node + TypeScript + Nodemailer + SSE
- **Shared:** TypeScript types shared between FE and BE

## Features
- Drag & drop CSV upload (any columns)
- Automatic duplicate + invalid email filtering
- Rich text mail editor (HTML) OR plain text
- Editable header & footer with per-recipient variables `{{columnName}}`
- Variable picker (click column name to insert)
- Static body preserved across all recipients
- Image upload in rich text (inline base64)
- SMTP config from UI (or `.env` defaults)
- Live sending progress via **SSE**
- **Pause / Resume / Cancel** any running campaign
- Full send report (success / failed / skipped) downloadable as CSV
- Completion notification in UI
- Scalable service-oriented backend, easy to extend
  (attachments, scheduling, templates, multi-SMTP profiles)

## Quick Start

```bash
# 1. Install
cd backend && npm install
cd ../frontend && npm install

# 2. Configure backend
cd ../backend
cp .env.example .env
# edit SMTP_* values (or configure from UI later)

# 3. Run backend (port 4000)
npm run dev

# 4. Run frontend (port 5173) in another terminal
cd ../frontend
npm run dev
```

Open http://localhost:5173

## Folder layout
```
spectent-mailer/
  shared/          # shared TS types
  backend/
    src/
      config/       env & constants
      routes/       express routers
      controllers/  request handlers
      services/     business logic (csv, email, campaign FSM, sse hub)
      middleware/   error handler etc.
      utils/        validators, template renderer, logger
  frontend/
    src/
      api/          fetch client
      components/   UI pieces
      hooks/        useSSE etc.
      styles/       css
```

## Extending
- **Attachments:** add `attachments[]` to `SendMailPayload`, forward to
  nodemailer's `attachments` option in `EmailService.send`.
- **Scheduling:** add `scheduledAt` on campaign, poll in `CampaignService`.
- **Templates:** add `TemplateService` + CRUD routes; save `MailContent`.
- **Multi-SMTP profiles:** add `SmtpProfileService`, choose per campaign.
