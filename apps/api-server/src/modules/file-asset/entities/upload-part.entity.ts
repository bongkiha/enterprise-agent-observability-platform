import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Entity("upload_part")
@Index("uk_upload_part_upload_part", ["uploadId", "partNumber"], { unique: true })
@Index("idx_upload_part_tenant_upload", ["tenantId", "uploadId"])
export class UploadPart {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ name: "upload_id", type: "varchar", length: 128 })
  uploadId!: string;

  @Column({ name: "part_number", type: "int" })
  partNumber!: number;

  @Column({ name: "size_bytes", type: "int" })
  sizeBytes!: number;

  @Column({ type: "varchar", length: 64 })
  sha256!: string;

  @Column({ name: "storage_key", type: "varchar", length: 512 })
  storageKey!: string;

  @Column({ type: "varchar", length: 32, default: "UPLOADED" })
  status!: "UPLOADED";

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;
}
