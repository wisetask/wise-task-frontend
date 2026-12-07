import type { User } from "../model/types";

export function canChangeTask(user: User | null, authorId: string): boolean {
  if (user === null) {
    return false;
  }
  if (user.role === "ADMIN") {
    return true;
  }
  return user.role === "AUTHOR" && user.id !== "" && user.id === authorId;
}
