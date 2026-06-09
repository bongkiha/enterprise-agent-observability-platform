export interface InitMultipartUploadDto {
  fileName: string;
  contentType: string;
  sizeBytes: number;
  partSizeBytes?: number;
  sha256?: string;
}

export interface CompleteMultipartUploadDto {
  fileName: string;
  contentType: string;
  sha256: string;
  totalParts: number;
}

export interface InstantUploadDto {
  sha256: string;
}

export interface BindAttachmentDto {
  fileAssetId: string;
}
