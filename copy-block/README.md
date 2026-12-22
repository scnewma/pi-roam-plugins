# Copy block

Right-click a table or block quote in a Pi Roam transcript to copy it as Markdown. Code blocks have a copy button
already. The browser's own menu still opens on a link or picture, on text you selected first, and with Shift held.

It reads the drawn page (`to-markdown.ts`), since plugins don't get an answer's Markdown source per block. It relies on
the transcript's `data-transcript-markdown` attribute, which is not a documented extension point: if a Pi Roam update
renames it, the browser's menu comes back and nothing else breaks.
