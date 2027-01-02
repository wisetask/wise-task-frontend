import { ref, readonly } from "vue";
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
        title: "Конструктор задач",
        to: "/comb/constructor",
        icon: "constructor",
        roles: ["AUTHOR", "ADMIN"],
      },
    ],
  },
];

const activeDomainId = ref<DomainId>(getSavedDomainId() ?? DEFAULT_DOMAIN_ID);

export function useActiveDomain() {
  return readonly(activeDomainId);
}

export function setActiveDomain(domainId: DomainId): void {
  activeDomainId.value = domainId;
  saveLastDomain(domainId);
}

export function getDomainById(id: DomainId): PlatformDomain {
  return PLATFORM_DOMAINS.find((d) => d.id === id) ?? PLATFORM_DOMAINS[0];
}

export function syncDomainFromRoute(path: string, query?: Record<string, unknown>): DomainId {
  const byPath = PLATFORM_DOMAINS.find(
    (d) => path === d.basePath || path.startsWith(d.basePath + "/"),
  );
  if (byPath) {
    setActiveDomain(byPath.id);
    return byPath.id;
  }

  const raw = query?.domain ?? query?.from ?? query?.redirect;
  const candidate = Array.isArray(raw) ? raw[0] : raw;
  if (typeof candidate === "string") {
    if (candidate === "comb" || candidate.startsWith("/comb")) {
      setActiveDomain("comb");
      return "comb";
    }
    if (candidate === "graphs" || candidate.startsWith("/graphs")) {
      setActiveDomain("graphs");
      return "graphs";
    }
  }

  const saved = getSavedDomainId();
  if (saved && saved !== activeDomainId.value) {
    activeDomainId.value = saved;
  }
  return activeDomainId.value;
}

export function isDomainId(value: unknown): value is DomainId {
  return value === "graphs" || value === "comb";
}

const LAST_DOMAIN_KEY = "wt:last-domain";

export function saveLastDomain(domainId: DomainId): void {
  localStorage.setItem(LAST_DOMAIN_KEY, domainId);
}

export function getSavedDomainId(): DomainId | null {
  try {
    const value = localStorage.getItem(LAST_DOMAIN_KEY);
    return isDomainId(value) ? value : null;
  } catch {
    return null;
  }
}
