import { registerTools } from "@/tools/index.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio";

const server = new McpServer({ name: "docker-mcp", version: "1.0.0" });
registerTools(server);

await server.connect(new StdioServerTransport());
console.error("docker-mcp running on stdio");
