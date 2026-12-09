import { ApolloError } from "@apollo/client/core";
import { GraphQLError } from "graphql";
import { describe, expect, it } from "vitest";
import { runErrorText } from "./runError";

function backendError(classification: string, message: string): ApolloError {
  return new ApolloError({
    graphQLErrors: [new GraphQLError(message, { extensions: { classification: classification } })],
  });
}

describe("runErrorText", () => {
  it("explains common failures", () => {
    expect(runErrorText(new ApolloError({ networkError: new Error("offline") }))).toBe(
      "Нет связи с сервером. Попробуйте ещё раз.",
    );
    expect(runErrorText(backendError("FORBIDDEN", "Access Denied"))).toBe(
      "Неодобренный плагин может запускать только его автор или администратор.",
    );
    expect(runErrorText(backendError("INTERNAL_ERROR", "Timeout"))).toBe(
      "Плагин не отработал: Timeout",
    );
    expect(runErrorText(new Error("boom"))).toBe(
      "Не получилось запустить плагин. Попробуйте ещё раз.",
    );
  });
});
