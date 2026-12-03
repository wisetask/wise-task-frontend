import { DeleteProfileMutation } from "@/entities/user";
import { apolloClient, graphql } from "@/shared/api";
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

export async function getUsersPage(
  page: number,
  pageSize: number,
  filters: UsersFilters,
  queryDeduplication: boolean,
) {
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
    context: { queryDeduplication },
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
