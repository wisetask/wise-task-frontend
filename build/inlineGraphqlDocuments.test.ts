import { describe, expect, it } from "vitest";
import { inlineDocuments, readDocuments } from "./inlineGraphqlDocuments";

function generatedLine(exportName: string, kind: string, name: string): string {
  const document = {
    kind: "Document",
    definitions: [{ kind, name: { kind: "Name", value: name } }],
  };
  return `export const ${exportName} = ${JSON.stringify(document)} as unknown as DocumentNode<A, B>;`;
}

const generated = [
  "export type GetTaskQuery = { id: string };",
  generatedLine("TaskFieldsFragmentDoc", "FragmentDefinition", "TaskFields"),
  generatedLine("GetTaskDocument", "OperationDefinition", "GetTask"),
].join("\n");

describe("readDocuments", () => {
  it("находит запросы и фрагменты по имени", () => {
    expect([...readDocuments(generated).keys()]).toEqual(["TaskFields", "GetTask"]);
  });

  it("не принимает два запроса с одним именем", () => {
    const twice = [generated, generatedLine("GetTaskDocument", "OperationDefinition", "GetTask")];
    expect(() => readDocuments(twice.join("\n"))).toThrow("GetTask");
  });
});

describe("inlineDocuments", () => {
  const documents = readDocuments(generated);

  it("подставляет готовый документ вместо вызова graphql", () => {
    const code = "const query = graphql(`\n  query GetTask($id: ID!) { task(id: $id) { id } }\n`);";
    expect(inlineDocuments(code, documents)).toBe(`const query = (${documents.get("GetTask")});`);
  });

  it("подставляет фрагменты", () => {
    const code = "graphql(`fragment TaskFields on Task { id }`)";
    expect(inlineDocuments(code, documents)).toBe(`(${documents.get("TaskFields")})`);
  });

  it("останавливает сборку, если запрос не сгенерирован", () => {
    expect(() => inlineDocuments("graphql(`query Other { id }`)", documents)).toThrow(
      "npm run codegen",
    );
  });

  it("не трогает остальной код", () => {
    const code = 'import { graphql } from "@/shared/api";';
    expect(inlineDocuments(code, documents)).toBe(code);
  });
});
