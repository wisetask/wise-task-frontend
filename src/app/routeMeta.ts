import type { Router } from "vue-router";
import { applyPageMeta, type PageMeta } from "@/shared/lib/pageMeta";

const HOME = "sandbox";
const HOME_TITLE = "WiseTask — задачи и алгоритмы на графах";
const HOME_DESCRIPTION =
  "Графы в браузере: рисуйте их в песочнице, решайте задачи с автоматической проверкой и смотрите алгоритмы по шагам.";

const TITLES: Record<string, string> = {
  algorithms: "Алгоритмы на графах",
  constructor: "Новая задача",
  forbidden: "Нет доступа",
  "forgot-password": "Восстановление пароля",
  graph: "Граф",
  "graph-new": "Новый граф",
  graphs: "Библиотека графов",
  "not-found": "Страница не найдена",
  plugins: "Плагины",
  profile: "Профиль",
  relations: "Бинарные отношения",
  "reset-password": "Новый пароль",
  "sign-in": "Вход",
  "sign-up": "Регистрация",
  solution: "Решение",
  solutions: "Мои решения",
  task: "Задача",
  "task-edit": "Изменение задачи",
  tasks: "Задачи",
  tracks: "Треки",
  user: "Пользователь",
  users: "Пользователи",
};

const PUBLIC_DESCRIPTIONS: Record<string, string> = {
  [HOME]: HOME_DESCRIPTION,
  algorithms:
    "Обходы, кратчайшие пути и остовные деревья: алгоритмы на графах по шагам, с пояснениями и самостоятельным решением.",
  relations:
    "Тренажёр по бинарным отношениям: граф и матрица отношения, проверка свойств и возведение матрицы в степень.",
  "sign-in": "Войдите в WiseTask, чтобы решать задачи по теории графов и видеть свои решения.",
  "sign-up":
    "Зарегистрируйтесь в WiseTask, чтобы решать задачи по теории графов с автоматической проверкой.",
};

export function routeMeta(name: string, path: string): PageMeta {
  const description = PUBLIC_DESCRIPTIONS[name];
  return {
    title: TITLES[name] ?? HOME_TITLE,
    description: description ?? HOME_DESCRIPTION,
    path: name === HOME ? "/" : path,
    isIndexed: description !== undefined,
  };
}

export function watchRouteMeta(router: Router) {
  router.afterEach(({ name, path }) => {
    applyPageMeta(routeMeta(String(name), path));
  });
}
