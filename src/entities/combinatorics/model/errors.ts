export class AstEvaluationError extends Error {
  constructor(
    message: string,
    readonly node?: unknown,
  ) {
    super(message);
    this.name = "AstEvaluationError";
  }
}

export class XmlParsingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "XmlParsingError";
  }
}
