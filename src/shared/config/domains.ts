import type { Role } from "@/shared/api";

export type DomainId = "graphs" | "comb";

export interface DomainNavItem {
  title: string;
  to: string;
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
      { title: "Песочница", to: "/graphs/sandbox" },
      { title: "Задачи", to: "/graphs/tasks", requiresAuth: true },
      { title: "Библиотека", to: "/graphs/library", requiresAuth: true },
      { title: "Отношения", to: "/graphs/relations" },
      { title: "Алгоритмы", to: "/graphs/algorithms" },
      { title: "Мои решения", to: "/graphs/solutions", requiresAuth: true },
      { title: "Конструктор", to: "/graphs/constructor", roles: ["AUTHOR", "ADMIN"] },
      { title: "Плагины", to: "/graphs/plugins", roles: ["AUTHOR", "ADMIN"] },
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
      { title: "Задачи", to: "/comb/tasks" },
      { title: "Тренажёр", to: "/comb/sandbox" },
      { title: "Мои решения", to: "/comb/solutions", requiresAuth: true },
      { title: "Конструктор", to: "/comb/constructor", roles: ["AUTHOR", "ADMIN"] },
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
