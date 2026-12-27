# Director of Football

A single-player management game. You are the person between the owner and the head coach: you set targets, sign and sell players, brief scouts, agree contracts, hire and sack the coach, and keep the club inside its cost limit. You do not pick the team.

Open `index.html` in a browser. There is nothing to install and no server. The game saves itself in the browser, and you can export a save to a file from Club, Saves.

## How it is judged

| Meter | What moves it |
|---|---|
| Owner | Results against the target you agreed, money, broken promises |
| Head coach | Signings that suit the style, sales behind their back |
| Dressing room | Playing time, wages, kept or broken promises |
| Fans | Results, selling favourites, ticket, beer and food prices, how you treat them |
| Media | Results, how you talk to them, how the club behaves. It drags the fans with it |

- **Squad cost ratio.** Wages plus transfer fees spread over contracts, against income and player sale profit. Over the limit on 25 March means points off and an embargo. This is a simplified version of the real rules.
- **Knowledge.** Ability is shown as a range. Scouts and a better data department narrow it.
- **Deserved points.** The table compares points won with points the chances deserved, so you can tell bad luck from bad coaching.
- **The sack.** It happens. Lower-ranked clubs will then ring, up to a point.

## The job, week to week

- **Your style** (Club, Your style): five scales, moved only by what you decide: prudent or ambitious, straight or ruthless, collaborative or controlling, ready-made or youth-minded, private or outspoken. It follows you between jobs and changes prices, interest from players, how coaches and owners treat you, and job offers.
- **Scenarios**: 43 three-way choices written for this, on top of the older decisions. Nothing has a right answer, and nearly all wait at least 17 months before they can come back. They are fiction and make no claim about real people.
- **The weekly talk** (Coach): the head coach brings something they want (20 subjects), you accept, compromise or refuse, then ask for something back (12 requests). Goodwill, their ego, your record and your style decide the answer. Set it to every week, every other week, or only when it matters. Ignoring it costs you.
- **Prices** (Club, Prices): match ticket, beer and food. They move crowds, spending, fans' mood and the media. Starting prices are estimates.
- **Everything is noticed.** Every decision, conversation and deal moves the owner, head coach, fans and media, by a tenth of a point or by ten. What pleases one often annoys another. Small gestures repeated within a fortnight are worth less each time. The result shows after each action, with arrows beside the meters, and Club, Your style keeps the record. Looking at screens, comparing and shortlisting do not count.
- **Facilities** (Club, Facilities): scouting, data, medical, training ground, matchday and fans, academy, and the stand.
- **Contacts** (Market, Contacts): eight invented agencies share every player, and the other directors remember how you treat them. Three phone calls a week.

## Transfers take time

- **Buying**: enquiry, fee, personal terms, medical, signature. Each reply takes days, except on deadline day. An enquiry is slower than a straight bid and can wake up a rival, but you learn the price and what the club cares about: cash now, the total, or a share of the next sale.
- **Terms** cover wage, length, role, bonus, release clause, the agent's fee, a rise for promotion and a cut for relegation. The last two really happen.
- **What can go wrong**: the club wants a replacement in first, a rival gets there before you (with a warning), the scan shows something, or somebody turns up at the medical with a better offer.
- **Selling**: ask for a price, a share of future profit, or all of it now. An agreed fee is not a sale until he has signed, and buyers sometimes try to knock the price down late. You can offer a player round the clubs once a window.

## Meetings (`src/meet.js`)

- **The board**, on the 5th of every month from August to May: your targets, a question about something that has happened, a commitment if you want to make one, and one request. Three invented executives lean for or against you.
- **The fan forum**, in September, December, March and June: three questions about real events at your club. Promises made there are tracked, and brought up next time.
- **Players and agents** come to you when something has happened: left out, in form, not settled, a new signing in their place, a bid you turned down, a long injury, a wage gap.

## Your director

A new player makes a director first: name, age, birthplace, childhood club, a face drawn from parts, a background, a character, a way of building a squad and a taste in tactics. It is kept for the next career.

- Every choice has something for and against it, and the text is built from the numbers in `src/profile.js`, so it always says what it does.
- Backgrounds set how owners, coaches, dressing rooms, fans, media, agents and other directors start with you, and some change what you know or pay.
- Players from your own country are better known to you and keener. Your childhood club loves you quicker and forgives you slower.
- A head coach who likes the same football gets on with you. One who does not needs winning over.
- Careers from before this existed can add a profile from Club, Career.

## Who would come, and what you know

- **Interest** compares where a player belongs with where the club is, then weighs how big a step down it is from his current club. Not playing, being unhappy or listed, a short contract and age all soften the step down. Loans are easier. Agents, reputation and style help at the margin, but they cannot bring a star to a small club. Rival clubs follow the same rules.
- **Knowledge** of other clubs' players starts low. Better scouting and data departments, players in your own division and big clubs on television raise the starting point.
- A scout learns about a player a week at a time, quickly at first and then slowly. Knowing one properly takes about two months. A scout can also work through the shortlist.
- Ability, potential, attributes, wage, price guide, and what the head coach and owner say all follow what is known, not the truth.

## A level world over a long career

- The game remembers how strong each division was, and how many players were rated 80, 85 and 90 or more, when a career began.
- When a division outgrows that level, rival clubs there shop lower down, their academies bring in slightly less, and players who are too good for it leave when their contracts end.
- When the top end of the game gets thin, young regulars have breakout seasons. Yours can too, if they started 15 or more games.
- Very high ceilings are rarer among new scholars, so later years do not fill up with superstars.

## Checked against real football

Goals, draws, home wins, points, top scorers and injuries are tuned to published figures for the English divisions, and average out close to them over several seasons. Single seasons vary, as they should. Squads rotate for lesser cup ties.

## The academy

- **FA Youth Cup**: every English club in the game enters. The top two divisions join at the third round, as in the real competition; dates are approximate, and drawn ties go straight to penalties here. Winning it lifts academy reputation, fans, owner and media, and counts as a trophy.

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
node test/opinion.mjs            # every decision, conversation and deal moves owner, coach, fans and media
node test/meet.mjs               # deals over time, board meetings, fan forums, players and agents
node test/rivals.mjs Bolton 3    # job moves, races and head to heads over whole seasons
node test/ui.mjs [folder]        # clicks through every screen on desktop and phone sizes (needs Playwright)
node test/soak.mjs 4 Bolton      # plays whole seasons in the page, checks save and reload
node test/bias.mjs sensible 1 4  # finish against expectation, by bot and difficulty
```

## Playing on a CM 01/02 data update

The start screen can import a zipped Championship Manager 01/02 Data folder, the same kind of community data update that Boss 01/02 imports. Download one from the Databases section of champman0102.co.uk and choose the zip, or all its loose .dat files together, under "Play with a CM 01/02 data update". Packs keep their dates in 2001, so the season comes from the zip's name or today's date, and you can change it; ages and contracts shift with it.

- Used from the pack: players, ability and potential, most attributes, personality, positions, contracts, head coaches, clubs, grounds, crowds and colours.
- Invented by this game: owners, budgets, wages, events. Ability is rescaled division by division so the difficulty is close to the built-in squads.
- It needs five English divisions. Foreign leagues it recognises are added when the pack has them.
- The pack is read in the browser and kept there. No pack, and nothing derived from one, is in this repository. Those databases are the work of the CM 01/02 community.
- Tested against mock packs in the 3.9.68 layout (`node test/pack.mjs`), in both known staff record sizes, and against one genuine 2026/27 update with all its real players, kept outside this repository. Files can be added together or in batches, zipped or not. The season is worked out from players the built-in squads already know.

Not affiliated with Boss 01/02, Championship Manager, Football Chairman, or any club, league or player.

## Success, scoring and challenges

- **Legacy score** (Club, Legacy): every season is marked on finish against expectation, owner objectives, promotion, trophies and sales profit, then graded A+ to E. Achievements and challenges add points, sackings take them away, and the chosen difficulty multiplies the total.
- **Directors' table**: all 92 clubs in the top four divisions, marked by the same finish, promotion and trophy formula.
- **The other directors** (`src/rivals.js`): 92 of them, marked by the same formula, and the points follow the person. They bid against you, go for your coach, get linked with jobs, move, and apply for the same vacancies as you. One is your rival each season. Skills (recruitment, buying, selling, youth, people, planning) are compared with what is normal for the club's size, and the difference decides how well they do each part of the job.
- **45 achievements** and **8 challenges** (`src/success.js`). A middling test bot wins about 40% of the easy challenges and none of the hardest, which have not been shown to be winnable yet.
- **Saves**: automatic on every Continue, three slots, and export to a file. Saves, best careers and an imported pack stay in the browser. An imported pack is the default from then on.
