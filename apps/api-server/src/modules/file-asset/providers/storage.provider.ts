import { createReadStream, type ReadStream } from "node:fs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { loadConfig } from "../../../config/env";

export interface StorageProvider {
  readonly name: "LOCAL" | "OSS" | "S3";
  putObject(key: string, content: Buffer): Promise<void>;
  getObject(key: string): Promise<Buffer>;
  moveObject(fromKey: string, toKey: string): Promise<void>;
  createReadStream(key: string): ReadStream;
  resolvePath?(key: string): string;
}

export class LocalStorageProvider implements StorageProvider {
  readonly name = "LOCAL" as const;

  constructor(private readonly root = loadConfig().upload.localRoot) {}

  async putObject(key: string, content: Buffer): Promise<void> {
    const target = this.resolvePath(key);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content);
  }

  async getObject(key: string): Promise<Buffer> {
    return readFile(this.resolvePath(key));
  }

  async moveObject(fromKey: string, toKey: string): Promise<void> {
    const target = this.resolvePath(toKey);
    await mkdir(path.dirname(target), { recursive: true });
    await rename(this.resolvePath(fromKey), target);
  }

  createReadStream(key: string): ReadStream {
    return createReadStream(this.resolvePath(key));
  }

  resolvePath(key: string): string {
    return path.resolve(process.cwd(), this.root, key);
  }
}

export class ObjectStorageProvider implements StorageProvider {
  constructor(readonly name: "OSS" | "S3") {}

  async putObject(): Promise<void> {
    throw new Error(`${this.name} storage provider is reserved but not configured`);
  }

  async getObject(): Promise<Buffer> {
    throw new Error(`${this.name} storage provider is reserved but not configured`);
  }

  async moveObject(): Promise<void> {
    throw new Error(`${this.name} storage provider is reserved but not configured`);
  }

  createReadStream(): ReadStream {
    throw new Error(`${this.name} storage provider is reserved but not configured`);
  }
}

export function createStorageProvider(): StorageProvider {
  const provider = loadConfig().upload.storageProvider;
  if (provider === "LOCAL") {
    return new LocalStorageProvider();
  }

  return new ObjectStorageProvider(provider);
}
