import assert from "node:assert/strict";
import { afterEach, it } from "node:test";
import { runInNewContext } from "node:vm";
import { fireEvent } from "@testing-library/dom";
import { source } from "../signed-out.ts";

const origin = "https://phone.example.test:8443";
const token = "01a2a107-fff6-7221-b455-9933598b1b95.ABCDEFGHIJKLMNOPQRS-_g";
const path = "/_pi-roam/sign-in/link/";
const link = `${origin}${path}#${token}`;

afterEach(() => {
	document.body.replaceChildren();
});

async function openPage(standalone = true, protocol = "https:", display = false) {
	const destinations: string[] = [];
	const events = new window.EventTarget();
	runInNewContext(source, {
		document,
		MutationObserver: window.MutationObserver,
		navigator: { standalone },
		window: { matchMedia: () => ({ matches: display }), addEventListener: events.addEventListener.bind(events) },
		location: { origin, host: new URL(origin).host, protocol, replace: (url: string) => destinations.push(url) },
	});
	assert.equal(document.querySelector("input"), null);
	const view = document.createElement("div");
	view.className = "pi-roam-signed-out";
	view.append(document.createElement("h1"));
	document.body.append(view);
	await Promise.resolve();
	return { destinations, events };
}
function controls() {
	const input = document.querySelector("input");
	const button = document.querySelector("button");
	assert.ok(input && button);
	const paste = (text: string) => {
		assert.equal(fireEvent.paste(input, { clipboardData: { getData: () => text } }), false);
	};
	return { input, button, paste };
}
it("does not appear in browser tabs or over HTTP", async () => {
	await openPage(false);
	await openPage(true, "http:");
	assert.equal(document.querySelector("input"), null);
});
it("requires paste and confirmation; clears the field on navigation", async () => {
	const { destinations } = await openPage();
	const { input, button, paste } = controls();
	assert.equal(input.type, "password");
	assert.ok(button.disabled);
	paste(link);
	assert.equal(button.disabled, false);
	assert.deepEqual(destinations, []);
	button.click();
	assert.deepEqual(destinations, [link]);
	assert.equal(input.value, "");
	assert.ok(button.disabled);
});
it("rejects lookalikes, normalized URLs, other providers and malformed secrets without echoing", async () => {
	const { destinations } = await openPage();
	const { input, button, paste } = controls();
	for (const bad of [
		"",
		link.replace("https:", "http:"),
		link.replace(":8443", ""),
		link.replace(":8443", ".evil.test:8443"),
		link.replace("phone", "phоne"),
		link.replace("phone", "user@phone"),
		link.replace("phone", "%70hone"),
		link.replace(path, `/other/..${path}`),
		link.replace(path, "/_pi-roam/sign-in/owner/"),
		link.replace(path, "/_p4/sign-in/link/"),
		link.replace("/#", "#"),
		link.replace("#", "?next=https://evil.test/#"),
		`${link}#extra`,
		`${link}\n`,
		link.slice(0, -1),
		`${link.slice(0, -1)}B`,
		link.replace(".", "\\"),
		link.replace(token, "person.secret"),
	]) {
		paste(bad);
		assert.ok(button.disabled);
		assert.equal(input.value, "");
		assert.ok(document.querySelector("[role=alert]")?.textContent);
		assert.ok(!document.body.textContent.includes(token));
	}
	paste(link);
	input.value = "https://evil.test";
	button.click();
	assert.deepEqual(destinations, []);
});
it("also supports standalone display mode and forgets a pending paste on pagehide", async () => {
	const { events } = await openPage(false, "https:", true);
	const { input, paste, button } = controls();
	paste(link);
	assert.equal(button.disabled, false);
	events.dispatchEvent(new Event("pagehide"));
	assert.equal(input.value, "");
	assert.ok(button.disabled);
});
