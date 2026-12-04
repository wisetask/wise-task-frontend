import { useMutation } from "@vue/apollo-composable";
import { useUserStore } from "@/entities/user";
import { SignInMutation } from "../api/mutations";

export function useSignIn() {
  const userStore = useUserStore();
  const { mutate, loading, error } = useMutation(SignInMutation, {
    throws: "never",
    context: { skipAuth: true },
  });

  async function signIn(email: string, password: string): Promise<boolean> {
    const result = await mutate({ request: { email, password } });
    const tokens = result?.data?.signIn;
    if (!tokens) {
      return false;
    }
    await userStore.logIn(tokens.accessToken, tokens.refreshToken);
    return true;
  }

  return { signIn, loading, error };
}
