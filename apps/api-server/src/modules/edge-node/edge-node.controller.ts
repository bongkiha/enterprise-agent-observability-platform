import type { Request, Response } from "express";
import { sendSuccess } from "../../middlewares/response.middleware";
import { requireAuthContext, type RequestWithAuth } from "../auth/guards/auth.middleware";
import { edgeNodeService } from "./edge-node.service";

function requestIp(req: Request): string | null {
  return req.ip ?? req.socket.remoteAddress ?? null;
}

// Controllers only translate HTTP context to service commands; business validation stays in service.
export async function registerEdgeNode(req: Request, res: Response) {
  sendSuccess(
    res,
    await edgeNodeService.registerNode(req.body, {
      requestId: String(res.locals.requestId),
      ip: requestIp(req)
    })
  );
}

export async function bindEdgeNode(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(
    res,
    await edgeNodeService.bindNode(req.body, {
      tenantId: auth.tenantId,
      userId: auth.userId,
      requestId: String(res.locals.requestId)
    })
  );
}

export async function listEdgeNodes(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(res, await edgeNodeService.listNodes({ tenantId: auth.tenantId }));
}

export async function heartbeatEdgeNode(req: Request, res: Response) {
  sendSuccess(
    res,
    await edgeNodeService.heartbeat(req.body, {
      requestId: String(res.locals.requestId),
      ip: requestIp(req)
    })
  );
}

export async function reportEdgeNodeMetric(req: Request, res: Response) {
  sendSuccess(res, await edgeNodeService.reportMetric(req.body, { requestId: String(res.locals.requestId) }));
}

export async function reportEdgeNodeRiskEvent(req: Request, res: Response) {
  sendSuccess(
    res,
    await edgeNodeService.reportRiskEvent(req.body, {
      requestId: String(res.locals.requestId),
      ip: requestIp(req)
    })
  );
}
