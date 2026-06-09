export interface ApiServerConfig {
  port: number;
  nodeEnv: string;
  serviceName: string;
  logLevel: string;
  database: {
    host: string;
    port: number;
    username: string;
    password: string;
    database: string;
    synchronize: boolean;
  };
  redis: {
    host: string;
    port: number;
    password?: string;
    db: number;
  };
  rabbitmq: {
    url: string;
  };
  bullmq: {
    prefix: string;
  };
  jwt: {
    accessSecret: string;
    accessExpiresIn: string;
    refreshTokenDays: number;
  };
  websocket: {
    path: string;
  };
  security: {
    trustedProxies: string[];
    rateLimitWindowSeconds: number;
    defaultRateLimit: number;
    graylistRateLimit: number;
  };
  upload: {
    storageProvider: "LOCAL" | "OSS" | "S3";
    localRoot: string;
    maxFileSizeBytes: number;
    maxImageSizeBytes: number;
    maxPartSizeBytes: number;
    allowedContentTypes: string[];
    allowedImageTypes: string[];
  };
  aiEngine: {
    openaiApiKey?: string;
    openaiBaseUrl: string;
    openaiModel: string;
    requestTimeoutMs: number;
  };
}

// Centralized environment parsing prevents business modules from hardcoding deployment config.
export function loadConfig(): ApiServerConfig {
  return {
    port: Number(process.env.PORT ?? 3000),
    nodeEnv: process.env.NODE_ENV ?? "development",
    serviceName: process.env.SERVICE_NAME ?? "api-server",
    logLevel: process.env.LOG_LEVEL ?? "info",
    database: {
      host: process.env.POSTGRES_HOST ?? "localhost",
      port: Number(process.env.POSTGRES_PORT ?? 5432),
      username: process.env.POSTGRES_USER ?? "agent_admin",
      password: process.env.POSTGRES_PASSWORD ?? "change_me_local",
      database: process.env.POSTGRES_DB ?? "agent_governance",
      synchronize: process.env.TYPEORM_SYNCHRONIZE === "true"
    },
    redis: {
      host: process.env.REDIS_HOST ?? "localhost",
      port: Number(process.env.REDIS_PORT ?? 6379),
      password: process.env.REDIS_PASSWORD || undefined,
      db: Number(process.env.REDIS_DB ?? 0)
    },
    rabbitmq: {
      url: process.env.RABBITMQ_URL ?? "amqp://localhost:5672"
    },
    bullmq: {
      prefix: process.env.BULLMQ_PREFIX ?? "agent-governance"
    },
    jwt: {
      accessSecret: process.env.JWT_ACCESS_SECRET ?? "local-dev-access-secret-change-me",
      accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? "15m",
      refreshTokenDays: Number(process.env.REFRESH_TOKEN_DAYS ?? 30)
    },
    websocket: {
      path: process.env.WEBSOCKET_PATH ?? "/ws"
    },
    security: {
      trustedProxies: (process.env.TRUSTED_PROXIES ?? "loopback")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      rateLimitWindowSeconds: Number(process.env.SECURITY_RATE_LIMIT_WINDOW_SECONDS ?? 60),
      defaultRateLimit: Number(process.env.SECURITY_DEFAULT_RATE_LIMIT ?? 120),
      graylistRateLimit: Number(process.env.SECURITY_GRAYLIST_RATE_LIMIT ?? 20)
    },
    upload: {
      storageProvider: (process.env.UPLOAD_STORAGE_PROVIDER ?? "LOCAL") as "LOCAL" | "OSS" | "S3",
      localRoot: process.env.UPLOAD_LOCAL_ROOT ?? "storage/uploads",
      maxFileSizeBytes: Number(process.env.UPLOAD_MAX_FILE_SIZE_BYTES ?? 50 * 1024 * 1024),
      maxImageSizeBytes: Number(process.env.UPLOAD_MAX_IMAGE_SIZE_BYTES ?? 10 * 1024 * 1024),
      maxPartSizeBytes: Number(process.env.UPLOAD_MAX_PART_SIZE_BYTES ?? 10 * 1024 * 1024),
      allowedContentTypes: (process.env.UPLOAD_ALLOWED_CONTENT_TYPES ??
        "image/png,image/jpeg,image/webp,application/pdf,text/plain,application/octet-stream")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      allowedImageTypes: (process.env.UPLOAD_ALLOWED_IMAGE_TYPES ?? "image/png,image/jpeg,image/webp")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    },
    aiEngine: {
      openaiApiKey: process.env.OPENAI_API_KEY || process.env.AI_ENGINE_OPENAI_API_KEY || undefined,
      openaiBaseUrl: process.env.AI_ENGINE_OPENAI_BASE_URL ?? "https://api.openai.com/v1",
      openaiModel: process.env.AI_ENGINE_OPENAI_MODEL ?? "gpt-5.1",
      requestTimeoutMs: Number(process.env.AI_ENGINE_REQUEST_TIMEOUT_MS ?? 30000)
    }
  };
}
