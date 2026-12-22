// Right-click on a table or a block quote in a transcript: a menu that copies it as Markdown. One listener for the page,
// from a page hold: nothing is put into the transcript's own elements, which React owns.

import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { Menu, pageHold, useMessages, usePopup } from "@earendil-works/pi-roam/v1/web";
import { useEffect, useState } from "react";
import { messages } from "./messages.ts";
import { quoteMarkdown, tableMarkdown } from "./to-markdown.ts";

/** How long the menu says "Copied" before it closes. */
const COPIED_MS = 600;

type Block = { readonly kind: "table" | "quote"; readonly markdown: string };
/** What was right-clicked: its blocks, read then (a streaming answer goes on changing), and where. */
type Shown = { readonly blocks: readonly Block[]; readonly anchor: { getBoundingClientRect(): DOMRect } };
type Outcome = { readonly kind: Block["kind"]; readonly copied: boolean };

export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	pageHold(self, CopyBlockHold);
});

function CopyBlockHold() {
	const { t } = useMessages(messages);
	const popup = usePopup();
	const { open, onOpenChange } = popup;
	const [shown, setShown] = useState<Shown>();
	const [outcome, setOutcome] = useState<Outcome>();

	useEffect(() => {
		// Whether text was selected before the press: on a Mac the right-click itself selects the word under it.
		let selected = false;
		const press = () => {
			selected = getSelection()?.isCollapsed === false;
		};
		const menu = (event: MouseEvent) => {
			const inSelection = selected && selectionHolds(event.target);
			if (event.defaultPrevented || event.shiftKey || inSelection) return;
			const blocks = blocksAt(event.target);
			if (blocks.length === 0) return;
			event.preventDefault();
			const at = new DOMRect(event.clientX, event.clientY, 0, 0);
			setOutcome(undefined);
			setShown({ blocks, anchor: { getBoundingClientRect: () => at } });
			onOpenChange(true);
		};
		document.addEventListener("pointerdown", press, true);
		document.addEventListener("contextmenu", menu);
		return () => {
			document.removeEventListener("pointerdown", press, true);
			document.removeEventListener("contextmenu", menu);
		};
	}, [onOpenChange]);

	const copied = open && outcome?.copied === true;
	useEffect(() => {
		if (!copied) return;
		const timer = setTimeout(() => onOpenChange(false), COPIED_MS);
		return () => clearTimeout(timer);
	}, [copied, onOpenChange]);

	const copy = ({ kind, markdown }: Block) =>
		navigator.clipboard.writeText(markdown).then(
			() => setOutcome({ kind, copied: true }),
			() => setOutcome({ kind, copied: false }),
		);

	if (shown === undefined) return null;
	return (
		<Menu.Root popup={popup}>
			<Menu.Portal>
				<Menu.Positioner align="start" anchor={shown.anchor} side="bottom" sideOffset={4}>
					<Menu.Popup data-copy-block-menu="">
						{shown.blocks.map((block) => (
							<Menu.Item closeOnClick={false} key={block.kind} onClick={() => void copy(block)}>
								{outcome?.kind === block.kind
									? t(outcome.copied ? "copied" : "failed")
									: t(block.kind === "table" ? "copyTable" : "copyQuote")}
							</Menu.Item>
						))}
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	);
}

/** The table and the outermost quote around `target` in a transcript's Markdown; none on a link or a picture. */
function blocksAt(target: EventTarget | null): readonly Block[] {
	if (!(target instanceof Element)) return [];
	const root = target.closest("[data-transcript-markdown]");
	if (root === null || target.closest("a[href], img") !== null) return [];
	const blocks: Block[] = [];
	const table = target.closest("table");
	if (table !== null && root.contains(table)) blocks.push({ kind: "table", markdown: tableMarkdown(table) });
	let quote: Element | undefined;
	for (let at: Element | null = target; at !== null && at !== root; at = at.parentElement)
		if (at.tagName === "BLOCKQUOTE") quote = at;
	if (quote !== undefined) blocks.push({ kind: "quote", markdown: quoteMarkdown(quote) });
	return blocks;
}

/** Whether the page's selection reaches into `target`. */
function selectionHolds(target: EventTarget | null): boolean {
	const selection = getSelection();
	return target instanceof Node && selection !== null && selection.containsNode(target, true);
}
