"use client";

import type { ReactNode } from "react";
import { SettingsInitializer } from "@/components/SettingsInitializer";
import { AuthProvider } from "./AuthProvider";
import { QueryProvider } from "./QueryProvider";

interface ProvidersProps {
	children: ReactNode;
}

/**
 * Combines all application providers in the correct order
 */
export default function Providers({ children }: ProvidersProps) {
	return (
		<QueryProvider>
			<AuthProvider>
				<SettingsInitializer />
				{children}
			</AuthProvider>
		</QueryProvider>
	);
}
