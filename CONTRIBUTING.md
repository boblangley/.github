# Contributing to .github

This guide covers the [boblangley/.github](https://github.com/boblangley/.github) repository. GitHub also shows it for repositories under `boblangley` that have no `CONTRIBUTING.md` of their own. If you came here from one of those, report issues and propose changes in that repository; the setup and checks below do not apply to it.

## Reporting an issue

Use [GitHub Issues](https://github.com/boblangley/.github/issues) to report a bug or propose a change. Say what you expected Renovate to do, what it did, and link the repository or pull request where you saw it.

## Setting up

Open the repository in its Dev Container ([.devcontainer/devcontainer.json](.devcontainer/devcontainer.json)), which installs Node.js, [pnpm](https://pnpm.io/), [Task](https://taskfile.dev/), [uv](https://docs.astral.sh/uv/) and [Lefthook](https://lefthook.dev/), and activates the git hooks.

To set up without the Dev Container, install those tools and [jq](https://jqlang.org/), then run:

```sh
task install
lefthook install
```

## Making a change

Create a branch from `main` and write commit messages in [Conventional Commits](https://www.conventionalcommits.org/) format. Open a pull request against `main` that says what changed, which repositories it affects and how you checked it.

A rule that only one repository needs belongs in that repository's `renovate.json`, not in the preset. A rule every owner should share belongs in the [Wyrd Company preset](https://github.com/wyrd-company/.github/blob/main/renovate-config.json).

## Checking a change

```sh
task check
```

This runs what CI runs on every pull request. `task lint` checks formatting and JSON syntax, and `task test` validates the Renovate configuration.
