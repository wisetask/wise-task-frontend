export type AstNode =
  | ConstNode
  | VarNode
  | GetItemNode
  | GetPathNode
  | MathNode
  | AbsNode
  | CompareNode
  | LogicNode
  | NotNode
  | QuantifierNode
  | AggregateNode
  | ValueFrequenciesNode;

export interface ConstNode {
  type: "Const";
  value: unknown;
}

export interface VarNode {
  type: "Var";
  name: string;
}

export interface GetItemNode {
  type: "GetItem";
  target: AstNode | string;
  index: AstNode | number;
}

export interface GetPathNode {
  type: "GetPath";
  target: string;
  path: Array<AstNode | string | number>;
}

export interface ValueFrequenciesNode {
  type: "ValueFrequencies";
  target: AstNode | string;
  axis?: number;
}

export interface MathNode {
  type: "Add" | "Sub" | "Mul" | "Div" | "Mod";
  left: AstNode;
  right: AstNode;
  args?: AstNode[];
}

export interface AbsNode {
  type: "Abs";
  value: AstNode;
}

export interface CompareNode {
  type: "Equals" | "NotEquals" | "Greater" | "Less" | "GreaterOrEqual" | "LessOrEqual";
  left: AstNode;
  right: AstNode;
}

export interface LogicNode {
  type: "And" | "Or" | "Implies";
  conditions?: AstNode[];
  left?: AstNode;
  right?: AstNode;
}

export interface NotNode {
  type: "Not";
  condition: AstNode;
}

export interface QuantifierNode {
  type: "Every" | "Exists" | "Count";
  var: string;
  range: { start: AstNode | number; end: AstNode | number };
  body: AstNode;
}

export interface AggregateNode {
  type: "Sum" | "Min" | "Max" | "AllUnique";
  target: AstNode | string;
}

export type SetNode =
  | {
      type: "NumericSet";
      start: number;
      end: number;
    }
  | {
      type: "DecartSet";
      dimensions: SetNode[];
    }
  | {
      type: "CombinationSet";
      length: number;
      element: SetNode;
    }
  | {
      type: "PermutationSet";
      length?: number;
      element: SetNode;
    }
  | {
      type: "UnionSet";
      sets: SetNode[];
    }
  | {
      type: "SubSet";
      min_length?: number;
      max_length?: number;
      element: SetNode;
    }
  | {
      type: "EnumerationList";
      values: unknown[];
    };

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
  sourceSet: SetNode;
  verifier: AstNode;
}
