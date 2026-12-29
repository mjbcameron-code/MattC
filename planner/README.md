# Foolscap planner

A personal dashboard and paper-style daily planner. It opens on a nature photo from somewhere in the world, with the time at the centre of a mind map, the weather, today's calendar and three suggested things to focus on. Behind it: tasks, calendar, timeline, habits, journal, notes, paper notebooks to type and draw in, and a week, month and year planner.
Original code and artwork, with a workflow inspired by Finalist. No build step and no dependencies.

Open `index.html` in a browser to run it. Data then lives in that browser only. Published as a claude.ai artifact, it syncs across
devices through a private per-person database and reads Google Calendar.

| File | What's in it |
|---|---|
| `js/core.js` | Dates, quick-add parsing, repeats, habit streaks, suggested times. No screen code |
| `js/store.js` | Saving and syncing. One document per item |
| `js/calendar.js` | Google Calendar, read only |
| `js/views.js` | What each screen shows |
| `js/brain.js` | What Claude's scheduled task keeps up to date, and meeting notes from Otter |
| `js/loop.js` | The daily loop: clear-out, does today fit, close the day |
| `js/home.js` | The landing page: mind map, focus picks, objectives, mail (Gmail and Outlook, read only) and health |
| `js/act.js` | Actions: the map's cards, the sheet an action opens in, reading typed updates with Claude, the bin, and the Summary tab |
| `js/habits.js` | Habits: the week on the landing page, and the week, month and year views. A day holds 1 (yes), 0 (no), 's' (skipped) or a number |
| `js/book.js` | Notebooks: shelf, pages, ink, page curl, sounds. Words are saved in `pages`, drawings in `inks` |
| `js/hand.js` | Turns drawn letters into a TrueType font in the browser |
| `js/photos.js` | The landing photos: place, credit and colours |
| `sync/weather.py` | Run by its own scheduled task, twice a day: a two-week forecast for the town in Settings |
| `sync/move.py` | One-off: turned the old action board into planner tasks |
| `js/app.js` | What each button, drag and shortcut does |
| `css/book.css` | Habits and notebooks |
| `css/act.css` | Map cards, action sheet, timelines and Summary |
| `css/planner.css` | The look. Paper themes are variable blocks at the top |

**History.** `put()` in `app.js` compares a task before and after every change and adds a line to its `log` (`Core.record`), so no screen has to. Lines typed by you have no `k`. Dismissed tasks move to the `bin` collection, history and all.

**Adding things**
- A Daily section: add a function to `Section` and a name to `SECTION` in `views.js`, and its key to `DEFAULTS.sections`.
- A button: give it `data-a="name"` and add `name` to `A` in `app.js`. Wrap changes in `step()` to get undo.
- A paper theme: a `[data-paper=...]` block in the CSS and a name in `PAPERS`.
- A new field on tasks, habits or notes: just save it. Old items won't have it, so read it with a default.

**Tests:** `node tests/core.test.js` for the logic, `node tests/e2e.js` for the page (needs Playwright).

**Tasks are the one home for work.** Beyond the basics a task can have `due` (its deadline; `date` is the day you'll do it, and `dayOf` picks between them), `to` (promised to), `wait` (someone else's move) and `log` (its history: `{id, at, text, source, by}`). `edited` is stamped on every change you make, so the scheduled task never overrides you.

**The daily loop** (`js/loop.js`): *Clear-out* walks through late tasks and Claude's suggestions, ten at a time. *Plan your day* covers late tasks and the five undated ones that pull hardest. `dayLoad` compares task lengths with free time in working hours. *Close the day* deals with leftovers and picks the next working day's top three, kept in `days/<date>.top`.

**What the scheduled task writes:** changes to `tasks`; `inbox` (things it wasn't sure about: `kind`, `person`, `board`, and `task` when it thinks that one is finished); `log` (decisions, wins, risks, feedback); and in `brain`: `info` (last run, brief), `news` (each change, with `before` so Undo works), `sweep` (what it has already read). A second task writes `brain/weather`.
Areas of life are in `meta/areas`: `{items: [{id, name, topics: [{id, name}]}]}`. A task sits in the area its `list` names and the topic whose id is in its `topic`; without a valid topic it shows under Not sorted. With three areas that all have topics, the landing map lists every topic, with one mark per open task. `sync/move.py` was the one-off move from the old action board.

**Landing page:** `Core.score` decides what pulls hardest and gives the reasons; change the weights there. Dates more than three weeks old count for little. Objectives, the main priority and items that serve them live in `meta/aims`.
**Photos:** add a line to `PHOTOS` in `js/photos.js`, then run `sync/photos.py` on the original. `h` sets the accent hue and `g` the glass hue; the whole landing page takes its colours from those two. Only use photos whose place and licence are known.
**Mail:** only personal, government and work addresses, plus names in the Mail sheet. **Health:** a calendar event titled like `Health steps 8432 sleep 7.5` (Google, or Outlook once switched on), or typed in.

**Forecast:** comes from whichever subscribed calendar looks like weather (by name, or by titles with temperatures), or the one picked in Settings. With none, it uses the copy the sync writes to `brain/weather`.
`Core.weather` reads the event titles; add new title styles there and to its test.

**Quick add:** `Call Sam tomorrow 3pm for 30m #work @Clients !!`, also `every weekday`, `fri 2-3:30pm`, `31 jan`, `in 2 weeks`, `someday`.
**Keys:** `n` new task, `t` today, `p` plan your day, `c` clear-out, `e` close the day, `/` search, `l` lens, `1` to `6` tabs, arrows to turn pages, `Ctrl/Cmd+Z` undo.
