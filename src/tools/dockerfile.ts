import { templates, type AppKind } from "@/templates.js";
import { checkDir } from "@/tools/paths.js";
import { text } from "@/tools/result.js";
import { existsSync, writeFileSync } from "node:fs";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import { z } from "zod";

export function registerDockerfileTool(server: McpServer) {
  server.registerTool(
    "generate-dockerfile",
    {
      description:
        "Write a starter Dockerfile (+ nothing else) into an app directory for a node service, frontend SPA (build + nginx), Spring Boot (Maven) or Python service. Review it, then call build-image. Refuses to overwrite unless overwrite=true.",
      inputSchema: {
        contextDir: z.string().describe("Absolute path of the app folder"),
        kind: z.enum(["node-service", "frontend-spa", "spring-boot-maven", "python-service"]),
        port: z.number().int().min(1).max(65535).default(8080),
        overwrite: z.boolean().default(false)
      }
    },
    async (a: { contextDir: string; kind: AppKind; port: number; overwrite: boolean }) => {
      try {
        const file = `${checkDir(a.contextDir)}/Dockerfile`;
        if (existsSync(file) && !a.overwrite) return text(`${file} already exists; pass overwrite=true to replace it`, true);
        const content = templates[a.kind](a.port);
        writeFileSync(file, content);
        return text(`Wrote ${file}\n\n${content}`);
      } catch (error) {
        return text(error instanceof Error ? error.message : String(error), true);
      }
    }
  );
}
