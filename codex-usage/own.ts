import { arr, int, lit, method, num, obj, Session, SessionId, type Static, union } from "@earendil-works/pi-roam/v1";
import { ProviderId } from "@earendil-works/pi-roam/v1/providers";
import { codexUsage } from "./plugin.ts";

const Limit = obj({ seconds: int(), used: num(), reset: int() });
export type Limit = Static<typeof Limit>;
const Reading = union([arr(Limit), lit("unavailable")]);
export type Reading = Static<typeof Reading>;
export const Usage = codexUsage.remote("usage", {
	version: 1,
	params: { session: SessionId },
	hostAddress: ({ session }) => Session({ session }),
	admission: obj({}),
	methods: { read: method(obj({ provider: ProviderId }), Reading) },
	ticks: { configure: { gives: ["read"] } },
});
