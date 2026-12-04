import { describe, expect, it } from "vitest";
import { canManageUser, canPrepareRoleChange, type ManagedUser } from "./userActions";

const user: ManagedUser = {
  id: "1",
  firstName: "Иван",
  lastName: "Петров",
  patronymic: null,
  email: "student@example.test",
  profileRole: "USER",
};

describe("user actions", () => {
  it("allows an administrator to manage another account", () => {
    expect(canManageUser({ id: "admin", role: "ADMIN" }, user.id)).toBe(true);
    expect(canManageUser({ id: "admin", role: "AUTHOR" }, user.id)).toBe(false);
    expect(canManageUser(null, user.id)).toBe(false);
  });

  it("rejects deletion and role changes for the administrator's own account", () => {
    const self = { id: user.id, role: "ADMIN" } as const;
    expect(canManageUser(self, user.id)).toBe(false);
    expect(canPrepareRoleChange(self, user, "AUTHOR")).toBe(false);
  });

  it("prepares confirmation only for a different role and an eligible account", () => {
    const admin = { id: "admin", role: "ADMIN" } as const;
    expect(canPrepareRoleChange(admin, user, "AUTHOR")).toBe(true);
    expect(canPrepareRoleChange(admin, user, "USER")).toBe(false);
    expect(canPrepareRoleChange(null, user, "AUTHOR")).toBe(false);
  });
});
