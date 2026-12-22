// The menu's texts.
import { copyBlockPlugin } from "./plugin.ts";

export const messages = copyBlockPlugin.messages({
	en: {
		copyTable: "Copy table",
		copyQuote: "Copy quote",
		copied: "Copied",
		failed: "Couldn't copy",
	},
});
