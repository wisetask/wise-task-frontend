import { createRouter, createWebHistory } from "vue-router";
import type { RouteRecordRaw } from "vue-router";
import { AUTHOR_ACCESS, checkAccess, useUserStore, type AccessRule } from "@/entities/user";
import AppLayout from "./layouts/AppLayout.vue";

declare module "vue-router" {
  interface RouteMeta {
    requiresAuth?: AccessRule["requiresAuth"];
    roles?: AccessRule["roles"];
  }
}

// Разделы, которых пока нет: на каждом заглушка. Когда страница появится,
// маршрут заменяем на настоящий.
const comingSoonPaths = ["tracks", "plugins", "users", "profile"];

const comingSoonRoutes: RouteRecordRaw[] = [];
for (const path of comingSoonPaths) {
  comingSoonRoutes.push({
    path: path,
    name: path,
    component: () => import("@/pages/coming-soon"),
  });
}

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // Вход и регистрация: снаружи AppLayout, шапки на них нет.
    // Имя "sign-in" нужно app/main.ts: туда ведёт перенаправление при 401.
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
    // Страницы с шапкой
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
          path: "tasks",
          name: "tasks",
          component: () => import("@/pages/tasks"),
        },
        {
          path: "tasks/:id",
          name: "task",
          component: () => import("@/pages/task"),
        },
        {
          path: "graphs",
          name: "graphs",
          meta: { requiresAuth: true },
          component: () => import("@/pages/graphs").then((pages) => pages.GraphLibraryPage),
        },
        {
          path: "graphs/new",
          name: "graph-new",
          meta: { roles: AUTHOR_ACCESS.roles },
          component: () => import("@/pages/graphs").then((pages) => pages.NewGraphPage),
        },
        {
          path: "graphs/:id",
          name: "graph",
          meta: { requiresAuth: true },
          props: true,
          component: () => import("@/pages/graphs").then((pages) => pages.GraphDetailsPage),
        },
        {
          path: "forbidden",
          name: "forbidden",
          component: () => import("@/pages/forbidden"),
        },
        {
          path: "solutions",
          name: "solutions",
          component: () => import("@/pages/solutions"),
        },
        {
          path: "solutions/:id",
          name: "solution",
          component: () => import("@/pages/solution"),
          meta: { samePage: true },
        },
        {
          path: "constructor",
          name: "constructor",
          component: () => import("@/pages/task-constructor"),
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
  if (!to.meta.requiresAuth && !to.meta.roles?.length) {
    return true;
  }
  const user = useUserStore();
  await user.whenReady();
  const access = checkAccess(user.user, to.meta);
  if (access === "sign-in") {
    return { name: "sign-in", query: { redirect: to.fullPath } };
  }
  if (access === "forbidden") {
    return { name: "forbidden", query: { from: to.fullPath } };
  }
  return true;
});
