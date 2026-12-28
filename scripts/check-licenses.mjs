#!/usr/bin/env node
/**
 * Fail when an installed dependency carries a license outside the allowlist.
 * Reads the installed tree through pnpm, so it needs no network after install.
 */
import { execFileSync } from "node:child_process";

const ALLOWED_PERMISSIVE = new Set([
  "0BSD",
  "Apache-2.0",
  "APACHEv2",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "BlueOak-1.0.0",
  "ISC",
  "MIT",
  "(MIT OR CC0-1.0)",
  "PSF-2.0",
  "Python-2.0",
]);

// This private repository ships no code or network service; Renovate is used only
// as a local/CI configuration validator. Scope non-permissive licenses to the
// exact Renovate validator packages that carry them.
const SCOPED_DEV_EXCEPTIONS = {
  "AGPL-3.0-only": new Set(["renovate", "@renovatebot/detect-tools"]),
  "LGPL-3.0+": new Set(["openpgp"]),
  "MPL-2.0": new Set(["@cdktf/hcl2json"]),
};

const output = execFileSync("pnpm", ["licenses", "list", "--json"], {
  encoding: "utf8",
  maxBuffer: 16 * 1024 * 1024,
});
const licenses = JSON.parse(output);

if (!licenses || Object.keys(licenses).length === 0) {
  console.error("pnpm reported no dependencies; run 'task install' first.");
  process.exit(1);
}

const failures = [];
for (const [license, packages] of Object.entries(licenses)) {
  if (ALLOWED_PERMISSIVE.has(license)) {
    continue;
  }
  const scoped = SCOPED_DEV_EXCEPTIONS[license];
  const disallowed = packages
    .map((p) => p.name)
    .filter((name) => !scoped || !scoped.has(name));
  if (disallowed.length > 0) {
    failures.push(`${license}: ${[...new Set(disallowed)].sort().join(", ")}`);
  }
}

if (failures.length > 0) {
  for (const line of failures.sort()) {
    console.error(line);
  }
  process.exit(1);
}
