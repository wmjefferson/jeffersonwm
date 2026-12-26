import "dotenv/config";
import cors from "cors";
import express from "express";
import fs from "fs";
import path from "path";
import type { RebellionPermissions, RebellionRole } from "./src/types";

type AuthStatusUser = {
  id: string;
  username: string;
  displayName?: string | null;
  isAdmin: boolean;
  isOwner: boolean;
  isApproved: boolean;
  isBlocked: boolean;
  isDeleted: boolean;
  memberships?: string[];
};

const PORT = Number(process.env.PORT || process.env.REBELLION_PORT || 8180);
const HOST = process.env.HOST || "0.0.0.0";
const PUBLIC_BASE_URL = (process.env.PUBLIC_BASE_URL || `http://localhost:${PORT}`).replace(/\/$/, "");
const AUTH_BASE_URL = (process.env.REBELLION_AUTH_BASE_URL || process.env.AUTH_BASE_URL || "https://auth.jeffersonwm.com").replace(/\/$/, "");
const AUTH_REQUIRED = !["0", "false", "no", "off"].includes((process.env.AUTH_REQUIRED || "true").toLowerCase());
const REQUIRED_APP_MEMBERSHIP = (process.env.REBELLION_REQUIRED_APP_MEMBERSHIP || "rebellion").trim();
const AUTH_INTERNAL_LOG_TOKEN = (
  process.env.REBELLION_AUTH_INTERNAL_LOG_TOKEN ||
  process.env.AUTH_INTERNAL_LOG_TOKEN ||
  ""
).trim();

const configuredOrigins = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const jeffersonwmOriginPattern = /^https?:\/\/([a-z0-9-]+\.)*jeffersonwm\.com$/i;
const localOriginPattern = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

function isOriginAllowed(origin: string) {
  if (configuredOrigins.includes(origin)) return true;
  if (jeffersonwmOriginPattern.test(origin)) return true;
  if (localOriginPattern.test(origin)) return true;
  return false;
}

const authStatusCache = new Map<string, { user: AuthStatusUser | null; timestamp: number }>();

async function getAuthUser(req: express.Request): Promise<AuthStatusUser | null> {
  const cookieHeader = req.get("cookie") || "";
  if (!cookieHeader) {
    return null;
  }

  const cached = authStatusCache.get(cookieHeader);
  if (cached && Date.now() - cached.timestamp < 10_000) {
    return cached.user;
  }

  try {
    const response = await fetch(`${AUTH_BASE_URL}/api/auth/status`, {
      headers: {
        cookie: cookieHeader,
      },
    });

    if (!response.ok) {
      authStatusCache.set(cookieHeader, { user: null, timestamp: Date.now() });
      return null;
    }

    const payload = (await response.json()) as { user?: AuthStatusUser | null };
    const user = payload.user ?? null;
    const isAllowed = Boolean(user && user.isApproved && !user.isBlocked && !user.isDeleted);
    const resolvedUser = isAllowed ? user : null;

    authStatusCache.set(cookieHeader, { user: resolvedUser, timestamp: Date.now() });
    if (authStatusCache.size > 200) {
      const oldestKey = authStatusCache.keys().next().value;
      if (oldestKey) authStatusCache.delete(oldestKey);
    }

    return resolvedUser;
  } catch (error) {
    console.warn("Rebellion Auth status check failed:", error);
    return null;
  }
}

const ROLE_PERMISSIONS: Record<RebellionRole, RebellionPermissions> = {
  owner: {
    canAccessApp: true,
    canWriteEntries: true,
    canImportExport: true,
    canManageForms: true,
    canManageAll: true,
  },
  admin: {
    canAccessApp: true,
    canWriteEntries: true,
    canImportExport: true,
    canManageForms: true,
    canManageAll: false,
  },
  user: {
    canAccessApp: true,
    canWriteEntries: true,
    canImportExport: true,
    canManageForms: false,
    canManageAll: false,
  },
  visitor: {
    canAccessApp: false,
    canWriteEntries: false,
    canImportExport: false,
    canManageForms: false,
    canManageAll: false,
  },
};

function resolveRebellionRole(user: AuthStatusUser | null): RebellionRole {
  if (!AUTH_REQUIRED) {
    if (!user) return "owner";
    if (!user.isApproved || user.isBlocked || user.isDeleted) return "owner";
    if (user.isOwner) return "owner";
    if (user.isAdmin) return "admin";
    return "user";
  }

  if (!user) return "visitor";
  if (!user.isApproved || user.isBlocked || user.isDeleted) return "visitor";
  if (user.isOwner) return "owner";

  const hasMembership =
    !REQUIRED_APP_MEMBERSHIP ||
    (Array.isArray(user.memberships) && user.memberships.includes(REQUIRED_APP_MEMBERSHIP));
  if (!hasMembership) return "visitor";

  if (user.isAdmin) return "admin";
  return "user";
}

function getRebellionPermissions(role: RebellionRole): RebellionPermissions {
  return ROLE_PERMISSIONS[role];
}

function userHasRebellionAccess(user: AuthStatusUser | null): boolean {
  return getRebellionPermissions(resolveRebellionRole(user)).canAccessApp;
}

const LOCAL_DEV_USER: AuthStatusUser = {
  id: "local-dev",
  username: "local-dev",
  displayName: "Local Dev",
  isAdmin: true,
  isOwner: true,
  isApproved: true,
  isBlocked: false,
  isDeleted: false,
  memberships: ["rebellion"],
};

export async function requireRebellionUser(req: express.Request, res: express.Response): Promise<AuthStatusUser | null> {
  const user = await getAuthUser(req);
  if (!AUTH_REQUIRED) return user || LOCAL_DEV_USER;

  if (!user) {
    res.status(401).json({
      ok: false,
      error: "Sign in with an approved JeffersonWM account to access Rebellion.",
    });
    return null;
  }

  if (!userHasRebellionAccess(user)) {
    res.status(403).json({
      ok: false,
      error: "Your account does not currently have Rebellion access.",
    });
    return null;
  }

  return user;
}

export async function requireRebellionPermission(
  req: express.Request,
  res: express.Response,
  permission: keyof RebellionPermissions,
  deniedMessage: string,
): Promise<{ user: AuthStatusUser; role: RebellionRole; permissions: RebellionPermissions } | null> {
  const user = await requireRebellionUser(req, res);
  if (!user) return null;

  const role = resolveRebellionRole(user);
  const permissions = getRebellionPermissions(role);
  if (!permissions[permission]) {
    res.status(403).json({
      ok: false,
      error: deniedMessage,
      role,
    });
    return null;
  }

  return { user, role, permissions };
}

export async function requireRebellionFormManager(req: express.Request, res: express.Response) {
  return requireRebellionPermission(
    req,
    res,
    "canManageForms",
    "Only Owner or Admin accounts can create or manage Rebellion forms.",
  );
}

export async function requireRebellionImportExport(req: express.Request, res: express.Response) {
  return requireRebellionPermission(
    req,
    res,
    "canImportExport",
    "Import and export requires an approved Rebellion User, Admin, or Owner account.",
  );
}

export async function requireRebellionOwner(req: express.Request, res: express.Response) {
  return requireRebellionPermission(
    req,
    res,
    "canManageAll",
    "This action is restricted to the Rebellion Owner account.",
  );
}

export async function logAuthHistory(user: AuthStatusUser | null, action: string, target: string) {
  if (!AUTH_INTERNAL_LOG_TOKEN) return;

  try {
    await fetch(`${AUTH_BASE_URL}/api/history/log`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-auth-internal-token": AUTH_INTERNAL_LOG_TOKEN,
      },
      body: JSON.stringify({
        action,
        site: "rebellion",
        target,
        userId: user?.id || null,
        username: user?.username || "system",
        internalToken: AUTH_INTERNAL_LOG_TOKEN,
      }),
    });
  } catch (error) {
    console.warn("Rebellion could not log to Auth history:", error);
  }
}

async function startServer() {
  const app = express();

  app.use(express.json({ limit: "2mb" }));
  app.use(
    cors({
      credentials: true,
      origin(origin, callback) {
        if (!origin || isOriginAllowed(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error(`Origin not allowed by CORS: ${origin}`));
      },
    }),
  );

  // Health contract (for local diagnostics and Cloudflare tunnel checks)
  const sendHealth = (_req: express.Request, res: express.Response) => {
    res.json({
      ok: true,
      status: "ok",
      app: "rebellion",
      version: "0.1.0",
      publicBaseUrl: PUBLIC_BASE_URL,
      authRequired: AUTH_REQUIRED,
      authBaseUrl: AUTH_BASE_URL,
      requiredAppMembership: REQUIRED_APP_MEMBERSHIP || null,
    });
  };

  app.get("/health", sendHealth);
  app.get("/api/health", sendHealth);

  // Central Auth status pass-through
  app.get("/api/auth/status", async (req, res) => {
    const user = await getAuthUser(req);
    const role = resolveRebellionRole(user);
    const permissions = getRebellionPermissions(role);
    res.json({
      ok: true,
      provider: "central",
      authBaseUrl: AUTH_BASE_URL,
      requireAuth: AUTH_REQUIRED,
      requiredAppMembership: REQUIRED_APP_MEMBERSHIP || null,
      user,
      hasAccess: permissions.canAccessApp,
      role,
      permissions,
    });
  });

  app.post("/api/auth/logout", async (req, res) => {
    const cookieHeader = req.get("cookie") || "";
    if (cookieHeader) {
      authStatusCache.delete(cookieHeader);
      try {
        const logoutResponse = await fetch(`${AUTH_BASE_URL}/api/auth/logout`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            cookie: cookieHeader,
          },
          body: JSON.stringify({ siteContext: PUBLIC_BASE_URL }),
        });
        const setCookie = logoutResponse.headers.get("set-cookie");
        if (setCookie) {
          res.setHeader("Set-Cookie", setCookie);
        }
      } catch (error) {
        console.warn("Rebellion logout relay failed:", error);
      }
    }
    res.json({ ok: true });
  });

  // Protected API fallback (prevent falling through to SPA HTML on /api/*)
  app.use("/api", (_req, res) => {
    res.status(404).json({ ok: false, error: "Rebellion API route not found." });
  });

  // Vite development / static assets handling
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    if (fs.existsSync(distPath)) {
      app.use("/rebellion", express.static(distPath));
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, HOST, () => {
    console.log(`Server running on ${PUBLIC_BASE_URL}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
