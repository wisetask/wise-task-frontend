import { dataUrlToBase64 } from "./pluginForm";

export function readJarAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      resolve(dataUrlToBase64(text));
    };
    reader.onerror = () => {
      reject(new Error("Не получилось прочитать файл"));
    };
    reader.readAsDataURL(file);
  });
}
