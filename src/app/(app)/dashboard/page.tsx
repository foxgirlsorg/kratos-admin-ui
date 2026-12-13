"use client";

import { Add, Refresh, Settings } from "@mui/icons-material";
import { useMediaQuery } from "@mui/material";
import { BarChart } from "@mui/x-charts/BarChart";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ErrorState, LoadingState } from "@/components";
import { StatStrip } from "@/components/display";
import { PageHeader, ProtectedPage } from "@/components/layout";
import { Box, Button, Card, Chip, IconButton, Tooltip, Typography } from "@/components/ui";
import { useAnalytics } from "@/features/analytics/hooks";
import { UserRole } from "@/features/auth";
import { useFormatters } from "@/hooks";
import { tokens } from "@/theme";
import { parseError } from "@/utils/errors";

const day = (date: string) => new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" });

function Panel({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
	return (
		<Card sx={{ p: 2.5, border: "1px solid", borderColor: "divider", minWidth: 0 }}>
			<Box sx={{ display: "flex", justifyContent: "space-between", gap: 2, mb: 2 }}>
				<Typography component="h2" sx={{ fontSize: "0.9375rem", fontWeight: 600 }}>
					{title}
				</Typography>
				{note && <Typography sx={{ fontSize: "0.8125rem", color: "text.disabled" }}>{note}</Typography>}
			</Box>
			{children}
		</Card>
	);
}

function Daily({ data, label }: { data: { date: string; count: number }[]; label: string }) {
	const narrow = useMediaQuery("(max-width: 899px)");
	// Counted back from today, so the latest day is always labelled and labels never collide.
	const step = data.length > 10 ? (narrow ? 10 : 5) : narrow ? 2 : 1;
	// Headroom and a floor of 2 keep a scale on screen when there is only one of something.
	const max = Math.max(2, Math.ceil(Math.max(0, ...data.map((item) => item.count)) * 1.2));
	return (
		<BarChart
			height={200}
			margin={{ top: 12, right: 24, bottom: 0, left: 0 }}
			xAxis={[
				{
					scaleType: "band",
					data: data.map((item) => day(item.date)),
					disableTicks: true,
					tickLabelInterval: (_value, index) => (data.length - 1 - index) % step === 0,
				},
			]}
			yAxis={[{ min: 0, max, width: 32, disableLine: true, disableTicks: true, tickMinStep: 1 }]}
			series={[{ data: data.map((item) => item.count), color: tokens.data, label }]}
			grid={{ horizontal: true }}
			slotProps={{ legend: { sx: { display: "none" } } }}
		/>
	);
}

/** Label, count and a bar showing its share of the largest. */
function Shares({ rows, empty }: { rows: { label: string; value: number }[]; empty: string }) {
	const max = Math.max(1, ...rows.map((row) => row.value));
	if (!rows.length) return <Typography sx={{ color: "text.secondary", fontSize: "0.875rem" }}>{empty}</Typography>;
	return (
		<Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
			{rows.map((row) => (
				<Box key={row.label}>
					<Box sx={{ display: "flex", justifyContent: "space-between", gap: 2, fontSize: "0.875rem" }}>
						<Box sx={{ overflowWrap: "anywhere" }}>{row.label}</Box>
						<Box sx={{ color: "text.secondary" }}>{row.value}</Box>
					</Box>
					<Box sx={{ mt: 0.5, height: 4, borderRadius: 2, bgcolor: "action.selected" }}>
						<Box sx={{ width: `${(row.value / max) * 100}%`, height: 4, borderRadius: 2, bgcolor: tokens.data }} />
					</Box>
				</Box>
			))}
		</Box>
	);
}

function Health({ name, state }: { name: string; state?: string }) {
	return (
		<Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.875rem" }}>
			{name}
			<Chip variant="status" status={state === "healthy" ? "active" : "error"} label={state === "healthy" ? "Healthy" : state || "Unknown"} />
		</Box>
	);
}

export default function Dashboard() {
	const { identity, session, system, hydra, isLoading, isError, isHydraAvailable, refetchAll } = useAnalytics();
	const { formatNumber, formatDuration } = useFormatters();
	const router = useRouter();

	if (isLoading) {
		return <LoadingState variant="page" message="Loading overview..." />;
	}

	if (isError) {
		// Get the first error from any of the analytics queries
		const firstError = identity.error || session.error || system.error || hydra.error;
		const parsedError = parseError(firstError);

		return (
			<ProtectedPage requiredRole={UserRole.VIEWER}>
				<Box>
					<ErrorState
						variant="page"
						title={parsedError.title}
						message={parsedError.message}
						action={
							parsedError.canRetry
								? {
										label: "Retry",
										onClick: refetchAll,
										icon: <Refresh />,
									}
								: undefined
						}
						secondaryAction={
							parsedError.suggestSettings
								? {
										label: "Check Settings",
										onClick: () => router.push("/server"),
										icon: <Settings />,
									}
								: undefined
						}
					/>
				</Box>
			</ProtectedPage>
		);
	}

	const verified = identity.data?.verificationStatus.verified || 0;
	const accounts = verified + (identity.data?.verificationStatus.unverified || 0);

	return (
		<ProtectedPage requiredRole={UserRole.VIEWER}>
			<PageHeader
				title="Overview"
				actions={
					<>
						<Tooltip content="Refresh">
							<IconButton onClick={refetchAll} aria-label="Refresh data">
								<Refresh fontSize="small" />
							</IconButton>
						</Tooltip>
						<Button component={Link} href="/identities/create" startIcon={<Add />}>
							New account
						</Button>
					</>
				}
			/>

			<StatStrip
				items={[
					{
						label: "Accounts",
						value: formatNumber(identity.data?.totalIdentities || 0),
						note: `${identity.data?.newIdentitiesLast30Days || 0} new in 30 days`,
					},
					{
						label: "Active sessions",
						value: formatNumber(session.data?.activeSessions || 0),
						note: `${session.data?.sessionsLast7Days || 0} started in 7 days`,
					},
					{ label: "Verified email", value: `${verified} of ${accounts}`, note: `${accounts - verified} unverified` },
					isHydraAvailable
						? {
								label: "Services",
								value: formatNumber(hydra.data?.totalClients || 0),
								note: `${hydra.data?.publicClients || 0} public, ${hydra.data?.confidentialClients || 0} confidential`,
							}
						: { label: "Services", value: "-", note: "Hydra unavailable" },
				]}
			/>

			<Box
				sx={{
					mt: 2,
					display: "grid",
					gap: 2,
					gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 2fr) minmax(0, 1fr)" },
					alignItems: "stretch",
				}}
			>
				<Panel title="Sessions started" note="Last 7 days">
					<Daily data={session.data?.sessionsByDay || []} label="Sessions" />
				</Panel>
				<Panel title="Services status">
					<Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
						<Health name="Kratos" state={system.data?.systemHealth} />
						<Health name="Hydra" state={isHydraAvailable ? hydra.data?.systemHealth : "unavailable"} />
						<Box sx={{ display: "flex", justifyContent: "space-between", fontSize: "0.875rem" }}>
							Average session
							<Box sx={{ color: "text.secondary" }}>{formatDuration(session.data?.averageSessionDuration || 0)}</Box>
						</Box>
					</Box>
					{isHydraAvailable && (
						<Box sx={{ mt: 2.5 }}>
							<Typography component="h3" sx={{ mb: 1.5, fontSize: "0.8125rem", color: "text.disabled" }}>
								Grant types in use
							</Typography>
							<Shares
								rows={(hydra.data?.clientsByGrantType || []).map((item) => ({ label: item.grantType, value: item.count }))}
								empty="No services yet."
							/>
						</Box>
					)}
				</Panel>
				<Panel title="New accounts" note="Last 30 days">
					<Daily data={identity.data?.identitiesByDay || []} label="Accounts" />
				</Panel>
				<Panel title="Accounts by schema">
					<Shares
						rows={(identity.data?.identitiesBySchema || []).map((item) => ({ label: item.schema, value: item.count }))}
						empty="No accounts yet."
					/>
				</Panel>
			</Box>
		</ProtectedPage>
	);
}
