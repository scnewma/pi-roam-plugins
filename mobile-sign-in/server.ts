import { contribute, defineFacet } from "@earendil-works/pi-roam/v1";
import { PageHeadScripts } from "@earendil-works/pi-roam/v1/server";
import { mobileSignInPlugin } from "./plugin.ts";
import { source } from "./signed-out.ts";

export default defineFacet((host) => {
	contribute(host, mobileSignInPlugin.id("signed-out"), (self) => {
		self.contribute(PageHeadScripts, { source, when: "signedOut" });
	});
});
