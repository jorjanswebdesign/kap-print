# Kapten Print agent (Windows)
1. Install Node.js LTS. For Word files, install LibreOffice.
2. Copy this folder to C:\KaptenPrint and put SumatraPDF.exe (portable, renamed) inside.
3. Copy `config.example.json` to `config.json`. Set serverUrl and the token (Admin > Settings > Create agent token).
4. Keep `"dryRun": true`, double-click `start.bat`, submit a test order, approve it. It should turn Ready and log the print command.
5. Set `"dryRun": false`. Test B&W, color, and each paper size.
6. Auto-start: press Win+R, type `shell:startup`, put a shortcut to `start.bat` there. Turn off PC sleep.

Printer name must match Windows exactly (`SumatraPDF.exe -list-printers`).
`paperkind=14` is 8.5x13 (Folio). If Long prints wrong, use the ID from `-list-printers` in `longPaper`.
"Ready" means Windows accepted the job. Check paper and ink before handing over.
