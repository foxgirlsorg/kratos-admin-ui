import { useEffect } from "react";
import { create } from "zustand";
import { withBase } from "@/lib/base-path";

// Service addresses are fixed on the server, so the only thing to learn here is whether Hydra is in use.
export interface SettingsStoreState {
	hydraEnabled: boolean;
	isReady: boolean;
	initialize: () => Promise<void>;
}

export const useSettingsStore = create<SettingsStoreState>()((set, get) => ({
	hydraEnabled: true,
	isReady: false,
	initialize: async () => {
		if (get().isReady) return;
		const response = await fetch(withBase("/api/config"));
		const config = response.ok ? await response.json() : {};
		set({ hydraEnabled: config.hydraEnabled ?? true, isReady: true });
	},
}));

export const useSettingsReady = () => {
	const isReady = useSettingsStore((state) => state.isReady);
	const initialize = useSettingsStore((state) => state.initialize);
	useEffect(() => {
		initialize();
	}, [initialize]);
	return isReady;
};

export const useHydraEnabled = () => useSettingsStore((state) => state.hydraEnabled);
export const useIsOryNetwork = () => false;
export const useSettingsLoaded = () => useSettingsStore((state) => state.isReady);
