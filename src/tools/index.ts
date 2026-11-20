import { registerContainerTools } from "@/tools/containers.js";
import { registerDockerfileTool } from "@/tools/dockerfile.js";
import { registerImageTools } from "@/tools/images.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp";

export function registerTools(server: McpServer) {
  registerContainerTools(server);
  registerImageTools(server);
  registerDockerfileTool(server);
}
