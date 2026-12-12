import { defineAsyncComponent, type Component } from "vue";
import type { DomainId } from "@/shared/config/domains";

export interface ProfileAvatarProps {
  firstName: string;
  initials: string;
  breaking?: boolean;
}

export interface ProfileTheme {
  id: DomainId;
  backdrop: Component;
  avatar: Component<ProfileAvatarProps>;
  emptyActivityNote: string;
}

const GraphBackdrop = defineAsyncComponent(() => import("../ui/graphs/GraphBackdrop.vue"));
const GraphAvatar = defineAsyncComponent(() => import("../ui/graphs/GraphAvatar.vue"));

const CombBackdrop = defineAsyncComponent(() => import("../ui/comb/CombBackdrop.vue"));
const CombAvatar = defineAsyncComponent(() => import("../ui/comb/CombAvatar.vue"));

const PROFILE_THEMES: Record<DomainId, ProfileTheme> = {
  graphs: {
    id: "graphs",
    backdrop: GraphBackdrop,
    avatar: GraphAvatar,
    emptyActivityNote: "Решите первую задачу — и здесь загорится первая вершина.",
  },
  comb: {
    id: "comb",
    backdrop: CombBackdrop,
    avatar: CombAvatar,
    emptyActivityNote: "Решите первую задачу — и здесь появится первый элемент выборки.",
  },
};

export function getProfileTheme(domainId: DomainId): ProfileTheme {
  return PROFILE_THEMES[domainId] ?? PROFILE_THEMES.graphs;
}
