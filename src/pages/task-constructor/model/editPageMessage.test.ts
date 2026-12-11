import { ApolloError } from "@apollo/client/core";
import { GraphQLError } from "graphql";
import { describe, expect, it } from "vitest";
import { editPageMessage, type EditPageState } from "./editPageMessage";

function readyState(): EditPageState {
  return { loading: false, error: null, isUnsupported: false, canChange: true };
}

describe("edit page message", () => {
  it("is empty when the task can be edited", () => {
    expect(editPageMessage(readyState())).toBe("");
  });

  it("tells that the task is loading", () => {
    const state = readyState();
    state.loading = true;
    expect(editPageMessage(state)).toBe("Загружаем задачу…");
  });

  it("explains load errors", () => {
    const state = readyState();
    state.error = new ApolloError({
      graphQLErrors: [new GraphQLError("Нет", { extensions: { classification: "NOT_FOUND" } })],
    });
    expect(editPageMessage(state)).toBe("Такой задачи нет — возможно, её уже удалили.");
    state.error = new ApolloError({ networkError: new Error("offline") });
    expect(editPageMessage(state)).toBe("Нет связи с сервером. Попробуйте ещё раз.");
  });

  it("stops code tasks and strangers", () => {
    const state = readyState();
    state.isUnsupported = true;
    expect(editPageMessage(state)).toBe("Задачи на написание кода пока нельзя изменять.");
    state.isUnsupported = false;
    state.canChange = false;
    expect(editPageMessage(state)).toBe("Изменять задачу может только её автор или администратор.");
  });
});
