import { ApolloError } from "@apollo/client/core";

function solveErrorCode(error: unknown): string {
  const graphqlError = error instanceof ApolloError ? error.graphQLErrors[0] : undefined;
  const code = graphqlError?.extensions?.code;
  return (typeof code === "string" && code.trim()) || classificationOf(error);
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
  if (isNetworkError(error)) {
    return "Нет связи с сервером. Решение осталось на месте, попробуйте ещё раз.";
  }
  const classification = classificationOf(error);
  if (classification === "UNAUTHORIZED") {
    return "Войдите, чтобы проверить решение.";
  }
  const serverMessage = error instanceof ApolloError ? error.graphQLErrors[0]?.message : undefined;
  if (classification === "BAD_REQUEST" && serverMessage) {
    return `Сервер не принял решение: ${serverMessage}`;
  }
  const message = "Не получилось проверить решение, попробуйте ещё раз.";
  const code = solveErrorCode(error);
  return code ? `${message} Код ошибки: ${code}` : message;
}

export function logSolveError(taskId: string, error: unknown): void {
  const apolloError = error instanceof ApolloError ? error : null;
  const networkError = apolloError?.networkError;
  console.warn("Ошибка проверки решения (solveTaskGraph)", {
    taskId,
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
