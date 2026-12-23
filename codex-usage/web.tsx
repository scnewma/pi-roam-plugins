import { defineFacet, type SessionId } from "@earendil-works/pi-roam/v1";
import type { ProviderId } from "@earendil-works/pi-roam/v1/providers";
import {
	type Access,
	Components,
	componentOf,
	Popover,
	useAction,
	useHeld,
	usePopup,
} from "@earendil-works/pi-roam/v1/web";
import { ComposerFooterView, type ComposerFooterViewProps } from "@earendil-works/pi-roam/v1/web/transcript";
import { isValidElement, useEffect, useState } from "react";
import { windowName } from "./limits.ts";
import { type Limit, type Reading, Usage } from "./own.ts";
import styles from "./ring.module.css";

export default defineFacet((_host, self) => {
	self.contribute(Components, [componentOf(ComposerFooterView, Footer, { replaces: true })]);
});

function Footer(props: ComposerFooterViewProps) {
	const { BuiltIn, pickers, figures } = props;
	// The footer token supplies elements, not the choice itself. Fall back if the picker shape changes.
	const picker = isValidElement<{ session?: SessionId; value?: { provider?: ProviderId } }>(pickers)
		? pickers.props
		: undefined;
	const session = picker?.session;
	const provider = picker?.value?.provider;
	if (typeof session !== "string" || typeof provider !== "string") return <BuiltIn {...props} />;
	return (
		<BuiltIn
			{...props}
			figures={
				<>
					<Badge key={`${session}:${provider}`} session={session} provider={provider} />
					{figures}
				</>
			}
		/>
	);
}

function Badge({ session, provider }: { session: SessionId; provider: ProviderId }) {
	const hold = useHeld(Usage, { session }, []);
	const reader = hold.kind === "ready" ? hold.held.can.configure : undefined;
	return reader ? <Meter reader={reader} provider={provider} /> : null;
}

function Meter({ reader, provider }: { reader: Access<typeof Usage, "configure">; provider: ProviderId }) {
	const { overlap } = useAction(reader);
	const [limits, setLimits] = useState<Reading>([]);
	useEffect(() => {
		let active = true;
		const refresh = async () => {
			const answer = await overlap((ctx) => reader.read({ provider }, ctx));
			if (active) setLimits(answer.kind === "done" ? answer.value : []);
		};
		void refresh();
		const visibleRefresh = () => {
			if (!document.hidden) void refresh();
		};
		const timer = setInterval(visibleRefresh, 60000);
		document.addEventListener("visibilitychange", visibleRefresh);
		return () => {
			active = false;
			clearInterval(timer);
			document.removeEventListener("visibilitychange", visibleRefresh);
		};
	}, [reader, provider, overlap]);
	if (limits === "unavailable")
		return (
			<a
				href="https://chatgpt.com/settings/usage"
				target="_blank"
				rel="noopener noreferrer"
				title="Inline limits unavailable. Open ChatGPT usage in a new tab."
			>
				ChatGPT usage ↗
			</a>
		);
	if (!limits.length) return null;
	return <Ring limits={limits} />;
}

function remaining(w: Limit) {
	return 100 - w.used;
}
function summary(w: Limit) {
	const name = w.seconds === 18000 ? "5-hour" : windowName(w.seconds);
	return `${name} limit · ${Math.round(remaining(w))}% remaining`;
}

function Ring({ limits }: { limits: Limit[] }) {
	const popup = usePopup();
	const ordered = [...limits].sort((a, b) => a.seconds - b.seconds);
	const top = ordered.find((w) => w.seconds < 604800);
	const bottom = ordered.find((w) => w.seconds >= 604800) ?? ordered[1];
	return (
		<Popover.Root popup={popup}>
			<Popover.Trigger
				className={styles.trigger}
				openOnHover
				aria-label={`Codex: ${ordered.map(summary).join(", ")}`}
			>
				<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
					<Arc d="M2.2 10 A10 10 0 0 1 21.8 10" limit={top} />
					<Arc d="M2.2 14 A10 10 0 0 0 21.8 14" limit={bottom} />
					<rect
						x="8.7"
						y="8.7"
						width="6.6"
						height="6.6"
						rx="1.4"
						transform="rotate(45 12 12)"
						fill="currentColor"
						opacity=".5"
					/>
				</svg>
			</Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner side="top" sideOffset={5}>
					<Popover.Popup>
						<div className={styles.detail}>
							{ordered.map((w) => (
								<div key={w.seconds}>
									{summary(w)}
									<div className={styles.reset}>
										Resets{" "}
										{new Date(w.reset * 1000).toLocaleString(undefined, {
											weekday: "short",
											hour: "numeric",
											minute: "2-digit",
										})}
									</div>
								</div>
							))}
						</div>
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	);
}

function Arc({ d, limit }: { d: string; limit: Limit | undefined }) {
	return (
		<g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
			<path d={d} opacity={limit ? 0.24 : 0.09} />
			{limit && remaining(limit) > 0 && <path d={d} pathLength="100" strokeDasharray={`${remaining(limit)} 100`} />}
		</g>
	);
}
