import assert from "node:assert/strict";
import { it } from "node:test";
import { allow, constant, BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import { ids } from "@earendil-works/pi-roam/v1/testing";
import { pageStandIns } from "@earendil-works/pi-roam/v1/testing/page";
import { ComposerFooterView } from "@earendil-works/pi-roam/v1/web/transcript";
import { limitsFrom, subscription, windowName } from "../limits.ts";
import { Usage } from "../own.ts";
import web from "../web.tsx";

it("only uses OpenAI subscription logins", () => {
	for (const kind of ["pi.providers.openai", "pi.providers.openai-codex"]) {
		assert.ok(subscription(kind, "oauth"));
		assert.ok(!subscription(kind, "api_key"));
	}
	assert.ok(!subscription("pi.providers.compatible", "oauth"));
});
const primary = { used_percent: 24, limit_window_seconds: 18000, reset_at: 1800000000 };
const weekly = { ...primary, used_percent: 0, limit_window_seconds: 604800 };
it("keeps valid windows independently and drops other account fields", () => {
	assert.deepEqual(limitsFrom({ rate_limit: null }), []);
	assert.deepEqual(
		limitsFrom({ rate_limit: { primary_window: { ...primary, used_percent: "0" }, secondary_window: null } }),
		[],
	);
	assert.deepEqual(limitsFrom({ rate_limit: { primary_window: primary }, credits: { balance: 100 } }), [
		{ seconds: 18000, used: 24, reset: 1800000000 },
	]);
	assert.equal(windowName(86400), "Daily");
	assert.equal(windowName(18000), "5h");
});

it("adds usage and reset times without replacing the existing figures", async () => {
	const session = ids.session("sample");
	const page = await pageStandIns(
		{
			tree: { workspace: ids.workspace("pi"), kind: ids.kind("pi.things.pi"), name: "Root", things: [] },
			builtIns: ["things"],
			facets: [{ name: "shaun.codex-usage", facet: web }],
			serve: [
				{
					session,
					serve: (host) =>
						host.serve(
							Usage,
							() => ({
								read: async ({ provider }) =>
									provider === "test"
										? limitsFrom({ rate_limit: { primary_window: primary, secondary_window: weekly } })
										: [],
							}),
							{ admit: () => constant(allow({ granted: ["configure"] })) },
						),
				},
			],
		},
		context,
	);
	try {
		const Picker = (_props: { session: string; value: { provider: string } }) => <span>Picker</span>;
		page.render(
			<ComposerFooterView
				BuiltIn={({ figures, pickers, location }) => (
					<>
						{pickers}
						{location}
						{figures}
					</>
				)}
				pickers={<Picker session={session} value={{ provider: "test" }} />}
				location={null}
				figures={<span>Context</span>}
			/>,
		);
		const badge = await page.screen.findByRole("button", {
			name: "Codex: 5-hour limit · 76% remaining, Weekly limit · 100% remaining",
		});
		assert.deepEqual(
			[...badge.querySelectorAll("[stroke-dasharray]")].map((p) => p.getAttribute("stroke-dasharray")),
			["76 100", "100 100"],
		);
		await page.user.click(badge);
		await page.screen.findByText("Weekly limit · 100% remaining");
		assert.equal(page.screen.getAllByText(/^Resets /).length, 2);
		assert.ok(page.screen.getByText("Context"));
		assert.ok(page.screen.getByText("Picker"));
	} finally {
		await page.close(context);
	}
});
