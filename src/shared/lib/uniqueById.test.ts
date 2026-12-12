import { describe, expect, it } from "vitest";
import { addNewById } from "./uniqueById";

describe("addNewById", () => {
  it("adds only items that are not in the list yet", () => {
    const first = [{ id: "a" }, { id: "b" }];
    const second = [{ id: "b" }, { id: "c" }, { id: "c" }];
    expect(addNewById(first, second).map((item) => item.id)).toEqual(["a", "b", "c"]);
  });

  it("keeps the order of the first list", () => {
    expect(addNewById([{ id: "z" }], []).map((item) => item.id)).toEqual(["z"]);
  });
});
