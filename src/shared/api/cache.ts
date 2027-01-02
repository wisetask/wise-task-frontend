import { InMemoryCache } from "@apollo/client/core";
import { possibleTypes } from "./possibleTypes";

export function createCache(): InMemoryCache {
  return new InMemoryCache({
    possibleTypes,
    typePolicies: {
      Vertex: { keyFields: false },
    },
  });
}
