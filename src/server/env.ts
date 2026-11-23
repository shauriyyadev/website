/**
 * Server-side configuration lookup.
 *
 * Secrets must never be `VITE_`-prefixed, so Vite will not inject them, and in
 * some dev setups they never reach `process.env` either. This reads the real
 * process environment first — which is what a production host provides — and
 * falls back to parsing `.env` for local development.
 *
 * Never import this from a component; it is only for `server.handlers`.
 */

declare const process: {
  env: Record<string, string | undefined>;
  cwd: () => string;
};

let dotEnv: Record<string, string> | undefined;

function parseDotEnv(raw: string): Record<string, string> {
  const parsed: Record<string, string> = {};

  for (const line of raw.split(/\r?\n/)) {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
    if (!match) continue;

    const key = match[1];
    let value = (match[2] ?? "").trim();
    if (!key) continue;

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    // `${VAR}` and `$VAR` expansion, the way dotenv does it.
    value = value.replace(
      /\$\{?([A-Za-z_][A-Za-z0-9_]*)\}?/g,
      (_, name: string) => parsed[name] ?? process.env[name] ?? "",
    );

    parsed[key] = value;
  }

  return parsed;
}

async function loadDotEnv(): Promise<Record<string, string>> {
  if (dotEnv) return dotEnv;

  dotEnv = {};
  try {
    const fs = await import(/* @vite-ignore */ "node:fs/promises");
    const path = await import(/* @vite-ignore */ "node:path");
    const raw = await fs.readFile(path.resolve(process.cwd(), ".env"), "utf8");
    dotEnv = parseDotEnv(raw);
  } catch {
    // No .env file: the host supplies the environment.
  }

  return dotEnv;
}

/** Reads a secret, preferring the process environment. Returns undefined when unset. */
export async function getServerEnv(name: string): Promise<string | undefined> {
  const fromProcess = process.env[name]?.trim();
  if (fromProcess) return fromProcess;

  const fromFile = (await loadDotEnv())[name]?.trim();
  return fromFile ? fromFile : undefined;
}
