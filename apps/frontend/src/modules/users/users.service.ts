import { api } from "@/lib/api";

/**
 * @interface UserListItem
 * @description User object returned in user list endpoint
 */
export interface UserListItem {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface ListUsersParams {
  search?: string;
  page?: number;
  limit?: number;
}

/**
 * @interface ListUsersResponse
 * @description Paginated user list response
 */
export interface ListUsersResponse {
  data: UserListItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

/**
 * @service usersService
 * @description API client for user-related operations (primarily used for assignee selection)
 */
export const usersService = {
  async list(params?: ListUsersParams): Promise<ListUsersResponse> {
    const response = await api.get<ListUsersResponse>("/users", { params });
    return response.data;
  },
};
