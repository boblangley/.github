[![CI](https://github.com/boblangley/.github/actions/workflows/ci.yml/badge.svg)](https://github.com/boblangley/.github/actions/workflows/ci.yml)

# .github

Bob Langley's public profile

One Renovate preset for every repository under `boblangley`, so dependency-update policy is set in one place.

## Features

- Takes the whole [Wyrd Company preset](https://github.com/wyrd-company/.github#renovate): releases wait three days before Renovate proposes them, GitHub Actions and container images are pinned to digests, patch and digest updates are batched on Mondays, and nothing merges automatically.
- Releases of what we maintain do not wait. The Wyrd Company preset covers GitHub repositories and `ghcr.io` images of `boblangley`, and this preset adds the `Community.NServiceBus.Transport.Nats` NuGet package. Because that rule sets `registryUrls` to `https://api.nuget.org/v3/index.json` (where `boblangley` owns the package), Renovate queries nuget.org exclusively for that package and replaces any custom NuGet feed or mirror configured in a consumer repository; a mirror-only consumer that must not query public nuget.org should override the rule in its own `packageRules`.

## Install

If the repository already has an active Renovate configuration anywhere Renovate looks (`renovate.json`, `renovate.jsonc`, `renovate.json5`, `.github/renovate.json`, `.github/renovate.jsonc`, `.github/renovate.json5`, `.gitlab/renovate.json`, `.gitlab/renovate.jsonc`, `.gitlab/renovate.json5`, `.renovaterc`, `.renovaterc.json`, `.renovaterc.jsonc`, `.renovaterc.json5`, or a `"renovate"` key in `package.json`), update that configuration by adding `"github>boblangley/.github:renovate-config"` to its `extends` array so any existing `packageRules` or repository-specific settings stay intact. Do not create a second root `renovate.json` alongside an existing configuration, because Renovate selects a root `renovate.json` first and ignores the existing file or `package.json` entry.

Only if the repository has no Renovate configuration yet, create `renovate.json` at its root:

```sh
(
  found=""
  for cfg in renovate.json renovate.jsonc renovate.json5 .github/renovate.json .github/renovate.jsonc .github/renovate.json5 .gitlab/renovate.json .gitlab/renovate.jsonc .gitlab/renovate.json5 .renovaterc .renovaterc.json .renovaterc.jsonc .renovaterc.json5; do
    if [ -e "$cfg" ]; then
      found="$cfg"
      break
    fi
  done
  if [ -z "$found" ] && [ -e package.json ]; then
    pkg_check_rc=0
    node -e 'const pkg = JSON.parse(require("node:fs").readFileSync("package.json", "utf8")); process.exit(Object.hasOwn(pkg, "renovate") ? 0 : 10)' || pkg_check_rc=$?
    if [ "$pkg_check_rc" -eq 0 ]; then
      found="package.json (renovate key)"
    elif [ "$pkg_check_rc" -ne 10 ]; then
      echo "Could not inspect package.json for an existing renovate key; check it manually before creating renovate.json." >&2
      exit 1
    fi
  fi
  if [ -n "$found" ]; then
    echo "Update existing Renovate config: $found" >&2
  else
    cat > renovate.json <<'JSON'
{
  "$schema": "https://docs.renovatebot.com/renovate-schema.json",
  "extends": ["github>boblangley/.github:renovate-config"]
}
JSON
  fi
)
```

Keep rules that only that repository needs in its own Renovate configuration, under `packageRules`.

## Prerequisites

- The [Renovate GitHub App](https://github.com/apps/renovate), or a self-hosted Renovate, with access to the repository.
- [Node.js](https://nodejs.org/) (`^24.22.3` or `^26.13.1`, required by Renovate's validator) and [pnpm](https://pnpm.io/installation), for the check in the quickstart.

## Quickstart

Check the configuration you added:

```sh
pnpm --config.minimum-release-age=4320 dlx --package=renovate renovate-config-validator
```

Renovate reads the preset from this repository's `main` branch on each run, so a change here reaches every repository that extends it without any change there.

## Credits

- [Renovate](https://docs.renovatebot.com/)
- [wyrd-company/.github](https://github.com/wyrd-company/.github), whose preset this one extends.
