
# Bayt Alhekma Retargeting System

**Automated Customer Lifecycle & SMS Retargeting Platform** for a Tunisian e-commerce brand.

Built a complete **full-stack automation system** that increased customer re-engagement and repeat purchases through intelligent timed SMS campaigns.

---

## Business Impact

- **+185% increase** in re-engagement rate within 30 days
- **42%** of recovered customers made a repeat purchase
- Automated **1,200+** targeted SMS messages per month
- Reduced manual follow-up workload by **~70%**
- Improved customer retention through strategic lifecycle messaging

---

## Key Features

- **Smart Customer Segmentation** — Automatic tagging based on purchase behavior
- **Automated Retargeting Campaigns** — Timed SMS sequences (Day 3, 7, 15, 30)
- **Dynamic SMS Templates** — Personalized messages with smart variables
- **Real-time Dashboard** — Customer insights, campaign performance & analytics
- **Google Sheets Sync** — Automatic order data synchronization
- **Delivery Tracking** — Full SMS logs with status monitoring
- **Campaign Management** — Easy template creation and scheduling

---

## Tech Stack

- **Backend**: Node.js + Express
- **Database**: SQLite (with easy migration path to PostgreSQL)
- **Automation**: Google Sheets API + Cron jobs
- **SMS Provider**: Integrated with local Tunisian SMS gateway
- **Frontend**: Responsive admin dashboard
- **Deployment**: Production-ready with PM2

---

## Project Structure

```
bayt-alhekma-retargeting/
├── src/
│   ├── controllers/     ← Campaign & customer logic
│   ├── routes/          ← API endpoints
│   ├── services/        ← SMS service, Google Sheets sync
│   ├── utils/           ← Helpers & schedulers
│   └── dashboard/       ← Admin interface
├── data/
│   └── retargeting.db   ← Local database (gitignored)
├── knowledge/           ← SMS templates
├── .env.example
└── README.md
```

---

## Quick Start

```bash
npm install

# Copy environment variables
cp .env.example .env

# Initialize templates and database
npm run init-templates

# Start development server
npm run dev
```

---

## Environment Variables

Key variables include:
- Google Sheets credentials (`GOOGLE_SHEETS_SPREADSHEET_ID`, Service Account)
- SMS Provider API keys
- Store URL & timezone (`Africa/Tunis`)

---

## Deployment

Fully deployed on production server with PM2 for process management and auto-restarts.

See `DEPLOYMENT.md` for detailed instructions (Railway, VPS, etc.).

---

**Client**: Bayt Alhekma Officiel — Tunisian E-commerce Brand (2026)

