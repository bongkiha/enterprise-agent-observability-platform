import type { NextFunction, Response } from "express";
import type { RequestWithAuth } from "../../auth/guards/auth.middleware";
import { requirePermission } from "../guards/rbac.middleware";
import { rbacService } from "../rbac.service";

describe("requirePermission", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("allows requests when the user owns the permission", async () => {
    jest.spyOn(rbacService, "hasPermission").mockResolvedValue(true);
    const req = {
      auth: { userId: "user-1", tenantId: "tenant-1", tokenJti: "jti-1" }
    } as RequestWithAuth;
    const next = jest.fn() as NextFunction;

    await requirePermission("agent.task.read")(req, {} as Response, next);

    expect(next).toHaveBeenCalledWith();
  });

  it("rejects requests when the permission is missing", async () => {
    jest.spyOn(rbacService, "hasPermission").mockResolvedValue(false);
    const req = {
      auth: { userId: "user-1", tenantId: "tenant-1", tokenJti: "jti-1" }
    } as RequestWithAuth;
    const next = jest.fn() as NextFunction;

    await requirePermission("agent.task.delete")(req, {} as Response, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "RBAC_403" }));
  });
});

