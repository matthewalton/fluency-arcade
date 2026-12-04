import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
};

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  // Source maps are made and uploaded only with the token (production builds); they are deleted after upload, never served to players.
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN },
  // No tracing or replay (ADR 0020), so their code stays out of the bundle.
  bundleSizeOptimizations: {
    excludeTracing: true,
    excludeReplayIframe: true,
    excludeReplayShadowDom: true,
    excludeReplayWorker: true,
    excludeDebugStatements: true,
  },
  silent: !process.env.CI,
  telemetry: false,
});
