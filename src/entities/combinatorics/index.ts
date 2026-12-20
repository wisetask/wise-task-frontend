export type {
  AstNode,
  SetNode,
  TaskAst,
  ConstNode,
  VarNode,
  GetItemNode,
  GetPathNode,
  MathNode,
  NegateNode,
  AbsNode,
  ParityNode,
  CompareNode,
  LogicNode,
  NotNode,
  QuantifierNode,
  AggregateNode,
  ValueFrequenciesNode,
  LikeNode,
  ToDigitNode,
  VerifierMode,
  TaskVerifierOptions,
} from "./model/types";

export { AstEvaluationError, XmlParsingError } from "./model/errors";
export {
  AstEvaluator,
  Rational,
  computeToDigit,
  type Environment,
  type RationalFraction,
  type TaskSolveOutput,
} from "./model/evaluator";
export { evaluateCombFormula, parseCombUserAnswer } from "./lib/formulaEvaluator";
export {
  XmlTaskConverter,
  taskAstToXml,
  cleanLegacyDescription,
  decodeLegacyXml,
} from "./lib/xmlConverter";
export { invalidateTaskCache, solveTaskInWorker, type AstSolveResult } from "./lib/runAstWorker";
export { useCombTaskStorage } from "./api/combStorage";
