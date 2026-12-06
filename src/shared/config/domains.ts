import type { Role } from "@/shared/api";
import type { IconName } from "../ui/icons";

export type DomainId = "graphs" | "comb";

export interface DomainNavItem {
  title: string;
  to: string;
  icon: IconName;
  requiresAuth?: boolean;
  roles?: Role[];
}

export interface PlatformDomain {
  id: DomainId;
  badge: string;
  title: string;
  description: string;
  basePath: string;
  defaultPath: string;
  nav: DomainNavItem[];
}

export const DEFAULT_DOMAIN_ID: DomainId = "graphs";

export const PLATFORM_DOMAINS: readonly PlatformDomain[] = [
  {
    id: "graphs",
    badge: "Graphs",
    title: "Графы",
    description: "Редактор, алгоритмы и отношения",
    basePath: "/graphs",
    defaultPath: "/graphs/sandbox",
    nav: [
      { title: "Песочница", to: "/graphs/sandbox", icon: "sandbox" },
      { title: "Задачи", to: "/graphs/tasks", icon: "tasks", requiresAuth: true },
      { title: "Библиотека графов", to: "/graphs/library", icon: "library", requiresAuth: true },
      { title: "Бинарные отношения", to: "/graphs/relations", icon: "relations" },
      { title: "Алгоритмы", to: "/graphs/algorithms", icon: "algorithms" },
      { title: "Мои решения", to: "/graphs/solutions", icon: "solutions", requiresAuth: true },
      {
        title: "Конструктор задач",
        to: "/graphs/constructor",
        icon: "constructor",
        roles: ["AUTHOR", "ADMIN"],
      },
      { title: "Плагины", to: "/graphs/plugins", icon: "plugins", roles: ["AUTHOR", "ADMIN"] },
    ],
  },
  {
    id: "comb",
    badge: "Comb",
    title: "Комбинаторика",
    description: "Формулы, подсчёт и задачи",
    basePath: "/comb",
    defaultPath: "/comb/tasks",
    nav: [
      { title: "Задачи", to: "/comb/tasks", icon: "tasks" },
      {
        title: "Конвертер",
        to: "/comb/converter",
        icon: "plugins",
        roles: ["AUTHOR", "ADMIN"],
      },
      {
        title: "Конструктор задач",
        to: "/comb/constructor",
        icon: "constructor",
        roles: ["AUTHOR", "ADMIN"],
      },
    ],
  },
];

export function getDomainById(id: DomainId): PlatformDomain {
  return PLATFORM_DOMAINS.find((d) => d.id === id) ?? PLATFORM_DOMAINS[0];
}

export function detectDomainFromPath(path: string): PlatformDomain {
  const matched = PLATFORM_DOMAINS.find(
    (d) => path === d.basePath || path.startsWith(d.basePath + "/"),
  );
  return matched ?? PLATFORM_DOMAINS[0];
}

const LAST_DOMAIN_KEY = "wt:last-domain";

export function saveLastDomain(domainId: DomainId): void {
  localStorage.setItem(LAST_DOMAIN_KEY, domainId);
}

export function getSavedDomainId(): DomainId | null {
  try {
    const value = localStorage.getItem(LAST_DOMAIN_KEY);
    return value === "graphs" || value === "comb" ? value : null;
  } catch {
    return null;
  }
}
