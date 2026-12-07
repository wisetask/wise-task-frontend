import { ApolloError } from "@apollo/client/core";

export interface EditPageState {
  loading: boolean;
  error: unknown;
  isUnsupported: boolean;
  canChange: boolean;
}

function loadErrorText(error: unknown): string {
  if (!(error instanceof ApolloError)) {
    return "Не получилось загрузить задачу. Попробуйте ещё раз.";
  }
  if (error.networkError) {
    return "Нет связи с сервером. Попробуйте ещё раз.";
  }
  const first = error.graphQLErrors[0];
  const classification = first === undefined ? "" : first.extensions?.classification;
  if (classification === "NOT_FOUND") {
    return "Такой задачи нет — возможно, её уже удалили.";
  }
  return "Не получилось загрузить задачу. Попробуйте ещё раз.";
}

export function editPageMessage(state: EditPageState): string {
  if (state.loading) {
    return "Загружаем задачу…";
  }
  if (state.error !== null) {
    return loadErrorText(state.error);
  }
  if (state.isUnsupported) {
    return "Задачи на написание кода пока нельзя изменять.";
  }
  if (!state.canChange) {
    return "Изменять задачу может только её автор или администратор.";
  }
  return "";
}
