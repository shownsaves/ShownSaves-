# ShownSaves website

Save first, spend smart. A mobile-first money planner for salaried and daily-wage earners.

## Run it
Open `index.html` in a browser, or serve the folder: `python3 -m http.server 8000` and visit http://localhost:8000.

## Files
- `index.html` – page shell (fonts, mount points)
- `styles.css` – theme tokens and components. Light = white + yellow, Dark = black + yellow
- `app.js` – flow, screens, maths and storage (all data in the browser's localStorage under `shownsaves.v1`)
- `docs/PAGES.md` – detailed description of every page

## Theme
Colours are CSS variables at the top of `styles.css`. Change `--y` to retune the yellow. Settings → Theme switches Light, Dark or Match my phone.

## Notes
- No backend: data stays on the device. "Back up data" downloads a JSON file.
- Not included yet: Google sign-in/cloud save, PIN lock, reminders, Excel export, Restore, and the Plan tabs Card check, Budgets, Goals, Net worth, Lent & owed (they appear in the reference screenshots).
