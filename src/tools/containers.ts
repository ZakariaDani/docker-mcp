import { cli } from "@/tools/result.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import { z } from "zod";

const container = z.string().describe("Container name or id");

export function registerContainerTools(server: McpServer) {
  server.registerTool(
    "list-containers",
    {
      description: "List containers (running only unless all=true) as JSON lines.",
      inputSchema: { all: z.boolean().default(false) }
    },
    cli(({ all }: { all: boolean }) => ["ps", ...(all ? ["-a"] : []), "--no-trunc", "--format", "{{json .}}"])
  );

  server.registerTool(
    "run-container",
    {
      description: "Create and start a container from an image (detached). Returns the container id.",
      inputSchema: {
        image: z.string().describe("Image, e.g. nginx:alpine"),
        name: z.string().optional(),
        ports: z.array(z.string()).default([]).describe("Port mappings, e.g. ['8080:80']"),
        env: z.record(z.string(), z.string()).default({}).describe("Environment variables"),
        volumes: z.array(z.string()).default([]).describe("Mounts, e.g. ['/abs/host:/data']"),
        network: z.string().optional(),
        restart: z.enum(["no", "always", "unless-stopped", "on-failure"]).default("no"),
        command: z.array(z.string()).default([]).describe("Optional command + args overriding the image CMD")
      }
    },
    cli(
      (a: {
        image: string;
        name?: string;
        ports: string[];
        env: Record<string, string>;
        volumes: string[];
        network?: string;
        restart: string;
        command: string[];
      }) => [
        "run", "-d",
        ...(a.name ? ["--name", a.name] : []),
        ...a.ports.flatMap(p => ["-p", p]),
        ...Object.entries(a.env).flatMap(([k, v]) => ["-e", `${k}=${v}`]),
        ...a.volumes.flatMap(v => ["-v", v]),
        ...(a.network ? ["--network", a.network] : []),
        "--restart", a.restart,
        a.image,
        ...a.command
      ]
    )
  );

  for (const action of ["start", "stop", "restart"] as const) {
    server.registerTool(
      `${action}-container`,
      { description: `${action[0]!.toUpperCase()}${action.slice(1)} a container.`, inputSchema: { container } },
      cli(({ container }: { container: string }) => [action, container])
    );
  }

  server.registerTool(
    "remove-container",
    {
      description: "Remove a container. force=true kills it first if running; volumes=true also removes anonymous volumes.",
      inputSchema: { container, force: z.boolean().default(false), volumes: z.boolean().default(false) }
    },
    cli((a: { container: string; force: boolean; volumes: boolean }) => [
      "rm", ...(a.force ? ["-f"] : []), ...(a.volumes ? ["-v"] : []), a.container
    ])
  );

  server.registerTool(
    "container-logs",
    {
      description: "Get the last lines of a container's logs (stdout and stderr).",
      inputSchema: { container, tail: z.number().int().min(1).max(5000).default(200) }
    },
    cli((a: { container: string; tail: number }) => ["logs", "--tail", String(a.tail), a.container])
  );

  server.registerTool(
    "inspect-container",
    { description: "Full low-level JSON for a container (config, state, network, mounts).", inputSchema: { container } },
    cli(({ container }: { container: string }) => ["inspect", container])
  );

  server.registerTool(
    "exec-in-container",
    {
      description: "Run a command inside a running container (no shell: pass the program and its args as an array).",
      inputSchema: { container, command: z.array(z.string()).min(1).describe("e.g. ['ls','-la','/app']") }
    },
    cli((a: { container: string; command: string[] }) => ["exec", a.container, ...a.command])
  );

  server.registerTool(
    "container-stats",
    { description: "One-shot CPU/memory/network snapshot of running containers.", inputSchema: {} },
    cli(() => ["stats", "--no-stream", "--format", "{{json .}}"])
  );
}
