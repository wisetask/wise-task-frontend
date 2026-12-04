import { defineStore } from "pinia";
import { computed, ref } from "vue";
import { apolloClient, getToken, refreshTokens, removeTokens, setTokens } from "@/shared/api";
import { MyProfileQuery } from "../api/myProfile";
import { parseToken } from "../lib/parseToken";
import type { User } from "./types";

function hasFreshToken(): boolean {
  const token = getToken();
  if (token === null) {
    return false;
  }
  const tokenData = parseToken(token);
  return tokenData !== null && tokenData.exp * 1000 > Date.now();
}

export const useUserStore = defineStore("user", () => {
  const user = ref<User | null>(null);
  const isLoading = ref(false);

  const isLoggedIn = computed(() => user.value !== null);

  let loading: Promise<void> | null = null;

  function loadProfile(): Promise<void> {
    loading = fetchProfile();
    return loading;
  }

  // ждем текущей загрузки профиля. пока профиль грузится, роль неизвестна
  function whenReady(): Promise<void> {
    return loading ?? Promise.resolve();
  }

  async function fetchProfile(): Promise<void> {
    if (!hasFreshToken()) {
      const refreshed = await refreshTokens();
      if (!refreshed) {
        removeTokens();
        user.value = null;
        return;
      }
    }

    isLoading.value = true;
    try {
      const { data } = await apolloClient.query({
        query: MyProfileQuery,
        fetchPolicy: "network-only",
      });
      const profile = data.getMyProfile;
      user.value = {
        id: profile.id,
        email: profile.email,
        role: profile.profileRole,
        firstName: profile.firstName,
        lastName: profile.lastName,
        patronymic: profile.patronymic ?? null,
      };
    } catch {
      user.value = null;
    } finally {
      isLoading.value = false;
    }
  }

  async function logIn(token: string, refreshToken: string): Promise<void> {
    // Если до этого был вошедший пользователь, его данные не должны остаться в кэше.
    await apolloClient.clearStore();
    setTokens(token, refreshToken);
    await loadProfile();
  }

  async function logOut(): Promise<void> {
    removeTokens();
    user.value = null;
    await apolloClient.clearStore();
  }

  // бэк ответил не авторизован: токен уже стёрт клиентом,
  // а кэш не трогаем, потому что в этот момент ещё идут запросы.
  function clearUser(): void {
    user.value = null;
  }

  return { user, isLoading, isLoggedIn, loadProfile, whenReady, logIn, logOut, clearUser };
});
