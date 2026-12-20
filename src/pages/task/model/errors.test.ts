import { ApolloError } from "@apollo/client/core";
import { GraphQLError } from "graphql";
import { describe, expect, it } from "vitest";
import { solveErrorText } from "./errors";

describe("solveErrorText", () => {
  it("uses the backend classification when no error code is provided", () => {
    const error = new ApolloError({
      graphQLErrors: [
        new GraphQLError("UNKNOWN", {
          path: ["solveTaskGraph"],
          extensions: { classification: "INTERNAL_ERROR" },
        }),
      ],
    });

    expect(solveErrorText(error)).toBe(
      "Не получилось проверить решение, попробуйте ещё раз. Код ошибки: INTERNAL_ERROR",
    );
  });

  it("uses the backend error code without enforcing its format", () => {
    const error = new ApolloError({
      graphQLErrors: [
        new GraphQLError("UNKNOWN", {
          extensions: { code: "plugin-timeout", classification: "INTERNAL_ERROR" },
        }),
      ],
    });

    expect(solveErrorText(error)).toBe(
      "Не получилось проверить решение, попробуйте ещё раз. Код ошибки: plugin-timeout",
    );
  });

  it("tells that the solution is kept when the server is unreachable", () => {
    const error = new ApolloError({
      networkError: Object.assign(new Error("Service Unavailable"), { statusCode: 503 }),
    });

    expect(solveErrorText(error)).toBe(
      "Нет связи с сервером. Решение осталось на месте, попробуйте ещё раз.",
    );
  });

  it("asks to sign in when the user is not authorized", () => {
    const error = new ApolloError({
      graphQLErrors: [
        new GraphQLError("Unauthorized", { extensions: { classification: "UNAUTHORIZED" } }),
      ],
    });

    expect(solveErrorText(error)).toBe("Войдите, чтобы проверить решение.");
  });

  it("shows the server message for a bad request", () => {
    const error = new ApolloError({
      graphQLErrors: [
        new GraphQLError("Граф пустой", { extensions: { classification: "BAD_REQUEST" } }),
      ],
    });

    expect(solveErrorText(error)).toBe("Сервер не принял решение: Граф пустой");
  });

  it("omits technical details when there is no error code", () => {
    const emptyResponse = Object.assign(new Error("Пустой ответ сервера"), {
      name: "EmptySolveResponseError",
    });

    expect(solveErrorText(emptyResponse)).toBe(
      "Не получилось проверить решение, попробуйте ещё раз.",
    );
  });
});
