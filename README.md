# DINE FAST — Food at Your Doorstep

Complete multi-vendor food delivery platform built for **India (INR)** — Restaurants, Cafes, Hotels, Dineout, Tiffin Services, Mess & Cloud Kitchens using original branding, layouts, and code.

## Connected Products

1. **Backend API (`./backend`)** — Node.js + Express + TypeScript + PostgreSQL + Prisma + Socket.IO + Swagger (`/api-docs`)
2. **Restaurant Partner Panel (`./restaurant-web`)** — React + Vite + TypeScript + Tailwind CSS (port `5173`)
3. **Super Admin Panel (`./admin-web`)** — React + Vite + TypeScript + Tailwind CSS (port `5174`)
4. **Customer Mobile App (`./customer-app`)** — Flutter + Riverpod + GoRouter + Dio + Socket.IO
5. **Delivery Partner Mobile App (`./delivery-app`)** — Flutter + Riverpod + GoRouter + Dio + Geolocator

## Quick Start (Local Development)

### Option A: Docker Compose (Postgres + Backend + Both Web Panels)
```bash
docker compose up --build
```
Then run migrations & seed:
```bash
docker compose exec backend npx prisma migrate dev --name init
docker compose exec backend npm run seed
```

### Option B: Manual Local Setup
1. Start PostgreSQL and copy `.env.example` to `backend/.env` with your `DATABASE_URL`.
2. **Backend (`http://localhost:5000`, Swagger `http://localhost:5000/api-docs`):**
   ```bash
   cd backend
   npm install
   npx prisma generate
   npx prisma db push
   npm run seed
   npm run dev
   ```
3. **Restaurant Panel (`http://localhost:5173`):**
   ```bash
   cd restaurant-web
   npm install
   npm run dev
   ```
4. **Super Admin Panel (`http://localhost:5174`):**
   ```bash
   cd admin-web
   npm install
   npm run dev
   ```
5. **Flutter Apps:**
   ```bash
   cd customer-app && flutter pub get && flutter run
   cd delivery-app && flutter pub get && flutter run
   ```

## Local Development Test Accounts (Seeded by `backend/prisma/seed.ts`)
- **Super Admin:** `admin@dinefast.in` / `Admin@123` (Phone: `+919999000001`)
- **Restaurant Partner (Indore Spice Hub):** `partner@dinefast.in` / `Partner@123` (Phone: `+919999000002`)
- **Delivery Partner (Vikram Rathore):** `rider@dinefast.in` / `Rider@123` (Phone: `+919999000003`)
- **Customer (Aarav Sharma):** `customer@dinefast.in` / `Customer@123` (Phone: `+919999000004`)

> Change all seeded passwords immediately before any staging or production deployment.

## Missing / Optional External Credentials (Sandbox Mode Ready)
- **Razorpay:** Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (Test Mode first).
- **Cloudinary:** Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` for signed image uploads.
- **Google Maps:** Set `GOOGLE_MAPS_API_KEY` (restricted by package name / domain).
- **Firebase Cloud Messaging:** Set `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`.
- **SMS OTP:** Set `OTP_SANDBOX_MODE=false` and configure `SMS_PROVIDER` / `SMS_API_KEY` (MSG91/Twilio + India DLT).
