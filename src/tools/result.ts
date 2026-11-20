import { docker, type DockerResult } from "@/docker.js";

export const text = (value: string, isError = false) => ({
  content: [{ type: "text" as const, text: value || "(no output)" }],
  ...(isError ? { isError: true } : {})
});

export const fromResult = ({ ok, output }: DockerResult) => text(output, !ok);

/** A tool that just runs `docker <args>` built from its input. */
export const cli =
  <A>(build: (args: A) => string[]) =>
  async (args: A) =>
    fromResult(await docker(build(args)));
