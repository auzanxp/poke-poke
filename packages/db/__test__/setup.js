import { randomUUID } from "node:crypto";
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, vi } from "vitest";

// Give each test its own database so writes cannot affect other tests.
beforeEach(() => {
  const file = join(tmpdir(), `poke-${randomUUID()}.sqlite`);
  vi.stubEnv("SQLITE_PATH", file);
  return () => rmSync(file, { force: true });
});
