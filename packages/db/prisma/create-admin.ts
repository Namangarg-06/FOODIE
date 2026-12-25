/**
 * BiteRoute — Secure Initial Admin Account Creation CLI
 *
 * There is intentionally NO public admin registration API endpoint.
 * Run this script locally or during deployment bootstrap with environment variables:
 *
 *   PowerShell:
 *     $env:ADMIN_FULL_NAME="Your Name"
 *     $env:ADMIN_EMAIL="admin@yourdomain.com"
 *     $env:ADMIN_PASSWORD="StrongUniquePassword@2026"
 *     pnpm --filter @biteroute/db create-admin
 */
import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const fullName = process.env.ADMIN_FULL_NAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!fullName || !email || !password) {
    throw new Error(
      'Missing required environment variables: ADMIN_FULL_NAME, ADMIN_EMAIL, ADMIN_PASSWORD',
    );
  }

  if (password.length < 12) {
    throw new Error('ADMIN_PASSWORD must be at least 12 characters long.');
  }

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true, role: true },
  });

  if (existing) {
    throw new Error(
      `A user with email "${email}" already exists (role: ${existing.role}). Aborting.`,
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const admin = await prisma.user.create({
    data: {
      fullName,
      email,
      passwordHash,
      role: UserRole.ADMIN,
      isActive: true,
      isVerified: true,
      emailVerifiedAt: new Date(),
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      createdAt: true,
    },
  });

  console.log('Initial ADMIN account created successfully:', admin);
}

main()
  .catch((err) => {
    console.error('Failed to create admin account:', err.message);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
