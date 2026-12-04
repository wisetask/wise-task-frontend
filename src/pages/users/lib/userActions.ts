import type { User } from "@/entities/user";
import type { Role } from "@/shared/api";

type Actor = Pick<User, "id" | "role">;

export type ManagedUser = Pick<User, "id" | "firstName" | "lastName" | "patronymic" | "email"> & {
  profileRole: Role;
};

export type UserAction =
  { kind: "delete"; user: ManagedUser } | { kind: "role"; user: ManagedUser; role: Role };

export function canManageUser(actor: Actor | null, targetId: string): boolean {
  return actor?.role === "ADMIN" && actor.id !== targetId;
}

export function canPrepareRoleChange(actor: Actor | null, user: ManagedUser, role: Role): boolean {
  return canManageUser(actor, user.id) && user.profileRole !== role;
}
