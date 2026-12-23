import type { Limit } from "./own.ts";

export function subscription(kind: string, method: string): boolean {
	return method === "oauth" && (kind === "pi.providers.openai" || kind === "pi.providers.openai-codex");
}

function record(value: unknown): Record<string, unknown> | undefined {
	return value !== null && typeof value === "object" ? (value as Record<string, unknown>) : undefined;
}

// Forward only the window metrics, never the rest of the account response.
export function limitsFrom(body: unknown): Limit[] {
	const limits = record(record(body)?.rate_limit);
	const result: Limit[] = [];
	for (const raw of [limits?.primary_window, limits?.secondary_window]) {
		const { limit_window_seconds: seconds, used_percent: used, reset_at: reset } = record(raw) ?? {};
		if (
			typeof seconds !== "number" ||
			!Number.isSafeInteger(seconds) ||
			seconds <= 0 ||
			typeof used !== "number" ||
			!Number.isFinite(used) ||
			used < 0 ||
			used > 100 ||
			typeof reset !== "number" ||
			!Number.isSafeInteger(reset) ||
			reset <= 0
		)
			continue;
		result.push({ seconds, used, reset });
	}
	return result;
}

export function windowName(seconds: number): string {
	if (seconds === 604800) return "Weekly";
	if (seconds === 86400) return "Daily";
	if (seconds % 86400 === 0) return `${seconds / 86400}d`;
	if (seconds % 3600 === 0) return `${seconds / 3600}h`;
	return `${seconds / 60}m`;
}
