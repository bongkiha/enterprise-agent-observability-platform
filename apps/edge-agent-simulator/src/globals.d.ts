declare const process: {
  argv: string[];
  env: Record<string, string | undefined>;
  pid: number;
  exit(code?: number): never;
  on(event: "SIGINT", listener: () => void): void;
};
