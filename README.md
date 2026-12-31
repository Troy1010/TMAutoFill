# TMAutoFill for Firefox 140+

1. Go to about:debugging#/runtime/this-firefox in Firefox. Click Load Temporary Add-on and select manifest.json in this folder. This unsigned development install lasts until Firefox restarts. Repeat after restart. No need to remove Simple LLM Form Filler.
2. On the form page, open Firefox's puzzle-piece menu and click TMAutoFill. Pin it for easier access. Allow local 127.0.0.1 access in the extension permissions if prompted.
3. On Windows run .\Install-ContextHost.ps1 once, then reload the extension. Use Manage context > Choose file to connect a UTF-8 .txt or .md file (up to 9,000 characters). Save edits before each fill. Generate answers and right-click autofill read the file anew. Apply selected uses your reviewed answers. Clear context disconnects the file for this Windows user across Firefox profiles. The helper and path are stored under %LOCALAPPDATA%\TMAutoFill.
4. Empty supported fields on the main page are preselected across all forms. Uncheck unwanted fields or use Select none then choose one. Checking an occupied field explicitly allows replacement. Click Generate answers and keep the panel open. Review or edit the suggestions, then Apply selected. Green outlines mark filled fields. Review the page before you submit. Websites can read values or react as soon as fields change.
5. If Ollama returns 403, copy the moz-extension:// address shown under Connection. Open PowerShell in this folder, run .\Allow-Firefox.ps1 and paste that address when prompted. Quit Ollama from the tray and reopen from Start. The helper adds just that origin to your Windows user OLLAMA_ORIGINS. A new temporary installation may have a new address.

Uses local gemma3:4b at 127.0.0.1:11434 only. No cloud fallback. Works on ordinary web pages, not Firefox internal pages, protected sites, embedded frames or most shadow DOM. SmartRecruiters open spl-* components are scanned for text fields on jobs.smartrecruiters.com. Confirm city suggestions manually. Supports text, email, URL, telephone, number, date, multiline and single select. Unanswered named radio groups with identifiable questions and choices are supported. Existing selections are preserved. No checkboxes, general file uploads, signatures or automatic submission. Custom widgets may ignore changes. Existing dropdown placeholders with nonempty values may require manual selection.

Treat model answers as drafts. Unknown answers can be guessed and pages may contain misleading labels. Never include secrets in your context. Long profiles or lists may exceed the model context. Use smaller groups if needed.

Developer smoke test uses Node 20 with jsdom 24 available and a running local Gemma. Run node test.cjs. No Node dependencies are needed in Firefox.


## Right-click autofill

After saving context, right-click a regular webpage and choose **TMAutoFill page**. This applies answers immediately to supported empty fields in the main document. Only use it on sites you trust. Review before submitting. The toolbar badge shows progress, the fill count or ! for an error. Hover over the toolbar icon for details.

Each pink line on the right shows a changed field's position across the whole page. Hover over a line to see an X and click to undo that field. Editing the field removes its marker. The toolbar popup still lets you review answers before applying them.

Run node menu-test.cjs with jsdom installed to test the menu and undo without Ollama.

## Default résumé

After updating the Windows helper and reloading Firefox, open Manage context > Choose résumé. Pick one PDF, DOC or DOCX up to 10 MB. The helper stores the path in resume.path alongside context.path for this Windows user. Disconnect résumé forgets that path without deleting the document.

TMAutoFill page reads the latest saved file when it finds one eligible, empty résumé or CV input. The toolbar preview does not attach files. Only invoke this on trusted sites. A site can receive the file immediately. The pink X clears the local selection if still present but cannot retract a server upload. Check the site before submitting. Custom controls, embedded forms and ambiguous fields may be skipped.

Run node resume-test.cjs with jsdom to exercise the matching and attachment logic.

## Job-specific cover letters

Generate Cover Letter on a TMApp Base card. Wait for PDF saved, then use Open PDF to review it. TMApp keeps the last successful export per listing in %LOCALAPPDATA%\TMAutoFill\Letters. Each subfolder contains Cover Letter.pdf and job.txt with its listing URL. A failed regeneration leaves the last successful PDF in place.

On the same job application use TMAutoFill page. One empty, identifiable cover letter file input accepting PDF is required. If the link redirects to an unrelated URL, the field is in an iframe, or several PDFs match, attach manually. Check the selected files before submitting. Some websites receive files immediately.
