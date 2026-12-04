import type { GraphType, PluginType } from "@/features/task-conditions";
import type { UiSegmentedOption } from "@/shared/ui";

export const MAX_JAR_BYTES = 20 * 1024 * 1024;

const CLASS_NAME_PATTERN = /^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)*$/;

export interface AdminPlugin {
  id: string;
  name: string;
  description: string;
  category: string;
  pluginType: PluginType;
  graphType: GraphType;
  isValid: boolean;
  isInternal: boolean;
  className: string;
  author: string;
  authorId: string;
}

export interface BackendAdminPlugin {
  id: string;
  name: string;
  description: string;
  category: string;
  pluginType: PluginType;
  graphType: GraphType;
  isValid: boolean;
  isInternal: boolean;
  beanName?: string | null;
  author?: { id: string; firstName: string; lastName: string } | null;
}

export interface PluginForm {
  name: string;
  description: string;
  category: string;
  pluginType: string;
  graphType: string;
  className: string;
  jarBase64: string;
  jarFileName: string;
  jarSize: number;
}

export interface PickedJar {
  base64: string;
  name: string;
  size: number;
}

export interface FormErrors {
  name: string;
  description: string;
  category: string;
  className: string;
  jar: string;
}

export interface PluginInput {
  id: string | null;
  name: string;
  description: string;
  category: string;
  pluginType: PluginType;
  graphType: GraphType;
  jarName: string;
  jarFile: string;
  isValid: boolean;
  isInternal: boolean;
}

export const PLUGIN_TYPE_OPTIONS: UiSegmentedOption[] = [
  { value: "GRAPH_PROPERTY", label: "Свойство" },
  { value: "GRAPH_CHARACTERISTIC", label: "Число" },
  { value: "GRAPH_NEW_GRAPH", label: "Новый граф" },
];

export const GRAPH_TYPE_OPTIONS: UiSegmentedOption[] = [
  { value: "ANY", label: "Любой" },
  { value: "DIRECT", label: "Ориентированный" },
  { value: "UNDIRECT", label: "Неориентированный" },
];

export function toPluginType(value: string): PluginType {
  if (value === "GRAPH_CHARACTERISTIC" || value === "GRAPH_NEW_GRAPH" || value === "GRAPH_STRING") {
    return value;
  }
  return "GRAPH_PROPERTY";
}

export function toGraphType(value: string): GraphType {
  if (value === "DIRECT" || value === "UNDIRECT") {
    return value;
  }
  return "ANY";
}

export function graphTypeTitle(type: GraphType): string {
  if (type === "DIRECT") {
    return "Ориентированный граф";
  }
  if (type === "UNDIRECT") {
    return "Неориентированный граф";
  }
  return "Любой граф";
}

export function toAdminPlugin(item: BackendAdminPlugin): AdminPlugin {
  let author = "";
  let authorId = "";
  if (item.author) {
    author = (item.author.lastName + " " + item.author.firstName).trim();
    authorId = item.author.id;
  }
  return {
    id: item.id,
    name: item.name,
    description: item.description,
    category: item.category,
    pluginType: item.pluginType,
    graphType: item.graphType,
    isValid: item.isValid,
    isInternal: item.isInternal,
    className: item.beanName ?? "",
    author: author,
    authorId: authorId,
  };
}

export function emptyForm(): PluginForm {
  return {
    name: "",
    description: "",
    category: "",
    pluginType: "GRAPH_PROPERTY",
    graphType: "ANY",
    className: "",
    jarBase64: "",
    jarFileName: "",
    jarSize: 0,
  };
}

export function formFromPlugin(plugin: AdminPlugin): PluginForm {
  const form = emptyForm();
  form.name = plugin.name;
  form.description = plugin.description;
  form.category = plugin.category;
  form.pluginType = plugin.pluginType;
  form.graphType = plugin.graphType;
  return form;
}

export function formErrors(form: PluginForm): FormErrors {
  const errors: FormErrors = { name: "", description: "", category: "", className: "", jar: "" };
  if (form.name.trim() === "") {
    errors.name = "Введите название";
  }
  if (form.description.trim() === "") {
    errors.description = "Опишите, что проверяет плагин";
  }
  if (form.category.trim() === "") {
    errors.category = "Введите категорию";
  }
  if (form.className.trim() === "") {
    errors.className = "Укажите полное имя класса";
  } else if (!CLASS_NAME_PATTERN.test(form.className.trim())) {
    errors.className = "Имя класса вида ru.leti.MyPlugin, без пробелов";
  }
  if (form.jarBase64 === "") {
    errors.jar = "Выберите jar-файл плагина";
  } else if (form.jarSize > MAX_JAR_BYTES) {
    errors.jar = "Файл больше 20 МБ";
  }
  return errors;
}

export function hasErrors(errors: FormErrors): boolean {
  return (
    errors.name !== "" ||
    errors.description !== "" ||
    errors.category !== "" ||
    errors.className !== "" ||
    errors.jar !== ""
  );
}

export function toPluginInput(form: PluginForm, id: string | null): PluginInput {
  return {
    id: id,
    name: form.name.trim(),
    description: form.description.trim(),
    category: form.category.trim(),
    pluginType: toPluginType(form.pluginType),
    graphType: toGraphType(form.graphType),
    jarName: form.className.trim(),
    jarFile: form.jarBase64,
    isValid: false,
    isInternal: false,
  };
}

export function sizeText(bytes: number): string {
  if (bytes < 1024) {
    return bytes + " Б";
  }
  if (bytes < 1024 * 1024) {
    return Math.round(bytes / 1024) + " КБ";
  }
  return (bytes / (1024 * 1024)).toFixed(1) + " МБ";
}

export function isJarName(fileName: string): boolean {
  return fileName.toLowerCase().endsWith(".jar");
}

export function dataUrlToBase64(dataUrl: string): string {
  const comma = dataUrl.indexOf(",");
  if (comma === -1) {
    return "";
  }
  return dataUrl.slice(comma + 1);
}
