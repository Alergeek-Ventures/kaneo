import { describe, expect, it } from "vite-plus/test";
import { getAppValues, toAppRequest } from "./app-values";

describe("app values", () => {
  it("starts a new app private and without events", () => {
    expect(toAppRequest({ ...getAppValues(null), name: " Manfrod " })).toEqual({
      name: "Manfrod",
      description: null,
      webhookUrl: null,
      isPublic: false,
    });
  });
});
