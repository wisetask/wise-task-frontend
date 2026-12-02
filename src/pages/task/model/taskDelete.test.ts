import { ApolloError } from "@apollo/client/core";
import { GraphQLError } from "graphql";
import { describe, expect, it } from "vitest";
import { canDeleteTask, deleteErrorText } from "./taskDelete";

describe("canDeleteTask", () => {
  it("lets an admin delete any task", () => {
    expect(canDeleteTask("ADMIN", "u1", "u2")).toBe(true);
  });

  it("lets an author delete only own tasks", () => {
    expect(canDeleteTask("AUTHOR", "u1", "u1")).toBe(true);
    expect(canDeleteTask("AUTHOR", "u1", "u2")).toBe(false);
    expect(canDeleteTask("AUTHOR", "", "")).toBe(false);
  });

  it("never lets a student delete", () => {
    expect(canDeleteTask("USER", "u1", "u1")).toBe(false);
  });
});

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
