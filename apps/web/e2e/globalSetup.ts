import { seedLeaders } from "./fixtures/leaderboard";

/** Data the tests read, in the test database before any test runs. */
export default async function globalSetup() {
  await seedLeaders();
}
