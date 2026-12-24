# Director of Football

A single-player management game. You are the person between the owner and the head coach: you set targets, sign and sell players, brief scouts, agree contracts, hire and sack the coach, and keep the club inside its cost limit. You do not pick the team.

Open `index.html` in a browser. There is nothing to install and no server. The game saves itself in the browser, and you can export a save to a file from Club, Saves.

## How it is judged

| Meter | What moves it |
|---|---|
| Owner | Results against the target you agreed, money, broken promises |
| Head coach | Signings that suit the style, sales behind their back |
| Dressing room | Playing time, wages, kept or broken promises |
| Fans | Results, selling favourites, ticket prices |

- **Squad cost ratio.** Wages plus transfer fees spread over contracts, against income and player sale profit. Over the limit on 25 March means points off and an embargo. This is a simplified version of the real rules.
- **Knowledge.** Ability is shown as a range. Scouts and a better data department narrow it.
- **Deserved points.** The table compares points won with points the chances deserved, so you can tell bad luck from bad coaching.
- **The sack.** It happens. Lower-ranked clubs will then ring, up to a point.

## The academy

- **Every summer, every club** brings three or four invented players aged 16 or 17 into its reserves. Their likely ceiling follows the club's level, its academy department and its academy reputation, with enough luck that a small club can find a gem.
- **Recruitment is yours** (Squad, Academy): choose the area, positions and type. In November your recruiters name the best teenagers, you chase two or three, and other clubs' directors chase them too. They decide on 14 May.
- **Under-18s**: every English club plays in one of five invented divisions with promotion and relegation. Beating expectation and playing graduates in the first team raise academy reputation. Rival directors' youth skill counts for their clubs.
- Reserves do not count towards the squad limit. The divisions, results and youngsters are all fiction.

## The data

Names, clubs, ages, positions, contract years and loans come from [salimt/football-datasets](https://github.com/salimt/football-datasets), a Transfermarkt-derived set, as squads stood in September 2025: 34 leagues, 574 clubs, 12,926 players.

- **The licence is unclear.** That repository shows a licence badge, but its licence file was missing when checked. Settle this before sharing the game publicly or charging for it.
- Ability, potential, wages, budgets and personality are estimates or inventions for the game, not facts about real people.
- Club capacities, attendances, colours and head coaches were entered by hand and may contain mistakes.
- Smaller foreign leagues are simplified.
- **Directors of football** are the people reported as leading football or recruitment at 69 clubs, looked up in press reports in December 2026. Job titles vary, some reports were older or single-source, and people move. The rest have invented names, marked in the game, and any name can be corrected there. Each has six skills out of 20 and an overall ability out of 100. For real people those are an opinion written for this game from their reported career and level, not a published score. Everything they do in the game is fiction.

To rebuild: put the dataset's CSV files in one folder and run `python3 -I tools/build_db.py <folder>`.

## Tests

```
node test/rules.mjs              # money, transfers, league membership, repeatable seeds
node test/rivals.mjs Bolton 3    # job moves, races and head to heads over whole seasons
node test/ui.mjs [folder]        # clicks through every screen on desktop and phone sizes (needs Playwright)
node test/soak.mjs 4 Bolton      # plays whole seasons in the page, checks save and reload
node test/bias.mjs sensible 1 4  # finish against expectation, by bot and difficulty
```

## Playing on a CM 01/02 data update

The start screen can import a zipped Championship Manager 01/02 Data folder, the same kind of community data update that Boss 01/02 imports. Download one from the Databases section of champman0102.co.uk and choose the zip, or all its loose .dat files together, under "Play with a CM 01/02 data update". Packs keep their dates in 2001, so the season comes from the zip's name or today's date, and you can change it; ages and contracts shift with it.

- Used from the pack: players, ability and potential, most attributes, personality, positions, contracts, head coaches, clubs, grounds, crowds and colours.
- Invented by this game: owners, budgets, wages, events. Ability is rescaled division by division so the difficulty matches the built-in squads.
- It needs five English divisions. Foreign leagues it recognises are added when the pack has them.
- The pack is read in the browser and kept there. No pack, and nothing derived from one, is in this repository. Those databases are the work of the CM 01/02 community.
- Tested against mock packs in the 3.9.68 layout (`node test/pack.mjs`), in both known staff record sizes. Every file except `staff.dat` has also been checked against a genuine 2026/27 update; **real player data has not been tried yet.**

Not affiliated with Boss 01/02, Championship Manager, Football Chairman, or any club, league or player.

## Success, scoring and challenges

- **Legacy score** (Club, Legacy): every season is marked on finish against expectation, owner objectives, promotion, trophies and sales profit, then graded A+ to E. Achievements and challenges add points, sackings take them away, and the chosen difficulty multiplies the total.
- **Directors' table**: all 92 clubs in the top four divisions, marked by the same finish, promotion and trophy formula.
- **The other directors** (`src/rivals.js`): 92 of them, marked by the same formula, and the points follow the person. They bid against you, go for your coach, get linked with jobs, move, and apply for the same vacancies as you. One is your rival each season. Skills (recruitment, buying, selling, youth, people, planning) are compared with what is normal for the club's size, and the difference decides how well they do each part of the job.
- **42 achievements** and **8 challenges** (`src/success.js`). A middling test bot wins about 40% of the easy challenges and none of the hardest, which have not been shown to be winnable yet.
- **Saves**: automatic on every Continue, three slots, and export to a file. Saves, best careers and an imported pack stay in the browser. An imported pack is the default from then on.
