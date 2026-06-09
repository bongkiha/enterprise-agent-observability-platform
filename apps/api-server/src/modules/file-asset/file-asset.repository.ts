import { AppDataSource } from "../../config/data-source";
import { AppError } from "../../middlewares/error.middleware";
import { FileAsset } from "./entities/file-asset.entity";
import { UploadPart } from "./entities/upload-part.entity";

export class FileAssetRepository {
  async createFileAsset(input: Partial<FileAsset>): Promise<FileAsset> {
    const repo = AppDataSource.getRepository(FileAsset);
    return repo.save(repo.create(input));
  }

  async findBySha256(tenantId: string, sha256: string): Promise<FileAsset | null> {
    return AppDataSource.getRepository(FileAsset).findOne({ where: { tenantId, sha256, status: "READY" } });
  }

  async findAsset(tenantId: string, id: string): Promise<FileAsset | null> {
    return AppDataSource.getRepository(FileAsset).findOne({ where: { tenantId, id } });
  }

  async bindAsset(input: {
    tenantId: string;
    fileAssetId: string;
    businessType: "SECURITY_TICKET" | "APPROVAL_TASK";
    businessId: string;
  }): Promise<FileAsset> {
    const repo = AppDataSource.getRepository(FileAsset);
    const asset = await repo.findOne({ where: { tenantId: input.tenantId, id: input.fileAssetId } });
    if (!asset) {
      throw new AppError("FILE_ASSET_NOT_FOUND", "File asset not found", 404);
    }
    asset.businessType = input.businessType;
    asset.businessId = input.businessId;
    return repo.save(asset);
  }

  async createPart(input: Partial<UploadPart>): Promise<UploadPart> {
    const repo = AppDataSource.getRepository(UploadPart);
    const existing = await repo.findOne({
      where: {
        tenantId: input.tenantId,
        uploadId: input.uploadId,
        partNumber: input.partNumber
      }
    });
    if (existing) {
      return existing;
    }
    return repo.save(repo.create(input));
  }

  async listParts(tenantId: string, uploadId: string): Promise<UploadPart[]> {
    return AppDataSource.getRepository(UploadPart).find({
      where: { tenantId, uploadId },
      order: { partNumber: "ASC" }
    });
  }
}
