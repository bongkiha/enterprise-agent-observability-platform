import type { SecurityContext } from "./dto/security-risk.dto";

declare global {
  namespace Express {
    interface Request {
      security?: SecurityContext;
    }
  }
}

export {};
