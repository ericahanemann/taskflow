import { useQuery } from "@tanstack/react-query";
import {
  usersService,
  type ListUsersParams,
  type ListUsersResponse,
} from "./users.service";

const USERS_QUERY_KEY = ["users"] as const;

/**
 * @hook useUsersForAssignee
 * @description Fetches user list for assignee selection dropdown. Data considered fresh for 60 seconds.
 */
export function useUsersForAssignee(params?: ListUsersParams) {
  return useQuery<ListUsersResponse>({
    queryKey: [...USERS_QUERY_KEY, params],
    queryFn: () => usersService.list(params),
    staleTime: 60_000,
  });
}
