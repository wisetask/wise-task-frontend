import type { TourStep } from "./tour";

const TOOLBAR: TourStep = {
  target: ".graph-editor__toolbar",
  title: "Инструменты",
  text: "Выбор, рука для холста, вершина, ребро и удаление. Цифра у кнопки — горячая клавиша: 2 — вершина, 3 — ребро.",
  side: "right",
};

const CANVAS: TourStep = {
  target: ".graph-editor__canvas",
  title: "Холст",
  text: "С инструментом «Вершина» кликните по пустому месту. Чтобы провести ребро, протяните от вершины к вершине. Колесо мыши меняет масштаб.",
  side: "center",
};

const SIDE: TourStep = {
  target: ".graph-editor__side",
  title: "Свойства",
  text: "Нажмите на вершину или ребро — здесь появятся подпись, цвет и вес. Если ничего не выбрано, тут свойства всего графа и алгоритмы по шагам.",
  side: "left",
};

const STATS: TourStep = {
  target: ".graph-editor__stats",
  title: "Счётчики",
  text: "Вершины, рёбра, петли и компоненты пересчитываются сразу, как только граф меняется.",
  side: "top",
};

const STAGE = ".graph-editor__stage";

export const SANDBOX_TOUR: TourStep[] = [
  {
    target: "",
    title: "Построим первый граф",
    text: "Покажу на деле: вы поставите вершины, соедините их и посмотрите свойства. Пропустить можно в любой момент, а вернуться — через кнопку «?» на панели инструментов.",
    side: "center",
  },
  TOOLBAR,
  {
    target: STAGE,
    title: "Поставьте две вершины",
    text: "Выберите «Вершину» (клавиша 2) и кликните по пустому месту холста два раза.",
    side: "bottom",
    waitFor: { key: "vertices", count: 2 },
  },
  {
    target: STAGE,
    title: "Соедините их ребром",
    text: "Выберите «Ребро» (клавиша 3) и протяните от одной вершины к другой — или кликните по обеим по очереди.",
    side: "bottom",
    waitFor: { key: "edges", count: 1 },
  },
  {
    target: STAGE,
    title: "Выберите вершину",
    text: "Возьмите «Выбор» (клавиша 1) и нажмите на любую вершину.",
    side: "bottom",
    waitFor: { key: "picks", count: 1 },
  },
  {
    target: ".graph-editor__side",
    title: "Свойства",
    text: "Здесь подпись, цвет и вес выбранной вершины или ребра. Если ничего не выбрано — свойства всего графа и алгоритмы по шагам.",
    side: "left",
  },
  {
    target: ".graph-editor__topbar",
    title: "Если ошиблись",
    text: "Стрелки отменяют и возвращают шаг — так же работают Ctrl+Z и Ctrl+Y. Рядом кнопки этой страницы: сохранить, скачать, открыть.",
    side: "bottom",
  },
  STATS,
];

export const TASK_TOUR: TourStep[] = [
  {
    target: ".task-condition",
    title: "Условие задачи",
    text: "Что нужно построить и какие проверки пройдёт граф. Панель можно свернуть, чтобы холст стал шире.",
    side: "right",
  },
  TOOLBAR,
  CANVAS,
  SIDE,
  {
    target: ".graph-editor__actions",
    title: "Проверка",
    text: "Когда граф готов, нажмите «Проверить решение» или Ctrl+Enter. Сайт ничего не проверяет сам, пока вы не попросите.",
    side: "top",
  },
];

export const CONSTRUCTOR_TOUR: TourStep[] = [
  {
    target: ".constructor__tabs",
    title: "Три шага",
    text: "«Основное» — название и описание, «Условия» — что проверять в ответе, «Как увидит студент» — предпросмотр задачи.",
    side: "bottom",
  },
  {
    target: ".constructor__sheet",
    title: "Основное",
    text: "Название, категория и описание. Ниже — вид графа и граф, с которого студент начнёт, если он нужен.",
    side: "right",
  },
  {
    target: ".constructor__readiness",
    title: "Готовность",
    text: "Что ещё осталось заполнить. Нажмите на пункт — откроется нужное поле.",
    side: "left",
  },
  {
    target: ".constructor__save",
    title: "Создать задачу",
    text: "Кнопка оживает, когда всё готово. Черновик сохраняется в браузере сам, его можно закрыть и вернуться позже.",
    side: "bottom",
  },
];

export const RELATIONS_TOUR: TourStep[] = [
  {
    target: ".setup",
    title: "Новое отношение",
    text: "Выберите тип, число элементов и пар — или введите свои пары, например из методички.",
    side: "bottom",
  },
  {
    target: ".relations__graph",
    title: "Граф отношения",
    text: "Стрелка a → b — это пара (a, b) в отношении. Петля — пара (a, a).",
    side: "right",
  },
  {
    target: ".relations__steps",
    title: "Степени по шагам",
    text: "Сначала A², потом A³ и дальше. Следующая степень открывается, когда найдена предыдущая.",
    side: "bottom",
  },
  {
    target: ".relations__equation",
    title: "Умножение",
    text: "Встаньте в клетку ответа — подсветятся строка и столбец, которые нужно перемножить, а на графе начало и конец пути.",
    side: "top",
  },
  {
    target: ".relations__actions",
    title: "Проверка по кнопке",
    text: "«Проверить» показывает итог. Какие клетки неверны, видно только по отдельной кнопке — когда вы сами захотите.",
    side: "top",
  },
  {
    target: ".properties",
    title: "Свойства отношения",
    text: "Ответьте «Да» или «Нет» про рефлексивность, симметричность и другие свойства и проверьте себя.",
    side: "right",
  },
];
