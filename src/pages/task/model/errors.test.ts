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

  it("omits technical details when the backend provides no error code", () => {
    const error = new ApolloError({
      networkError: Object.assign(new Error("Service Unavailable"), { statusCode: 503 }),
    });

    const emptyResponse = Object.assign(new Error("Пустой ответ сервера"), {
      name: "EmptySolveResponseError",
    });
    const message = "Не получилось проверить решение, попробуйте ещё раз.";

    expect(solveErrorText(error)).toBe(message);
    expect(solveErrorText(emptyResponse)).toBe(message);
  });
});
