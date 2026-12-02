# RetailOps — Multi-Tenant Retail Operations & BI SaaS

RetailOps is a multi-tenant B2B SaaS platform built for independent and multi-branch retail businesses to manage inventory, record point-of-sale transactions, and analyze operational performance in one unified system.

## Core Capabilities

- **Multi-Tenant Isolation & RBAC:** Company-level tenant scoping (`Tenant`, `TenantMembership`) with role-based (`OWNER`, `ADMIN`, `STAFF`) and granular module/location permissions (`ALL` vs `RESTRICTED`).
- **Inventory Management:** Product catalog, categories, suppliers, multi-location warehouses, stock balance tracking, stock movements, and inter-branch stock transfers with full ledger reconciliation.
- **Sales Management:** Location-aware sales transactions, payment recording, immutable completed records, and controlled void workflow.
- **Retail Analytics & Audit Trail:** Operational BI dashboards across sales, inventory health, top products, and branch performance, backed by an audit log (`AuditLog`).
- **Realistic Demo Scenarios:** Pre-seeded single-location (**Nusantara Mart**) and multi-branch (**Urban Living Store**) demo companies.

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript 5
- **Styling & UI:** Tailwind CSS v4, Lucide React
- **Database & ORM:** PostgreSQL 16 (Docker Compose), Prisma 6
- **Validation & Testing:** Zod, Vitest (unit test suites for auth, RBAC, inventory, sales, analytics, audit, and demo consistency)

## Project Structure

```text
src/
├── app/
│   ├── (workspace)/   # Workspace UI: overview, catalog, inventory, sales, reports, settings
│   ├── api/           # REST route handlers (auth, analytics, inventory, sales, members, etc.)
│   ├── login/
│   ├── register/
│   └── workspaces/
├── components/        # Shared UI shell, charts, slide-over panels
├── core/              # Auth (password hashing, sessions), RBAC, tenant context, audit, Prisma
└── modules/           # Domain services, math logic, validators (catalog, inventory, sales, analytics, demo)
prisma/                # Schema & demo seeder
tests/unit/            # Vitest unit test suites
```

## Local Development

1. Start PostgreSQL with Docker Compose (or provide your own PostgreSQL connection string):
   ```bash
   docker compose up -d
   ```
2. Copy `.env.example` to `.env` and fill in `DATABASE_URL` and `AUTH_SECRET`:
   ```bash
   cp .env.example .env
   ```
3. Install dependencies, push/migrate database schema, and seed demo tenants:
   ```bash
   npm install
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```

### Seeded Demo Accounts

All seeded demo accounts use the password `DemoRetailOps123!`:

| Company | Scenario | Email | Role |
|---|---|---|---|
| Nusantara Mart | Single-location | `owner@nusantara-demo.id` | Owner |
| Nusantara Mart | Single-location | `admin@nusantara-demo.id` | Admin |
| Nusantara Mart | Single-location | `staff@nusantara-demo.id` | Staff |
| Urban Living Store | Multi-branch | `owner@urbanliving-demo.id` | Owner |
| Urban Living Store | Multi-branch | `admin@urbanliving-demo.id` | Admin |
| Urban Living Store | Multi-branch | `staff.jkt@urbanliving-demo.id` | Staff (JKT-01) |
| Urban Living Store | Multi-branch | `staff.bdg@urbanliving-demo.id` | Staff (BDG-01) |

## Quality Commands

```bash
npm run typecheck
npm run lint
npm test
npm run build
```
