import type { ApolloError } from "@apollo/client/core";

export function createErrorMessage(error: ApolloError | null, isEditing = false): string {
  if (error === null) {
    return "";
  }
  if (error.networkError) {
    if (isEditing) {
      return "Нет связи с сервером. Изменения не сохранены, попробуйте ещё раз.";
    }
    return "Нет связи с сервером. Черновик сохранён, попробуйте ещё раз.";
  }

  let failed = "Не получилось создать задачу, попробуйте позже.";
  if (isEditing) {
    failed = "Не получилось сохранить изменения, попробуйте позже.";
  }
  const graphqlError = error.graphQLErrors[0];
  if (graphqlError === undefined) {
    return failed;
  }

  const classification = graphqlError.extensions?.classification;
  if (classification === "UNAUTHORIZED") {
    if (isEditing) {
      return "Войдите, чтобы изменить задачу.";
    }
    return "Войдите, чтобы создать задачу.";
  }
  if (classification === "FORBIDDEN") {
    if (isEditing) {
      return "Изменять задачу может только её автор или администратор.";
    }
    return "Создавать задачи могут только авторы и администраторы.";
  }
  if (classification === "BAD_REQUEST") {
    return "Сервер не принял задачу: " + graphqlError.message;
  }
  return failed;
}
