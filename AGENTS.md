# .github

The `boblangley` owner's `.github` repository. It holds the Renovate preset, `renovate-config.json`, that repositories under `boblangley` extend.

## Why this exists

- Repositories under one owner share one dependency-update policy instead of each keeping a copy.

## Outcomes

- Every consumer gets the Wyrd Company policy, plus only what `boblangley` needs on top.
- No dependency update merges without review.

## Glossary

- [Preset](docs/terms/preset.yml): a Renovate configuration that other repositories take with `extends`.
- [Consumer](docs/terms/consumer.yml): a repository that extends this repository's preset.

## Orient

```tree
.
├── renovate-config.json   # The preset consumers extend
└── renovate.json          # This repository's own Renovate config, including how its tool pins are found
```

- Checks: `task check`. [CONTRIBUTING.md](CONTRIBUTING.md) has the rest.
- Find the consumers before changing a default: search the owner's repositories for `boblangley/.github:renovate-config`.

## Thar be Dragons

- A merge to `main` changes Renovate's behavior in every consumer on its next run. There is no release step.
- Consumers name `renovate-config.json` by its file name. Renaming or moving it breaks all of them.
- Exempt a package from the release cooldown only after verifying who owns that name in that registry, and limit the rule with `matchDatasources`. The same name can belong to someone else elsewhere.
- This repository is public. Keep internal hostnames, workspace names and account details out of it.
