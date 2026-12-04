import type { LocationQuery, LocationQueryRaw } from "vue-router";
import type { Role } from "@/shared/api";

export const USER_ROLES: readonly Role[] = ["USER", "AUTHOR", "ADMIN"];
const TEXT_FIELDS = ["lastName", "firstName", "patronymic", "email"] as const;
const MAX_PAGE = 2 ** 31;

export type UsersTextField = (typeof TEXT_FIELDS)[number];
type UsersTextFilters = Record<UsersTextField, string>;

export interface UsersFilters extends UsersTextFilters {
  roles: Role[];
}

export interface UsersQuery {
  filters: UsersFilters;
  page: number;
}

function readText(value: LocationQuery[string] | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

function isValidPage(page: number): boolean {
  return Number.isInteger(page) && page >= 1 && page <= MAX_PAGE;
}

export function usersFromQuery(query: LocationQuery): UsersQuery {
  const rawPage = readText(query.page);
  const page = /^\d+$/.test(rawPage) ? Number(rawPage) : 1;
  const roles = Array.isArray(query.role) ? query.role : [query.role];
  return {
    filters: {
      lastName: readText(query.lastName),
      firstName: readText(query.firstName),
      patronymic: readText(query.patronymic),
      email: readText(query.email),
      roles: USER_ROLES.filter((role) => roles.includes(role)),
    },
    page: isValidPage(page) ? page : 1,
  };
}

export function nonEmptyTextFilters(filters: UsersFilters): Partial<UsersTextFilters> {
  const result: Partial<UsersTextFilters> = {};
  for (const field of TEXT_FIELDS) {
    const text = filters[field].trim();
    if (text !== "") {
      result[field] = text;
    }
  }
  return result;
}

export function queryFromUsers({ filters, page }: UsersQuery): LocationQueryRaw {
  const query: LocationQueryRaw = nonEmptyTextFilters(filters);
  const roles = USER_ROLES.filter((role) => filters.roles.includes(role));
  if (roles.length > 0) {
    query.role = roles;
  }
  if (page > 1 && isValidPage(page)) {
    query.page = String(page);
  }
  return query;
}
