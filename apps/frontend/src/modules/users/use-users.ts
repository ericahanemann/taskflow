import { useQuery } from "@tanstack/react-query";
import {
  usersService,
  type ListUsersParams,
  type ListUsersResponse,
} from "./users.service";

const USERS_QUERY_KEY = ["users"] as const;

export function useUsersForAssignee(params?: ListUsersParams) {
  return useQuery<ListUsersResponse>({
    queryKey: [...USERS_QUERY_KEY, params],
    queryFn: () => usersService.list(params),
    staleTime: 60_000,
  });
}
