import { test } from "vitest";
test.skip("TODO: раскомментировать тесты evaluator", () => {});
// import { describe, expect, it } from "vitest";
// import { taskAstToXml, XmlTaskConverter } from "../lib/xmlConverter";
// import { DEFAULT_COMB_TASKS } from "./defaultTask";
// import { AstEvaluator, JAVA_INTEGER_MAX_VALUE } from "./evaluator";
// import type { TaskAst } from "./types";

// describe("AstEvaluator & XmlTaskConverter (совместимость с ru.spb.ipo.engine)", () => {
//   const evaluator = new AstEvaluator();

//   it("корректно решает все встроенные задачи DEFAULT_COMB_TASKS (обратная совместимость)", () => {
//     // 1-3: C(36, 6), 2 туза, 2 короля, 2 дамы, 2 бубны, 2 трефы, 2 пики (и 0 червей) -> 6624
//     const t13 = DEFAULT_COMB_TASKS.find((t) => t.id === "f47ac10b-58cc-4372-a567-0e02b2c3d479")!;
//     expect(evaluator.countValid(t13)).toEqual({ valid: 6624, total: 1_947_792 });

//     // 1-2: C(36, 5), десяток >= 3 и чёрных >= 3 -> 4316
//     const t12 = DEFAULT_COMB_TASKS.find((t) => t.id === "c9bf9e57-1685-4c89-bafb-ff5af830be8a")!;
//     expect(evaluator.countValid(t12)).toEqual({ valid: 4316, total: 376_992 });

//     // 6-2: C(36, 5), красных >= 3 -> половина от 376992 = 188496
//     const t62 = DEFAULT_COMB_TASKS.find((t) => t.id === "d41d8cd9-8f00-4b20-a980-0998ecf8427e")!;
//     expect(evaluator.countValid(t62)).toEqual({ valid: 188_496, total: 376_992 });

//     // 5-1: C(36, 5), ровно 3 бубны и 2 чёрных -> C(9,3)*C(18,2) = 84 * 153 = 12852
//     const t51 = DEFAULT_COMB_TASKS.find((t) => t.id === "c923ge57-1685-4c89-bafb-ff5af830be8a")!;
//     expect(evaluator.countValid(t51)).toEqual({ valid: 12_852, total: 376_992 });
//   });

//   it("поддерживает EnumerationSet с атрибутом dublicate и PermutationWithRepetitionSet", () => {
//     // Анаграммы слова "МАМА" -> {1, 1, 2, 2}: 4! / (2! * 2!) = 6 уникальных перестановок
//     const xml = `<?xml version="1.0" encoding="UTF-8"?>
//       <task title="Анаграммы">
//         <description>Сколько перестановок с повторениями?</description>
//         <mathDescription>
//           <sourceSet>
//             <set type="PermutationWithRepetitionSet">
//               <set type="EnumerationSet">
//                 <constElement dublicate="2">1</constElement>
//                 <constElement dublicate="2">2</constElement>
//               </set>
//             </set>
//           </sourceSet>
//           <verifier type="SimpleVerifier">
//             <function type="Equals">
//               <function type="Projection" axis="1"><current-set-element/></function>
//               <constElement>1</constElement>
//             </function>
//           </verifier>
//         </mathDescription>
//       </task>`;

//     const task = new XmlTaskConverter(xml).convert();
//     expect(task.sourceSet).toEqual({
//       type: "PermutationWithRepetitionSet",
//       element: { type: "EnumerationList", values: [1, 1, 2, 2] },
//     });

//     const res = evaluator.countValid(task);
//     expect(res).toEqual({ valid: 3, total: 6 });

//     // Round-trip XML -> JSON -> XML -> JSON
//     const regeneratedXml = taskAstToXml(task);
//     const reimported = new XmlTaskConverter(regeneratedXml).convert();
//     expect(evaluator.countValid(reimported)).toEqual({ valid: 3, total: 6 });
//   });

//   it("поддерживает DistinctSet с группой подстановок SubstitutionSet (ожерелья / раскраски)", () => {
//     // Раскраски 4 бусин в 2 цвета с точностью до циклических сдвигов (4 -> 1 -> 2 -> 3 -> 4)
//     // Всего 2^4 = 16 наборов, орбит по циклическим сдвигам = 6 (0000, 0001, 0011, 0101, 0111, 1111)
//     const xml = `<?xml version="1.0" encoding="UTF-8"?>
//       <task title="Ожерелья">
//         <description>Циклические раскраски 4 бусин в 2 цвета</description>
//         <mathDescription>
//           <sourceSet>
//             <set type="DistinctSet">
//               <set type="DecartSet" length="4">
//                 <set type="NumericSet" first="0" last="1"/>
//               </set>
//               <set type="SubstitutionSet" dim="4">
//                 <constElement>
//                   <constElement>2</constElement>
//                   <constElement>3</constElement>
//                   <constElement>4</constElement>
//                   <constElement>1</constElement>
//                 </constElement>
//               </set>
//             </set>
//           </sourceSet>
//           <verifier type="SimpleVerifier">
//             <function type="Equals">
//               <constElement>1</constElement>
//               <constElement>1</constElement>
//             </function>
//           </verifier>
//         </mathDescription>
//       </task>`;

//     const task = new XmlTaskConverter(xml).convert();
//     expect(evaluator.countValid(task)).toEqual({ valid: 6, total: 6 });

//     const roundTrip = new XmlTaskConverter(taskAstToXml(task)).convert();
//     expect(evaluator.countValid(roundTrip)).toEqual({ valid: 6, total: 6 });
//   });

//   it("поддерживает унарный и N-арный Sub, Mod на 0, Even/Odd, Like и ToDigit", () => {
//     const xml = `<?xml version="1.0" encoding="UTF-8"?>
//       <task title="Арифметика и кортежи">
//         <description>Тест функций Java-движка</description>
//         <mathDescription>
//           <sourceSet>
//             <set type="DecartSet">
//               <set type="NumericSet" first="1" last="3"/>
//               <set type="NumericSet" first="2" last="4"/>
//             </set>
//           </sourceSet>
//           <verifier type="SimpleVerifier" normalize="9">
//             <function type="And">
//               <function type="Like">
//                 <current-set-element/>
//                 <function type="Projection" axis="1">
//                   <set-placeholder/>
//                 </function>
//               </function>
//             </function>
//           </verifier>
//         </mathDescription>
//       </task>`;

//     // Проверяем напрямую AST-узлы Sub (унарный и 3-арный), Mod(x, 0), Like, ToDigit, Even, Odd
//     const task: TaskAst = {
//       id: "test-functions",
//       metadata: { name: "Test", desc: "" },
//       verifierOptions: { mode: "count", normalize: 9 },
//       sourceSet: {
//         type: "DecartSet",
//         dimensions: [
//           { type: "NumericSet", start: 1, end: 3 },
//           { type: "NumericSet", start: 2, end: 4 },
//         ],
//       },
//       verifier: {
//         type: "And",
//         conditions: [
//           // Like([a, b], [3, 2]) -> истинно для [2, 3] и [3, 2]
//           {
//             type: "Like",
//             left: { type: "Var", name: "item" },
//             right: { type: "Const", value: [3, 2] },
//           },
//           // ToDigit([2, 3]) === 23 или ToDigit([3, 2]) === 32
//           {
//             type: "GreaterOrEqual",
//             left: { type: "ToDigit", target: { type: "Var", name: "item" } },
//             right: { type: "Const", value: 23 },
//           },
//           // Унарный Sub(-5) === -5 и 3-арный Sub(10, 3, 2) === 5
//           {
//             type: "Equals",
//             left: {
//               type: "Add",
//               left: { type: "Negate", value: { type: "Const", value: 5 } },
//               right: {
//                 type: "Sub",
//                 left: { type: "Const", value: 10 },
//                 right: { type: "Const", value: 3 },
//                 args: [
//                   { type: "Const", value: 10 },
//                   { type: "Const", value: 3 },
//                   { type: "Const", value: 2 },
//                 ],
//               },
//             },
//             right: { type: "Const", value: 0 },
//           },
//           // Mod(7, 0) === Integer.MAX_VALUE
//           {
//             type: "Equals",
//             left: {
//               type: "Mod",
//               left: { type: "Const", value: 7 },
//               right: { type: "Const", value: 0 },
//             },
//             right: { type: "Const", value: JAVA_INTEGER_MAX_VALUE },
//           },
//           // Odd(first) && Even(second) или наоборот
//           {
//             type: "Or",
//             conditions: [
//               {
//                 type: "Even",
//                 target: {
//                   type: "GetItem",
//                   target: { type: "Var", name: "item" },
//                   index: { type: "Const", value: 0 },
//                 },
//               },
//               {
//                 type: "Odd",
//                 target: {
//                   type: "GetItem",
//                   target: { type: "Var", name: "item" },
//                   index: { type: "Const", value: 0 },
//                 },
//               },
//             ],
//           },
//         ],
//       },
//     };

//     const solved = evaluator.solve(task);
//     expect(solved.valid).toBe(2);
//     expect(solved.total).toBe(9);
//     expect(solved.fraction).toEqual({
//       numerator: "2",
//       denominator: "9",
//       formatted: "2/9",
//     });
//     expect(xml).toContain("SimpleVerifier");
//   });

//   it("корректно сериализует сложные выражения индекса в formatIndexToAxis при экспорте в XML", () => {
//     const task: TaskAst = {
//       id: "axis-test",
//       metadata: { name: "Axis", desc: "Desc" },
//       sourceSet: {
//         type: "DecartSet",
//         dimensions: [
//           { type: "NumericSet", start: 1, end: 4 },
//           { type: "NumericSet", start: 1, end: 4 },
//           { type: "NumericSet", start: 1, end: 4 },
//           { type: "NumericSet", start: 1, end: 4 },
//         ],
//       },
//       verifier: {
//         type: "Every",
//         var: "i",
//         range: { start: 1, end: 2 },
//         body: {
//           type: "Equals",
//           left: {
//             type: "GetItem",
//             target: { type: "Var", name: "item" },
//             // 0-based индекс (i * 2) - 1 -> в 1-based XML должен стать "(${i}) * (2)"
//             index: {
//               type: "Sub",
//               left: {
//                 type: "Mul",
//                 left: { type: "Var", name: "i" },
//                 right: { type: "Const", value: 2 },
//               },
//               right: { type: "Const", value: 1 },
//             },
//           },
//           right: { type: "Const", value: 1 },
//         },
//       },
//     };

//     const xml = taskAstToXml(task);
//     expect(xml).toContain(`axis="(\${i}) * (2)"`);
//   });

//   it("поддерживает режимы ListVerifier, IndexVerifier и AnswerVerifier", () => {
//     const listTask: TaskAst = {
//       id: "list-mode",
//       metadata: { name: "List", desc: "" },
//       verifierOptions: { mode: "list" },
//       sourceSet: {
//         type: "DecartSet",
//         dimensions: [
//           { type: "NumericSet", start: 1, end: 2 },
//           { type: "NumericSet", start: 3, end: 4 },
//         ],
//       },
//       verifier: {
//         type: "Less",
//         left: { type: "Sum", target: { type: "Var", name: "item" } },
//         right: { type: "Const", value: 6 },
//       },
//     };

//     const listRes = evaluator.solve(listTask);
//     // [1, 3] -> 13 (сумма 4 < 6), [1, 4] -> 14 (сумма 5 < 6), [2, 3] -> 23 (сумма 5 < 6)
//     expect(listRes.listValues).toEqual([13, 14, 23]);

//     const indexTask: TaskAst = {
//       ...listTask,
//       id: "index-mode",
//       verifierOptions: { mode: "index", indexingElement: [1, 4] },
//     };
//     expect(evaluator.solve(indexTask).foundIndex).toBe(2);

//     const answerTask: TaskAst = {
//       id: "answer-mode",
//       metadata: { name: "Answer", desc: "" },
//       verifierOptions: { mode: "answer", normalize: 10 },
//       sourceSet: { type: "NumericSet", start: 0, end: 0 },
//       verifier: {
//         type: "Mul",
//         left: { type: "Const", value: 4 },
//         right: { type: "Const", value: 5 },
//       },
//     };
//     expect(evaluator.solve(answerTask).fraction).toEqual({
//       numerator: "2",
//       denominator: "1",
//       formatted: "2",
//     });
//   });

//   it("поддерживает UnionSet + Implies для задач с джокером / дикой картой", () => {
//     // 2 карты: либо обычные [1..2] x [1..2], либо дикая карта [0, 0].
//     // Импликация: если первая координата != 0, то вторая >= 2.
//     const wildcardTask: TaskAst = {
//       id: "wildcard-task",
//       metadata: { name: "Wildcard", desc: "" },
//       sourceSet: {
//         type: "UnionSet",
//         sets: [
//           {
//             type: "DecartSet",
//             dimensions: [
//               { type: "NumericSet", start: 1, end: 2 },
//               { type: "NumericSet", start: 1, end: 2 },
//             ],
//           },
//           {
//             type: "EnumerationList",
//             values: [[0, 0]],
//           },
//         ],
//       },
//       verifier: {
//         type: "Implies",
//         left: {
//           type: "NotEquals",
//           left: {
//             type: "GetItem",
//             target: { type: "Var", name: "item" },
//             index: { type: "Const", value: 0 },
//           },
//           right: { type: "Const", value: 0 },
//         },
//         right: {
//           type: "GreaterOrEqual",
//           left: {
//             type: "GetItem",
//             target: { type: "Var", name: "item" },
//             index: { type: "Const", value: 1 },
//           },
//           right: { type: "Const", value: 2 },
//         },
//       },
//     };

//     // Подходят: [1, 2], [2, 2] и дикая карта [0, 0] -> 3 из 5
//     expect(evaluator.countValid(wildcardTask)).toEqual({ valid: 3, total: 5 });
//   });
// });
