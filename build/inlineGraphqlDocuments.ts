import { readFileSync } from "node:fs";
import { parse } from "graphql";
import type { Plugin } from "vite";

const GRAPHQL_CALL = /\bgraphql\(\s*`([^`]*)`,?\s*\)/g;
const GENERATED_DOCUMENT = /^export const \w+ = (\{.*\}) as unknown as DocumentNode<.*>;$/gm;

export function readDocuments(generated: string): Map<string, string> {
  const documents = new Map<string, string>();
  for (const [, json] of generated.matchAll(GENERATED_DOCUMENT)) {
    const name = JSON.parse(json).definitions[0].name.value;
    if (documents.has(name)) {
      throw new Error(`Название ${name} занято двумя запросами GraphQL`);
    }
    documents.set(name, json);
  }
  return documents;
}

function documentName(source: string): string {
  const [definition] = parse(source).definitions;
  if (
    (definition.kind === "OperationDefinition" || definition.kind === "FragmentDefinition") &&
    definition.name !== undefined
  ) {
    return definition.name.value;
  }
  throw new Error("У запроса GraphQL должно быть имя");
}

export function inlineDocuments(code: string, documents: Map<string, string>): string {
  return code.replace(GRAPHQL_CALL, (_, source: string) => {
    const name = documentName(source);
    const json = documents.get(name);
    if (json === undefined) {
      throw new Error(`Запрос ${name} не найден, запустите npm run codegen`);
    }
    return `(${json})`;
  });
}

export function inlineGraphqlDocuments(generatedPath: string): Plugin {
  let documents = new Map<string, string>();
  return {
    name: "inline-graphql-documents",
    apply: "build",
    enforce: "pre",
    buildStart() {
      documents = readDocuments(readFileSync(generatedPath, "utf8"));
    },
    transform(code, id) {
      if (
        id.includes("/node_modules/") ||
        id.includes("/generated/") ||
        !code.includes("graphql(")
      ) {
        return null;
      }
      return { code: inlineDocuments(code, documents), map: null };
    },
  };
}
