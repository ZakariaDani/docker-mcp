import { docker } from "@/docker.js";
import { checkDir, checkFile } from "@/tools/paths.js";
import { cli, fromResult, text } from "@/tools/result.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import { z } from "zod";

export function registerImageTools(server: McpServer) {
  server.registerTool(
    "list-images",
    { description: "List local images as JSON lines.", inputSchema: {} },
    cli(() => ["images", "--format", "{{json .}}"])
  );

  server.registerTool(
    "pull-image",
    {
      description: "Pull an image from a registry, e.g. postgres:16 or ghcr.io/org/app:1.2.",
      inputSchema: { image: z.string(), platform: z.string().optional().describe("e.g. linux/amd64") }
    },
    cli((a: { image: string; platform?: string }) => ["pull", ...(a.platform ? ["--platform", a.platform] : []), a.image])
  );

  server.registerTool(
    "remove-image",
    {
      description: "Remove a local image.",
      inputSchema: { image: z.string(), force: z.boolean().default(false) }
    },
    cli((a: { image: string; force: boolean }) => ["rmi", ...(a.force ? ["-f"] : []), a.image])
  );

  server.registerTool(
    "tag-image",
    { description: "Add a tag to an image.", inputSchema: { source: z.string(), target: z.string() } },
    cli((a: { source: string; target: string }) => ["tag", a.source, a.target])
  );

  server.registerTool(
    "push-image",
    { description: "Push an image to a registry (uses the credentials from `docker login`).", inputSchema: { image: z.string() } },
    cli(({ image }: { image: string }) => ["push", image])
  );

  server.registerTool(
    "build-image",
    {
      description:
        "Build an image from a directory that contains a Dockerfile (a microservice, frontend app, ...). Returns the tail of the build log.",
      inputSchema: {
        contextDir: z.string().describe("Absolute path of the build context (app folder)"),
        tag: z.string().describe("Image tag, e.g. my-api:1.0.0"),
        dockerfile: z.string().optional().describe("Dockerfile path relative to the context (default: Dockerfile)"),
        buildArgs: z.record(z.string(), z.string()).default({}),
        target: z.string().optional().describe("Multi-stage target"),
        platform: z.string().optional(),
        noCache: z.boolean().default(false)
      }
    },
    async (a: {
      contextDir: string;
      tag: string;
      dockerfile?: string;
      buildArgs: Record<string, string>;
      target?: string;
      platform?: string;
      noCache: boolean;
    }) => {
      let dir: string;
      let dockerfile: string | undefined;
      try {
        dir = checkDir(a.contextDir);
        dockerfile = a.dockerfile ? checkFile(dir, a.dockerfile) : undefined;
      } catch (error) {
        return text(error instanceof Error ? error.message : String(error), true);
      }
      return fromResult(
        await docker([
          "build", "--progress=plain", "-t", a.tag,
          ...(dockerfile ? ["-f", dockerfile] : []),
          ...Object.entries(a.buildArgs).flatMap(([k, v]) => ["--build-arg", `${k}=${v}`]),
          ...(a.target ? ["--target", a.target] : []),
          ...(a.platform ? ["--platform", a.platform] : []),
          ...(a.noCache ? ["--no-cache"] : []),
          dir
        ])
      );
    }
  );
}
