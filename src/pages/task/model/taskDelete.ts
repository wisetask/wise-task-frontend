import { ApolloError } from "@apollo/client/core";

export function deleteErrorText(error: unknown): string {
  if (!(error instanceof ApolloError)) {
    return "Не получилось удалить задачу. Попробуйте позже.";
  }
  if (error.networkError) {
    return "Нет связи с сервером. Задача не удалена.";
  }
  const first = error.graphQLErrors[0];
  const classification = first === undefined ? "" : first.extensions?.classification;
  if (classification === "FORBIDDEN") {
    return "Удалить задачу может только её автор или администратор.";
  }
  if (classification === "NOT_FOUND") {
    return "Задачи уже нет — возможно, её удалили раньше.";
  }
  return "Не получилось удалить задачу. Попробуйте позже.";
}
