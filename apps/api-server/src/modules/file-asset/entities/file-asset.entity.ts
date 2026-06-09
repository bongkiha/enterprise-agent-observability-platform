import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";

@Entity("file_asset")
@Index("idx_file_asset_tenant_sha256", ["tenantId", "sha256"])
@Index("idx_file_asset_binding", ["tenantId", "businessType", "businessId"])
@Index("idx_file_asset_tenant_status_created_at", ["tenantId", "status", "createdAt"])
export class FileAsset {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ name: "uploader_id", type: "varchar", length: 128 })
  uploaderId!: string;

  @Column({ name: "file_name", type: "varchar", length: 255 })
  fileName!: string;

  @Column({ name: "content_type", type: "varchar", length: 128 })
  contentType!: string;

  @Column({ name: "size_bytes", type: "int" })
  sizeBytes!: number;

  @Column({ type: "varchar", length: 64 })
  sha256!: string;

  @Column({ name: "storage_provider", type: "varchar", length: 32, default: "LOCAL" })
  storageProvider!: "LOCAL" | "OSS" | "S3";

  @Column({ name: "storage_key", type: "varchar", length: 512 })
  storageKey!: string;

  @Column({ name: "business_type", type: "varchar", length: 64, nullable: true })
  businessType!: "SECURITY_TICKET" | "APPROVAL_TASK" | null;

  @Column({ name: "business_id", type: "varchar", length: 128, nullable: true })
  businessId!: string | null;

  @Column({ type: "varchar", length: 32, default: "READY" })
  status!: "READY" | "UPLOADING" | "DELETED";

  @Column({ type: "jsonb", nullable: true })
  metadata!: Record<string, unknown> | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}
