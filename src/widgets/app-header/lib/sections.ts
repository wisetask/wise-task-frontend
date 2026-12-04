import { detectDomainFromPath, type DomainNavItem } from "@/shared/config/domains";
import type { Role } from "@/shared/api";

export interface HeaderSection {
  title: string;
  to: string;
}

export interface HeaderUser {
  firstName: string;
  lastName: string;
  email: string;
  role: string;
}

function hasNavAccess(item: DomainNavItem, role: string | null): boolean {
  if (item.roles && item.roles.length > 0) {
    return role !== null && item.roles.includes(role as Role);
  }
  if (item.requiresAuth) {
    return role !== null;
  }
  return true;
}

export function visibleSections(role: string | null, currentPath: string): HeaderSection[] {
  const domain = detectDomainFromPath(currentPath);
  return domain.nav
    .filter((item) => hasNavAccess(item, role))
    .map(({ title, to }) => ({ title, to }));
}

// Системные и админские разделы (не привязаны к домену) — выносятся в UserMenu
export function visibleSystemSections(role: string | null): HeaderSection[] {
  if (role === null) {
    return [];
  }

  const items: HeaderSection[] = [];

  if (role === "ADMIN") {
    items.push({ title: "Пользователи", to: "/users" });
  }

  return items;
}

export function splitTopbarSections(
  sections: HeaderSection[],
  maxVisible = 4,
): { primary: HeaderSection[]; overflow: HeaderSection[] } {
  if (sections.length <= maxVisible) {
    return { primary: sections, overflow: [] };
  }
  return {
    primary: sections.slice(0, maxVisible),
    overflow: sections.slice(maxVisible),
  };
}

export function isSectionActive(currentPath: string, sectionPath: string): boolean {
  return currentPath === sectionPath || currentPath.startsWith(sectionPath + "/");
}
