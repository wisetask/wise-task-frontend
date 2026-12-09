import { ApolloError } from "@apollo/client/core";

export function runErrorText(error: unknown): string {
  if (!(error instanceof ApolloError)) {
    return "Не получилось запустить плагин. Попробуйте ещё раз.";
  }
  if (error.networkError) {
    return "Нет связи с сервером. Попробуйте ещё раз.";
  }
  const first = error.graphQLErrors[0];
  if (first === undefined) {
    return "Не получилось запустить плагин. Попробуйте ещё раз.";
  }
  const classification = first.extensions?.classification;
  if (classification === "UNAUTHORIZED") {
    return "Сессия закончилась. Войдите снова.";
  }
  if (classification === "FORBIDDEN") {
    return "Неодобренный плагин может запускать только его автор или администратор.";
  }
  if (first.message) {
    return "Плагин не отработал: " + first.message;
  }
  return "Не получилось запустить плагин. Попробуйте ещё раз.";
}
