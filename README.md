# TMAutoFill for Firefox 140+

1. Go to about:debugging#/runtime/this-firefox in Firefox. Click Load Temporary Add-on and select manifest.json in this folder. This unsigned development install lasts until Firefox restarts. Repeat after restart. No need to remove Simple LLM Form Filler.
2. On the form page, open Firefox's puzzle-piece menu and click TMAutoFill. Pin it for easier access. Allow local 127.0.0.1 access in the extension permissions if prompted.
3. Click Manage context, then Choose file. Return to the form and reopen TMAutoFill after saving a .txt or .md file up to 9,000 characters. The extension keeps a plain copy in this Firefox profile. Clear context removes that copy. File edits require reselecting it. Use a short, relevant excerpt for best results.
4. Empty supported fields on the main page are preselected across all forms. Uncheck unwanted fields or use Select none then choose one. Checking an occupied field explicitly allows replacement. Click Generate answers and keep the panel open. Review or edit the suggestions, then Apply selected. Green outlines mark filled fields. Review the page before you submit. Websites can read values or react as soon as fields change.
5. If Ollama returns 403, copy the moz-extension:// address shown under Connection. Open PowerShell in this folder, run .\Allow-Firefox.ps1 and paste that address when prompted. Quit Ollama from the tray and reopen from Start. The helper adds just that origin to your Windows user OLLAMA_ORIGINS. A new temporary installation may have a new address.

Uses local gemma3:4b at 127.0.0.1:11434 only. No cloud fallback. Works on ordinary web pages, not Firefox internal pages, protected sites, embedded frames or shadow DOM. Supports text, email, URL, telephone, number, date, multiline and single select. No checkboxes, radio buttons, file uploads, signatures or automatic submission. Custom widgets may ignore changes. Existing dropdown placeholders with nonempty values may require manual selection.

Treat model answers as drafts. Unknown answers can be guessed and pages may contain misleading labels. Never include secrets in your context. Long profiles or lists may exceed the model context. Use smaller groups if needed.

Developer smoke test uses Node 20 with jsdom 24 available and a running local Gemma. Run node test.cjs. No Node dependencies are needed in Firefox.

