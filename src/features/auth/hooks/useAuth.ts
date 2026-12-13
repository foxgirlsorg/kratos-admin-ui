import { create } from "zustand";
import { withBase } from "@/lib/base-path";
import { type AuthUser, UserRole } from "../types";

// Access is decided on the server (src/proxy.ts). This store only mirrors who got in.
interface AuthStoreState {
	user: AuthUser | null;
	publicUrl: string;
	signOutPath: string;
	brand: string;
	isLoading: boolean;
	load: () => Promise<void>;
	logout: () => Promise<void>;
}

export const useAuthStore = create<AuthStoreState>()((set, get) => ({
	user: null,
	publicUrl: "",
	signOutPath: "",
	brand: "",
	isLoading: true,

	load: async () => {
		const response = await fetch(withBase("/api/me"), { cache: "no-store" });
		if (!response.ok) {
			set({ user: null, isLoading: false });
			return;
		}
		const me = await response.json();
		set({ user: { ...me, role: UserRole.ADMIN }, publicUrl: me.publicUrl, signOutPath: me.signOutPath, brand: me.brand, isLoading: false });
	},

	logout: async () => {
		if (get().signOutPath) {
			window.location.assign(withBase(get().signOutPath));
			return;
		}
		const response = await fetch(`${get().publicUrl}/self-service/logout/browser`, { headers: { accept: "application/json" } });
		const flow = response.ok ? await response.json() : null;
		window.location.assign(flow?.logout_url || `${get().publicUrl}/login`);
	},
}));

export const useUser = () => useAuthStore((state) => state.user);
export const useIsAuthenticated = () => useAuthStore((state) => !!state.user);
export const useIsAuthLoading = () => useAuthStore((state) => state.isLoading);
export const useLogout = () => useAuthStore((state) => state.logout);
export const useHasPermission = () => {
	const user = useUser();
	return (_requiredRole: UserRole) => !!user;
};

export type { AuthUser } from "../types";
export { UserRole } from "../types";
