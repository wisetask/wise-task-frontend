import { createRouter, createWebHistory } from "vue-router";
import type { RouteMeta, RouteRecordRaw } from "vue-router";
import { checkAccess, useUserStore } from "@/entities/user";
import type { Role } from "@/shared/api";
import AppLayout from "./layouts/AppLayout.vue";

declare module "vue-router" {
  interface RouteMeta {
    requiresAuth?: boolean;
    roles?: Role[];
    samePage?: boolean;
  }
}

const SIGNED_IN: RouteMeta = { requiresAuth: true };
const AUTHORS: RouteMeta = { roles: ["AUTHOR", "ADMIN"] };
const ADMINS: RouteMeta = { roles: ["ADMIN"] };

const comingSoonPages: { path: string; meta?: RouteMeta }[] = [
  { path: "tracks" },
  { path: "users", meta: ADMINS },
];

const comingSoonRoutes: RouteRecordRaw[] = [];
for (const page of comingSoonPages) {
  comingSoonRoutes.push({
    path: page.path,
    name: page.path,
    meta: page.meta,
    component: () => import("@/pages/coming-soon"),
  });
}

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
          redirect: "/sandbox",
        },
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
          path: "solutions",
          name: "solutions",
          meta: SIGNED_IN,
          component: () => import("@/pages/solutions"),
        },
        {
          path: "graphs",
          name: "graphs",
          meta: SIGNED_IN,
          component: () => import("@/pages/graphs").then((pages) => pages.GraphLibraryPage),
        },
        {
          path: "graphs/new",
          name: "graph-new",
          meta: AUTHORS,
          component: () => import("@/pages/graphs").then((pages) => pages.NewGraphPage),
        },
        {
          path: "graphs/:id",
          name: "graph",
          meta: SIGNED_IN,
          props: true,
          component: () => import("@/pages/graphs").then((pages) => pages.GraphDetailsPage),
        },
        {
          path: "solutions/:id",
          name: "solution",
          meta: { requiresAuth: true, samePage: true },
          component: () => import("@/pages/solution"),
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
        {
          path: "profile",
          name: "profile",
          meta: SIGNED_IN,
          component: () => import("@/pages/profile"),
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
        ...comingSoonRoutes,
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
