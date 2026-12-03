import { describe, expect, it } from "vitest";
import {
  dataUrlToBase64,
  emptyForm,
  formErrors,
  formFromPlugin,
  hasErrors,
  isJarName,
  MAX_JAR_BYTES,
  sizeText,
  toAdminPlugin,
  toPluginInput,
  type PluginForm,
} from "./pluginForm";

function filledForm(): PluginForm {
  const form = emptyForm();
  form.name = " Связность ";
  form.description = "Проверяет, что граф связный";
  form.category = "Связность";
  form.className = "ru.leti.ConnectedPlugin";
  form.jarBase64 = "UEsDBA==";
  form.jarFileName = "connected.jar";
  form.jarSize = 2048;
  return form;
}

describe("formErrors", () => {
  it("requires every field and the jar", () => {
    const errors = formErrors(emptyForm());
    expect(errors.name).not.toBe("");
    expect(errors.description).not.toBe("");
    expect(errors.category).not.toBe("");
    expect(errors.className).not.toBe("");
    expect(errors.jar).not.toBe("");
    expect(hasErrors(errors)).toBe(true);
  });

  it("accepts a filled form", () => {
    expect(hasErrors(formErrors(filledForm()))).toBe(false);
  });

  it("checks the class name and the jar size", () => {
    const form = filledForm();
    form.className = "my plugin";
    form.jarSize = MAX_JAR_BYTES + 1;
    const errors = formErrors(form);
    expect(errors.className).not.toBe("");
    expect(errors.jar).toBe("Файл больше 20 МБ");
  });
});

describe("toPluginInput", () => {
  it("trims fields and sends an external plugin waiting for approval", () => {
    const input = toPluginInput(filledForm(), null);
    expect(input.name).toBe("Связность");
    expect(input.jarName).toBe("ru.leti.ConnectedPlugin");
    expect(input.jarFile).toBe("UEsDBA==");
    expect(input.isValid).toBe(false);
    expect(input.isInternal).toBe(false);
    expect(input.id).toBeNull();
  });
});

describe("plugin from backend", () => {
  it("builds the author name and keeps the class", () => {
    const plugin = toAdminPlugin({
      id: "p1",
      name: "Связность",
      description: "",
      category: "Связность",
      pluginType: "GRAPH_PROPERTY",
      graphType: "ANY",
      isValid: true,
      isInternal: true,
      beanName: "connectedPlugin",
      author: { id: "u1", firstName: "Иван", lastName: "Иванов" },
    });
    expect(plugin.author).toBe("Иванов Иван");
    expect(plugin.authorId).toBe("u1");
    expect(plugin.className).toBe("connectedPlugin");
    const form = formFromPlugin(plugin);
    expect(form.name).toBe("Связность");
    expect(form.jarBase64).toBe("");
  });
});

describe("small helpers", () => {
  it("cuts the data url prefix", () => {
    expect(dataUrlToBase64("data:application/java-archive;base64,UEsDBA==")).toBe("UEsDBA==");
    expect(dataUrlToBase64("broken")).toBe("");
  });

  it("checks the extension and prints the size", () => {
    expect(isJarName("Plugin.JAR")).toBe(true);
    expect(isJarName("plugin.zip")).toBe(false);
    expect(sizeText(512)).toBe("512 Б");
    expect(sizeText(2048)).toBe("2 КБ");
    expect(sizeText(3 * 1024 * 1024)).toBe("3.0 МБ");
  });
});
