import { AppDataSource } from "../../config/data-source";
import { AgentToolCall } from "./entities/agent-tool-call.entity";
import { AgentTraceSpan } from "./entities/agent-trace-span.entity";
import { AgentTrace } from "./entities/agent-trace.entity";
import type {
  CreateSpanDto,
  CreateTraceDto,
  RecordToolCallDto,
  ToolCallQueryDto,
  TraceQueryDto
} from "./dto/agent-trace.dto";

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

// AgentTraceRepository owns persistence and query filters for trace, span, and tool-call audit data.
export class AgentTraceRepository {
  async createTrace(input: CreateTraceDto): Promise<AgentTrace> {
    const repo = AppDataSource.getRepository(AgentTrace);
    return repo.save(
      repo.create({
        ...input,
        startedAt: input.startedAt ? new Date(input.startedAt) : new Date(),
        endedAt: input.endedAt ? new Date(input.endedAt) : null,
        status: input.status ?? "RUNNING",
        metadata: input.metadata ?? null
      })
    );
  }

  async createSpan(input: CreateSpanDto): Promise<AgentTraceSpan> {
    const repo = AppDataSource.getRepository(AgentTraceSpan);
    return repo.save(
      repo.create({
        ...input,
        parentSpanId: input.parentSpanId ?? null,
        startedAt: input.startedAt ? new Date(input.startedAt) : new Date(),
        endedAt: input.endedAt ? new Date(input.endedAt) : null,
        latencyMs: input.latencyMs ?? 0,
        status: input.status ?? "SUCCESS",
        attributes: input.attributes ?? null
      })
    );
  }

  async recordToolCall(input: RecordToolCallDto): Promise<AgentToolCall> {
    const repo = AppDataSource.getRepository(AgentToolCall);
    return repo.save(
      repo.create({
        ...input,
        spanId: input.spanId ?? null,
        outputDigest: input.outputDigest ?? null,
        riskReason: input.riskReason ?? null
      })
    );
  }

  async listTraces(query: TraceQueryDto): Promise<PageResult<AgentTrace>> {
    const page = Math.max(1, Number(query.page ?? 1));
    const pageSize = Math.min(100, Math.max(1, Number(query.pageSize ?? 20)));
    const builder = AppDataSource.getRepository(AgentTrace)
      .createQueryBuilder("trace")
      .where("trace.tenantId = :tenantId", { tenantId: query.tenantId });

    if (query.agentId) {
      builder.andWhere("trace.agentId = :agentId", { agentId: query.agentId });
    }
    if (query.taskId) {
      builder.andWhere("trace.taskId = :taskId", { taskId: query.taskId });
    }
    if (query.createdAtFrom) {
      builder.andWhere("trace.createdAt >= :createdAtFrom", { createdAtFrom: query.createdAtFrom });
    }
    if (query.createdAtTo) {
      builder.andWhere("trace.createdAt <= :createdAtTo", { createdAtTo: query.createdAtTo });
    }

    const [items, total] = await builder
      .orderBy("trace.createdAt", "DESC")
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    return { items, total, page, pageSize };
  }

  async getTraceDetail(tenantId: string, traceId: string) {
    const trace = await AppDataSource.getRepository(AgentTrace).findOne({ where: { tenantId, traceId } });
    const spans = await AppDataSource.getRepository(AgentTraceSpan).find({
      where: { tenantId, traceId },
      order: { startedAt: "ASC" }
    });
    const toolCalls = await AppDataSource.getRepository(AgentToolCall).find({
      where: { tenantId, traceId },
      order: { createdAt: "ASC" }
    });

    return { trace, spans, toolCalls };
  }

  async listToolCalls(query: ToolCallQueryDto): Promise<PageResult<AgentToolCall>> {
    const page = Math.max(1, Number(query.page ?? 1));
    const pageSize = Math.min(100, Math.max(1, Number(query.pageSize ?? 20)));
    const builder = AppDataSource.getRepository(AgentToolCall)
      .createQueryBuilder("toolCall")
      .where("toolCall.tenantId = :tenantId", { tenantId: query.tenantId });

    if (query.agentId) {
      builder.andWhere("toolCall.agentId = :agentId", { agentId: query.agentId });
    }
    if (query.taskId) {
      builder.andWhere("toolCall.taskId = :taskId", { taskId: query.taskId });
    }
    if (query.riskLevel) {
      builder.andWhere("toolCall.riskLevel = :riskLevel", { riskLevel: query.riskLevel });
    }
    if (query.createdAtFrom) {
      builder.andWhere("toolCall.createdAt >= :createdAtFrom", {
        createdAtFrom: query.createdAtFrom
      });
    }
    if (query.createdAtTo) {
      builder.andWhere("toolCall.createdAt <= :createdAtTo", { createdAtTo: query.createdAtTo });
    }

    const [items, total] = await builder
      .orderBy("toolCall.createdAt", "DESC")
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    return { items, total, page, pageSize };
  }
}

