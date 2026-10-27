import { vi } from "vitest";

// cacheLife only works inside Next.js; outside it, "use cache" functions just run.
vi.mock("next/cache", () => ({ cacheLife: () => {} }));
