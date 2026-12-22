// The menu on Markdown drawn by Pi Roam's own renderer, in jsdom.
import assert from "node:assert/strict";
import { afterEach, beforeEach, it } from "node:test";
import { Markdown } from "@earendil-works/elanor-markdown/react";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import { ids } from "@earendil-works/pi-roam/v1/testing";
import { type PageStandIns, pageStandIns } from "@earendil-works/pi-roam/v1/testing/page";
import { fireEvent, waitFor } from "@testing-library/dom";
import web from "../web.tsx";

const TABLE = [
	"| Name | Count |",
	"| --- | ---: |",
	"| **a** \\| b | `x` |",
	"| [site](https://example.com/) | ~~2~~ |",
].join("\n");
const QUOTE = [
	"First *line*",
	"",
	"- one",
	"- two",
	"  1. deep",
	"",
	"```",
	"const a = 1;",
	"",
	"b();",
	"```",
	"",
	"> inner",
].join("\n");
const quoted = QUOTE.split("\n")
	.map((line) => `> ${line}`)
	.join("\n");

let page: PageStandIns;
let copied: string | undefined;
beforeEach(async () => {
	copied = undefined;
	page = await pageStandIns(
		{
			tree: { workspace: ids.workspace("pi"), kind: ids.kind("pi.things.pi"), name: "Root", things: [] },
			builtIns: ["things"],
			facets: [{ name: "shaun.copy-block", facet: web }],
		},
		context,
	);
	Object.defineProperty(navigator, "clipboard", {
		configurable: true,
		value: {
			writeText: async (text: string) => {
				copied = text;
			},
		},
	});
	page.render(
		<div data-transcript-markdown="">
			<Markdown text={`${TABLE}\n\n${quoted}\n\nplain`} />
		</div>,
	);
});
afterEach(() => page.close(context));

/** Right-clicks `text` until the menu takes it (the page hold may still be mounting). */
async function openAt(text: string) {
	const element = await page.screen.findByText(text);
	await waitFor(() => assert.equal(fireEvent.contextMenu(element), false));
}

async function copyAt(text: string, item: string) {
	await openAt(text);
	await page.user.click(await page.screen.findByRole("menuitem", { name: item }));
	await waitFor(() => assert.ok(copied !== undefined));
}

it("copies a table as Markdown", async () => {
	await copyAt("Count", "Copy table");
	assert.equal(copied, TABLE);
	assert.deepEqual(page.errors, []);
});

it("copies a quote without its marks, blocks and nested quote kept", async () => {
	await copyAt("inner", "Copy quote");
	assert.equal(copied, QUOTE);
});

it("leaves links and other text to the browser's menu", async () => {
	await openAt("Count");
	await page.user.keyboard("{Escape}");
	await waitFor(() => assert.ok(page.screen.queryByRole("menuitem") === null));
	assert.equal(fireEvent.contextMenu(await page.screen.findByText("site")), true);
	assert.equal(fireEvent.contextMenu(await page.screen.findByText("plain")), true);
	assert.ok(page.screen.queryByRole("menuitem") === null);
});
