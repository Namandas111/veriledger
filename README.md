# VeriLedger

**Contract rate and settlement reconciliation engine for auditing carrier invoices, supplier line items, and merchant payouts.**

Live application: [veriledger-sigma.vercel.app](https://veriledger-sigma.vercel.app)

## Overview

- **Schema & Currency Normalization**: Parses RFC-4180 CSV and JSON exports into exact integer-cent ledger rows to eliminate floating-point rounding drift.
- **Contract Rate & Surcharge Matrix**: Cross-checks billed SKUs, freight lanes, and service codes against negotiated rate caps and flags unauthorized surcharges.
- **Duplicate & Gross-to-Net Detection**: Identifies duplicate vendor invoice IDs across batches and validates subtotal, fee, tax, and settlement payout arithmetic.
- **Encrypted Vault & Dispute Exports**: Stores tenant-isolated rules and audit reports encrypted with AES-256-GCM (`lib/crypto.ts`) and exports formula-safe CSV dispute files.

## Tech Stack

- **Framework**: Next.js 16 (App Router), React 19, TypeScript
- **Styling & UI**: Tailwind CSS v4, Lucide Icons, Three.js
- **Storage & Billing**: Vercel Blob (`@vercel/blob`), Stripe (`stripe`), Zod (`zod`)

## Project Structure

```text
veriledger/
├── app/            # Next.js App Router pages and API route handlers
├── components/     # Audit workbench, pricing grid, 3D stage, and UI components
├── lib/            # Audit engine, AES-256-GCM crypto, auth, plans, and storage
├── next.config.ts  # Security headers and Next.js configuration
└── .env.example    # Required environment variable names (values kept private)
```

## Local Development & Build

1. Copy `.env.example` to `.env.local` and configure your private environment variables (never commit `.env.local`).
2. Install dependencies, run typecheck, and build:

```bash
npm install
npm run lint
npm run build
```

## Environment Variables

Store all secrets privately in `.env.local` locally or in Vercel Project Settings → Environment Variables (`AUTH_SECRET`, `DATA_ENCRYPTION_KEY`, `ADMIN_EMAIL`, `ADMIN_PASSCODE_HASH`, `BLOB_READ_WRITE_TOKEN`, `STRIPE_*`, `NEXT_PUBLIC_APP_URL`).
