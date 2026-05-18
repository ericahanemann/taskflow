import { api } from "@/lib/api";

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

export interface ListUsersResponse {
  data: UserListItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export const usersService = {
  async list(params?: ListUsersParams): Promise<ListUsersResponse> {
    const response = await api.get<ListUsersResponse>("/users", { params });
    return response.data;
  },
};
