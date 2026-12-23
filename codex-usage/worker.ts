import { defineFacet, until } from "@earendil-works/pi-roam/v1";
import { ModelProvider } from "@earendil-works/pi-roam/v1/providers";
import { admitBySessionAccess } from "@earendil-works/pi-roam/v1/worker";
import {
	HeldThings,
	type InterfaceHeld,
	interfaceSlot,
	SessionSettings,
} from "@earendil-works/pi-roam/v1/worker/harness";
import { limitsFrom, subscription } from "./limits.ts";
import { type Reading, Usage } from "./own.ts";

export default defineFacet((host) => {
	const cache = new WeakMap<object, { until: number; result: Promise<Reading> }>();
	host.serve(
		Usage,
		(_params, _principal, _admitted, self) => {
			const holding = self.registry(HeldThings);
			const settings = self.registry(SessionSettings);
			return {
				read: async ({ provider }, ctx) => {
					// A freshly started worker may still be loading the session and its provider grants.
					await until(settings, (value) => value !== undefined, ctx);
					await until(holding, (value) => value !== undefined, ctx);
					const session = settings.value;
					if (!session?.known || session.ended) return [];
					if (
						session.model?.provider !== provider &&
						!Array.from(session.conversations.values()).some((c) => c.model?.provider === provider)
					)
						return [];
					// Built-in registry contributions use the short plugin name, not the manifest ID pi.providers.
					const slot = interfaceSlot(ModelProvider.name, "providers");
					const providers = holding.value?.things.get(slot) as unknown as
						| readonly InterfaceHeld<typeof ModelProvider>[]
						| undefined;
					const held = providers?.find((item) => item.thing === provider);
					if (!held?.granted.has("use") || held.ref.state.value.kind !== "live") return [];
					const { ref, kind } = held;
					const info = ref.info.value;
					const authorize = ref.authorize;
					if (!authorize || !subscription(kind, info.method) || info.status !== "signedIn") return [];
					// Direct ChatGPT tokens target api.openai.com, not the Codex usage endpoint.
					if (kind === "pi.providers.openai") return "unavailable";
					const previous = cache.get(ref);
					if (previous && previous.until > Date.now()) return previous.result;
					const load = async (): Promise<Reading> => {
						const { auth } = await authorize({}, ctx);
						if (!auth.apiKey) return "unavailable";
						const response = await fetch("https://chatgpt.com/backend-api/wham/usage", {
							headers: { Authorization: `Bearer ${auth.apiKey}` },
							redirect: "error",
							signal: AbortSignal.timeout(10000),
						});
						const limits = response.ok ? limitsFrom(await response.json()) : [];
						return limits.length ? limits : "unavailable";
					};
					const result = load().catch(() => "unavailable" as const);
					cache.set(ref, { until: Date.now() + 45000, result });
					return result;
				},
			};
		},
		{ admit: admitBySessionAccess(Usage) },
	);
});
