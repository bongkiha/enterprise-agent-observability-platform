# File Upload Module

## Business Goal

The file module supports enterprise approval and security-ticket evidence upload from web, Android, and HarmonyOS clients. It is optimized for weak networks through SHA-256 instant upload and multipart retry.

## Data Model

### `file_asset`

Stores durable file metadata:

- tenant and uploader
- file name, content type, size
- SHA-256 digest
- storage provider and storage key
- optional business binding: `SECURITY_TICKET` or `APPROVAL_TASK`

### `upload_part`

Stores multipart upload part metadata:

- uploadId
- partNumber
- part SHA-256
- storage key
- part size

## APIs

| Method | Path | Body | Description |
| --- | --- | --- | --- |
| POST | `/api/files/local` | raw binary | Local file upload |
| POST | `/api/files/images` | raw binary | Image-only upload |
| POST | `/api/files/instant` | JSON | SHA-256 instant upload check |
| POST | `/api/files/multipart/init` | JSON | Initialize multipart upload |
| POST | `/api/files/multipart/:uploadId/parts/:partNumber` | raw binary | Upload one part |
| POST | `/api/files/multipart/:uploadId/complete` | JSON | Merge parts and create `file_asset` |
| POST | `/api/files/security-tickets/:ticketId/attachments` | JSON | Bind file to security ticket |
| POST | `/api/files/approvals/:approvalTaskId/attachments` | JSON | Bind file to approval task |

Raw upload headers:

```text
content-type: image/png | image/jpeg | image/webp | application/pdf | text/plain | application/octet-stream
x-file-name: evidence.png
x-part-sha256: optional part digest
```

## Storage Structure

Local storage keys:

```text
assets/{tenantId}/{shaPrefix}/{sha256}-{fileName}
multipart/{tenantId}/{uploadId}/{partNumber}.part
```

Provider abstraction:

- `LOCAL`: implemented with filesystem storage.
- `OSS`: reserved through `StorageProvider`.
- `S3`: reserved through `StorageProvider`.

## Validation

Config:

```text
UPLOAD_STORAGE_PROVIDER=LOCAL
UPLOAD_LOCAL_ROOT=storage/uploads
UPLOAD_MAX_FILE_SIZE_BYTES=52428800
UPLOAD_MAX_IMAGE_SIZE_BYTES=10485760
UPLOAD_MAX_PART_SIZE_BYTES=10485760
UPLOAD_ALLOWED_CONTENT_TYPES=image/png,image/jpeg,image/webp,application/pdf,text/plain,application/octet-stream
UPLOAD_ALLOWED_IMAGE_TYPES=image/png,image/jpeg,image/webp
```

Rules:

1. Empty files are rejected.
2. Oversized files and parts are rejected.
3. Image endpoint accepts only image allowlist.
4. SHA-256 mismatch rejects part or merged file.
5. Attachment binding verifies target approval task or security ticket exists.

## Mobile Weak Network Flow

1. Mobile app calculates SHA-256 locally.
2. Call instant upload API.
3. If missed, initialize multipart upload.
4. Upload parts with local retry queue.
5. Complete multipart after all parts succeed.
6. Bind returned file asset to approval task or security ticket.

## Interview Explanation

The module separates metadata, part records, and storage provider. SHA-256 gives deduplication and integrity validation. Multipart upload supports offline and weak-network retry because each part has an independent idempotent record. `StorageProvider` keeps local disk, OSS, and S3 behind one interface, so business services do not depend on cloud SDK details. Attachment binding is explicit and audited, which is important for approval and security investigation evidence.
