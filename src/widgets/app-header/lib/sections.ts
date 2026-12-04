import { ref } from "vue";
import { detectDomainFromPath, type DomainNavItem } from "@/shared/config/domains";
import type { Role } from "@/shared/api";
import type { IconName } from "@/shared/ui/icons";

export interface HeaderSection {
  title: string;
  to: string;
  icon: IconName;
}

export interface HeaderUser {
  firstName: string;
  lastName: string;
  email: string;
  role: string;
}

export type NavLayoutMode = "sidebar" | "topbar";

const NAV_MODE_KEY = "wt:nav-mode";

function readInitialNavMode(): NavLayoutMode {
  try {
    const saved = localStorage.getItem(NAV_MODE_KEY);
    return saved === "topbar" ? "topbar" : "sidebar";
  } catch {
    return "sidebar";
  }
}

export const navLayoutMode = ref<NavLayoutMode>(readInitialNavMode());

export function setNavLayoutMode(mode: NavLayoutMode): void {
  navLayoutMode.value = mode;
  localStorage.setItem(NAV_MODE_KEY, mode);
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
    .map(({ title, to, icon }) => ({ title, to, icon }));
}

// В UserMenu остаются только глобальные админские разделы
export function visibleSystemSections(role: string | null): HeaderSection[] {
  if (role === "ADMIN") {
    return [{ title: "Пользователи", to: "/users", icon: "users" }];
  }
  return [];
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
