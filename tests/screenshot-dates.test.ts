import { describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import { z } from "zod";
import { SCREENSHOT_DATES_PATH } from "../src/core/constants";

describe("Screenshot date metadata", () => {
  test("stays serialized in canonical key order", async () => {
    const raw = await readFile(SCREENSHOT_DATES_PATH, "utf8");
    const parsed = z.record(z.string(), z.string()).parse(JSON.parse(raw));

    const canonical = `${JSON.stringify(
      Object.fromEntries(
        Object.entries(parsed).toSorted(([left], [right]) =>
          left < right ? -1 : left > right ? 1 : 0,
        ),
      ),
      null,
      2,
    )}\n`;

    expect(raw).toBe(canonical);
  });
});
