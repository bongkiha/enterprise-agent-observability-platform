import { createHash, randomUUID } from "node:crypto";
import path from "node:path";
import { loadConfig } from "../../config/env";
import { AppDataSource } from "../../config/data-source";
import { AppError } from "../../middlewares/error.middleware";
import { ApprovalTask } from "../approval/entities/approval-task.entity";
import { SecurityTicket } from "../approval/entities/security-ticket.entity";
import { writeAuditLog } from "../audit/audit.service";
import type { BindAttachmentDto, CompleteMultipartUploadDto, InitMultipartUploadDto, InstantUploadDto } from "./dto/file-asset.dto";
import { FileAssetRepository } from "./file-asset.repository";
import { createStorageProvider, type StorageProvider } from "./providers/storage.provider";

export class FileAssetService {
  constructor(
    private readonly repository = new FileAssetRepository(),
    private readonly storage: StorageProvider = createStorageProvider()
  ) {}

  async uploadLocal(buffer: Buffer, headers: Record<string, string | undefined>, context: UploadContext) {
    const fileName = headers["x-file-name"] ?? "upload.bin";
    const contentType = headers["content-type"] ?? "application/octet-stream";
    this.validateFile(buffer, contentType, false);
    return this.persistBuffer(buffer, { fileName, contentType }, context);
  }

  async uploadImage(buffer: Buffer, headers: Record<string, string | undefined>, context: UploadContext) {
    const fileName = headers["x-file-name"] ?? "image";
    const contentType = headers["content-type"] ?? "application/octet-stream";
    this.validateFile(buffer, contentType, true);
    return this.persistBuffer(buffer, { fileName, contentType }, context);
  }

  async instantUpload(input: InstantUploadDto, context: UploadContext) {
    if (!this.isSha256(input.sha256)) {
      throw new AppError("VALIDATION_ERROR", "sha256 is invalid", 400);
    }
    const asset = await this.repository.findBySha256(context.tenantId, input.sha256);
    return { hit: Boolean(asset), asset };
  }

  async initMultipart(input: InitMultipartUploadDto, context: UploadContext) {
    this.validateMeta(input.contentType, input.sizeBytes, false);
    const uploadId = randomUUID();
    return {
      uploadId,
      partSizeBytes: input.partSizeBytes ?? loadConfig().upload.maxPartSizeBytes,
      storagePrefix: this.partPrefix(context.tenantId, uploadId)
    };
  }

  async uploadPart(uploadId: string, partNumber: number, buffer: Buffer, headers: Record<string, string | undefined>, context: UploadContext) {
    if (!uploadId || !Number.isInteger(partNumber) || partNumber <= 0) {
      throw new AppError("VALIDATION_ERROR", "uploadId and positive partNumber are required", 400);
    }
    if (buffer.length > loadConfig().upload.maxPartSizeBytes) {
      throw new AppError("FILE_TOO_LARGE", "Upload part exceeds size limit", 413);
    }

    const sha256 = this.sha256(buffer);
    const expectedSha256 = headers["x-part-sha256"];
    if (expectedSha256 && expectedSha256 !== sha256) {
      throw new AppError("FILE_SHA256_MISMATCH", "Upload part sha256 mismatch", 409);
    }

    const storageKey = `${this.partPrefix(context.tenantId, uploadId)}/${String(partNumber).padStart(6, "0")}.part`;
    await this.storage.putObject(storageKey, buffer);
    return this.repository.createPart({
      tenantId: context.tenantId,
      uploadId,
      partNumber,
      sizeBytes: buffer.length,
      sha256,
      storageKey,
      status: "UPLOADED"
    });
  }

  async completeMultipart(uploadId: string, input: CompleteMultipartUploadDto, context: UploadContext) {
    if (!this.isSha256(input.sha256)) {
      throw new AppError("VALIDATION_ERROR", "sha256 is invalid", 400);
    }
    const parts = await this.repository.listParts(context.tenantId, uploadId);
    if (parts.length !== input.totalParts) {
      throw new AppError("UPLOAD_PART_INCOMPLETE", "Upload parts are incomplete", 409);
    }

    const buffers = await Promise.all(parts.map((part) => this.storage.getObject(part.storageKey)));
    const merged = Buffer.concat(buffers);
    if (this.sha256(merged) !== input.sha256) {
      throw new AppError("FILE_SHA256_MISMATCH", "Merged file sha256 mismatch", 409);
    }
    this.validateMeta(input.contentType, merged.length, false);
    const finalKey = this.assetKey(context.tenantId, input.sha256, input.fileName);
    await this.storage.putObject(finalKey, merged);
    return this.repository.createFileAsset({
      tenantId: context.tenantId,
      uploaderId: context.userId,
      fileName: input.fileName,
      contentType: input.contentType,
      sizeBytes: merged.length,
      sha256: input.sha256,
      storageProvider: this.storage.name,
      storageKey: finalKey,
      status: "READY"
    });
  }

  async bindSecurityTicket(ticketId: string, input: BindAttachmentDto, context: UploadContext) {
    await this.assertSecurityTicket(context.tenantId, ticketId);
    const asset = await this.repository.bindAsset({ tenantId: context.tenantId, fileAssetId: input.fileAssetId, businessType: "SECURITY_TICKET", businessId: ticketId });
    this.audit(context, "FILE_BIND_SECURITY_TICKET", asset.id);
    return asset;
  }

  async bindApprovalTask(approvalTaskId: string, input: BindAttachmentDto, context: UploadContext) {
    await this.assertApprovalTask(context.tenantId, approvalTaskId);
    const asset = await this.repository.bindAsset({ tenantId: context.tenantId, fileAssetId: input.fileAssetId, businessType: "APPROVAL_TASK", businessId: approvalTaskId });
    this.audit(context, "FILE_BIND_APPROVAL_TASK", asset.id);
    return asset;
  }

  private async persistBuffer(buffer: Buffer, meta: { fileName: string; contentType: string }, context: UploadContext) {
    const sha256 = this.sha256(buffer);
    const existing = await this.repository.findBySha256(context.tenantId, sha256);
    if (existing) {
      return { instant: true, asset: existing };
    }
    const storageKey = this.assetKey(context.tenantId, sha256, meta.fileName);
    await this.storage.putObject(storageKey, buffer);
    const asset = await this.repository.createFileAsset({
      tenantId: context.tenantId,
      uploaderId: context.userId,
      fileName: meta.fileName,
      contentType: meta.contentType,
      sizeBytes: buffer.length,
      sha256,
      storageProvider: this.storage.name,
      storageKey,
      status: "READY"
    });
    this.audit(context, "FILE_UPLOAD", asset.id);
    return { instant: false, asset };
  }

  private validateFile(buffer: Buffer, contentType: string, imageOnly: boolean): void {
    this.validateMeta(contentType, buffer.length, imageOnly);
  }

  private validateMeta(contentType: string, sizeBytes: number, imageOnly: boolean): void {
    const config = loadConfig().upload;
    const max = imageOnly ? config.maxImageSizeBytes : config.maxFileSizeBytes;
    const allowed = imageOnly ? config.allowedImageTypes : config.allowedContentTypes;
    if (sizeBytes <= 0) throw new AppError("FILE_EMPTY", "File content is empty", 400);
    if (sizeBytes > max) throw new AppError("FILE_TOO_LARGE", "File exceeds size limit", 413);
    if (!allowed.includes(contentType)) throw new AppError("FILE_TYPE_NOT_ALLOWED", "File content type is not allowed", 415);
  }

  private assetKey(tenantId: string, sha256: string, fileName: string): string {
    return `assets/${tenantId}/${sha256.slice(0, 2)}/${sha256}-${path.basename(fileName)}`;
  }

  private partPrefix(tenantId: string, uploadId: string): string {
    return `multipart/${tenantId}/${uploadId}`;
  }

  private sha256(buffer: Buffer): string {
    return createHash("sha256").update(buffer).digest("hex");
  }

  private isSha256(value: string): boolean {
    return /^[a-f0-9]{64}$/i.test(value);
  }

  private audit(context: UploadContext, action: string, resourceId: string): void {
    writeAuditLog({ tenantId: context.tenantId, operatorId: context.userId, action, resourceType: "file_asset", resourceId, requestId: context.requestId, result: "SUCCESS" });
  }

  private async assertSecurityTicket(tenantId: string, ticketId: string): Promise<void> {
    const ticket = await AppDataSource.getRepository(SecurityTicket).findOne({ where: { tenantId, id: ticketId } });
    if (!ticket) {
      throw new AppError("SECURITY_TICKET_NOT_FOUND", "Security ticket not found", 404);
    }
  }

  private async assertApprovalTask(tenantId: string, approvalTaskId: string): Promise<void> {
    const task = await AppDataSource.getRepository(ApprovalTask).findOne({ where: { tenantId, id: approvalTaskId } });
    if (!task) {
      throw new AppError("APPROVAL_NOT_FOUND", "Approval task not found", 404);
    }
  }
}

export interface UploadContext {
  tenantId: string;
  userId: string;
  requestId: string;
}

export const fileAssetService = new FileAssetService();
