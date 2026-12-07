import { ApolloError } from "@apollo/client/core";
import { GraphQLError } from "graphql";
import { describe, expect, it } from "vitest";
import { deleteErrorText } from "./taskDelete";

describe("deleteErrorText", () => {
  it("explains a missing right", () => {
    const error = new ApolloError({
      graphQLErrors: [
        new GraphQLError("Access Denied", { extensions: { classification: "FORBIDDEN" } }),
      ],
    });
    expect(deleteErrorText(error)).toBe("Удалить задачу может только её автор или администратор.");
  });

  it("talks about the connection when the server is unreachable", () => {
    const error = new ApolloError({ networkError: new Error("offline") });
    expect(deleteErrorText(error)).toBe("Нет связи с сервером. Задача не удалена.");
  });
});
