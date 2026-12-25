# BiteRoute — Beginner Software Setup Guide

This guide explains **what** to install on Windows, **why** BiteRoute needs it, and **how** to verify it.

---

## 1. Check What You Already Have

Open **PowerShell** and run each command one at a time. (Running them never changes your computer — it only prints version numbers!)

```powershell
# Checks Node.js (runs NestJS backend & Next.js admin dashboard)
node -v

# Checks npm (comes bundled with Node.js)
npm -v

# Checks pnpm (our fast monorepo package manager)
pnpm -v

# Checks Git (version control & pushing to GitHub)
git --version

# Checks Flutter SDK (builds all 3 mobile apps)
flutter --version

# Checks Dart SDK (language used by Flutter)
dart --version

# Diagnoses Flutter, Android Studio, Java JDK, emulators & VS Code
flutter doctor -v

# Checks Docker Desktop (runs local PostgreSQL+PostGIS, Redis, MinIO & Mailpit)
docker --version

# Checks Java JDK (needed by Android/Gradle when compiling Flutter apps)
java -version
```

> Paste the full output back into the chat so we can list exactly what is ready and what is missing!

---

## 2. How to Install Missing Software (Only Install What's Missing!)

| Software | Recommended | Download / Install |
| :--- | :--- | :--- |
| **Node.js (LTS)** | `20.x` or `22.x` | https://nodejs.org (choose **LTS**) |
| **pnpm** | `9.15.0` | In PowerShell: `npm install -g pnpm@9.15.0` |
| **Git** | Latest | https://git-scm.com/download/win |
| **Flutter SDK** | Latest Stable | https://docs.flutter.dev/get-started/install/windows/mobile *(extract to `C:\src\flutter` and add `C:\src\flutter\bin` to Windows PATH)* |
| **Android Studio** | Latest | https://developer.android.com/studio *(install Android SDK, Command-line Tools & an Android Emulator)* |
| **Docker Desktop** | Latest | https://www.docker.com/products/docker-desktop/ *(restart PC if prompted; keep it running during dev)* |
| **VS Code** | Latest | https://code.visualstudio.com *(install extensions: **Flutter**, **Dart**, **Prisma**, **ESLint**, **Prettier**, **Docker**)* |

---

## 3. Git & GitHub Setup (We Will Do This in Milestone 0)

Once Git is installed:
```powershell
# Tells Git who you are (appears on your commits)
git config --global user.name "Your Full Name"
git config --global user.email "you@example.com"

# Initializes a Git repository inside d:\Desktop\FOODIE
git init
```

---

## 4. External Accounts Needed Later (Not Needed Today!)

You can create free / test-mode accounts only when we reach the corresponding milestone:
- **GitHub** (Milestone 0) — stores your code backup & history
- **Razorpay Test Mode** (Milestone 6) — free test API keys for simulated UPI/card payments
- **Google Cloud / Maps Platform** (Milestone 8) — Maps SDK, Places, Geocoding & Directions (always restrict API keys!)
- **Firebase Console** (Milestone 10) — free project for Firebase Cloud Messaging (FCM) push notifications
