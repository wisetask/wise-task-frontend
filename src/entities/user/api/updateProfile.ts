import { graphql } from "@/shared/api";

export const UpdateProfileMutation = graphql(`
  mutation UpdateProfile($profile: ProfileInput!) {
    updateProfile(profile: $profile) {
      id
    }
  }
`);
