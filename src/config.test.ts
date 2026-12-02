import { describe, expect, it } from "vitest";
import { buildConfig, defaultStatePath, isRepoAllowed } from "./config.js";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";

describe("defaultStatePath", () => {
  it("uses ANTIGRAVITY_EXECUTABLE_DATA_DIR when set", () => {
    const dataDir = join(tmpdir(), "ra-sidecar-data");
    expect(defaultStatePath({ ANTIGRAVITY_EXECUTABLE_DATA_DIR: ` ${dataDir} ` })).toBe(
      resolve(dataDir, "state.json"),
    );
  });

  it("returns undefined when ANTIGRAVITY_EXECUTABLE_DATA_DIR is absent or blank", () => {
    expect(defaultStatePath(/* env */ {})).toBeUndefined();
    expect(defaultStatePath({ ANTIGRAVITY_EXECUTABLE_DATA_DIR: "   " })).toBeUndefined();
  });
});

describe("buildConfig", () => {
  it("uses default orgs", () => {
    const dataDir = join(tmpdir(), "ra-build-config-data");
    const cfg = buildConfig({
      skillPath: "skill.md",
      env: { ANTIGRAVITY_EXECUTABLE_DATA_DIR: dataDir },
    });
    expect(cfg.orgs).toEqual([]);
    expect(cfg.statePath).toBe(resolve(dataDir, "state.json"));
  });

  it("dedupes orgs and trims whitespace", () => {
    const cfg = buildConfig({
      skillPath: "skill.md",
      orgs: [" alpha ", "alpha", "beta"],
      statePath: join(tmpdir(), "ra-state.json"),
      env: {},
    });
    expect(cfg.orgs).toEqual(["alpha", "beta"]);
  });

  it("rejects invalid org names", () => {
    expect(() =>
      buildConfig({
        skillPath: "skill.md",
        orgs: ["bad org!"],
        statePath: join(tmpdir(), "ra-state.json"),
        env: {},
      }),
    ).toThrow(/Invalid org/);
  });

  it("throws when neither statePath nor ANTIGRAVITY_EXECUTABLE_DATA_DIR is set", () => {
    expect(() => buildConfig({ skillPath: "skill.md", env: {} })).toThrow(
      /ANTIGRAVITY_EXECUTABLE_DATA_DIR/,
    );
  });

  it("throws when statePath is empty and ANTIGRAVITY_EXECUTABLE_DATA_DIR is blank", () => {
    expect(() =>
      buildConfig({
        skillPath: "skill.md",
        statePath: "",
        env: { ANTIGRAVITY_EXECUTABLE_DATA_DIR: "   " },
      }),
    ).toThrow(/ANTIGRAVITY_EXECUTABLE_DATA_DIR/);
  });

  it("honors an explicit state path over ANTIGRAVITY_EXECUTABLE_DATA_DIR", () => {
    const statePath = join(tmpdir(), "ra-state.json");
    const cfg = buildConfig({
      skillPath: "skill.md",
      statePath,
      env: { ANTIGRAVITY_EXECUTABLE_DATA_DIR: join(tmpdir(), "ignored-dir") },
    });
    expect(cfg.statePath).toBe(statePath);
  });

  it("uses ANTIGRAVITY_EXECUTABLE_DATA_DIR when statePath is omitted", () => {
    const dataDir = join(tmpdir(), "ra-build-config-data");
    const cfg = buildConfig({
      skillPath: "skill.md",
      env: { ANTIGRAVITY_EXECUTABLE_DATA_DIR: dataDir },
    });
    expect(cfg.statePath).toBe(resolve(dataDir, "state.json"));
  });
});

describe("isRepoAllowed", () => {
  it("allows repos in allowlisted orgs and rejects others", () => {
    const cfg = buildConfig({
      skillPath: "skill.md",
      orgs: ["acme"],
      statePath: join(tmpdir(), "ra-state.json"),
      env: {},
    });
    expect(isRepoAllowed(cfg, "acme", "anything")).toBe(true);
    expect(isRepoAllowed(cfg, "dgp1130", "review-agent")).toBe(false);
    expect(isRepoAllowed(cfg, "other-org", "thing")).toBe(false);
  });
});
