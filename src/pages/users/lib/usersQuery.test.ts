import { describe, expect, it } from "vitest";
import { parseQuery, stringifyQuery } from "vue-router";
import { nonEmptyTextFilters, queryFromUsers, usersFromQuery } from "./usersQuery";

describe("users query", () => {
  it("restores every text field, roles and the page from a link", () => {
    const query = parseQuery(
      "?lastName=Петров&firstName=Иван&patronymic=Иванович&email=%40example.test&role=ADMIN&role=AUTHOR&page=2",
    );
    const state = usersFromQuery(query);

    expect(state).toEqual({
      filters: {
        lastName: "Петров",
        firstName: "Иван",
        patronymic: "Иванович",
        email: "@example.test",
        roles: ["AUTHOR", "ADMIN"],
      },
      page: 2,
    });
    expect(usersFromQuery(parseQuery(stringifyQuery(queryFromUsers(state))))).toEqual(state);
  });

  it("ignores invalid and repeated values for single-value fields", () => {
    const state = usersFromQuery({
      lastName: ["Петров", "Иванов"],
      email: null,
      role: [null, "ADMIN", "AUTHOR", "UNKNOWN", "ADMIN"],
      page: ["2", "3"],
    });

    expect(queryFromUsers(state)).toEqual({ role: ["AUTHOR", "ADMIN"] });
    expect(usersFromQuery({ role: "USER" }).filters.roles).toEqual(["USER"]);
  });

  it.each(["", "0", "-2", "1.5", "1e2", "2147483649"])("uses page one for %j", (page) => {
    expect(usersFromQuery({ page }).page).toBe(1);
  });

  it("accepts page numbers that fit the zero-based GraphQL Int range", () => {
    expect(usersFromQuery({ page: "02" }).page).toBe(2);
    expect(usersFromQuery({ page: "2147483648" }).page).toBe(2147483648);
  });

  it.each([2.5, Infinity, NaN, 2147483649])(
    "omits an invalid page %j when building a URL",
    (page) => {
      const state = usersFromQuery({ role: "ADMIN" });
      expect(queryFromUsers({ ...state, page })).toEqual({ role: ["ADMIN"] });
    },
  );

  it("trims text and omits the default page and empty filters", () => {
    const { filters, page } = usersFromQuery({});
    filters.firstName = "  Иван ";
    filters.email = "   ";

    expect(nonEmptyTextFilters(filters)).toEqual({ firstName: "Иван" });
    expect(queryFromUsers({ filters, page })).toEqual({ firstName: "Иван" });
    expect(queryFromUsers(usersFromQuery({}))).toEqual({});
  });
});
