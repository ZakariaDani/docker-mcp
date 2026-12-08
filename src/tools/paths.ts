import { realpathSync } from "node:fs";
import { isAbsolute, relative, resolve } from "node:path";

/** Resolve symlinks and require the result to be inside DOCKER_BUILD_ROOT when it is set. */
function confine(path: string): string {
  const real = realpathSync(path);
  const root = process.env.DOCKER_BUILD_ROOT;
  if (root) {
    const rel = relative(realpathSync(root), real);
    if (rel.startsWith("..") || isAbsolute(rel)) throw new Error(`Path is outside DOCKER_BUILD_ROOT (${root})`);
  }
  return real;
}

/** Resolve an absolute directory, confined to DOCKER_BUILD_ROOT when it is set. Throws otherwise. */
export function checkDir(dir: string): string {
  if (!isAbsolute(dir)) throw new Error("Path must be absolute");
  return confine(dir);
}

/** Resolve a file given relative to dir, under the same confinement. */
export function checkFile(dir: string, file: string): string {
  return confine(resolve(dir, file));
}
