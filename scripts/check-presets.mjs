#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { removedPresets } from "../node_modules/renovate/dist/config/presets/common.js";
import { replaceArgs } from "../node_modules/renovate/dist/config/presets/index.js";
import { getPreset as getInternalPreset } from "../node_modules/renovate/dist/config/presets/internal/index.js";
import { parsePreset } from "../node_modules/renovate/dist/config/presets/parse.js";
import { canonicalizeRelativePresets } from "../node_modules/renovate/dist/config/presets/relative.js";
import {
  PRESET_DEP_NOT_FOUND,
  fetchPreset,
  parsePreset as parsePresetJson,
} from "../node_modules/renovate/dist/config/presets/util.js";

const LOCAL_REPO = "boblangley/.github";
const CONFIG_FILES = ["renovate-config.json", "renovate.json"];
const FILE_CACHE = new Map();

async function fetchUrlWithRetry(url, headers, attempts = 3) {
  let lastStatus;
  for (let i = 0; i < attempts; i++) {
    const res = await fetch(url, { headers });
    if (res.ok) {
      return await res.text();
    }
    lastStatus = res.status;
    if (res.status < 500 || i === attempts - 1) {
      break;
    }
    await new Promise((r) => setTimeout(r, 500 * (i + 1)));
  }
  const err = new Error(`HTTP ${lastStatus} (${url})`);
  err.status = lastStatus;
  throw err;
}

async function fetchGitHubFile(repo, fileName, _endpoint, tag) {
  const key = `${repo}@${tag || "HEAD"}:${fileName}`;
  if (FILE_CACHE.has(key)) {
    return FILE_CACHE.get(key);
  }

  let content;
  if (repo === LOCAL_REPO && !tag) {
    try {
      content = readFileSync(resolve(fileName), "utf8");
    } catch {
      throw new Error(PRESET_DEP_NOT_FOUND);
    }
  } else {
    const rawRef = tag ? tag.split("/").map(encodeURIComponent).join("/") : "HEAD";
    const rawUrl = `https://raw.githubusercontent.com/${repo}/${rawRef}/${fileName}`;
    const headers = { "User-Agent": "boblangley-dot-github-preset-check" };
    try {
      content = await fetchUrlWithRetry(rawUrl, headers);
    } catch (rawErr) {
      if (rawErr.status === 404) {
        throw new Error(PRESET_DEP_NOT_FOUND);
      }
      const refQuery = tag ? `?ref=${encodeURIComponent(tag)}` : "";
      const apiUrl = `https://api.github.com/repos/${repo}/contents/${fileName}${refQuery}`;
      try {
        content = await fetchUrlWithRetry(apiUrl, {
          ...headers,
          Accept: "application/vnd.github.raw+json",
        });
      } catch (apiErr) {
        if (apiErr.status === 404) {
          throw new Error(PRESET_DEP_NOT_FOUND);
        }
        throw new Error(`failed to fetch ${repo}/${fileName} (${tag || "HEAD"}): ${apiErr.message}`);
      }
    }
  }

  const parsed = parsePresetJson(content, fileName);
  FILE_CACHE.set(key, parsed);
  return parsed;
}

function collectExtends(node, out = []) {
  if (!node || typeof node !== "object") {
    return out;
  }
  if (Array.isArray(node)) {
    for (const item of node) {
      collectExtends(item, out);
    }
    return out;
  }
  if (Array.isArray(node.extends)) {
    for (const ref of node.extends) {
      if (typeof ref === "string") {
        out.push(ref);
      }
    }
  }
  for (const [key, val] of Object.entries(node)) {
    if (key !== "extends" && key !== "content" && key !== "onboardingConfig") {
      collectExtends(val, out);
    }
  }
  return out;
}

function applyPresetParams(presetConfig, parsed) {
  if (!parsed.params) {
    return presetConfig;
  }
  const argMapping = {};
  for (const [index, value] of parsed.params.entries()) {
    argMapping[`arg${index}`] = value;
  }
  if (parsed.rawParams) {
    argMapping.args = parsed.rawParams;
  }
  return replaceArgs(presetConfig, argMapping);
}

async function resolvePresetChain(ref, sourceLabel, visited = new Set()) {
  if (visited.has(ref)) {
    return;
  }
  visited.add(ref);

  if (Object.hasOwn(removedPresets, ref)) {
    const replacement = removedPresets[ref];
    if (replacement === null) {
      return;
    }
    return resolvePresetChain(replacement, sourceLabel, visited);
  }

  let parsed;
  try {
    parsed = parsePreset(ref);
  } catch (err) {
    throw new Error(`${sourceLabel}: invalid preset "${ref}": ${err.message}`);
  }

  let presetConfig;
  if (parsed.presetSource === "internal") {
    presetConfig = getInternalPreset(parsed);
    if (!presetConfig) {
      throw new Error(`${sourceLabel}: unknown internal preset "${ref}"`);
    }
    presetConfig = applyPresetParams(structuredClone(presetConfig), parsed);
  } else if (parsed.presetSource === "github" || parsed.presetSource === "local") {
    if (!parsed.repo) {
      throw new Error(`${sourceLabel}: preset "${ref}" is missing a repository`);
    }
    try {
      presetConfig = await fetchPreset({
        repo: parsed.repo,
        filePreset: parsed.presetName || "default",
        presetPath: parsed.presetPath,
        endpoint: "https://api.github.com/",
        tag: parsed.tag,
        fetch: fetchGitHubFile,
      });
    } catch (err) {
      throw new Error(`${sourceLabel}: ${parsed.presetSource} preset "${ref}" could not be resolved: ${err.message}`);
    }
    presetConfig = applyPresetParams(structuredClone(presetConfig), parsed);
    canonicalizeRelativePresets(presetConfig, { ...parsed, presetSource: "github" });
  } else {
    throw new Error(
      `${sourceLabel}: unsupported preset source "${parsed.presetSource}" in "${ref}" (cannot verify)`,
    );
  }

  for (const nestedRef of collectExtends(presetConfig)) {
    await resolvePresetChain(nestedRef, `${sourceLabel} -> ${ref}`, visited);
  }
}

for (const file of CONFIG_FILES) {
  const config = JSON.parse(readFileSync(resolve(file), "utf8"));
  for (const ref of collectExtends(config)) {
    await resolvePresetChain(ref, file);
  }
}

console.log("All referenced Renovate presets resolved.");
