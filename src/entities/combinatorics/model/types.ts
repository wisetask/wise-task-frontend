export interface BaseAstNode {
  comment?: string;
}

export type AstNode =
  | ConstNode
  | VarNode
  | GetItemNode
  | GetPathNode
  | MathNode
  | NegateNode
  | AbsNode
  | ParityNode
  | CompareNode
  | LogicNode
  | NotNode
  | QuantifierNode
  | AggregateNode
  | ValueFrequenciesNode
  | LikeNode
  | ToDigitNode
  | TupleNode;

export interface ConstNode extends BaseAstNode {
  type: "Const";
  value: unknown;
}

export interface TupleNode extends BaseAstNode {
  type: "Tuple";
  elements: AstNode[];
}

export interface VarNode extends BaseAstNode {
  type: "Var";
  name: string;
}

export interface GetItemNode extends BaseAstNode {
  type: "GetItem";
  target: AstNode | string;
  index: AstNode | number;
}

export interface GetPathNode extends BaseAstNode {
  type: "GetPath";
  target: string;
  path: Array<AstNode | string | number>;
}

export interface ValueFrequenciesNode extends BaseAstNode {
  type: "ValueFrequencies";
  target: AstNode | string;
  axis?: number;
}

export interface MathNode extends BaseAstNode {
  type: "Add" | "Sub" | "Mul" | "Div" | "Mod";
  left: AstNode;
  right: AstNode;
  args?: AstNode[];
}

export interface NegateNode extends BaseAstNode {
  type: "Negate";
  value: AstNode;
}

export interface AbsNode extends BaseAstNode {
  type: "Abs";
  value: AstNode;
}

export interface ParityNode extends BaseAstNode {
  type: "Even" | "Odd";
  target?: AstNode | string;
}

export interface CompareNode extends BaseAstNode {
  type: "Equals" | "NotEquals" | "Greater" | "Less" | "GreaterOrEqual" | "LessOrEqual";
  left: AstNode;
  right: AstNode;
}

export interface LogicNode extends BaseAstNode {
  type: "And" | "Or" | "Implies";
  conditions?: AstNode[];
  left?: AstNode;
  right?: AstNode;
}

export interface NotNode extends BaseAstNode {
  type: "Not";
  condition: AstNode;
}

export interface QuantifierNode extends BaseAstNode {
  type: "Every" | "Exists" | "Count";
  var: string;
  range: { start: AstNode | number; end: AstNode | number; step?: AstNode | number };
  body: AstNode;
}

export interface AggregateNode extends BaseAstNode {
  type: "Sum" | "Min" | "Max" | "AllUnique";
  target: AstNode | string;
}

export interface LikeNode extends BaseAstNode {
  type: "Like";
  left: AstNode;
  right: AstNode;
}

export interface ToDigitNode extends BaseAstNode {
  type: "ToDigit";
  target: AstNode | string;
}

export type SetNode =
  | {
      type: "NumericSet";
      start: number;
      end: number;
      comment?: string;
    }
  | {
      type: "DecartSet";
      dimensions: SetNode[];
      comment?: string;
    }
  | {
      type: "CombinationSet";
      length: number;
      element: SetNode;
      comment?: string;
    }
  | {
      type: "PermutationSet";
      length?: number;
      element: SetNode;
      comment?: string;
    }
  | {
      type: "PermutationWithRepetitionSet";
      element: SetNode;
      comment?: string;
    }
  | {
      type: "DistinctSet";
      element: SetNode;
      substitutions?: number[][];
      comment?: string;
    }
  | {
      type: "UnionSet";
      sets: SetNode[];
      comment?: string;
    }
  | {
      type: "SubSet";
      min_length?: number;
      max_length?: number;
      element: SetNode;
      comment?: string;
    }
  | {
      type: "EnumerationList";
      values: unknown[];
      comment?: string;
    };

export type VerifierMode = "count" | "list" | "index" | "answer";

export interface TaskVerifierOptions {
  mode?: VerifierMode;
  normalize?: number | string;
  indexingElement?: unknown;
}

export interface TaskAst {
  id: string;
  metadata: {
    name: string;
    desc: string;
    images?: string[];
    date?: string;
    category?: string;
    tags?: string[];
  };
  systemInfo?: {
    isAutoConverted?: boolean;
    sourceFormat?: "legacy-xml" | "native-json";
    isBuiltIn?: boolean;
  };
  params?: Record<string, number | string>;
  verifierOptions?: TaskVerifierOptions;
  sourceSet: SetNode;
  verifier: AstNode;
}
