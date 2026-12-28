# Foolscap planner

A personal dashboard and paper-style daily planner. It opens on a nature photo from somewhere in the world, with the time at the centre of a mind map, the weather, today's calendar and three suggested things to focus on. Behind it: tasks, calendar, timeline, habits, journal, notes, and a week, month and year planner.
Original code and artwork, with a workflow inspired by Finalist. No build step and no dependencies.

Open `index.html` in a browser to run it. Data then lives in that browser only. Published as a claude.ai artifact, it syncs across
devices through a private per-person database and reads Google Calendar.

| File | What's in it |
|---|---|
| `js/core.js` | Dates, quick-add parsing, repeats, habit streaks, suggested times. No screen code |
| `js/store.js` | Saving and syncing. One document per item |
| `js/calendar.js` | Google Calendar, read only |
| `js/views.js` | What each screen shows |
| `js/brain.js` | Live links: the synced copy of the action board, and meeting notes from Otter |
| `js/home.js` | The landing page: mind map, focus picks, objectives, mail (Gmail and Outlook, read only) and health |
| `js/photos.js` | The landing photos: place, credit and colours |
| `sync/weather.py` | Run by the same scheduled task: a two-week forecast for the town in Settings |
| `sync/build.py` | Run by a scheduled Claude task: turns the board's data into what the planner reads. Never writes to the board |
| `js/app.js` | What each button, drag and shortcut does |
| `css/planner.css` | The look. Paper themes are variable blocks at the top |

**Adding things**
- A Daily section: add a function to `Section` and a name to `SECTION` in `views.js`, and its key to `DEFAULTS.sections`.
- A button: give it `data-a="name"` and add `name` to `A` in `app.js`. Wrap changes in `step()` to get undo.
- A paper theme: a `[data-paper=...]` block in the CSS and a name in `PAPERS`.
- A new field on tasks, habits or notes: just save it. Old items won't have it, so read it with a default.

**Tests:** `node tests/core.test.js` for the logic, `node tests/e2e.js` for the page (needs Playwright).

**Live links:** `brain` holds what the sync writes (`cards`, `info`, `news`); the page only reads it. A tick on a board card is kept in `ticks` and does not change the board; it clears once the board shows the card as done. A planner task made from a card keeps the card's id in `card`.

**Landing page:** `Core.score` decides what pulls hardest and gives the reasons; change the weights there. Dates more than three weeks old count for little. Objectives, the main priority and items that serve them live in `meta/aims`, never on the board.
**Photos:** add a line to `PHOTOS` in `js/photos.js`, then run `sync/photos.py` on the original. `h` sets the accent hue and `g` the glass hue; the whole landing page takes its colours from those two. Only use photos whose place and licence are known.
**Mail:** only personal, government and work addresses, plus names in the Mail sheet. **Health:** a calendar event titled like `Health steps 8432 sleep 7.5` (Google, or Outlook once switched on), or typed in.

**Forecast:** comes from whichever subscribed calendar looks like weather (by name, or by titles with temperatures), or the one picked in Settings. With none, it uses the copy the sync writes to `brain/weather`.
`Core.weather` reads the event titles; add new title styles there and to its test.

**Quick add:** `Call Sam tomorrow 3pm for 30m #work @Clients !!`, also `every weekday`, `fri 2-3:30pm`, `31 jan`, `in 2 weeks`, `someday`.
**Keys:** `n` new task, `t` today, `p` plan your day, `/` search, `l` lens, `1` to `6` tabs, arrows to turn pages, `Ctrl/Cmd+Z` undo.
