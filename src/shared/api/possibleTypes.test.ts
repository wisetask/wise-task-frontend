import { describe, expect, it } from "vitest";
import { possibleTypes } from "./possibleTypes";

const schemaFiles = import.meta.glob<string>("/schema/*.graphqls", {
  query: "?raw",
  import: "default",
  eager: true,
});

function implementationsInSchema(): Record<string, string[]> {
  const found: Record<string, string[]> = {};
  for (const text of Object.values(schemaFiles)) {
    for (const [, typeName, interfaceName] of text.matchAll(/type\s+(\w+)\s+implements\s+(\w+)/g)) {
      found[interfaceName] = [...(found[interfaceName] ?? []), typeName].sort();
    }
  }
  return found;
}

describe("possibleTypes", () => {
  it("lists every implementation of every interface in the schema", () => {
    const listed = Object.fromEntries(
      Object.entries(possibleTypes).map(([name, types]) => [name, [...types].sort()]),
    );

    expect(listed).toEqual(implementationsInSchema());
  });
});
