import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { withBase } from "@/lib/base-path";

export interface RoleData {
	adminRole: string;
	roles: { name: string; description: string }[];
	identities: { id: string; label: string; picture: string; email: string; active: boolean; roles: string[] }[];
}

export async function call<T>(path: string, method = "GET", body?: unknown): Promise<T> {
	const response = await fetch(withBase(path), {
		method,
		headers: body instanceof FormData || body === undefined ? undefined : { "content-type": "application/json" },
		body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body),
		cache: "no-store",
	});
	const data = await response.json().catch(() => ({}));
	if (!response.ok) throw new Error(data.error?.message || data.error || `Request failed (${response.status})`);
	return data as T;
}

export const useRoles = () => useQuery({ queryKey: ["roles"], queryFn: () => call<RoleData>("/api/roles") });

export function useRoleChange() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ method, body, query = "" }: { method: "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown; query?: string }) =>
			call(`/api/roles${query}`, method, body),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["roles"] });
			queryClient.invalidateQueries({ queryKey: ["identity"] });
		},
	});
}
