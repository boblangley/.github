[![CI](https://github.com/boblangley/.github/actions/workflows/ci.yml/badge.svg)](https://github.com/boblangley/.github/actions/workflows/ci.yml)

# .github

Bob Langley's public profile

One Renovate preset for every repository under `boblangley`, so dependency-update policy is set in one place.

## Features

- Takes the whole [Wyrd Company preset](https://github.com/wyrd-company/.github#renovate): releases wait three days before Renovate proposes them, GitHub Actions and container images are pinned to digests, patch and digest updates are batched on Mondays, and nothing merges automatically.
- Releases of what we maintain do not wait. The Wyrd Company preset covers GitHub repositories and `ghcr.io` images of `boblangley`, and this preset adds the `Community.NServiceBus.Transport.Nats` NuGet package.

## Install

Add a `renovate.json` at the root of the repository:

```sh
cat > renovate.json <<'JSON'
{
  "$schema": "https://docs.renovatebot.com/renovate-schema.json",
  "extends": ["github>boblangley/.github:renovate-config"]
}
JSON
```

Keep rules that only that repository needs in its own `renovate.json`, under `packageRules`.

## Prerequisites

- The [Renovate GitHub App](https://github.com/apps/renovate), or a self-hosted Renovate, with access to the repository.
- [pnpm](https://pnpm.io/installation), for the check in the quickstart.

## Quickstart

Check the configuration you added:

```sh
pnpm --config.minimum-release-age=4320 dlx --package=renovate renovate-config-validator
```

Renovate reads the preset from this repository's `main` branch on each run, so a change here reaches every repository that extends it without any change there.

## Credits

- [Renovate](https://docs.renovatebot.com/)
- [wyrd-company/.github](https://github.com/wyrd-company/.github), whose preset this one extends.
