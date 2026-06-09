import type { NextFunction, Response } from "express";
import { authTokenService } from "../auth-token.service";
import { authMiddleware, type RequestWithAuth } from "../guards/auth.middleware";

describe("authMiddleware", () => {
  it("attaches auth context for valid bearer tokens", () => {
    const token = authTokenService.signAccessToken("user-1", "tenant-1");
    const req = {
      header: (name: string) => (name === "authorization" ? `Bearer ${token}` : undefined)
    } as RequestWithAuth;
    const next = jest.fn() as NextFunction;

    authMiddleware(req, {} as Response, next);

    expect(req.auth).toMatchObject({ userId: "user-1", tenantId: "tenant-1" });
    expect(next).toHaveBeenCalledWith();
  });

  it("rejects missing bearer tokens", () => {
    const req = {
      header: () => undefined
    } as unknown as RequestWithAuth;
    const next = jest.fn() as NextFunction;

    authMiddleware(req, {} as Response, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "AUTH_401" }));
  });
});

