# Dinovo — Phase 1 (Landing Page) & Phase 2 (Owner Dashboard Foundation)

## 1. Prerequisites
- Node.js 20+ and npm
- PostgreSQL database (Local PostgreSQL, Neon, or Supabase)

## 2. Environment Configuration
1. Copy `server/.env.example` to `server/.env`.
2. Fill in real values for:
   - `DATABASE_URL` (PostgreSQL connection string)
   - `JWT_SECRET` (random secret string >= 32 characters)
   - `PORT` (default `5000`)
   - `CLIENT_URL` (default `http://localhost:5173`)

## 3. Database Migration
Once `server/.env` contains a valid `DATABASE_URL`:
```bash
npm run db:generate
npm run db:migrate
```
> Optional partial unique index for nullable `Owner.mobile` is in `server/prisma/sql/0001_partial_indexes.sql`.

## 4. Running Locally
Run backend and frontend in separate terminals:
```bash
# Terminal 1: Backend API (http://localhost:5000)
npm run dev:server

# Terminal 2: Frontend Client (http://localhost:5173)
npm run dev:client
```

## 5. Build & Tests
```bash
npm run build:all
npm run test:server
```
