import { createRouter, createWebHistory } from "vue-router";
import type { RouteMeta } from "vue-router";
import { checkAccess, useUserStore } from "@/entities/user";
import {
  getDomainById,
  getSavedDomainId,
  saveLastDomain,
  type DomainId,
} from "@/shared/config/domains.ts";
import type { Role } from "@/shared/api";
import AppLayout from "./layouts/AppLayout.vue";

declare module "vue-router" {
  interface RouteMeta {
    requiresAuth?: boolean;
    roles?: Role[];
    domain?: DomainId;
    layoutKey?: string;
    // AppLayout не перезапускает анимацию перехода между страницами с одним именем маршрута
    samePage?: boolean;
  }
}

const SIGNED_IN: RouteMeta = { requiresAuth: true };
const AUTHORS: RouteMeta = { roles: ["AUTHOR", "ADMIN"] };
const ADMINS: RouteMeta = { roles: ["ADMIN"] };

const comingSoonComponent = () => import("@/pages/coming-soon");

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: "/sign-in",
      name: "sign-in",
      component: () => import("@/pages/sign-in"),
    },
    {
      path: "/sign-up",
      name: "sign-up",
      component: () => import("@/pages/sign-up"),
    },
    {
      path: "/forgot-password",
      name: "forgot-password",
      component: () => import("@/pages/forgot-password"),
    },
    {
      path: "/profile/reset_password",
      name: "reset-password",
      component: () => import("@/pages/reset-password"),
    },
    {
      path: "/",
      component: AppLayout,
      children: [
        {
          path: "",
          redirect: () => {
            const saved = getSavedDomainId();
            return saved ? getDomainById(saved).defaultPath : "/graphs/sandbox";
          },
        },

        {
          path: "graphs",
          meta: { domain: "graphs" },
          children: [
            { path: "", redirect: "/graphs/sandbox" },
            {
              path: "sandbox",
              name: "sandbox",
              component: () => import("@/pages/sandbox"),
            },
            {
              path: "relations",
              name: "relations",
              component: () => import("@/pages/relations"),
            },
            {
              path: "algorithms",
              name: "algorithms",
              component: () => import("@/pages/algorithms"),
            },
            {
              path: "tasks",
              name: "tasks",
              meta: SIGNED_IN,
              component: () => import("@/pages/tasks"),
            },
            {
              path: "tasks/:id",
              name: "task",
              meta: SIGNED_IN,
              component: () => import("@/pages/task"),
            },
            {
              path: "tasks/:id/edit",
              name: "task-edit",
              meta: AUTHORS,
              props: true,
              component: () => import("@/pages/task-constructor").then((page) => page.TaskEditPage),
            },
            {
              path: "solutions",
              name: "solutions",
              meta: SIGNED_IN,
              component: () => import("@/pages/solutions"),
            },
            {
              path: "solutions/:id",
              name: "solution",
              meta: { requiresAuth: true, samePage: true },
              component: () => import("@/pages/solution"),
            },
            {
              path: "library",
              name: "graphs",
              meta: SIGNED_IN,
              component: () => import("@/pages/graphs").then((pages) => pages.GraphLibraryPage),
            },
            {
              path: "library/new",
              name: "graph-new",
              meta: AUTHORS,
              component: () => import("@/pages/graphs").then((pages) => pages.NewGraphPage),
            },
            {
              path: "library/:id",
              name: "graph",
              meta: SIGNED_IN,
              props: true,
              component: () => import("@/pages/graphs").then((pages) => pages.GraphDetailsPage),
            },
            {
              path: "constructor",
              name: "constructor",
              meta: AUTHORS,
              component: () => import("@/pages/task-constructor"),
            },
            {
              path: "plugins",
              name: "plugins",
              meta: AUTHORS,
              component: () => import("@/pages/plugins"),
            },
          ],
        },

        {
          path: "comb",
          meta: { domain: "comb" },
          children: [
            { path: "", redirect: "/comb/tasks" },
            {
              path: "tasks",
              name: "comb-tasks",
              component: () => import("@/pages/comb-tasks").then((p) => p.CombTasksPage),
            },
            {
              path: "tasks/:id",
              name: "comb-task",
              component: () => import("@/pages/comb-tasks").then((p) => p.CombTaskView),
            },
            // {
            //   path: "generators",
            //   name: "comb-generators",
            //   component: () => import("@/pages/comb-generators"),
            // },
            {
              path: "constructor",
              name: "comb-constructor",
              meta: AUTHORS,
              component: () => import("@/pages/comb-constructor"),
            },
            // {
            //   path: "generator-constructor",
            //   name: "comb-generator-constructor",
            //   meta: AUTHORS,
            //   component: () => import("@/pages/comb-generator-constructor"),
            // },
          ],
        },

        {
          path: "tracks",
          name: "tracks",
          component: comingSoonComponent,
        },
        {
          path: "profile",
          name: "profile",
          meta: SIGNED_IN,
          component: () => import("@/pages/profile"),
        },
        {
          path: "users",
          name: "users",
          meta: ADMINS,
          component: () => import("@/pages/users"),
        },
        {
          path: "users/:id",
          name: "user",
          meta: ADMINS,
          props: true,
          component: () => import("@/pages/user"),
        },
        {
          path: "forbidden",
          name: "forbidden",
          component: () => import("@/pages/forbidden"),
        },
        {
          path: "ui-kit",
          name: "ui-kit",
          component: () => import("@/pages/ui-kit"),
        },

        { path: "sandbox", redirect: "/graphs/sandbox" },
        { path: "relations", redirect: "/graphs/relations" },
        { path: "algorithms", redirect: "/graphs/algorithms" },
        { path: "tasks", redirect: "/graphs/tasks" },
        { path: "tasks/:id", redirect: (to) => `/graphs/tasks/${to.params.id}` },
        { path: "tasks/:id/edit", redirect: (to) => `/graphs/tasks/${to.params.id}/edit` },
        { path: "solutions", redirect: "/graphs/solutions" },
        { path: "solutions/:id", redirect: (to) => `/graphs/solutions/${to.params.id}` },
        { path: "constructor", redirect: "/graphs/constructor" },
        { path: "plugins", redirect: "/graphs/plugins" },

        {
          path: ":pathMatch(.*)*",
          name: "not-found",
          component: () => import("@/pages/not-found"),
        },
      ],
    },
  ],
});

router.beforeEach(async (to) => {
  if (to.meta.domain) {
    saveLastDomain(to.meta.domain);
  }

  const userStore = useUserStore();
  await userStore.whenReady();

  const access = checkAccess(userStore.user, to.meta);
  if (access === "sign-in") {
    return { name: "sign-in", query: { redirect: to.fullPath } };
  }
  if (access === "forbidden") {
    return { name: "forbidden", query: { from: to.fullPath } };
  }
  return true;
});
