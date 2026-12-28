import crypto from "crypto";
import jwt, { SignOptions } from "jsonwebtoken";
import { UserRole } from "@prisma/client";
import { env } from "../config/env";
import { prisma } from "../config/prisma";

export interface JwtPayload {
  sub: string;
  role: UserRole;
  type: "access" | "refresh";
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function signAccessToken(userId: string, role: UserRole): string {
  const opts: SignOptions = { expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions["expiresIn"] };
  return jwt.sign({ sub: userId, role, type: "access" }, env.JWT_ACCESS_SECRET, opts);
}

export async function issueTokenPair(userId: string, role: UserRole) {
  const accessToken = signAccessToken(userId, role);
  const rawRefresh = crypto.randomBytes(40).toString("hex");
  const refreshOpts: SignOptions = { expiresIn: env.JWT_REFRESH_EXPIRES_IN as SignOptions["expiresIn"] };
  const refreshToken = jwt.sign(
    { sub: userId, role, type: "refresh", jti: rawRefresh },
    env.JWT_REFRESH_SECRET,
    refreshOpts,
  );
  const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  await prisma.refreshToken.create({
    data: { userId, tokenHash: hashToken(refreshToken), expiresAt },
  });
  return { accessToken, refreshToken, expiresAt };
}

export function verifyAccessToken(token: string): JwtPayload {
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtPayload;
  if (decoded.type !== "access") throw new Error("Invalid token type");
  return decoded;
}

export function verifyRefreshToken(token: string): JwtPayload {
  const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET) as JwtPayload;
  if (decoded.type !== "refresh") throw new Error("Invalid token type");
  return decoded;
}
