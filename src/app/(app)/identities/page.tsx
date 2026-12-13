"use client";

import { lazy, Suspense } from "react";
import { PageHeader } from "@/components/layout";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Box } from "@/components/ui";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { UserRole } from "@/features/auth";
import { ProtectedRoute } from "@/features/auth/components/ProtectedRoute";

const IdentitiesTable = lazy(() => import("@/features/identities/components/IdentitiesTable"));

export default function IdentitiesPage() {
	return (
		<ProtectedRoute requiredRole={UserRole.ADMIN}>
			<AdminLayout>
				<Box>
					<PageHeader title="Identities" subtitle="Manage user identities in your Kratos instance" />
					<Suspense fallback={<LoadingSkeleton variant="page" />}>
						<IdentitiesTable />
					</Suspense>
				</Box>
			</AdminLayout>
		</ProtectedRoute>
	);
}
