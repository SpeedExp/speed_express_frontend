# Speed Express — Web Frontend

Modern blue-and-white, mobile-responsive multi-tenant courier & logistics SaaS web application built with **Next.js App Router, TypeScript, Tailwind CSS, TanStack Query, Zustand, Recharts, and Lucide Icons**.

## Features
- Crisp Speed Express branding using transparent PNG assets (`public/brand/*`)
- Public landing page with inline AWB parcel tracking
- Public live tracking portal (`/track`) with visual shipment timeline
- Dual-mode authentication (`/login`): Email/Password + Mobile OTP
- Business workspace onboarding (`/register`)
- Seller Control Tower (`/dashboard`): KPIs, 7-day shipment volume chart, orders, multi-courier rate comparison, AWB booking, printable 4×6 shipping labels, NDR desk, immutable wallet ledger & invoices, warehouses, team RBAC, audit logs
- Super Admin Control Tower (`/dashboard/admin`)

## Quick Start
```bash
cp .env.example .env.local
npm install
npm run dev        # Starts Next.js on http://localhost:3000
npm run build      # Production build
```

## Git Branches
- `main` — active development
- `preprod` — staging / QA environment
- `production` — live production release
