// A drawn table or block quote back as Markdown. The page keeps no source per block, so equal spellings come out as one
// (`__bold__` as `**bold**`), and escapes are gone but a cell's pipes.

const BLOCKS =
	"p, h1, h2, h3, h4, h5, h6, ul, ol, blockquote, table, pre, hr, details, [data-code-snippet], [data-tex^='$$']";

/** Table `table` as a Markdown table: a row per line, the columns' alignment kept. */
export function tableMarkdown(table: HTMLTableElement): string {
	const rows = [...table.rows].map((row) => [...row.cells]);
	const width = Math.max(0, ...rows.map((row) => row.length));
	const line = (cells: readonly string[]) =>
		`| ${Array.from({ length: width }, (_, at) => cells[at] ?? "").join(" | ")} |`;
	const texts = (row: readonly HTMLTableCellElement[]) => row.map(cellMarkdown);
	const headed = table.tHead !== null && table.tHead.rows.length > 0;
	const head = headed ? rows[0]! : [];
	const rules = Array.from({ length: width }, (_, at) => ruleOf(rows[0]?.[at]));
	return [line(texts(head)), line(rules), ...rows.slice(headed ? 1 : 0).map((row) => line(texts(row)))].join("\n");
}

/** Quote `quote`'s content as Markdown, without its own `>` marks (a quote inside it keeps its). */
export function quoteMarkdown(quote: Element): string {
	return blocksMarkdown(quote);
}

function ruleOf(cell: HTMLTableCellElement | undefined): string {
	const align = cell?.dataset.align;
	return align === "center" ? ":---:" : align === "end" || align === "right" ? "---:" : "---";
}

function cellMarkdown(cell: HTMLTableCellElement): string {
	return inlineMarkdown(cell.childNodes).replaceAll("|", "\\|").replaceAll("\n", "<br>");
}

/** The blocks in `parent`, a blank line between them; text between blocks is a block of its own. */
function blocksMarkdown(parent: Element, between = "\n\n"): string {
	const parts: string[] = [];
	let run: ChildNode[] = [];
	const endRun = () => {
		const text = inlineMarkdown(run);
		if (text !== "") parts.push(text);
		run = [];
	};
	for (const node of parent.childNodes) {
		if (!(node instanceof Element) || !(node.matches(BLOCKS) || node.querySelector(BLOCKS) !== null)) {
			run.push(node);
			continue;
		}
		endRun();
		const text = blockMarkdown(node);
		if (text !== "") parts.push(text);
	}
	endRun();
	return parts.join(between);
}

function blockMarkdown(block: Element): string {
	if (block instanceof HTMLTableElement) return tableMarkdown(block);
	if (block.matches("[data-tex]")) return block.getAttribute("data-tex")!;
	if (block.matches("[data-code-snippet], pre")) {
		const code = (block.querySelector("code") ?? block).textContent.replace(/\n$/, "");
		const fence = "`".repeat(Math.max(3, longestTicks(code) + 1));
		return `${fence}\n${code}\n${fence}`;
	}
	const tag = block.tagName;
	if (/^H[1-6]$/.test(tag)) return `${"#".repeat(Number(tag[1]))} ${inlineMarkdown(block.childNodes)}`;
	if (tag === "P") return inlineMarkdown(block.childNodes);
	if (tag === "HR") return "---";
	if (tag === "BLOCKQUOTE") return prefixed(blocksMarkdown(block), "> ", "> ");
	if (tag === "UL" || tag === "OL") return listMarkdown(block);
	return blocksMarkdown(block);
}

function listMarkdown(list: Element): string {
	const start = list instanceof HTMLOListElement ? list.start : undefined;
	return [...list.children]
		.filter((item) => item.tagName === "LI")
		.map((item, at) => {
			const mark = start === undefined ? "- " : `${start + at}. `;
			// A task's checkbox, its own and not a nested item's.
			const box = [...item.children].find((child) => child.matches("[role=checkbox]"));
			const task = box === undefined ? "" : box.getAttribute("aria-checked") === "true" ? "[x] " : "[ ] ";
			const loose = item.querySelector(":scope > p + p") !== null;
			return prefixed(task + blocksMarkdown(item, loose ? "\n\n" : "\n"), mark, " ".repeat(mark.length));
		})
		.join("\n");
}

/** `text` with `first` before its first line and `rest` before the others; no spaces left on an empty line. */
function prefixed(text: string, first: string, rest: string): string {
	return text
		.split("\n")
		.map((line, at) => (at === 0 ? first : rest) + line)
		.map((line) => line.trimEnd())
		.join("\n");
}

function inlineMarkdown(nodes: Iterable<ChildNode>): string {
	return [...nodes]
		.map(inlineNode)
		.join("")
		.replace(/ *\n */g, "\n")
		.trim();
}

function inlineNode(node: ChildNode): string {
	if (node instanceof Text) return node.data.replace(/\s+/g, " ");
	if (!(node instanceof Element)) return "";
	const tex = node.getAttribute("data-tex");
	if (tex !== null) return tex;
	if (node.matches("[data-mention-copy], [data-chip-kind]")) return chipMarkdown(node);
	const inner = () => [...node.childNodes].map(inlineNode).join("");
	switch (node.tagName) {
		case "BR":
			return "\n";
		case "STRONG":
		case "B":
			return marked(inner(), "**");
		case "EM":
		case "I":
			return marked(inner(), "*");
		case "DEL":
		case "S":
			return marked(inner(), "~~");
		case "CODE":
			return codeSpan(node.textContent);
		case "A":
			return linkMarkdown(inner(), node.getAttribute("href"));
		case "IMG":
			return `![${node.getAttribute("alt") ?? ""}](${node.getAttribute("src") ?? ""})`;
		case "BUTTON":
		case "INPUT":
		case "SVG":
		case "svg":
			return "";
		default:
			return node.matches("[role=checkbox]") ? "" : inner();
	}
}

/** A mention: a file's as its path in code, as answers write it; another's as its `@label`. */
function chipMarkdown(chip: Element): string {
	const said = chip.querySelector("[data-file-chip=said]")?.textContent;
	return said === undefined ? chip.textContent.trim() : codeSpan(said.replace(/^@/, ""));
}

/** `text` between `mark`s, its outer spaces outside them (`** a**` is not bold). */
function marked(text: string, mark: string): string {
	const words = text.trim();
	return words === "" ? text : text.replace(words, () => mark + words + mark);
}

function linkMarkdown(words: string, href: string | null): string {
	return href === null || href === words || href === `mailto:${words}` ? words : `[${words}](${href})`;
}

function codeSpan(code: string): string {
	const ticks = "`".repeat(longestTicks(code) + 1);
	const space = code.startsWith("`") || code.endsWith("`") ? " " : "";
	return ticks + space + code + space + ticks;
}

function longestTicks(code: string): number {
	return Math.max(0, ...[...code.matchAll(/`+/g)].map(([run]) => run.length));
}
