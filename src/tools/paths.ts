import { realpathSync } from "node:fs";
import { isAbsolute, relative } from "node:path";

/** Resolve an absolute directory, confined to DOCKER_BUILD_ROOT when it is set. Throws otherwise. */
export function checkDir(dir: string): string {
  if (!isAbsolute(dir)) throw new Error("Path must be absolute");
  const real = realpathSync(dir);
  const root = process.env.DOCKER_BUILD_ROOT;
  if (root) {
    const rel = relative(realpathSync(root), real);
    if (rel.startsWith("..") || isAbsolute(rel)) throw new Error(`Path is outside DOCKER_BUILD_ROOT (${root})`);
  }
  return real;
}
