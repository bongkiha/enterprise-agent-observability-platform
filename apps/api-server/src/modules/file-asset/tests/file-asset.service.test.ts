import { FileAssetService } from "../file-asset.service";
import type { FileAsset } from "../entities/file-asset.entity";
import type { StorageProvider } from "../providers/storage.provider";

class InMemoryStorage implements StorageProvider {
  readonly name = "LOCAL" as const;
  readonly objects = new Map<string, Buffer>();

  async putObject(key: string, content: Buffer): Promise<void> {
    this.objects.set(key, content);
  }

  async getObject(key: string): Promise<Buffer> {
    const content = this.objects.get(key);
    if (!content) throw new Error("missing object");
    return content;
  }

  async moveObject(fromKey: string, toKey: string): Promise<void> {
    const content = await this.getObject(fromKey);
    this.objects.delete(fromKey);
    this.objects.set(toKey, content);
  }

  createReadStream(): never {
    throw new Error("not used");
  }
}

class InMemoryFileRepository {
  readonly assets = new Map<string, FileAsset>();
  readonly parts: Array<{ tenantId: string; uploadId: string; partNumber: number; storageKey: string; sizeBytes: number; sha256: string }> = [];
  sequence = 0;

  async createFileAsset(input: Partial<FileAsset>): Promise<FileAsset> {
    const asset = {
      id: `asset-${++this.sequence}`,
      tenantId: input.tenantId ?? "tenant-1",
      uploaderId: input.uploaderId ?? "user-1",
      fileName: input.fileName ?? "file.txt",
      contentType: input.contentType ?? "text/plain",
      sizeBytes: input.sizeBytes ?? 0,
      sha256: input.sha256 ?? "",
      storageProvider: input.storageProvider ?? "LOCAL",
      storageKey: input.storageKey ?? "",
      businessType: input.businessType ?? null,
      businessId: input.businessId ?? null,
      status: input.status ?? "READY",
      metadata: null,
      createdAt: new Date(),
      updatedAt: new Date()
    } as FileAsset;
    this.assets.set(asset.id, asset);
    return asset;
  }

  async findBySha256(tenantId: string, sha256: string): Promise<FileAsset | null> {
    return [...this.assets.values()].find((asset) => asset.tenantId === tenantId && asset.sha256 === sha256) ?? null;
  }

  async bindAsset(input: { tenantId: string; fileAssetId: string; businessType: "SECURITY_TICKET" | "APPROVAL_TASK"; businessId: string }) {
    const asset = this.assets.get(input.fileAssetId);
    if (!asset) throw new Error("not found");
    asset.businessType = input.businessType;
    asset.businessId = input.businessId;
    return asset;
  }

  async createPart(input: any) {
    this.parts.push(input);
    return input;
  }

  async listParts(tenantId: string, uploadId: string) {
    return this.parts.filter((part) => part.tenantId === tenantId && part.uploadId === uploadId).sort((a, b) => a.partNumber - b.partNumber);
  }
}

describe("FileAssetService", () => {
  it("uploads a local file and returns instant result for duplicate sha256", async () => {
    const service = new FileAssetService(new InMemoryFileRepository() as never, new InMemoryStorage());
    const content = Buffer.from("approval evidence");
    const first = await service.uploadLocal(content, { "x-file-name": "evidence.txt", "content-type": "text/plain" }, context());
    const second = await service.uploadLocal(content, { "x-file-name": "evidence.txt", "content-type": "text/plain" }, context());

    expect(first.instant).toBe(false);
    expect(second.instant).toBe(true);
    expect(first.asset.sha256).toHaveLength(64);
  });

  it("rejects unsupported image content type", async () => {
    const service = new FileAssetService(new InMemoryFileRepository() as never, new InMemoryStorage());

    await expect(
      service.uploadImage(Buffer.from("not image"), { "x-file-name": "a.gif", "content-type": "image/gif" }, context())
    ).rejects.toMatchObject({ code: "FILE_TYPE_NOT_ALLOWED" });
  });

  it("merges uploaded parts and creates a final file asset", async () => {
    const repository = new InMemoryFileRepository();
    const storage = new InMemoryStorage();
    const service = new FileAssetService(repository as never, storage);
    const upload = await service.initMultipart({ fileName: "merged.txt", contentType: "text/plain", sizeBytes: 10 }, context());

    await service.uploadPart(upload.uploadId, 1, Buffer.from("hello"), {}, context());
    await service.uploadPart(upload.uploadId, 2, Buffer.from("world"), {}, context());
    const sha256 = "936a185caaa266bb9cbe981e9e05cb78cd732b0b3280eb944412bb6f8f8f07af";
    const asset = await service.completeMultipart(upload.uploadId, { fileName: "merged.txt", contentType: "text/plain", sha256, totalParts: 2 }, context());

    expect(asset.fileName).toBe("merged.txt");
    expect(asset.sha256).toBe(sha256);
  });
});

function context() {
  return { tenantId: "00000000-0000-0000-0000-000000000001", userId: "user-1", requestId: "req-1" };
}
