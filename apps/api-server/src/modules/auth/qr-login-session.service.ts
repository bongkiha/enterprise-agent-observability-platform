import { randomBytes, randomUUID } from "node:crypto";
import { AppError } from "../../middlewares/error.middleware";

export type QrLoginStatus = "CREATED" | "CONFIRMED" | "EXPIRED";

export interface QrLoginSession {
  sessionId: string;
  sessionToken: string;
  status: QrLoginStatus;
  expiresAt: number;
  tokenPair?: AuthTokenPair;
}

export interface AuthTokenPair {
  accessToken: string;
  refreshToken: string;
}

const sessionStore = new Map<string, QrLoginSession>();

// QR login is stateful and short-lived; this mock store will be replaced by Redis in production.
export class QrLoginSessionService {
  createSession(): QrLoginSession {
    const session: QrLoginSession = {
      sessionId: randomUUID(),
      sessionToken: randomBytes(32).toString("base64url"),
      status: "CREATED",
      expiresAt: Date.now() + 2 * 60 * 1000
    };

    sessionStore.set(session.sessionId, session);
    return session;
  }

  getSession(sessionId: string): QrLoginSession {
    const session = sessionStore.get(sessionId);
    if (!session) {
      throw new AppError("AUTH_QR_NOT_FOUND", "QR login session not found", 404);
    }

    if (session.expiresAt < Date.now()) {
      session.status = "EXPIRED";
    }

    return session;
  }

  confirmSession(sessionId: string, tokenPair: AuthTokenPair): QrLoginSession {
    const session = this.getSession(sessionId);
    if (session.status !== "CREATED") {
      throw new AppError("AUTH_QR_INVALID_STATE", "QR login session cannot be confirmed", 400);
    }

    session.status = "CONFIRMED";
    session.tokenPair = tokenPair;
    return session;
  }
}

