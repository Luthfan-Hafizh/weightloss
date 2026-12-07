/* Phase 1 plan data — transcribed from "Phase1_87-80kg_from_9Dec.docx".
   Everything the site shows about the programme comes from here, so edit this
   file if the plan changes. */
window.PLAN = {
  name: "Phase 1",
  startDate: "2026-12-09",   // Wednesday
  endDate: "2027-02-28",     // Sunday
  week2Start: "2026-12-14",  // first full Monday
  startWeight: 87.5,
  goalWeight: 80,
  finalGoal: 70,

  checkpoints: [
    { date: "2027-01-03", label: "Sun 3 Jan", lo: 85, hi: 86 },
    { date: "2027-01-31", label: "Sun 31 Jan", lo: 82, hi: 83 },
    { date: "2027-02-28", label: "Sun 28 Feb", lo: 79.5, hi: 80.5, display: "~80 kg" }
  ],

  roadmap: [
    { name: "Phase 1", dates: "9 Dec 2026 – 28 Feb 2027", weight: "87.5 → ~80 kg", current: true },
    { name: "Break", dates: "2 weeks at maintenance", weight: "Hold" },
    { name: "Phase 2", dates: "mid-Mar – early Jun", weight: "~80 → ~74 kg" },
    { name: "Break", dates: "2 weeks", weight: "Hold" },
    { name: "Phase 3", dates: "late Jun – Aug", weight: "~74 → 70 kg" }
  ],

  dayTargets: {
    two:  { label: "Two sessions", kcal: "2,600–2,700", protein: "~180 g", water: 4, palms: 5 },
    sat:  { label: "One session",  kcal: "2,400",       protein: "~180 g", water: 4, palms: 5 },
    rest: { label: "Rest day",     kcal: "2,100–2,200", protein: "~180 g", water: 3.5, palms: 5 }
  },

  // Personal adjustment: no fruit (banana allergy). Every banana in the original
  // plan is replaced with 300 ml UHT milk — the plan's own stand-in for it.

  // Twelve-week ladder
  weeks: [
    { n: 1,  dates: "9–13 Dec",        type: "Start", trap: "—",          push: "4 × 3", row: "4 × 5", acc: "2–3 sets", fri: 3,    intervals: 3 },
    { n: 2,  dates: "14–20 Dec",       type: "Build", trap: "4 × 3",      push: "4 × 3", row: "4 × 5", acc: "3 sets",   fri: 4,    intervals: 4 },
    { n: 3,  dates: "21–27 Dec",       type: "Build", trap: "5 × 3",      push: "5 × 3", row: "4 × 5", acc: "3 sets",   fri: 4,    intervals: 4 },
    { n: 4,  dates: "28 Dec – 3 Jan",  type: "Light", trap: "3 × 3",      push: "2 × 3", row: "2 × 5", acc: "halved",   fri: null, intervals: 3 },
    { n: 5,  dates: "4–10 Jan",        type: "Build", trap: "5 × 3",      push: "5 × 3", row: "4 × 5", acc: "3 sets",   fri: 5,    intervals: 5 },
    { n: 6,  dates: "11–17 Jan",       type: "Build", trap: "5 × 3",      push: "5 × 3", row: "4 × 6", acc: "3 sets",   fri: 5,    intervals: 5 },
    { n: 7,  dates: "18–24 Jan",       type: "Build", trap: "6 × 3",      push: "5 × 3", row: "4 × 6", acc: "3 sets",   fri: 6,    intervals: 5 },
    { n: 8,  dates: "25–31 Jan",       type: "Light", trap: "3 × 3",      push: "2 × 3", row: "2 × 5", acc: "halved",   fri: null, intervals: 3 },
    { n: 9,  dates: "1–7 Feb",         type: "Peak",  trap: "5 × 3",      push: "5 × 3", row: "4 × 5", acc: "3 sets",   fri: 5,    intervals: 6 },
    { n: 10, dates: "8–14 Feb",        type: "Peak",  trap: "6 × 2",      push: "5 × 3", row: "4 × 6", acc: "3 sets",   fri: 6,    intervals: 6 },
    { n: 11, dates: "15–21 Feb",       type: "Light", trap: "3 × 3",      push: "2 × 3", row: "2 × 5", acc: "halved",   fri: null, intervals: 3 },
    { n: 12, dates: "22–28 Feb",       type: "Test",  trap: "4 × 2 heavy", push: "4 × 3", row: "3 × 5", acc: "2 sets",  fri: 4,    intervals: 4 }
  ],

  // Exercise library. `ladder` = which ladder column sets the sets × reps.
  exercises: {
    "trap-jump":   { name: "Trap bar jump squat", cue: "Land, stand up, breathe, then jump again. Never continuous.", q: "trap bar jump squat technique" },
    "broad-jump":  { name: "Broad jump", cue: "Stick the landing. Full reset between reps.", q: "broad jump technique" },
    "trap-dl":     { name: "Trap bar deadlift", cue: "Bar fast off the floor, flat back, stop 2–3 reps before failure. The main lift of the programme.", q: "trap bar deadlift form", main: true, step: "+5–10 kg" },
    "bss":         { name: "Bulgarian split squat", cue: "Per leg. Controlled down, drive up.", q: "bulgarian split squat dumbbell form" },
    "goblet":      { name: "Goblet squat", cue: "Elbows inside knees, chest tall.", q: "goblet squat form" },
    "hip-thrust":  { name: "Hip thrust, 3 s hold", cue: "Squeeze and hold 3 seconds at the top.", q: "bodyweight hip thrust form" },
    "calf":        { name: "Calf raise", cue: "Full stretch at the bottom, pause at the top.", q: "standing calf raise form" },
    "mb-rot":      { name: "Med ball rotational throw", cue: "Side-on to the wall. Throw as hard as you can — if rep 4 is slower than rep 1, the set is done.", q: "med ball rotational throw wall" },
    "mb-slam":     { name: "Med ball overhead slam", cue: "Full extension overhead, slam through the floor.", q: "medicine ball overhead slam form" },
    "push-press":  { name: "Dumbbell push press", cue: "Dip and drive with the legs; the press finishes it.", q: "dumbbell push press form", main: true, step: "+2–2.5 kg" },
    "row":         { name: "Barbell row", cue: "Flat back, pull to the lower ribs.", q: "barbell row form", main: true, step: "+2–2.5 kg" },
    "pulldown":    { name: "Lat pulldown", cue: "Chest up, pull elbows to the ribs.", q: "lat pulldown form" },
    "cable-punch": { name: "Cable punch — jab, cross, L hook, R hook", cue: "All four punches, every time. Last time this drifted to cross and left hook only.", q: "cable punch resistance boxing" },
    "face-pull":   { name: "Face pull", cue: "Light. Pull to the eyebrows, thumbs back.", q: "face pull form" },
    "russian":     { name: "Russian twist, slow", cue: "Per side, slow and controlled.", q: "weighted russian twist slow form" },
    "neck":        { name: "Neck isometrics", cue: "Hand on forehead, back, each side. Push, don't move.", q: "neck isometric exercises hand" },
    "chops":       { name: "Cable rotational chop", cue: "Swap for med ball throws if the gym has no med ball: 4 × 6 per side, 2 min rest.", q: "cable rotational chop" },
    "pogo":        { name: "Pogo jumps", cue: "Stiff ankles, quick ground contact.", q: "pogo jumps technique" },
    "sl-rdl":      { name: "Single-leg RDL", cue: "Per leg. Hips square, long spine.", q: "single leg romanian deadlift dumbbell form" },
    "db-press":    { name: "Dumbbell press", cue: "Light — this is the flush, not the test.", q: "dumbbell bench press form" },
    "jump-rope":   { name: "Jump rope", cue: "Conditioning block — 40 s.", q: "jump rope boxing footwork beginner" },
    "bw-squat":    { name: "Bodyweight squat", cue: "Conditioning block — × 20.", q: "bodyweight squat form" },
    "push-up":     { name: "Push-up", cue: "Conditioning block — × 15.", q: "push up proper form" },
    "sprawl":      { name: "Sprawl", cue: "Conditioning block — × 8. Hips down fast.", q: "muay thai sprawl drill" },
    "climber":     { name: "Mountain climbers", cue: "Conditioning block — × 30.", q: "mountain climbers form" },
    "shadowbox":   { name: "Shadowbox, all four punches", cue: "Conditioning block — 45 s. Jab, cross, both hooks.", q: "muay thai shadow boxing beginner" },
    "zone2":       { name: "Zone 2 incline walk", cue: "Talk test: you can say a full sentence. If you can't, drop to 6%.", q: "zone 2 cardio incline treadmill walk explained" },
    "intervals":   { name: "Treadmill incline intervals", cue: "3 min hard, 90 s easy — a round. The last round should feel like the second.", q: "incline treadmill interval walk" }
  },

  // Weekday templates (0 = Sunday … 6 = Saturday)
  days: {
    1: {
      title: "Muay Thai + Strength A", sub: "The heaviest leg day of the week.", type: "two", load: "High — heavy legs",
      am: "Muay Thai class", pm: "Strength A — lower body power",
      timeline: [
        ["07:00", "Wake. 500 ml water."], ["07:30", "3 eggs + 300 ml UHT milk. 500 ml water."],
        ["09:30", "Muay Thai class (to 11:00)"], ["11:30", "Lunch — 1½ palms + rice + sayur"],
        ["15:30", "1 palm"], ["17:00", "Strength A (to 18:10)"],
        ["19:00", "Dinner — 1½ palms + sayur + rice"], ["23:00", "Lights out"]
      ],
      warmup: "Treadmill or bike 4 min · leg swings 10 each way · bodyweight squat × 15 · hip hinge × 10 · 5 small hops.",
      blocks: [
        { name: "Power block — full rest", items: [
          { id: "trap-jump", sets: "4 × 3", load: "empty bar", rest: 120 },
          { id: "broad-jump", sets: "3 × 3", load: "bodyweight", rest: 120 },
          { id: "trap-dl", sets: "4 × 3", ladder: "trap", load: "Work up in 10 kg steps until the bar slows — use 15 kg below that. Likely bar + 40–50 kg", rest: 150, restLabel: "2–3 min" }
        ]},
        { name: "Strength block", items: [
          { id: "bss", sets: "3 × 8 / leg", load: "10–12 kg", rest: 90, acc: true },
          { id: "goblet", sets: "3 × 8", load: "16–20 kg", rest: 90, acc: true },
          { id: "hip-thrust", sets: "3 × 10", load: "bodyweight", rest: 60, acc: true },
          { id: "calf", sets: "3 × 15", load: "bodyweight", rest: 45, acc: true }
        ]}
      ],
      notes: ["No treadmill afterwards. Monday is a lifting day."]
    },
    2: {
      title: "Muay Thai + sparring, Zone 2", sub: "Active recovery. Easy on purpose so Wednesday can be hard.", type: "two", load: "Medium — sparring + easy cardio",
      am: "Muay Thai + sparring at 50–60% power", pm: "Zone 2 — 40 min",
      timeline: [
        ["07:30", "3 eggs + 300 ml UHT milk. 500 ml water."], ["09:30", "Muay Thai + sparring at 50–60% (to 11:00)"],
        ["11:30", "Lunch — 1½ palms + rice + sayur"], ["15:30", "1 palm"],
        ["17:00", "Zone 2 (to 17:50)"], ["19:00", "Dinner — 1½ palms + sayur"], ["23:00", "Lights out"]
      ],
      cardio: { id: "zone2", rows: [["Warm-up", "4 km/h", "4%", "5 min"], ["Main", "4 km/h", "8%", "40 min"], ["Cool-down", "4 km/h", "4%", "5 min"]] },
      notes: [
        "Sparring is technique, not a fight. Timing, distance, staying calm. Use everything — jab, cross, both hooks, kicks both sides, teeps, knees, clinch.",
        "Option: swap the afternoon Zone 2 for a 3 km easy jog before class (have 2 eggs and 300 ml milk first). Do not do both."
      ]
    },
    3: {
      title: "Muay Thai + Strength B", sub: "Upper body and rotation — what a cross and a round kick are made of.", type: "two", load: "High — heavy upper",
      am: "Muay Thai class", pm: "Strength B — upper body + rotation",
      timeline: [
        ["07:30", "3 eggs + 300 ml UHT milk. 500 ml water."], ["09:30", "Muay Thai class (to 11:00)"],
        ["11:30", "Lunch — 1½ palms + rice + sayur"], ["15:30", "1 palm"],
        ["17:00", "Strength B (to 18:15)"], ["19:00", "Dinner — 1½ palms + sayur + rice"], ["23:00", "Lights out"]
      ],
      warmup: "Band pull-apart 2 × 15 · shoulder dislocates 2 × 10 · trunk rotations 20 each side · 10 slow push-ups.",
      blocks: [
        { name: "Power block — full rest", items: [
          { id: "mb-rot", sets: "4 × 4 / side", load: "5 kg", rest: 120 },
          { id: "mb-slam", sets: "3 × 5", load: "5 kg", rest: 90 },
          { id: "push-press", sets: "4 × 3", ladder: "push", load: "A weight you could press 6 times, minus 2 kg. Likely 10–12 kg", rest: 120 }
        ]},
        { name: "Strength block", items: [
          { id: "row", sets: "4 × 5", ladder: "row", load: "A weight you could do 8 with — likely 40–45 kg", rest: 120 },
          { id: "pulldown", sets: "3 × 8", load: "36 kg", rest: 90, acc: true },
          { id: "cable-punch", sets: "3 × 5 each punch", load: "7.5–10 kg", rest: 75, restLabel: "60–90 s", acc: true },
          { id: "face-pull", sets: "2 × 15", load: "light", rest: 60, acc: true },
          { id: "russian", sets: "3 × 10 / side", load: "6–8 kg", rest: 60, acc: true },
          { id: "neck", sets: "2 × 20 s each", load: "own hand", rest: 30, acc: true }
        ]}
      ],
      notes: ["Med ball throws are the point of this session.", "No gym med ball? Do cable rotational chops instead, 4 × 6 per side, 2 min rest."]
    },
    4: {
      title: "Muay Thai + pads, intervals", sub: "The hardest conditioning day.", type: "two", load: "High — pads + intervals", water: 4.5,
      am: "Muay Thai — pads", pm: "Intervals — 3-minute rounds",
      timeline: [
        ["07:30", "3 eggs + 300 ml UHT milk. 500 ml water."], ["09:30", "Muay Thai — pads (to 11:00)"],
        ["11:30", "Lunch — 1½ palms + rice + sayur"], ["15:30", "1 palm"],
        ["17:00", "Intervals (to 17:50)"], ["19:00", "Dinner — 1½ palms + sayur"], ["23:00", "Lights out"]
      ],
      cardio: { id: "intervals", intervals: true, rows: [["Warm-up", "4 km/h", "4%", "8 min"], ["Hard round", "4 km/h", "12%", "3 min"], ["Easy", "4 km/h", "4%", "90 s"], ["Repeat", "", "", "× rounds"], ["Cool-down", "4 km/h", "4%", "5 min"]] },
      notes: ["If round 3 is already maximal, drop to 10%.", "Nothing after this. No lifting, no core.", "4.5 L today — your sweatiest day. A pinch of salt in one bottle after the intervals."]
    },
    5: {
      title: "Light lift + conditioning", sub: "The one place in the week where you push until it hurts.", type: "two", load: "Medium — light lift, hard finish", water: 4.5,
      am: "Muay Thai class", pm: "Strength C light + conditioning block",
      timeline: [
        ["07:30", "3 eggs + 300 ml UHT milk. 500 ml water."], ["09:30", "Muay Thai class (to 11:00)"],
        ["11:30", "Lunch — 1½ palms + rice + sayur"], ["15:30", "1 palm"],
        ["17:00", "Light lift, then conditioning (to 17:55)"], ["19:00", "Dinner — 1½ palms + sayur"], ["23:00", "Lights out"]
      ],
      blocks: [
        { name: "Part 1 — light lift, 15 min", items: [
          { id: "pogo", sets: "3 × 5", load: "bodyweight", rest: 90 },
          { id: "goblet", sets: "2 × 10", load: "12–16 kg (light)", rest: 60 },
          { id: "sl-rdl", sets: "2 × 8 / leg", load: "8–10 kg", rest: 60 },
          { id: "db-press", sets: "2 × 10", load: "8–10 kg", rest: 60 }
        ]}
      ],
      circuit: [["jump-rope", "40 s"], ["bw-squat", "× 20"], ["push-up", "× 15"], ["sprawl", "× 8"], ["climber", "× 30"], ["shadowbox", "45 s"]],
      notes: ["30 s rest between rounds. No rest inside a round. The last round should be unpleasant.", "If the morning class was already a brutal conditioning session, skip Part 2 — your coach already did Friday."]
    },
    6: {
      title: "Aerobic base", sub: "One session. This is what makes round 4 feel like round 2.", type: "sat", load: "Low",
      am: "Muay Thai class or long Zone 2 — one, not both", pm: null,
      timeline: [
        ["08:00", "Breakfast — 1 palm + 1 fist rice"], ["Morning", "Class or Zone 2 — one, not both"],
        ["12:30", "Lunch — 1½ palms + rice + sayur"], ["16:00", "1 palm"],
        ["19:00", "Dinner — 1½ palms + sayur, little rice"], ["23:00", "Lights out"]
      ],
      cardio: { id: "zone2", long: true, rows: [["Warm-up", "4 km/h", "4%", "5 min"], ["Main", "4 km/h", "8%", "45 → 60 min by week 9"], ["Cool-down", "4 km/h", "4%", "5 min"]] },
      notes: ["Option A — Muay Thai class. That is the whole day.", "Option B — long Zone 2, or an easy 5 km jog outdoors at a talking pace.", "No sparring. No lifting."]
    },
    0: {
      title: "Rest + weigh-in", sub: "Six hard days only pay off if this one is empty.", type: "rest", load: "Zero",
      am: null, pm: null,
      timeline: [
        ["Wake", "Toilet → weigh → waist → then eat"], ["08:00", "1 palm + 1 fist rice"],
        ["12:30", "1½ palms + rice + sayur"], ["16:00", "1 palm"],
        ["19:00", "1½ palms + sayur, no rice or very little"], ["22:30", "Lights out — get 8 hours"]
      ],
      notes: ["None. A slow walk outside is fine. Nothing with a number on it.",
        "Shopping & prep: 2 dozen eggs (boil 6 now, 6 on Wednesday) · UHT milk · tahu, tempe, ayam dada, ikan.",
        "If breakfast needs thinking while you're already late, it won't happen."]
    }
  },

  // Special first-five-days overrides
  firstDays: {
    "2026-12-09": { note: "Baseline day. Before eating: toilet → weigh → waist at the navel (shoelace) → front & side photo. Then eat.", pm: "Strength B — find your push press and row weights", baseline: true },
    "2026-12-10": { pm: "Intervals — 3 rounds only this week" },
    "2026-12-11": { pm: "Strength C light + 3 conditioning rounds" },
    "2026-12-12": { am: "Class or Zone 2 40 min" },
    "2026-12-13": { note: "First weigh-in. The first one or two will drop fast — 1.5 to 2.5 kg. That's mostly water and salt. Don't change anything because of it." }
  },

  rules: [
    ["Eat before the morning class", "The habit that made the biggest difference to how sessions feel."],
    ["5 palms over 4 meals", "Never save 3 palms for the evening — that is how days get missed."],
    ["Power rest 2–3 min, conditioning rest 30 s", "Never mixed. The biggest correction from last time."],
    ["Stop a power set when a rep slows down", "Whatever number is on the page."],
    ["Minimum 6 hours between sessions", "09:30 class, 17:00 gym."],
    ["Under 6 hours sleep → no afternoon session", "Not postponed. Morning only that day."],
    ["Sunday is empty", "No class, no treadmill, no “light technique”."],
    ["Do not add sets", "If a session feels short, it is short on purpose. Friday is where you empty the tank."],
    ["Sayur at 2 meals", "Order it in the same breath as the protein."],
    ["One adjustment per week", "Change two things and Sunday tells you nothing."]
  ],

  remember: [
    "Wednesday 9 Dec: weigh, waist, photo — before eating.",
    "Eat before the morning class. Every day.",
    "5 palms over 4 meals. Never saved for the evening.",
    "4 litres of water, most of it before 19:00.",
    "Power rest 2–3 min. Conditioning rest 30 s. Never mixed.",
    "Don't add sets. Friday is where you empty the tank.",
    "Lights out 23:00. Under 6 hours = no afternoon session.",
    "Sayur at 2 meals, ordered with the protein.",
    "Sunday empty. Weigh and measure before eating.",
    "Light weeks 4, 8 and 11 are not optional."
  ],

  palms: {
    one: ["1 piece ayam dada, palm-sized, as thick as your hand", "1 fillet ikan", "3 eggs", "1 block tempe", "1 bowl ayam suwir", "4–5 skewers sate ayam"],
    half: ["2 eggs", "1 block tahu", "1 bowl bakso pentol", "Kikil, kulit, usus, otak, cilok, siomay"]
  },

  // kcal spent per gram of protein (midpoint used for the bar, label keeps the range)
  proteinValue: [
    { food: "Sate ayam, grilled, no peanut sauce", v: 10, label: "~10" },
    { food: "Kerang, cumi, udang", v: 12.5, label: "~11–14" },
    { food: "Boiled eggs", v: 12, label: "~12" },
    { food: "Ikan bakar", v: 12, label: "~12" },
    { food: "Steamed ayam kampung", v: 13, label: "~13" },
    { food: "Ayam dada geprek", v: 13, label: "~13" },
    { food: "Tahu", v: 15, label: "~15" },
    { food: "Kikil, kulit, usus", v: 25, label: "~22–28" },
    { food: "Sate kulit ayam", v: 25, label: "~25" },
    { food: "Otak sapi", v: 25, label: "~25" },
    { food: "Takoyaki", v: 30, label: "~30" },
    { food: "Onigiri", v: 33, label: "~33" },
    { food: "Cilok, bakso pentol", v: 35, label: "~35+" },
    { food: "Cheesecake, Magnum Almond", v: 55, label: "~55+" }
  ],

  warningSigns: [
    "Usual weights feel heavy for three sessions in a row",
    "Joints ache — not muscles",
    "Sleep gets worse even though you are tired",
    "Morning heart rate clearly higher than normal"
  ],

  ramadan: {
    from: "2027-02-08", to: "2027-03-09",
    rows: [
      ["Sessions", "One a day — light technique or Zone 2 about 60–90 min before iftar, or the class after tarawih"],
      ["Lifting", "Strength A and B once a week each, sets halved, weights held"],
      ["Calories", "Maintenance — this becomes the planned break, not a deficit"],
      ["Protein", "Still 5 palms: 2 at iftar, 1 later in the evening, 2 at sahur"],
      ["Water", "Spread 3+ litres from iftar to sahur"],
      ["Phase 2", "Starts after Eid"]
    ]
  }
};

/* Default demo videos — picked from YouTube search on 7 Dec 2026 and checked
   to allow embedding. Swap any of them from the video window ("Pin"). */
window.PLAN.defaultVideos = {
  "trap-jump":   { id: "qQwvRCIp-fw", title: "Trap Bar Jump — Mike Boyle Strength & Conditioning" },
  "broad-jump":  { id: "XqpN9AbLMe4", title: "Broad Jump Technique — VelocityMTP" },
  "trap-dl":     { id: "TU2xZ7s4jus", title: "The Trap Bar Deadlift — Alan Thrall" },
  "bss":         { id: "Fmjj7wFJWRE", title: "Bulgarian Split Squat with Dumbbells — The Active Life" },
  "goblet":      { id: "gCESNsDsbqk", title: "Goblet Squats: Proper Form — BuiltLean" },
  "hip-thrust":  { id: "7XuNzi5rcj4", title: "Bodyweight Hip Thrust — PureGym" },
  "calf":        { id: "nnPGrBLNlaw", title: "Calf Raises — MGH Orthopaedics" },
  "mb-rot":      { id: "DttZ5JU-b_U", title: "Rotational Med Ball Throws — CORE Strong Fitness" },
  "mb-slam":     { id: "QxYhFwMd1Ks", title: "Med Ball Slam — CORE Strong Fitness" },
  "push-press":  { id: "4tCaD42ghlc", title: "The Dumbbell Push Press — CrossFit" },
  "row":         { id: "kBWAon7ItDw", title: "How to Barbell Row Properly — Jeremy Ethier" },
  "pulldown":    { id: "CAwf7n6Luuc", title: "Lat Pulldown: 3 Golden Rules — ScottHermanFitness" },
  "cable-punch": { id: "z0y6y0dksZs", title: "Cable Punch (Cross) — Train With Naghi" },
  "face-pull":   { id: "0Po47vvj9g4", title: "Cable Face Pulls — PureGym" },
  "russian":     { id: "99T1EfpMwPA", title: "Russian Twist — PureGym" },
  "neck":        { id: "0kWF968uFXY", title: "Isometric Neck Strengthening — Dr. Brian Abelson" },
  "chops":       { id: "gcGNypjIQDo", title: "Cable Woodchop (High to Low) — Rob Morgan" },
  "pogo":        { id: "j0nl5dWuqN4", title: "Pogo Jumps Tutorial — Runna" },
  "sl-rdl":      { id: "lI8-igvsnVQ", title: "Dumbbell Single Leg RDL — The Active Life" },
  "db-press":    { id: "QsYre__-aro", title: "Dumbbell Press: 5 Mistakes — Jeremy Ethier" },
  "jump-rope":   { id: "1-KvIEU03yc", title: "Jump Rope Boxer Skip in 5 Steps — Jump Rope Dudes" },
  "bw-squat":    { id: "l83R5PblSMA", title: "How to Bodyweight Squat — PureGym" },
  "push-up":     { id: "WDIpL0pjun0", title: "How to do a Push-Up — NASM" },
  "sprawl":      { id: "jdYw85tvskA", title: "Sprawls — Functional Bodybuilding" },
  "climber":     { id: "cnyTQDSE884", title: "How to Do Mountain Climbers — Well+Good" },
  "shadowbox":   { id: "D9F5Bi47Zbg", title: "5-Minute Muay Thai Shadow Boxing — Sean Fagan" },
  "zone2":       { id: "L5J6sgQLvuE", title: "How & Why to Get Zone 2 Cardio — Huberman Lab Clips" },
  "intervals":   { id: "rMxxdKTlB18", title: "High Incline Treadmill Walking — Ilium Films Fitness" }
};
