# The Dish — Washingtonian team preview

A dependency-free static website. Upload the **contents** of this folder to a GitHub repository, then import it into Vercel. Select framework preset **Other**, leave build command empty and use the repository root as the output directory. No environment variables or external services are required.

## Local preview
Run `python3 -m http.server 8000` from this folder, then visit http://localhost:8000. ES modules require HTTP rather than opening the HTML as a local file.

## Testing
Five preview buttons let your team try any puzzle in any order. After finishing, reset that individual preview game to replay it. Progress and statistics are saved in local browser storage; preview and production storage are separate.

## Production
1. Set `PREVIEW = false` in app.js. This hides the five-day selector and reset controls and switches to real daily puzzles, with rollover at 6 AM Eastern, including daylight saving.
2. Replace/add date-keyed puzzles in puzzles.js; assign unique IDs and exactly six ordered clues. Each has accepted aliases, a location, cuisine, short description, coverage link and additional editorial references.
3. Expand restaurants.js with your up-to-date restaurant directory. Free-text guessing works even without a matching autocomplete entry. Starter search names are illustrative and not comprehensively checked for current operating status.
4. Add licensed Washingtonian photography with optional `photo` and `photoCredit` fields in each puzzle. Photos are deliberately not included in this prototype.
5. Review names, current addresses, menus and clue difficulty before assigning launch dates. The starter dates are placeholders. They are not the actual publication schedule.
6. Browser storage is device-specific. No account, server, or anti-cheat backend is provided; answers are visible to anyone inspecting source code.

Sources for editorial facts are stored in puzzles.js. For chain restaurants, clues refer to their original location unless otherwise noted. Share results use green (correct), red (wrong), yellow (skipped), white (unused).
