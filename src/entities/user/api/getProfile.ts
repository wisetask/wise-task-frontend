import { graphql } from "@/shared/api";

export const GetProfileQuery = graphql(`
  query GetProfile($id: ID!) {
    getProfile(id: $id) {
      email
      firstName
      lastName
      patronymic
      profileRole
    }
  }
`);
