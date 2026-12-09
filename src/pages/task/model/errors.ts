import { ApolloError } from "@apollo/client/core";

export const EMPTY_SOLVE_RESPONSE = Symbol("empty solveTaskGraph response");

function solveErrorCode(error: unknown): string {
  const graphqlError = error instanceof ApolloError ? error.graphQLErrors[0] : undefined;
  const code = graphqlError?.extensions?.code ?? classificationOf(error);
  return typeof code === "string" && /^[A-Z][A-Z0-9_]{0,63}$/.test(code) ? code : "";
}

function classificationOf(error: unknown): string {
  if (!(error instanceof ApolloError)) {
    return "";
  }
  const graphqlError = error.graphQLErrors[0];
  if (graphqlError === undefined) {
    return "";
  }
  const classification = graphqlError.extensions?.classification;
  if (typeof classification === "string") {
    return classification;
  }
  return "";
}

function isNetworkError(error: unknown): boolean {
  return error instanceof ApolloError && Boolean(error.networkError);
}

export function loadTaskErrorText(error: unknown): string {
  if (isNetworkError(error)) {
    return "Нет связи с сервером.";
  }
  if (classificationOf(error) === "NOT_FOUND") {
    return "Такой задачи нет. Возможно, её удалили.";
  }
  return "Не получилось загрузить задачу.";
}

export function isTaskMissing(error: unknown): boolean {
  return classificationOf(error) === "NOT_FOUND";
}

export function solveErrorText(error: unknown): string {
  if (error === EMPTY_SOLVE_RESPONSE) {
    return "Сервер ответил, но не вернул результат проверки.";
  }
  const networkError = error instanceof ApolloError ? error.networkError : null;
  if (networkError && "statusCode" in networkError) {
    return `Сервер вернул ошибку HTTP ${networkError.statusCode} при проверке решения.`;
  }
  if (isNetworkError(error)) {
    return "Не удалось получить ответ сервера. Решение осталось на месте, попробуйте ещё раз.";
  }
  const classification = classificationOf(error);
  if (classification === "UNAUTHORIZED") {
    return "Войдите, чтобы проверить решение.";
  }
  if (classification === "FORBIDDEN") {
    return "Сервер отказал в доступе к проверке решения.";
  }
  if (classification === "BAD_REQUEST" && error instanceof ApolloError) {
    return "Сервер не принял решение: " + error.graphQLErrors[0].message;
  }
  if (error instanceof ApolloError && error.graphQLErrors.length > 0) {
    const code = solveErrorCode(error);
    const details = code ? ` (${code})` : "";
    return `Сервер вернул ошибку проверки${details}. Этап сбоя неизвестен.`;
  }
  return "Произошла ошибка при отправке решения или обработке результата.";
}

export function logSolveError(taskId: string, error: unknown): void {
  const apolloError = error instanceof ApolloError ? error : null;
  const networkError = apolloError?.networkError;
  console.warn("Ошибка проверки решения (solveTaskGraph)", {
    taskId,
    description: error === EMPTY_SOLVE_RESPONSE ? "empty response" : undefined,
    errorName: error instanceof Error ? error.name : undefined,
    networkError: networkError?.name,
    httpStatus: networkError && "statusCode" in networkError ? networkError.statusCode : undefined,
    graphqlErrors: apolloError?.graphQLErrors.map(({ extensions, path }) => ({
      classification: extensions?.classification,
      code: extensions?.code,
      path,
    })),
  });
}
