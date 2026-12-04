import { Kind, visit, type DocumentNode } from "graphql";
import { afterEach, describe, expect, it, vi } from "vitest";
import { usersFromQuery } from "../lib/usersQuery";
import { changeUserRole, deleteUserProfile, getUsersPage } from "./profiles";

const { query, mutate } = vi.hoisted(() => ({ query: vi.fn(), mutate: vi.fn() }));

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/api")>()),
  apolloClient: { query, mutate },
}));

afterEach(() => {
  query.mockReset();
  mutate.mockReset();
});

function fieldsIn(document: DocumentNode) {
  const fields: string[] = [];
  visit(document, {
    [Kind.FIELD](node) {
      fields.push(node.name.value);
    },
  });
  return fields;
}

describe("users GraphQL operations", () => {
  it("requests only the profile and pagination fields needed by the list", async () => {
    query.mockResolvedValueOnce({ data: { getAllProfiles: { items: [], pagination: null } } });

    await getUsersPage(0, 20, usersFromQuery({}).filters);

    expect(query).toHaveBeenCalledOnce();
    expect(fieldsIn(query.mock.calls[0][0].query)).toEqual([
      "getAllProfiles",
      "items",
      "id",
      "email",
      "firstName",
      "lastName",
      "patronymic",
      "profileRole",
      "pagination",
      "page",
      "pageSize",
      "totalCount",
      "totalPages",
      "hasNext",
      "hasPrevious",
    ]);
  });

  it("sends only the target ID and treats a missing deletion result as a failure", async () => {
    mutate.mockResolvedValueOnce({ data: null });

    await expect(deleteUserProfile("test-id")).rejects.toThrow();

    expect(mutate).toHaveBeenCalledOnce();
    const { mutation, variables } = mutate.mock.calls[0][0];
    expect(fieldsIn(mutation)).toEqual(["deleteProfile"]);
    expect(variables).toEqual({ id: "test-id" });
  });

  it.each(["Сергеевич", null])(
    "changes only the role using fresh profile fields and patronymic %s",
    async (patronymic) => {
      const current = {
        email: "fresh@example.test",
        firstName: "Сергей",
        lastName: "Сергеев",
        patronymic,
      };
      query.mockResolvedValueOnce({
        data: { getProfile: { ...current, profileRole: "USER" } },
      });
      mutate.mockResolvedValueOnce({ data: { updateProfile: { id: "test-id" } } });

      await changeUserRole("test-id", "AUTHOR");

      expect(query).toHaveBeenCalledOnce();
      expect(query.mock.calls[0][0]).toMatchObject({
        variables: { id: "test-id" },
        fetchPolicy: "no-cache",
        context: { queryDeduplication: false },
      });
      expect(fieldsIn(query.mock.calls[0][0].query)).toEqual([
        "getProfile",
        "email",
        "firstName",
        "lastName",
        "patronymic",
        "profileRole",
      ]);
      expect(mutate).toHaveBeenCalledOnce();
      const { mutation, variables } = mutate.mock.calls[0][0];
      expect(fieldsIn(mutation)).toEqual(["updateProfile", "id"]);
      expect(variables).toEqual({
        profile: { ...current, id: "test-id", profileRole: "AUTHOR", profilePassword: "" },
      });
    },
  );

  it("skips the mutation when the latest profile already has the selected role", async () => {
    query.mockResolvedValueOnce({ data: { getProfile: { profileRole: "AUTHOR" } } });

    await changeUserRole("test-id", "AUTHOR");

    expect(query).toHaveBeenCalledOnce();
    expect(mutate).not.toHaveBeenCalled();
  });
});
