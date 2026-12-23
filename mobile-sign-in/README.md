# Mobile sign-in

Use a fresh Pi device link inside the Home Screen app, where there's no address bar. Scanning a QR code opens
Safari instead, and a Safari sign-in may not carry over to the app.

## Test on iPhone

1. After the plugin is enabled and applied, fully close Pi and launch it from the Home Screen over HTTPS.
   Check for **Device link** below **Signed out**. An ordinary Safari tab should not show the field.
2. Long-press the field and paste `https://example.invalid/`. You should stay signed out, see a hint and have
   **Sign in here** disabled. Don't test with somebody else's link.
3. In signed-in Safari at the exact same Pi address, open **Your settings → Sign-ins and security → Sign in
   another device**. Use **Copy** on a fresh link you made yourself. Don't open it, share it or scan its QR code.
   If Pi generates a different host or port, stop: the helper won't accept it. Don't rewrite the link.
4. Switch back to the Home Screen app, long-press the field, choose **Paste**, then tap **Sign in here**.
   Expect Pi to sign in without switching to Safari. Links expire after ten minutes and work once; making a new
   link replaces the previous one. If Pi refuses it, reopen the app at its start page and try a fresh link.
5. Close and relaunch from the icon. Verify you're still signed in as yourself and see **This browser** in
   **Your settings → Sign-ins and security → Sign-ins**. Test push permission from this app, not Safari.

## Scope

Pi's `PageHeadScripts` runs this script only when signed out. The helper only mounts in standalone mode on HTTPS.
It uses the current `.pi-roam-signed-out h1` markup because Pi doesn't start the regular plugin UI signed out.
The selector and device link format are implementation details; recheck them after Pi updates.

It reads only an explicit paste, masks the pending value, and clears it on departure or submission. No clipboard
polling, logging, persistence, custom requests or authentication. It compares the literal HTTPS origin and exact
`/_pi-roam/sign-in/link/` path, with only Pi's UUIDv7 and 16-byte base64url secret in the fragment. No query,
return URL, owner link or invite is accepted. On confirmation it replaces the current location with that link.
Pi's own link page handles redemption, sign-in storage and subsequent navigation. The helper cannot verify who
made a link or control redirects by the trusted Pi server or its proxy.
