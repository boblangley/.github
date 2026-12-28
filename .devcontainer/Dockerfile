FROM ghcr.io/astral-sh/uv:0.14.0@sha256:63f073253f2826c7776cfd6072c08003422c4ada0ed87c7edc734ad2358f2c7f AS uv-bin
FROM mcr.microsoft.com/devcontainers/base:3.0.14-noble@sha256:88171bb581e19bbb45db77a16a3a5475e2f9ddce025b044c2e5a69a6a1e24fa1

# Install pinned uv/uvx directly from Astral's digest-pinned image instead of
# devcontainers-extra/features/uv:1.0.2, which pulls floating gh-release:1.
COPY --from=uv-bin /uv /uvx /usr/local/bin/
