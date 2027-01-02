import type { OperationVariables, TypedDocumentNode, Unmasked } from "@apollo/client/core";
import { apolloClient } from "./client";

export type QueryData<TQuery> =
  TQuery extends TypedDocumentNode<infer TData, infer TVariables>
    ? TVariables extends OperationVariables
      ? Unmasked<TData>
      : never
    : never;

export function readCached<TData, TVariables extends OperationVariables>(
  query: TypedDocumentNode<TData, TVariables>,
  variables: TVariables,
): TData | null {
  try {
    return apolloClient.readQuery<TData, TVariables>({ query, variables }) as TData | null;
  } catch {
    return null;
  }
}
