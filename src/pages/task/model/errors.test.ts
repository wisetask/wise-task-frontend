import { ApolloError } from "@apollo/client/core";
import { GraphQLError } from "graphql";
import { describe, expect, it } from "vitest";
import { EMPTY_SOLVE_RESPONSE, solveErrorText } from "./errors";

describe("solveErrorText", () => {
  it("shows the backend classification when the failed stage is unknown", () => {
    const error = new ApolloError({
      graphQLErrors: [
        new GraphQLError("UNKNOWN", {
          path: ["solveTaskGraph"],
          extensions: { classification: "INTERNAL_ERROR" },
        }),
      ],
    });

    expect(solveErrorText(error)).toBe(
      "Сервер вернул ошибку проверки (INTERNAL_ERROR). Этап сбоя неизвестен.",
    );
  });

  it("distinguishes an HTTP error from an empty GraphQL response", () => {
    const error = new ApolloError({
      networkError: Object.assign(new Error("Service Unavailable"), { statusCode: 503 }),
    });

    expect(solveErrorText(error)).toContain("HTTP 503");
    expect(solveErrorText(EMPTY_SOLVE_RESPONSE)).toBe(
      "Сервер ответил, но не вернул результат проверки.",
    );
  });
});
