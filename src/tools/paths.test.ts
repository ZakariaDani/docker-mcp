import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { checkDir, checkFile } from "./paths.js";

const sandbox = realpathSync(mkdtempSync(join(tmpdir(), "docker-mcp-")));
const root = join(sandbox, "projects");
const app = join(root, "app");

before(() => {
  mkdirSync(join(app, "docker"), { recursive: true });
  mkdirSync(join(root, "shared"));
  writeFileSync(join(app, "docker", "Dockerfile"), "FROM scratch\n");
  writeFileSync(join(root, "shared", "Dockerfile"), "FROM scratch\n");
  writeFileSync(join(sandbox, "outside.txt"), "private\n");
});

after(() => {
  delete process.env.DOCKER_BUILD_ROOT;
  rmSync(sandbox, { recursive: true, force: true });
});

test("a Dockerfile inside the build root is accepted, also outside the context", () => {
  process.env.DOCKER_BUILD_ROOT = root;
  assert.equal(checkFile(app, "docker/Dockerfile"), join(app, "docker", "Dockerfile"));
  assert.equal(checkFile(app, "../shared/Dockerfile"), join(root, "shared", "Dockerfile"));
});

test("a Dockerfile outside the build root is refused", () => {
  process.env.DOCKER_BUILD_ROOT = root;
  assert.throws(() => checkFile(app, "../../outside.txt"), /outside DOCKER_BUILD_ROOT/);
  assert.throws(() => checkFile(app, join(sandbox, "outside.txt")), /outside DOCKER_BUILD_ROOT/);
});

test("without a build root any existing file is accepted", () => {
  delete process.env.DOCKER_BUILD_ROOT;
  assert.equal(checkFile(app, "../../outside.txt"), join(sandbox, "outside.txt"));
});

test("directories stay confined to the build root", () => {
  process.env.DOCKER_BUILD_ROOT = root;
  assert.equal(checkDir(app), app);
  assert.throws(() => checkDir(sandbox), /outside DOCKER_BUILD_ROOT/);
  assert.throws(() => checkDir("app"), /must be absolute/);
});
