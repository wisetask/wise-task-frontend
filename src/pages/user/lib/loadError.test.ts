import { ApolloError } from "@apollo/client/core";
import { GraphQLError } from "graphql";
import { describe, expect, it } from "vitest";
import { loadErrorText } from "./loadError";

describe("loadErrorText", () => {
  it("explains a missing user and a lost connection", () => {
    const missing = new ApolloError({
      graphQLErrors: [new GraphQLError("Нет", { extensions: { classification: "NOT_FOUND" } })],
    });
    expect(loadErrorText(missing)).toBe("Такого пользователя нет — возможно, аккаунт удалили.");
    const offline = new ApolloError({ networkError: new Error("offline") });
    expect(loadErrorText(offline)).toBe("Нет связи с сервером. Попробуйте ещё раз.");
    expect(loadErrorText(new Error("boom"))).toBe(
      "Не получилось загрузить пользователя. Попробуйте ещё раз.",
    );
  });
});
