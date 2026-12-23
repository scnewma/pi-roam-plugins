# Codex usage

A split ring beside the context and cost figures shows **remaining** account allowance. The top arc is the short window (usually 5 hours), the bottom arc is weekly. Hover or tap for percentages and local reset times.

Select an OpenAI or OpenAI Codex provider signed in with ChatGPT. The session worker uses its existing provider access to request `https://chatgpt.com/backend-api/wham/usage` when the page is visible, refreshing once a minute. Only window sizes, percentages and reset times go to the page. People with Configure on the session can see these figures. API keys show nothing. The standard OpenAI subscription login issues a direct API token, not a Codex login. For this login, or when Codex data is unavailable, the footer links to ChatGPT usage instead of showing percentages.

This uses the transcript's `ComposerFooterView` replacement and reads the built-in picker's session and provider props. Another replacement can conflict. A change to the picker shape or the unofficial ChatGPT endpoint may hide the indicator.
