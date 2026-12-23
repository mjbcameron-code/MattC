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

## The data

Names, clubs, ages, positions, contract years and loans come from [salimt/football-datasets](https://github.com/salimt/football-datasets), a Transfermarkt-derived set, as squads stood in September 2025: 34 leagues, 574 clubs, 12,926 players.

- **The licence is unclear.** That repository shows a licence badge, but its licence file was missing when checked. Settle this before sharing the game publicly or charging for it.
- Ability, potential, wages, budgets and personality are estimates or inventions for the game, not facts about real people.
- Club capacities, attendances, colours and head coaches were entered by hand and may contain mistakes.
- Smaller foreign leagues are simplified.

To rebuild: put the dataset's CSV files in one folder and run `python3 -I tools/build_db.py <folder>`.

## Tests

```
node test/rules.mjs              # money, transfers, league membership, repeatable seeds
node test/ui.mjs [folder]        # clicks through every screen on desktop and phone sizes (needs Playwright)
node test/soak.mjs 4 Bolton      # plays whole seasons in the page, checks save and reload
node test/bias.mjs sensible 1 4  # finish against expectation, by bot and difficulty
```
