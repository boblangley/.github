#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const LOCAL_REPO = "boblangley/.github";
const CONFIG_FILES = ["renovate-config.json", "renovate.json"];
const GITHUB_PRESET_RE = /^github>([^/:]+)\/([^/:]+):([^#]+?)(?:#(.+))?$/;

async function fetchJsonWithRetry(url, attempts = 3) {
  let lastStatus;
  for (let i = 0; i < attempts; i++) {
    const res = await fetch(url, {
      headers: { "User-Agent": "boblangley-dot-github-preset-check" },
    });
    if (res.ok) {
      return await res.json();
    }
    lastStatus = res.status;
    if (res.status < 500 || i === attempts - 1) {
      break;
    }
    await new Promise((r) => setTimeout(r, 500 * (i + 1)));
  }
  throw new Error(`HTTP ${lastStatus} (${url})`);
}

async function checkPreset(ref, sourceFile) {
  const match = GITHUB_PRESET_RE.exec(ref);
  if (!match) {
    return;
  }
  const [, owner, repo, preset, gitRef] = match;
  const slug = `${owner}/${repo}`;

  if (slug === LOCAL_REPO && !gitRef) {
    const localPath = resolve(`${preset}.json`);
    let raw;
    try {
      raw = readFileSync(localPath, "utf8");
    } catch {
      throw new Error(`${sourceFile}: local preset "${ref}" does not exist at ${preset}.json`);
    }
    JSON.parse(raw);
    return;
  }

  const branch = gitRef || "main";
  const url = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${preset}.json`;
  const data = await fetchJsonWithRetry(url).catch((err) => {
    throw new Error(`${sourceFile}: remote preset "${ref}" failed: ${err.message}`);
  });
  if (!data || typeof data !== "object") {
    throw new Error(`${sourceFile}: remote preset "${ref}" is not a JSON object (${url})`);
  }
}

for (const file of CONFIG_FILES) {
  const config = JSON.parse(readFileSync(resolve(file), "utf8"));
  const extendsList = Array.isArray(config.extends) ? config.extends : [];
  for (const ref of extendsList) {
    await checkPreset(ref, file);
  }
}

console.log("All referenced Renovate presets resolved.");
