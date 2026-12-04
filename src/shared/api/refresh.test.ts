// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { refreshTokens } from "./refresh";
import { getRefreshToken, getToken, setTokens } from "./token";

function answer(body: object) {
  return vi.fn().mockResolvedValue({ json: () => Promise.resolve(body) });
}

describe("refreshTokens", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("does nothing without a refresh token", async () => {
    const fetchMock = answer({});
    vi.stubGlobal("fetch", fetchMock);
    expect(await refreshTokens()).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("saves the new pair of tokens", async () => {
    setTokens("old-access", "old-refresh");
    vi.stubGlobal(
      "fetch",
      answer({
        data: { refreshToken: { accessToken: "new-access", refreshToken: "new-refresh" } },
      }),
    );
    expect(await refreshTokens()).toBe(true);
    expect(getToken()).toBe("new-access");
    expect(getRefreshToken()).toBe("new-refresh");
  });

  it("forgets the tokens when the backend refuses", async () => {
    setTokens("old-access", "old-refresh");
    vi.stubGlobal("fetch", answer({ data: null, errors: [{ message: "Токен истёк" }] }));
    expect(await refreshTokens()).toBe(false);
    expect(getToken()).toBe(null);
    expect(getRefreshToken()).toBe(null);
  });

  it("keeps the tokens when the network is down", async () => {
    setTokens("old-access", "old-refresh");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    expect(await refreshTokens()).toBe(false);
    expect(getRefreshToken()).toBe("old-refresh");
  });

  it("sends one request when several queries fail at once", async () => {
    setTokens("old-access", "old-refresh");
    const fetchMock = answer({
      data: { refreshToken: { accessToken: "new-access", refreshToken: "new-refresh" } },
    });
    vi.stubGlobal("fetch", fetchMock);
    const results = await Promise.all([refreshTokens(), refreshTokens(), refreshTokens()]);
    expect(results).toEqual([true, true, true]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
