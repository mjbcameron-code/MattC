// Habits. A day holds 1 (yes), 0 (no), 's' (skipped), a number for counted habits, or nothing at all (not marked).
const EMOJI = [...'🏃🚶🚴🏊🏋🧘⚽🎾🥾💪💧🥗🍎🥦☕🍺🚭💊🦷😴🛏⏰☀📖✍🎸🎨🧩🗣📵💻📧🧹🧺🪴🐕👪📞❤🙏💷🌙🔥⭐'].filter(x => x !== '\uFE0F');
const Habit = {
  // yes | no | skip | part (counted, not there yet) | '' (not marked)
  state(h, d) { const v = (h.log || {})[d]; return v == null ? '' : v === 's' ? 'skip' : h.kind === 'check' ? (v ? 'yes' : 'no') : h.limit ? (H.over(h, d) ? 'no' : 'yes') : h.period === 'week' || v >= H.target(h) ? 'yes' : 'part'; },
  next: v => v === 1 ? 0 : v === 0 ? null : 1,
  today: d => { const hs = Q.habits().filter(h => H.due(h, d) && Habit.state(h, d) !== 'skip'); return [hs.filter(h => Habit.state(h, d) === 'yes').length, hs.length]; },
  days: (from, n) => Array.from({ length: n }, (_, i) => D.add(from, i)),
};
const SAY = { yes: 'yes', no: 'no', skip: 'skipped', part: 'part done', '': 'not marked' };
const X12 = '<path d="M7 7l10 10M17 7 7 17"/>';
function hcell(h, d, day) {
  const s = Habit.state(h, d), v = (h.log || {})[d], due = H.due(h, d), check = h.kind === 'check', inside = s === 'skip' ? '–' : check ? (s === 'yes' ? I('<path d="m6 12.500 4 4L18 8"/>', 18) : s === 'no' ? I(X12, 18) : day || '') : typeof v === 'number' ? +v.toFixed(1) : day || '';
  return `<button class="hc ${s || 'un'} ${due ? '' : 'off'} ${d === D.of() ? 'tdy' : ''}" data-a="${check ? 'habitMark' : 'habitLog'}" data-id="${esc(h.id)}" data-day="${d}" ${d > D.of() ? 'disabled' : ''} aria-label="${esc(h.name)}, ${D.fmt(d, { weekday: 'short', day: 'numeric', month: 'short' })}: ${check ? SAY[s] : v == null ? 'not marked' : v}"><span>${inside}</span></button>`;
}
const face = h => `<i class="he" aria-hidden="true">${esc(h.e || [...h.name][0]?.toUpperCase() || '•')}</i>`;
const run = h => { const n = H.streak(h); return n > 1 ? `${n} ${h.period === 'week' ? 'weeks' : 'days'} in a row` : ''; };

// The week, on the landing page.
function habitCard() {
  const hs = Q.habits(), w = D.week(D.of(), cfg().start), ds = Habit.days(w, 7), [yes, of] = Habit.today(D.of());
  if (!hs.length) return `<section class="card hcard"><h2><button data-a="tab" data-v="habits">Habits</button></h2><p class="hint">Pick one to track, or name your own.</p><div class="row">${TEMPLATES.slice(0, 2).map((t, i) => `<button class="soft" data-a="template" data-v="${i}">${t.e} ${esc(t.name)}</button>`).join('')}<button class="soft" data-a="newHabit">${I(IC.plus, 16)} Your own</button></div></section>`;
  return `<section class="card hcard"><h2><button data-a="tab" data-v="habits">Habits</button><small>${of ? (yes === of ? 'All done today' : `${yes} of ${of} today`) : ''}</small></h2>
    <div class="hw head" aria-hidden="true"><span></span>${ds.map(d => `<small class="${d === D.of() ? 'tdy' : ''}">${D.fmt(d, { weekday: 'narrow' })}</small>`).join('')}</div>
    ${hs.slice(0, 6).map(h => `<div class="hw k${h.c || 1}" data-k="${esc(h.id)}"><button class="hn" data-a="editHabit" data-id="${esc(h.id)}" title="${esc(h.name)}">${face(h)}<span>${esc(h.name)}</span></button>${ds.map(d => hcell(h, d)).join('')}</div>`).join('')}
    ${hs.length > 6 ? `<button class="link" data-a="tab" data-v="habits">${hs.length - 6} more</button>` : ''}</section>`;
}

// ---------- the full view ----------
const pct = r => r == null ? '' : Math.round(r * 100) + '%';
function habitWeek(hs, w) {
  const ds = Habit.days(w, 7);
  return `<div class="hbig"><div class="hrow head" aria-hidden="true"><span></span><div>${ds.map(d => `<small class="${d === D.of() ? 'tdy' : ''}">${D.fmt(d, { weekday: 'short' })}<b>${+d.slice(8)}</b></small>`).join('')}</div></div>${hs.map(h => {
    const n = ds.filter(d => Habit.state(h, d) === 'yes').length, due = h.period === 'week' ? 0 : ds.filter(d => H.due(h, d)).length;
    return `<div class="hrow k${h.c || 1}" data-k="${esc(h.id)}"><button class="hn" data-a="editHabit" data-id="${esc(h.id)}">${face(h)}<span>${esc(h.name)}<small>${[h.kind !== 'check' && h.period === 'week' ? `${amount(h, H.total(h, w))} of ${amount(h, H.target(h))}` : `${n} of ${due || H.target(h)}`, run(h)].filter(Boolean).join(' · ')}</small></span></button><div>${ds.map(d => hcell(h, d)).join('')}</div></div>`; }).join('')}</div>`;
}
function habitMonth(hs, m) {
  const start = cfg().start, pad = D.diff(m, D.week(m, start)), ds = Habit.days(m, D.dim(m)), names = Habit.days(D.week(m, start), 7).map(d => D.fmt(d, { weekday: 'narrow' }));
  return `<div class="hcards">${hs.map(h => `<section class="hmon k${h.c || 1}" data-k="${esc(h.id)}"><header><button class="hn" data-a="editHabit" data-id="${esc(h.id)}">${face(h)}<span>${esc(h.name)}<small>${run(h) || `${ds.filter(d => Habit.state(h, d) === 'yes').length} this month`}</small></span></button><b>${pct(H.rate(h, m, ds.at(-1)))}</b></header>
    <div class="hcal"><small aria-hidden="true">${names.join('</small><small aria-hidden="true">')}</small>${'<i></i>'.repeat(pad)}${ds.map(d => hcell(h, d, +d.slice(8))).join('')}</div></section>`).join('')}</div>`;
}
// One path per state keeps a year of squares light enough for a phone.
function habitYear(hs, y) {
  const a = y.slice(0, 4) + '-01-01', n = D.diff(D.add(y.slice(0, 4) + '-12-31', 1), a), start = cfg().start, w0 = D.week(a, start), off = D.diff(a, w0), ds = Habit.days(a, n), today = D.of();
  return `<div class="hyears">${hs.map(h => {
    const p = { yes: '', part: '', no: '', skip: '', '': '', off: '' }, c = { yes: 0, no: 0 };
    ds.forEach((d, i) => { const k = i + off, s = Habit.state(h, d), x = (k / 7 | 0) * 12, r = k % 7 * 12; if (s in c) c[s]++; p[!s && (d > today || !H.due(h, d)) ? 'off' : s] += `M${x + 2} ${r}h6q2 0 2 2v6q0 2-2 2h-6q-2 0-2-2v-6q0-2 2-2z`; });
    const facts = [plural(c.yes, 'yes').replace('yess', 'yes'), c.no && `${c.no} no`, H.best(h) > 1 && `best run ${H.best(h)} ${h.period === 'week' ? 'weeks' : 'days'}`].filter(Boolean).join(' · ');
    return `<section class="hyr k${h.c || 1}" data-k="${esc(h.id)}"><header><button class="hn" data-a="editHabit" data-id="${esc(h.id)}">${face(h)}<span>${esc(h.name)}<small>${facts}</small></span></button><b>${pct(H.rate(h, a, ds.at(-1)))}</b></header>
      <svg viewBox="0 0 636 82" role="img" aria-label="${esc(h.name)} in ${y.slice(0, 4)}: ${facts}">${Object.entries(p).map(([s, q]) => q && `<path class="y-${s || 'un'}" d="${q}"/>`).join('')}</svg>
      <div class="hmths">${Array.from({ length: 12 }, (_, i) => { const d = `${y.slice(0, 4)}-${String(i + 1).padStart(2, '0')}-01`; return `<button data-a="habitGo" data-v="${d}">${D.fmt(d, { month: 'short' })}</button>`; }).join('')}</div></section>`; }).join('')}</div>`;
}
function Habits() {
  const p = ui.pdate, v = ui.hspan, st = cfg().start, w = D.week(p, st), hs = Q.habits(), today = D.of(), [yes, of] = Habit.today(today);
  const title = v === 'year' ? p.slice(0, 4) : v === 'week' ? `${D.fmt(w, { day: 'numeric', month: 'short' })} to ${D.fmt(D.add(w, 6), { day: 'numeric', month: 'short', year: 'numeric' })}` : D.fmt(p, { month: 'long', year: 'numeric' });
  const at = i => v === 'week' ? D.add(w, 7 * i) : D.addMonths(D.month(p), v === 'year' ? 12 * i : i);
  const pg = pager('pgo', [-1, 0, 1].map(i => { const x = at(i); return v === 'week' ? [x, +x.slice(8), D.fmt(x, { month: 'short' }), !i] : v === 'month' ? [x, D.fmt(x, { month: 'short' }), x.slice(0, 4), !i] : [x, x.slice(0, 4), 'Year', !i]; }));
  const head = `<div class="tools"><h1 class="cap">Habits</h1><span class="when">${title}</span><span class="gap"></span>${hs.length ? seg('hspan', [['week', 'Week'], ['month', 'Month'], ['year', 'Year']], v, 'Habit view') : ''}<button class="soft" data-a="newHabit">${I(IC.plus, 16)} New habit</button></div>`;
  if (!hs.length) return `<article class="habits-v">${head}<div class="hstart"><h2>What do you want to keep up?</h2><p>Name it, give it an emoji, then mark each day yes or no.</p><div class="row">${TEMPLATES.map((t, i) => `<button class="soft" data-a="template" data-v="${i}">${t.e} ${esc(t.name)}</button>`).join('')}</div><button class="solid" data-a="newHabit">Name your own</button></div></article>`;
  const best = hs.map(h => [H.streak(h), h]).sort((a, b) => b[0] - a[0])[0];
  return `<article class="habits-v">${head}<p class="hsum">${of ? `<b>${yes} of ${of}</b> done today.` : 'Nothing due today.'}${best[0] > 1 ? ` Longest run going: <b>${esc(best[1].name)}</b>, ${best[0]} ${best[1].period === 'week' ? 'weeks' : 'days'}.` : ''}</p>
    ${{ week: () => habitWeek(hs, w), month: () => habitMonth(hs, D.month(p)), year: () => habitYear(hs, p) }[v]?.() || ''}
    <p class="hkey" aria-hidden="true"><span class="hc yes"><span>${I('<path d="m6 12.500 4 4L18 8"/>', 14)}</span></span>Yes <span class="hc no"><span>${I(X12, 14)}</span></span>No <span class="hc un"><span></span></span>Not marked${v === 'year' ? '' : '<em>Tap once for yes, again for no, again to clear.</em>'}</p>${pg}</article>`;
}

Sheet.habit = ({ d, isNew, more }) => {
  const num = d.kind !== 'check', deep = more || num || d.period === 'week';
  return `<h2>${isNew ? 'New habit' : 'Edit habit'}</h2>${isNew ? `<div class="row">${TEMPLATES.map((t, i) => `<button class="soft" data-a="template" data-v="${i}">${t.e} ${esc(t.name)}</button>`).join('')}</div>` : ''}<form data-s="habit">
    <div class="hname2 k${d.c || 1}">${face({ e: d.e, name: d.name || ' ' })}${inp('name', d.name, 'text', 'placeholder="Name the habit" aria-label="Habit name" class="big" required maxlength="60"')}</div>
    <fieldset class="emo"><legend>Emoji</legend>${EMOJI.map(e => `<button type="button" data-a="habitEmoji" data-v="${e}" aria-pressed="${d.e === e}" aria-label="Use ${e}">${e}</button>`).join('')}<input id="d-e" data-d="e" value="${esc(d.e)}" placeholder="Any" aria-label="Type any emoji" maxlength="12" autocomplete="off"></fieldset>
    <fieldset class="hues"><legend>Colour</legend>${['Yellow', 'Blue', 'Teal', 'Red', 'Violet', 'Green', 'Pink', 'Orange'].map((n, i) => `<button type="button" class="k${i + 1}" data-a="habitHue" data-v="${i + 1}" aria-pressed="${(+d.c || 1) === i + 1}" aria-label="${n}"></button>`).join('')}</fieldset>
    ${d.period === 'week' ? '' : `<fieldset class="days"><legend>On</legend>${['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((x, i) => `<button type="button" data-a="habitDay" data-v="${i}" aria-pressed="${!d.days?.length || d.days.includes(i)}">${x}</button>`).join('')}</fieldset>`}
    ${deep ? `<div class="two">${field('Track', sel('kind', [['check', 'Yes or no'], ['number', 'A number'], ['time', 'Minutes'], ['money', 'Money'], ['rating', 'A rating']], d.kind))}${field('Measured', sel('period', [['day', 'Each day'], ['week', 'Across the week']], d.period))}
    ${num || d.period === 'week' ? field(num ? 'Target' : 'Days a week', inp('target', d.target, 'number', 'min="0" step="any" inputmode="decimal"')) : ''}${num ? field('Step', inp('step', d.step, 'number', 'min="0" step="any" inputmode="decimal"')) : ''}${d.kind === 'number' ? field('Unit', inp('unit', d.unit, 'text', 'placeholder="pages"')) : ''}${num ? field('Target is a', sel('limit', [['', 'Goal to reach'], ['1', 'Limit to stay under']], d.limit ? '1' : '')) : ''}</div>` : '<button type="button" class="link" data-a="habitMore">Count something, or aim for a few days a week</button>'}
    <footer>${isNew ? '' : `<button type="button" class="soft warn" data-a="delHabit" data-id="${esc(d.id)}">Delete with history</button><button type="button" class="soft" data-a="habitUp" data-id="${esc(d.id)}">Move up</button>`}<span class="gap"></span><button class="solid">Save</button></footer></form>`;
};
const HabitActions = {
  habitMark: v => habitSet(v.id, v.day, Habit.next((S.habits[v.id].log || {})[v.day])),
  habitEmoji: v => { const d = ui.sheet.d; d.e = d.e === v.v ? '' : v.v; }, habitHue: v => { ui.sheet.d.c = +v.v; }, habitMore: () => { ui.sheet.more = true; },
  habitGo: v => { ui.pdate = v.v; ui.hspan = 'month'; },
  habitUp: v => { const hs = Q.habits(), i = hs.findIndex(h => h.id === v.id); if (i < 1) return toast('Already at the top'); step('Moved up', () => { hs.splice(i - 1, 0, hs.splice(i, 1)[0]); hs.forEach((h, n) => h.order !== n && upd('habits', h.id, { order: n })); }); },
};
