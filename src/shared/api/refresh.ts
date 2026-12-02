import { env } from "@/shared/config/env";
import { getRefreshToken, removeTokens, setTokens } from "./token";

const REFRESH_QUERY = `
  mutation RefreshToken($refreshToken: String!) {
    refreshToken(refreshToken: $refreshToken) {
      accessToken
      refreshToken
    }
  }
`;

interface RefreshResponse {
  data?: {
    refreshToken?: {
      accessToken: string;
      refreshToken: string;
    } | null;
  } | null;
}

let refreshing: Promise<boolean> | null = null;

export function refreshTokens(): Promise<boolean> {
  if (refreshing === null) {
    refreshing = requestNewTokens().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

async function requestNewTokens(): Promise<boolean> {
  const refreshToken = getRefreshToken();
  if (refreshToken === null) {
    return false;
  }
  try {
    const response = await fetch(env.graphqlUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: REFRESH_QUERY, variables: { refreshToken: refreshToken } }),
    });
    const body: RefreshResponse = await response.json();
    const tokens = body.data?.refreshToken;
    if (!tokens) {
      removeTokens();
      return false;
    }
    setTokens(tokens.accessToken, tokens.refreshToken);
    return true;
  } catch {
    return false;
  }
}
