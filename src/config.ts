import { resolve, dirname } from "node:path";
import { mkdirSync } from "node:fs";

const ENV_DATA_DIR_VAR = "ANTIGRAVITY_EXECUTABLE_DATA_DIR";

export interface Config {
  skillPath: string;
  orgs: string[];
  /** Absolute path to the persistent state file. */
  statePath: string;
}

/**
 * Resolves the default state file path from `ANTIGRAVITY_EXECUTABLE_DATA_DIR`,
 * or returns `undefined` when the variable is unset or blank.
 */
export function defaultStatePath(env: Record<string, string | undefined>): string | undefined {
  const dataDir = env[ENV_DATA_DIR_VAR]?.trim();
  if (!dataDir) return undefined;
  return resolve(dataDir, "state.json");
}

export function buildConfig(opts: {
  skillPath: string;
  orgs?: string[];
  statePath?: string;
  env: Record<string, string | undefined>;
}): Config {
  const orgs = dedupe((opts.orgs ?? []).map((o) => o.trim()).filter((o) => o.length > 0));
  const orgsValid = orgs.every((o) => /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/.test(o));
  if (!orgsValid) {
    throw new Error(`Invalid org name in --orgs: ${orgs.join(", ")}`);
  }

  const statePath = opts.statePath ?? defaultStatePath(opts.env);
  if (!statePath) {
    throw new Error(
      `Could not determine state file path: set ${ENV_DATA_DIR_VAR} or pass statePath.`,
    );
  }
  mkdirSync(dirname(statePath), { recursive: true });

  return {
    skillPath: opts.skillPath,
    orgs,
    statePath,
  };
}

function dedupe(values: string[]): string[] {
  return [...new Set(values)];
}

/**
 * Whether a repository (owner/name) is in scope for posting comments and
 * monitoring: it must belong to an allowlisted org. This gates every repo the
 * agent may touch regardless of how a PR was discovered (including the `--pr`
 * mode and fork PRs).
 */
export function isRepoAllowed(config: Config, owner: string, _name?: string): boolean {
  return config.orgs.includes(owner);
}
