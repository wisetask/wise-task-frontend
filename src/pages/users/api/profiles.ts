import { apolloClient, graphql } from "@/shared/api";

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

export async function getUsersPage(page: number, pageSize: number) {
  const { data } = await apolloClient.query({
    query: GetAllProfilesQuery,
    variables: { request: { pagination: { page, pageSize } } },
    fetchPolicy: "no-cache",
    context: { queryDeduplication: false },
  });
  return data.getAllProfiles;
}
