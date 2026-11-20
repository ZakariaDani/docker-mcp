import { execFile } from "node:child_process";

const MAX_OUTPUT = 20_000;

export interface DockerResult {
  ok: boolean;
  output: string;
}

/** Keep the tail of long output (build logs, container logs): the end is what matters. */
const tail = (text: string): string => (text.length > MAX_OUTPUT ? `...(truncated)...\n${text.slice(-MAX_OUTPUT)}` : text);

/** Run `docker <args>` with no shell, so arguments can never be interpreted as shell syntax. */
export function docker(args: string[], timeoutMs = 600_000): Promise<DockerResult> {
  return new Promise(resolve => {
    execFile(
      process.env.DOCKER_BIN || "docker",
      args,
      { timeout: timeoutMs, maxBuffer: 64 * 1024 * 1024 },
      (error, stdout, stderr) => {
        const output = tail([stdout, stderr].filter(Boolean).join("\n").trim());
        if (error) {
          const reason = (error as NodeJS.ErrnoException).code === "ENOENT" ? "docker CLI not found (set DOCKER_BIN)" : error.message;
          resolve({ ok: false, output: output || reason });
        } else {
          resolve({ ok: true, output });
        }
      }
    );
  });
}
