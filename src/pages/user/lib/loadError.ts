import { ApolloError } from "@apollo/client/core";

export function loadErrorText(error: unknown): string {
  if (!(error instanceof ApolloError)) {
    return "Не получилось загрузить пользователя. Попробуйте ещё раз.";
  }
  if (error.networkError) {
    return "Нет связи с сервером. Попробуйте ещё раз.";
  }
  const first = error.graphQLErrors[0];
  if (first !== undefined && first.extensions?.classification === "NOT_FOUND") {
    return "Такого пользователя нет — возможно, аккаунт удалили.";
  }
  return "Не получилось загрузить пользователя. Попробуйте ещё раз.";
}
