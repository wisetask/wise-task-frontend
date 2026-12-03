import { DeleteProfileMutation, GetProfileQuery, UpdateProfileMutation } from "@/entities/user";
import { apolloClient, graphql, type Role } from "@/shared/api";
import { nonEmptyTextFilters, type UsersFilters } from "../lib/usersQuery";

const GetAllProfilesQuery = graphql(`
  query GetAllProfiles($request: GetAllProfilesRequestInput!) {
    getAllProfiles(request: $request) {
      items {
        id
        email
        firstName
        lastName
        patronymic
        profileRole
      }
      pagination {
        page
        pageSize
        totalCount
        totalPages
        hasNext
        hasPrevious
      }
    }
  }
`);

export async function getUsersPage(page: number, pageSize: number, filters: UsersFilters) {
  const pagination = { page, pageSize };
  const filter: ReturnType<typeof nonEmptyTextFilters> & { profileRole?: UsersFilters["roles"] } =
    nonEmptyTextFilters(filters);
  if (filters.roles.length > 0) {
    filter.profileRole = filters.roles;
  }
  const request = Object.keys(filter).length > 0 ? { pagination, filter } : { pagination };

  const { data } = await apolloClient.query({
    query: GetAllProfilesQuery,
    variables: { request },
    fetchPolicy: "no-cache",
    context: { queryDeduplication: false },
  });
  return data.getAllProfiles;
}

export async function deleteUserProfile(id: string) {
  const { data } = await apolloClient.mutate({
    mutation: DeleteProfileMutation,
    variables: { id },
  });
  if (!data?.deleteProfile) {
    throw new Error("Missing deleteProfile result");
  }
}

export async function changeUserRole(id: string, role: Role) {
  const { data } = await apolloClient.query({
    query: GetProfileQuery,
    variables: { id },
    fetchPolicy: "no-cache",
    context: { queryDeduplication: false },
  });
  const profile = data?.getProfile;
  if (!profile) {
    throw new Error("Missing getProfile result");
  }
  if (profile.profileRole === role) {
    return;
  }

  const result = await apolloClient.mutate({
    mutation: UpdateProfileMutation,
    variables: {
      profile: {
        id,
        email: profile.email,
        firstName: profile.firstName,
        lastName: profile.lastName,
        patronymic: profile.patronymic,
        profileRole: role,
        profilePassword: "",
      },
    },
  });
  if (result.data?.updateProfile?.id !== id) {
    throw new Error("Missing updateProfile result for the target profile");
  }
}
