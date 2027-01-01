// Réglages, en centilitres et en minutes depuis minuit
const GOAL = 150, BOTTLE = 50, COFFEE = 10, TILE = 10;
const STEPS = [10 * 60 + 30, 13 * 60, 15 * 60 + 30];   // une gourde de plus à chaque étape : 10:30, 13:00, 15:30
const WORK = { from: 8 * 60, to: 16 * 60, days: [1, 2, 3, 4, 5] };   // lundi à vendredi, 8 h à 16 h
const LANG = "fr-FR";

const M = Modifier, P = ColorProvider, { Normal, Medium, SemiBold, Bold } = FontWeight, middle = Alignment.CenterVertically, center = Alignment.CenterHorizontally;
// Verre brun et pêche, les mêmes de jour et de nuit
const GLASS = Brush.verticalGradient([[0, "#6B4838"], [0.1, "#51332A"], [0.55, "#3C2219"], [1, "#6A3B28"]]);   // le reflet en haut, la lueur en bas
const K = { ink: "#FFE9DC", soft: "#E6C3B0", accent: "#F0A077", onAccent: "#2E160C", track: Color(0x2EFFE0D0), rim: Color(0x59FFDCC8), late: "#FFF6EC", lateFill: Color(0x73F0A077) };

const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...more });
const GLYPH = "M8 2.6L12 2.6L12 5.2L8 5.2ZM7.6 5.2C5.9 6.2 5.4 7.2 5.4 8.6L5.4 15.2Q5.4 17.4 7.6 17.4L12.4 17.4Q14.6 17.4 14.6 15.2L14.6 8.6C14.6 7.2 14.1 6.2 12.4 5.2M5.6 10.6L14.4 10.6";
const bottle = color => Canvas(M.size(20), { viewport: [20, 20] }, d => d.drawPath({ path: Path(GLYPH), color, style: Stroke({ width: 1.7, cap: StrokeCap.Round }) }));

const DAY = 86400000;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const clockOf = ctx => {   // le jour (un nombre), son rang dans la semaine et la minute, dans le fuseau du téléphone
  const p = {};
  for (const { type, value } of formatOf("en-US", { timeZone: ctx.timeZone, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date(ctx.now))) p[type] = +value;
  const day = dayAt(p.year, p.month, p.day);
  return { day, weekday: new Date(day * DAY).getUTCDay(), minute: p.hour * 60 + p.minute };
};

// Un journal par jour : "g" pour une gourde, "c" pour un café, dans l'ordre
const drinks = (ctx, day) => ctx.state.log[day] ?? "";
const sum = text => [...text].reduce((n, k) => n + (k === "c" ? COFFEE : BOTTLE), 0);
const liters = cl => (cl / 100).toLocaleString(LANG, { maximumFractionDigits: 2 }) + " L";
const sayTime = min => Math.floor(min / 60) + ":" + String(min % 60).padStart(2, "0");
const many = (n, one) => n + " " + one + (n > 1 ? "s" : "");

function status(ctx) {
  const { day, weekday, minute } = clockOf(ctx), list = drinks(ctx, day), total = sum(list);
  const workday = WORK.days.includes(weekday), plan = workday && minute < WORK.to;
  const due = plan ? Math.min(GOAL, STEPS.filter(s => s <= minute).length * BOTTLE) : 0;
  const base = { day, weekday, list, total, workday, late: false, due };
  if (total >= GOAL) return { ...base, words: "Objectif atteint", brief: "Atteint" };
  if (total < due) return { ...base, late: true, words: liters(due - total) + " de retard", brief: "Retard" };
  const step = STEPS.findIndex((s, i) => total < (i + 1) * BOTTLE);
  if (plan && step >= 0) return { ...base, words: liters((step + 1) * BOTTLE - total) + " avant " + sayTime(STEPS[step]), brief: "Bu" };
  return { ...base, words: "Reste " + liters(GOAL - total), brief: "Bu" };
}

// 15 carreaux de 0,1 L : une rangée est une gourde, avec son heure au bout
function board(s, m, { gap = 6, radius = 8, times = false } = {}) {
  const lit = Math.floor(s.total / TILE);
  return Column(m.semantics({ contentDescription: liters(s.total) + " sur " + liters(GOAL) }), { verticalArrangement: Arrangement.spacedBy(gap) },
    STEPS.map((step, r) => Row(M.fillMaxWidth().weight(1), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(gap) },
      Array.from({ length: BOTTLE / TILE }, (_, c) => {
        const i = r * (BOTTLE / TILE) + c, on = i < lit, late = !on && i * TILE < s.due, shape = RoundedCornerShape(radius);
        const tile = M.weight(1).fillMaxHeight().background(on ? K.accent : late ? K.lateFill : K.track, shape);
        return Box(late ? tile.border(2, K.late, shape) : tile);
      }),
      times ? say(sayTime(step), 13, Medium, s.late && (r + 1) * BOTTLE <= s.due && s.total < (r + 1) * BOTTLE ? K.late : K.soft, M.width(42), { textAlign: TextAlign.End, fontFeatureSettings: "tnum" }) : null)));
}

// La semaine : une barre par jour, aujourd'hui en clair
function week(ctx, s, high) {
  const monday = s.day - (s.weekday + 6) % 7, bar = high - 22;
  return Row(M.fillMaxWidth().height(high), { verticalAlignment: Alignment.Bottom }, Array.from({ length: 7 }, (_, i) => {
    const day = monday + i, got = sum(drinks(ctx, day)), now = day === s.day, date = new Date(day * DAY);
    return Column(M.weight(1).semantics({ contentDescription: formatOf(LANG, { weekday: "long", timeZone: "UTC" }).format(date) + ", " + liters(got) }), { horizontalAlignment: center, verticalArrangement: Arrangement.spacedBy(4) },
      Box(M.size(10, Math.max(10, Math.min(1, got / GOAL) * bar)).background(now ? K.late : got ? K.accent : K.track, CircleShape)),
      say(formatOf(LANG, { weekday: "narrow", timeZone: "UTC" }).format(date), 13, now ? Bold : Normal, now ? K.ink : K.soft));
  }));
}

widget = {
  initialState: { log: {} },
  refreshMinutes: 360,
  // Rien ne sonne : l'image change d'elle-même à minuit, au début du travail, à chaque étape et à la fin
  timeline(ctx) {
    const d = new Date(ctx.now), marks = [0, WORK.from, ...STEPS, WORK.to];
    return [0, 1, 2].flatMap(n => marks.map(min => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 0, min).getTime() + 1000)).filter(at => at > ctx.now).map(at => ({ at, state: {} }));
  },
  actions: {
    add(ctx, args) {
      const { day } = clockOf(ctx), kind = args?.kind === "c" ? "c" : "g";
      ctx.state.log[day] = (drinks(ctx, day) + kind).slice(0, 40);
      for (const old of Object.keys(ctx.state.log)) if (+old < day - 60) delete ctx.state.log[old];
    },
    undo(ctx) { const { day } = clockOf(ctx); ctx.state.log[day] = drinks(ctx, day).slice(0, -1); },
  },
  control: ctx => ({ title: "Gourde de " + liters(BOTTLE), value: liters(sum(drinks(ctx, clockOf(ctx).day))) + " bu", icon: "add", action: "add" }),
  render(ctx) {
    const s = status(ctx), W = ctx.width, H = ctx.height, E = W < 150 || H < 130 ? 16 : 20, inner = W - 2 * E, tint = s.late ? K.late : K.accent;
    const low = ctx.size === "small" && (H < 196 || W < 150), flat = ctx.size === "wide" && H < 160;

    const undo = Box(s.list ? M.size(32).clip(CircleShape).clickable(action("undo")) : M.size(32).alpha(0), { contentAlignment: Alignment.Center }, Icon("arrowBendUpLeft", M.size(20), { tint: K.soft, contentDescription: "Annuler le dernier ajout" }));
    // text : null, la forme seule ; sinon le mot du bouton
    const key = (kind, text, m) => Row((kind === "g" ? m.height(40).clip(CircleShape).background(K.accent) : m.height(40).clip(CircleShape).border(1.5, K.accent, CircleShape)).clickable(action("add", { kind })).semantics({ contentDescription: kind === "g" ? "Ajouter une gourde" : "Ajouter un café" }), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(6, center) },
      kind === "g" ? bottle(K.onAccent) : Icon("coffeeCup", M.size(20), { tint: K.ink }), text ? say(text, 15, SemiBold, kind === "g" ? K.onAccent : K.ink) : null);
    const keys = (room, m = M.fillMaxWidth()) => Row(m, { horizontalArrangement: Arrangement.spacedBy(8) },
      key("g", room >= 210 ? "Gourde" : room >= 130 ? liters(BOTTLE) : null, M.weight(1)), key("c", room >= 210 ? "Café" : null, room >= 210 ? M.weight(1) : M.width(room >= 130 ? 48 : 40)));
    const head = (room, size = 34) => Row(M.fillMaxWidth(), Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(low ? 2 : 4) },
      low || (ctx.size === "wide" && H < 180 && s.late) ? say(s.brief, 13, SemiBold, tint) : say(room >= 135 ? "Eau et café" : "Bu", 15, Normal, K.soft),
      say(liters(s.total), Math.min(size, room >= 135 ? 34 : room >= 108 ? 28 : 20), Bold, K.ink)), undo);
    const verdict = (size = 15) => Row({ verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(6) }, s.late && inner >= 130 ? Icon("clock", M.size(20), { tint }) : null, say(s.words, size, SemiBold, tint, M.weight(1), { maxLines: size > 13 ? 1 : 2 }));
    const root = child => MaterialTheme({ colorScheme: { primary: K.accent, onPrimary: K.onAccent } }, Surface({ color: GLASS, contentColor: K.ink }, Box(M.fillMaxSize(), Box(M.matchParentSize().border(1.5, K.rim, WidgetCornerShape)), child)));

    if (flat) return root(Row(M.fillMaxSize().padding({ horizontal: E, vertical: 16 }), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(10) },
      Column(M.width(62), { verticalArrangement: Arrangement.spacedBy(4) }, say(s.brief, 13, SemiBold, tint), say(liters(s.total), 20, Bold, K.ink)),
      board(s, M.weight(1).height(40), { gap: 3, radius: 3 }), undo, keys(80, M.width(88))));

    const g = [...s.list].filter(k => k === "g").length, c = s.list.length - g;
    const split = s.list ? [many(g, "gourde"), many(c, "café")] : ["Gourde " + liters(BOTTLE), "Café " + liters(COFFEE)];
    if (ctx.size === "wide") {
      const left = Math.max(110, inner * 0.44);
      return root(Row(M.fillMaxSize().padding(E), { horizontalArrangement: Arrangement.spacedBy(16) },
        Column(M.width(left).fillMaxHeight(), head(left), H >= 180 ? Box(M.padding({ top: 4 }), verdict(left >= 140 ? 15 : 13)) : null, Spacer(M.weight(1)), keys(left)),
        Column(M.weight(1).fillMaxHeight(), { verticalArrangement: Arrangement.spacedBy(8) }, board(s, M.weight(1).fillMaxWidth(), { times: s.workday && inner >= 300 }), inner >= 300 ? say(split.join(" · "), 13, Normal, K.soft) : null)));
    }
    if (ctx.size === "small") return root(Column(M.fillMaxSize().padding(E), { verticalArrangement: Arrangement.spacedBy(8) },
      head(inner, low ? 20 : 28), low ? null : verdict(13), board(s, M.weight(1).fillMaxWidth(), { gap: 4, radius: 4 }), keys(inner)));

    const large = ctx.size === "large";
    const showWeek = large && H >= 380, showSplit = H >= 400;
    return root(Column(M.fillMaxSize().padding(E), { verticalArrangement: Arrangement.spacedBy(12) },
      Column({ verticalArrangement: Arrangement.spacedBy(4) }, head(inner), verdict(inner >= 135 ? 15 : 13)),
      board(s, M.weight(large ? 1 : 2).fillMaxWidth(), { times: large && s.workday, radius: 10 }),
      showSplit ? large ? say(split.join(" · "), 15, Normal, K.soft) : Column({ verticalArrangement: Arrangement.spacedBy(4) }, split.map(t => say(t, inner >= 135 ? 15 : 13, Normal, K.ink))) : null,
      !large && showSplit ? Spacer(M.weight(1)) : null,
      showWeek ? week(ctx, s, H >= 480 ? 96 : 62) : null,
      keys(inner)));
  },
};
