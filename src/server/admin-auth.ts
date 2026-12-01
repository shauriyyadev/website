/**
 * Lightweight admin session.
 *
 * The dashboard is intentionally simple: one password, one signed cookie and
 * no user table. That is enough for a single-operator roofing CRM behind a
 * private URL. Replace this module with real auth before giving multiple staff
 * individual logins.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { siteConfig } from "@/config/site.config";
import { getServerEnv } from "@/server/env";

export const ADMIN_COOKIE = "vanguard_admin";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function password(): Promise<string> {
  const fromEnv = (await getServerEnv("ADMIN_PASSWORD"))?.trim();
  return fromEnv || siteConfig.adminPassword || "admin123";
}

async function secret(): Promise<string> {
  return (await getServerEnv("ADMIN_SESSION_SECRET"))?.trim() || `${await password()}::vanguard`;
}

async function token(): Promise<string> {
  return createHmac("sha256", await secret()).update(await password()).digest("base64url");
}

export async function verifyAdminPassword(candidate: string): Promise<boolean> {
  return safeEqual(candidate, await password());
}

function cookieValue(request: Request): string {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === ADMIN_COOKIE) return rest.join("=");
  }
  return "";
}

export async function isAdminRequest(request: Request): Promise<boolean> {
  const value = cookieValue(request);
  if (!value) return false;
  return safeEqual(value, await token());
}

export async function adminCookie(request: Request): Promise<string> {
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const protocol = forwarded || new URL(request.url).protocol.replace(":", "");
  const secure = protocol === "https" ? "; Secure" : "";
  return `${ADMIN_COOKIE}=${await token()}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE_SECONDS}${secure}`;
}

export function clearAdminCookie(): string {
  return `${ADMIN_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export function unauthorized(): Response {
  return Response.json({ error: "Admin login required." }, { status: 401 });
}
