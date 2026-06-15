/* =========================================================
   PULSE — Fitness Tracker (vanilla JS)
   Persists everything to LocalStorage.
   ========================================================= */
(function () {
  "use strict";

  // -------------------- Constants & storage --------------------
  const LS = {
    profile: "ft_profile",
    workouts: "ft_workouts", // { "YYYY-MM-DD": [workout] }
    notes: "ft_notes", // { "YYYY-MM-DD": "..." }
    templates: "ft_templates", // [template]
    completion: "ft_completion", // { "YYYY-MM-DD": { workoutId: { exerciseRowId: true } } }
    rest: "ft_rest", // { "YYYY-MM-DD": true }
    selectedDate: "ft_selected",
    theme: "ft_theme",
    units: "ft_units",
    energy: "ft_energy", // { activity, duration, intensity }
    streakLongest: "ft_longest_streak",
  };

  const uid = () => Math.random().toString(36).slice(2, 10);
  const todayKey = (d = new Date()) => {
    const y = d.getFullYear(),
      m = String(d.getMonth() + 1).padStart(2, "0"),
      day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };
  const fromKey = (k) => {
    const [y, m, d] = k.split("-").map(Number);
    return new Date(y, m - 1, d);
  };
  const fmtLong = (d) =>
    d.toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  const fmtShort = (d) =>
    d.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    });

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));

  const load = (k, fb) => {
    try {
      const v = localStorage.getItem(k);
      return v == null ? fb : JSON.parse(v);
    } catch {
      return fb;
    }
  };
  const save = (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {}
  };

  // -------------------- Exercise Library --------------------
  const EXERCISES = [
    {
      id: "bench-press",
      name: "Barbell Bench Press",
      category: "Push",
      primary: ["Chest"],
      secondary: ["Triceps", "Front Delts"],
      difficulty: "Intermediate",
      equipment: "Barbell, Bench",
      tips: [
        "Retract scapula",
        "Feet flat",
        "Slight arch in lower back",
        "Bar over mid-chest",
      ],
      mistakes: [
        "Flaring elbows 90°",
        "Bouncing bar off chest",
        "Lifting hips off bench",
      ],
      dSets: 4,
      dReps: 8,
    },
    {
      id: "incline-db-press",
      name: "Incline Dumbbell Press",
      category: "Push",
      primary: ["Upper Chest"],
      secondary: ["Front Delts", "Triceps"],
      difficulty: "Intermediate",
      equipment: "Dumbbells, Incline bench",
      tips: [
        "Bench 30°–45°",
        "Wrists stacked over elbows",
        "Squeeze chest at top",
      ],
      mistakes: [
        "Bench too steep (becomes shoulder press)",
        "Locking elbows hard",
      ],
      dSets: 3,
      dReps: 10,
    },
    {
      id: "ohp",
      name: "Overhead Press",
      category: "Push",
      primary: ["Shoulders"],
      secondary: ["Triceps", "Upper Chest", "Core"],
      difficulty: "Intermediate",
      equipment: "Barbell",
      tips: [
        "Brace core",
        "Glutes tight",
        "Bar path straight up",
        "Tuck chin slightly",
      ],
      mistakes: [
        "Leaning back too much",
        "Pressing in front of face the whole way",
      ],
      dSets: 4,
      dReps: 6,
    },
    {
      id: "dips",
      name: "Parallel Bar Dips",
      category: "Push",
      primary: ["Chest", "Triceps"],
      secondary: ["Front Delts"],
      difficulty: "Intermediate",
      equipment: "Dip bars",
      tips: [
        "Lean forward for chest emphasis",
        "Lower until shoulder ~ elbow level",
      ],
      mistakes: [
        "Too narrow shoulder shrugging",
        "Going too low (shoulder strain)",
      ],
      dSets: 3,
      dReps: 10,
    },
    {
      id: "pushup",
      name: "Push-Up",
      category: "Push",
      primary: ["Chest"],
      secondary: ["Triceps", "Core", "Front Delts"],
      difficulty: "Beginner",
      equipment: "Bodyweight",
      tips: [
        "Plank line head-to-heel",
        "Elbows 45° from torso",
        "Full lockout",
      ],
      mistakes: ["Sagging hips", "Half reps", "Flared elbows"],
      dSets: 3,
      dReps: 15,
    },
    {
      id: "tri-pushdown",
      name: "Triceps Pushdown",
      category: "Push",
      primary: ["Triceps"],
      secondary: [],
      difficulty: "Beginner",
      equipment: "Cable",
      tips: ["Elbows pinned to sides", "Squeeze at full extension"],
      mistakes: ["Using shoulders", "Leaning forward to push"],
      dSets: 3,
      dReps: 12,
    },
    {
      id: "lat-raise",
      name: "Lateral Raise",
      category: "Push",
      primary: ["Side Delts"],
      secondary: [],
      difficulty: "Beginner",
      equipment: "Dumbbells",
      tips: ["Lead with elbows", "Slight bend", "Pause at top"],
      mistakes: ["Swinging", "Going above 90° hard", "Shrugging traps"],
      dSets: 3,
      dReps: 15,
    },

    {
      id: "deadlift",
      name: "Conventional Deadlift",
      category: "Pull",
      primary: ["Posterior Chain"],
      secondary: ["Hamstrings", "Glutes", "Back", "Forearms"],
      difficulty: "Advanced",
      equipment: "Barbell",
      tips: [
        "Bar over mid-foot",
        "Lats tight (pit-in-armpit)",
        "Push floor away",
        "Lockout w/ glutes",
      ],
      mistakes: [
        "Rounded lower back",
        "Bar drifting away",
        "Hyperextending at top",
      ],
      dSets: 4,
      dReps: 5,
    },
    {
      id: "pullup",
      name: "Pull-Up",
      category: "Pull",
      primary: ["Lats", "Upper Back"],
      secondary: ["Biceps", "Rear Delts"],
      difficulty: "Intermediate",
      equipment: "Pull-up bar",
      tips: [
        "Initiate w/ scapular depression",
        "Drive elbows to pockets",
        "Chin clear bar",
      ],
      mistakes: ["Kipping uncontrolled", "Half ROM", "Shrugging neck"],
      dSets: 4,
      dReps: 8,
    },
    {
      id: "bent-row",
      name: "Barbell Bent-Over Row",
      category: "Pull",
      primary: ["Mid-Back", "Lats"],
      secondary: ["Rear Delts", "Biceps"],
      difficulty: "Intermediate",
      equipment: "Barbell",
      tips: ["Hinge 45°", "Neutral spine", "Pull to lower ribs"],
      mistakes: ["Standing up while pulling", "Yanking with arms only"],
      dSets: 4,
      dReps: 8,
    },
    {
      id: "db-row",
      name: "One-Arm Dumbbell Row",
      category: "Pull",
      primary: ["Lats"],
      secondary: ["Mid-Back", "Biceps"],
      difficulty: "Beginner",
      equipment: "Dumbbell, Bench",
      tips: ["Flat back", "Pull to hip pocket", "Squeeze at top"],
      mistakes: ["Rotating torso", "Pulling with biceps"],
      dSets: 3,
      dReps: 10,
    },
    {
      id: "face-pull",
      name: "Face Pull",
      category: "Pull",
      primary: ["Rear Delts"],
      secondary: ["Mid-Back", "Rotator Cuff"],
      difficulty: "Beginner",
      equipment: "Cable, Rope",
      tips: [
        "Pull rope to forehead",
        "External rotation at end",
        "Light weight, high reps",
      ],
      mistakes: ["Going too heavy", "Elbows below shoulders"],
      dSets: 3,
      dReps: 15,
    },
    {
      id: "bicep-curl",
      name: "Dumbbell Bicep Curl",
      category: "Pull",
      primary: ["Biceps"],
      secondary: ["Forearms"],
      difficulty: "Beginner",
      equipment: "Dumbbells",
      tips: ["Elbows fixed", "Supinate as you curl", "Control the negative"],
      mistakes: ["Swinging body", "Half reps", "Wrist flexing"],
      dSets: 3,
      dReps: 12,
    },
    {
      id: "hammer-curl",
      name: "Hammer Curl",
      category: "Pull",
      primary: ["Brachialis", "Biceps"],
      secondary: ["Forearms"],
      difficulty: "Beginner",
      equipment: "Dumbbells",
      tips: ["Neutral grip throughout", "Slow eccentric"],
      mistakes: ["Body english", "Cheating with shoulders"],
      dSets: 3,
      dReps: 12,
    },

    {
      id: "back-squat",
      name: "Back Squat",
      category: "Legs",
      primary: ["Quads", "Glutes"],
      secondary: ["Hamstrings", "Core", "Back"],
      difficulty: "Intermediate",
      equipment: "Barbell, Rack",
      tips: [
        "Brace core",
        "Knees track over toes",
        "Below parallel if mobility allows",
      ],
      mistakes: ["Knee cave", "Heel rise", "Excessive forward lean"],
      dSets: 5,
      dReps: 5,
    },
    {
      id: "front-squat",
      name: "Front Squat",
      category: "Legs",
      primary: ["Quads"],
      secondary: ["Core", "Upper Back", "Glutes"],
      difficulty: "Advanced",
      equipment: "Barbell",
      tips: ["Elbows high", "Upright torso", "Heels down"],
      mistakes: ["Elbows dropping", "Forward dump"],
      dSets: 4,
      dReps: 6,
    },
    {
      id: "rdl",
      name: "Romanian Deadlift",
      category: "Legs",
      primary: ["Hamstrings", "Glutes"],
      secondary: ["Lower Back"],
      difficulty: "Intermediate",
      equipment: "Barbell",
      tips: ["Soft knees", "Push hips back", "Bar travels along thighs"],
      mistakes: ["Squatting it", "Rounding back", "Hyperextending top"],
      dSets: 4,
      dReps: 8,
    },
    {
      id: "lunge",
      name: "Walking Lunge",
      category: "Legs",
      primary: ["Quads", "Glutes"],
      secondary: ["Hamstrings", "Core"],
      difficulty: "Beginner",
      equipment: "Dumbbells (optional)",
      tips: ["Long enough stride", "Knee tracks toe", "Upright torso"],
      mistakes: ["Short choppy steps", "Front knee caving"],
      dSets: 3,
      dReps: 12,
    },
    {
      id: "leg-press",
      name: "Leg Press",
      category: "Legs",
      primary: ["Quads"],
      secondary: ["Glutes", "Hamstrings"],
      difficulty: "Beginner",
      equipment: "Leg press",
      tips: ["Feet shoulder width", "Don't lock knees", "Full ROM"],
      mistakes: ["Knees caving", "Half reps", "Lifting hips"],
      dSets: 3,
      dReps: 12,
    },
    {
      id: "hip-thrust",
      name: "Hip Thrust",
      category: "Legs",
      primary: ["Glutes"],
      secondary: ["Hamstrings", "Core"],
      difficulty: "Beginner",
      equipment: "Barbell, Bench",
      tips: ["Chin tucked", "Drive through heels", "Squeeze glutes at top"],
      mistakes: ["Overextending lower back", "Insufficient ROM"],
      dSets: 4,
      dReps: 10,
    },
    {
      id: "calf-raise",
      name: "Standing Calf Raise",
      category: "Legs",
      primary: ["Calves"],
      secondary: [],
      difficulty: "Beginner",
      equipment: "Calf machine",
      tips: ["Full stretch at bottom", "Pause at top"],
      mistakes: ["Bouncing", "Partial ROM"],
      dSets: 4,
      dReps: 15,
    },
    {
      id: "leg-curl",
      name: "Lying Leg Curl",
      category: "Legs",
      primary: ["Hamstrings"],
      secondary: [],
      difficulty: "Beginner",
      equipment: "Leg curl machine",
      tips: ["Control eccentric", "Don't lift hips"],
      mistakes: ["Using momentum", "Hips coming up"],
      dSets: 3,
      dReps: 12,
    },

    {
      id: "plank",
      name: "Plank",
      category: "Core",
      primary: ["Core"],
      secondary: ["Shoulders", "Glutes"],
      difficulty: "Beginner",
      equipment: "Bodyweight",
      tips: ["Squeeze glutes", "Long neck", "Breathe"],
      mistakes: ["Sagging hips", "Holding breath"],
      dSets: 3,
      dDur: 60,
    },
    {
      id: "hanging-leg-raise",
      name: "Hanging Leg Raise",
      category: "Core",
      primary: ["Lower Abs"],
      secondary: ["Hip Flexors", "Forearms"],
      difficulty: "Advanced",
      equipment: "Pull-up bar",
      tips: ["Posterior tilt", "Slow and controlled", "Avoid swinging"],
      mistakes: ["Swinging", "Using momentum"],
      dSets: 3,
      dReps: 10,
    },
    {
      id: "cable-crunch",
      name: "Cable Crunch",
      category: "Core",
      primary: ["Abs"],
      secondary: [],
      difficulty: "Beginner",
      equipment: "Cable",
      tips: ["Crunch with abs not hips", "Hold contraction"],
      mistakes: ["Pulling with arms", "Bouncing"],
      dSets: 3,
      dReps: 15,
    },
    {
      id: "russian-twist",
      name: "Russian Twist",
      category: "Core",
      primary: ["Obliques"],
      secondary: ["Abs"],
      difficulty: "Beginner",
      equipment: "Plate/Bodyweight",
      tips: ["Lean back ~45°", "Twist fully", "Feet up for harder"],
      mistakes: ["Hunched back", "Arm swing only"],
      dSets: 3,
      dReps: 20,
    },
    {
      id: "deadbug",
      name: "Deadbug",
      category: "Core",
      primary: ["Core"],
      secondary: [],
      difficulty: "Beginner",
      equipment: "Bodyweight",
      tips: ["Low back flat", "Slow tempo", "Opposite arm + leg"],
      mistakes: ["Arching back", "Holding breath"],
      dSets: 3,
      dReps: 12,
    },

    {
      id: "burpee",
      name: "Burpee",
      category: "Cardio",
      primary: ["Full Body"],
      secondary: [],
      difficulty: "Intermediate",
      equipment: "Bodyweight",
      tips: ["Land soft", "Strong plank", "Explode up"],
      mistakes: ["Sloppy plank", "Skipping push-up"],
      dSets: 4,
      dReps: 12,
    },
    {
      id: "mountain-climber",
      name: "Mountain Climber",
      category: "Cardio",
      primary: ["Core", "Hip Flexors"],
      secondary: ["Shoulders"],
      difficulty: "Beginner",
      equipment: "Bodyweight",
      tips: ["Hands under shoulders", "Hips low and steady"],
      mistakes: ["Hips bouncing", "Short steps"],
      dSets: 3,
      dDur: 45,
    },
    {
      id: "jump-rope",
      name: "Jump Rope",
      category: "Cardio",
      primary: ["Calves", "Cardio"],
      secondary: ["Shoulders"],
      difficulty: "Beginner",
      equipment: "Jump rope",
      tips: ["Wrists flick rope", "Stay on balls of feet", "Relaxed shoulders"],
      mistakes: ["Jumping too high", "Arm rotation instead of wrist"],
      dSets: 5,
      dDur: 60,
    },
    {
      id: "running",
      name: "Steady-State Run",
      category: "Cardio",
      primary: ["Cardio", "Legs"],
      secondary: [],
      difficulty: "Beginner",
      equipment: "None",
      tips: ["Cadence ~170-180", "Mid-foot strike", "Relaxed shoulders"],
      mistakes: ["Overstriding", "Heel striking hard"],
      dSets: 1,
      dDur: 30,
    },
    {
      id: "hiit-bike",
      name: "HIIT — Bike Sprints",
      category: "Cardio",
      primary: ["Cardio", "Legs"],
      secondary: [],
      difficulty: "Intermediate",
      equipment: "Bike",
      tips: ["Max effort 20s", "Rest 40s", "6–10 rounds"],
      mistakes: ["Pacing too easy", "Skipping warm-up"],
      dSets: 8,
      dDur: 60,
    },

    {
      id: "pistol-squat",
      name: "Pistol Squat",
      category: "Calisthenics",
      primary: ["Quads", "Glutes"],
      secondary: ["Core", "Balance"],
      difficulty: "Advanced",
      equipment: "Bodyweight",
      tips: ["Counter-balance arms", "Slow descent", "Foot flat"],
      mistakes: ["Heel rise", "Free leg dragging"],
      dSets: 3,
      dReps: 6,
    },
    {
      id: "muscle-up",
      name: "Muscle-Up",
      category: "Calisthenics",
      primary: ["Lats", "Chest", "Triceps"],
      secondary: ["Core"],
      difficulty: "Advanced",
      equipment: "Bar/Rings",
      tips: ["False grip", "Explosive pull", "Fast transition"],
      mistakes: ["Kipping out of control", "Slow transition"],
      dSets: 3,
      dReps: 5,
    },
    {
      id: "handstand-pushup",
      name: "Handstand Push-Up",
      category: "Calisthenics",
      primary: ["Shoulders", "Triceps"],
      secondary: ["Core"],
      difficulty: "Advanced",
      equipment: "Wall",
      tips: ["Tight core", "Touch head to ground", "Press through palms"],
      mistakes: ["Banana back", "Half ROM"],
      dSets: 3,
      dReps: 6,
    },
    {
      id: "l-sit",
      name: "L-Sit Hold",
      category: "Calisthenics",
      primary: ["Core", "Hip Flexors"],
      secondary: ["Triceps", "Quads"],
      difficulty: "Intermediate",
      equipment: "Parallettes",
      tips: ["Depress shoulders", "Lock knees", "Point toes"],
      mistakes: ["Round back", "Dropping legs"],
      dSets: 4,
      dDur: 20,
    },
    {
      id: "box-jump",
      name: "Box Jump",
      category: "Plyometrics",
      primary: ["Quads", "Glutes"],
      secondary: ["Calves"],
      difficulty: "Intermediate",
      equipment: "Box",
      tips: ["Stick the landing", "Step down", "Soft knees"],
      mistakes: ["Jumping down (bad on knees)", "Looking down"],
      dSets: 5,
      dReps: 5,
    },
    {
      id: "kb-swing",
      name: "Kettlebell Swing",
      category: "Conditioning",
      primary: ["Glutes", "Hamstrings"],
      secondary: ["Core", "Back"],
      difficulty: "Intermediate",
      equipment: "Kettlebell",
      tips: ["Hip hinge not squat", "Snap hips at top", "Float to chest"],
      mistakes: ["Squat-swinging", "Using arms"],
      dSets: 5,
      dReps: 15,
    },
    {
      id: "farmer-walk",
      name: "Farmer's Walk",
      category: "Conditioning",
      primary: ["Forearms", "Traps", "Core"],
      secondary: ["Full Body"],
      difficulty: "Beginner",
      equipment: "Heavy DBs/KBs",
      tips: ["Tall posture", "Squeeze handles", "Short steps"],
      mistakes: ["Shrugging traps high", "Leaning forward"],
      dSets: 4,
      dDur: 40,
    },
    {
      id: "goblet-squat",
      name: "Goblet Squat",
      category: "Legs",
      primary: ["Quads", "Glutes"],
      secondary: ["Core"],
      difficulty: "Beginner",
      equipment: "Dumbbell/KB",
      tips: ["Elbows inside knees at bottom", "Upright torso", "Heels down"],
      mistakes: ["Knees cave", "Heels lift"],
      dSets: 3,
      dReps: 12,
    },
    {
      id: "step-up",
      name: "Step-Up",
      category: "Legs",
      primary: ["Quads", "Glutes"],
      secondary: ["Balance"],
      difficulty: "Beginner",
      equipment: "Box/Bench",
      tips: ["Drive through heel", "Don't push off back leg"],
      mistakes: ["Bouncing off back foot", "Knee caving"],
      dSets: 3,
      dReps: 10,
    },
    {
      id: "glute-bridge",
      name: "Glute Bridge",
      category: "Legs",
      primary: ["Glutes"],
      secondary: ["Hamstrings", "Core"],
      difficulty: "Beginner",
      equipment: "Bodyweight",
      tips: ["Tuck pelvis", "Squeeze glutes hard"],
      mistakes: ["Hyperextending back", "Pushing with quads"],
      dSets: 3,
      dReps: 15,
    },
    {
      id: "shrug",
      name: "Barbell Shrug",
      category: "Pull",
      primary: ["Traps"],
      secondary: [],
      difficulty: "Beginner",
      equipment: "Barbell",
      tips: ["Straight up not rolling", "Hold contraction"],
      mistakes: ["Rolling shoulders", "Bending elbows"],
      dSets: 3,
      dReps: 15,
    },
    {
      id: "dragon-flag",
      name: "Dragon Flag",
      category: "Core",
      primary: ["Abs", "Core"],
      secondary: ["Lats"],
      difficulty: "Advanced",
      equipment: "Bench",
      tips: ["Rigid body", "Slow eccentric", "Posterior pelvic tilt"],
      mistakes: ["Piking", "Touching down too fast"],
      dSets: 3,
      dReps: 6,
    },
    {
      id: "reverse-fly",
      name: "Reverse Fly",
      category: "Pull",
      primary: ["Rear Delts"],
      secondary: ["Mid-Back"],
      difficulty: "Beginner",
      equipment: "Dumbbells",
      tips: ["Soft elbows", "Squeeze shoulder blades", "Lead with pinkies"],
      mistakes: ["Using traps", "Going too heavy"],
      dSets: 3,
      dReps: 15,
    },
    {
      id: "sled-push",
      name: "Sled Push",
      category: "Conditioning",
      primary: ["Quads", "Glutes"],
      secondary: ["Cardio"],
      difficulty: "Intermediate",
      equipment: "Sled",
      tips: ["Low body angle", "Drive long", "Powerful strides"],
      mistakes: ["Upright too soon", "Short choppy steps"],
      dSets: 5,
      dDur: 30,
    },
  ];
  const EX_BY_ID = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));
  const CATEGORIES = [
    "All",
    ...Array.from(new Set(EXERCISES.map((e) => e.category))),
  ];

  // -------------------- App State --------------------
  const state = {
    profile: load(LS.profile, {
      name: "",
      age: 28,
      gender: "male",
      heightCm: 175,
      weightKg: 70,
    }),
    workouts: load(LS.workouts, {}),
    notes: load(LS.notes, {}),
    templates: load(LS.templates, []),
    completion: load(LS.completion, {}),
    rest: load(LS.rest, {}),
    selectedDate: load(LS.selectedDate, todayKey()),
    theme: load(LS.theme, "dark"),
    units: load(LS.units, "metric"),
    energy: load(LS.energy, { activity: 1.55, duration: 45, intensity: 6 }),
    longestEver: load(LS.streakLongest, 0),
    calCursor: null, // {year, month}
    editing: { mode: null, workout: null, template: null, moveWorkoutId: null },
    picker: { target: null, filter: "All", query: "" },
  };
  state.calCursor = (() => {
    const d = fromKey(state.selectedDate);
    return { y: d.getFullYear(), m: d.getMonth() };
  })();

  // -------------------- Unit conversion helpers --------------------
  const cmToIn = (c) => c / 2.54;
  const inToCm = (i) => i * 2.54;
  const kgToLb = (k) => k * 2.20462;
  const lbToKg = (l) => l / 2.20462;

  // -------------------- Theme & units --------------------
  function applyTheme() {
    document.documentElement.setAttribute("data-theme", state.theme);
    save(LS.theme, state.theme);
    if (typeof Chart !== "undefined") {
      renderEnergyCharts();
      renderTrendChart();
    }
  }
  function toggleTheme() {
    state.theme = state.theme === "dark" ? "light" : "dark";
    applyTheme();
  }

  function applyUnits() {
    document.documentElement.setAttribute("data-units", state.units);
    save(LS.units, state.units);
    $$(".u-height").forEach(
      (el) => (el.textContent = state.units === "metric" ? "cm" : "in"),
    );
    $$(".u-weight").forEach(
      (el) => (el.textContent = state.units === "metric" ? "kg" : "lb"),
    );
    $$(".unit-toggle").forEach((group) => {
      group
        .querySelectorAll(".unit-opt")
        .forEach((b) =>
          b.classList.toggle("active", b.dataset.units === state.units),
        );
    });
    // refresh calculator inputs to display in chosen units
    fillCalcInputs();
  }

  // -------------------- Tab system --------------------
  function switchTab(tab) {
    $$(".tab-panel").forEach((p) =>
      p.classList.toggle("active", p.dataset.panel === tab),
    );
    $$(".tab-btn, .btab, .drawer-link").forEach((b) =>
      b.classList.toggle("active", b.dataset.tab === tab),
    );
    $("#mobileDrawer").classList.remove("open");
    if (tab === "workouts") renderWorkouts();
    if (tab === "calendar") {
      renderCalendar();
      renderDayDetail();
    }
    if (tab === "templates") renderTemplates();
    if (tab === "progress") renderProgress();
    if (tab === "calculators") {
      fillCalcInputs();
      recomputeAll();
    }
    if (tab === "dashboard") recomputeAll();
  }

  // -------------------- Modals --------------------
  function openModal(id) {
    $("#" + id).classList.add("open");
    document.body.style.overflow = "hidden";
  }
  function closeModal(id) {
    $("#" + id).classList.remove("open");
    document.body.style.overflow = "";
  }

  // -------------------- Toast --------------------
  function toast(msg, type = "") {
    const el = document.createElement("div");
    el.className = "toast " + type;
    el.textContent = msg;
    $("#toastWrap").appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateX(20px)";
      setTimeout(() => el.remove(), 220);
    }, 2400);
  }

  // -------------------- BMI / BMR / Protein / Water --------------------
  function computeBMI() {
    const h = Number(state.profile.heightCm),
      w = Number(state.profile.weightKg);
    if (!h || !w) return null;
    const bmi = w / Math.pow(h / 100, 2);
    let cat = "Normal",
      catKey = "normal";
    if (bmi < 18.5) {
      cat = "Underweight";
      catKey = "under";
    } else if (bmi < 25) {
      cat = "Normal";
      catKey = "normal";
    } else if (bmi < 30) {
      cat = "Overweight";
      catKey = "over";
    } else {
      cat = "Obese";
      catKey = "obese";
    }
    return { bmi, cat, catKey };
  }
  function computeBMR() {
    const { age, gender, heightCm, weightKg } = state.profile;
    if (!age || !heightCm || !weightKg) return null;
    // Mifflin-St Jeor
    const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
    return gender === "female" ? base - 161 : base + 5;
  }
  function computeProtein() {
    const w = Number(state.profile.weightKg);
    if (!w) return null;
    return {
      maint: Math.round(w * 1.6),
      gain: Math.round(w * 2.2),
      loss: Math.round(w * 2.4),
    };
  }
  function computeWater() {
    const w = Number(state.profile.weightKg);
    if (!w) return null;
    const ml = Math.round(w * 35);
    return { ml, l: ml / 1000, oz: Math.round(ml / 29.5735) };
  }
  function computeEnergy() {
    const bmr = computeBMR();
    if (!bmr) return null;
    const { activity, duration, intensity } = state.energy;
    const w = Number(state.profile.weightKg) || 70;
    // METs * weight * hours
    const exerciseCals = Math.round(intensity * w * (Number(duration) / 60));
    const tdee = Math.round(bmr * activity);
    const tef = Math.round(tdee * 0.1);
    const bmrR = Math.round(bmr);
    let neat = tdee - bmrR - exerciseCals - tef;
    if (neat < 0) neat = 0;
    return { tdee, bmr: bmrR, exercise: exerciseCals, tef, neat };
  }

  // -------------------- Calculator UI --------------------
  function fillCalcInputs() {
    const p = state.profile;
    const h =
      state.units === "metric"
        ? p.heightCm
        : p.heightCm
          ? cmToIn(p.heightCm).toFixed(1)
          : "";
    const w =
      state.units === "metric"
        ? p.weightKg
        : p.weightKg
          ? kgToLb(p.weightKg).toFixed(1)
          : "";
    ["bmiHeight", "bmrHeight", "setHeight"].forEach((id) => {
      const el = $("#" + id);
      if (el) el.value = h || "";
    });
    ["bmiWeight", "bmrWeight", "setWeight"].forEach((id) => {
      const el = $("#" + id);
      if (el) el.value = w || "";
    });
    const a = $("#bmrAge");
    if (a) a.value = p.age || "";
    const g = $("#bmrGender");
    if (g) g.value = p.gender || "male";
    const sn = $("#setName");
    if (sn) sn.value = p.name || "";
    const sa = $("#setAge");
    if (sa) sa.value = p.age || "";
    const sg = $("#setGender");
    if (sg) sg.value = p.gender || "male";
    $("#setDark").checked = state.theme === "dark";
    $("#eeActivity").value = String(state.energy.activity);
    $("#eeDuration").value = state.energy.duration;
    $("#eeIntensity").value = String(state.energy.intensity);
  }

  function readUnitVal(rawVal, kind) {
    const v = parseFloat(rawVal);
    if (!v || isNaN(v)) return 0;
    if (state.units === "imperial")
      return kind === "height" ? inToCm(v) : lbToKg(v);
    return v;
  }

  function syncProfileFromInputs() {
    // BMI inputs are primary editing path
    const h = parseFloat($("#bmiHeight").value);
    const w = parseFloat($("#bmiWeight").value);
    if (!isNaN(h) && h > 0)
      state.profile.heightCm = state.units === "imperial" ? inToCm(h) : h;
    if (!isNaN(w) && w > 0)
      state.profile.weightKg = state.units === "imperial" ? lbToKg(w) : w;
    const age = parseInt($("#bmrAge").value);
    if (!isNaN(age)) state.profile.age = age;
    state.profile.gender = $("#bmrGender").value;
    save(LS.profile, state.profile);
  }

  // -------------------- BMI Gauge --------------------
  function updateBMIGauge() {
    const data = computeBMI();
    const num = $("#bmiNumText");
    const cat = $("#bmiCatText");
    const arc = $(".bmi-arc");

    if (!data) {
      num.textContent = "—";
      cat.textContent = "enter data";
      arc.setAttribute("stroke-dashoffset", 251);
      return;
    }

    const clamped = Math.max(12, Math.min(40, data.bmi));
    num.textContent = data.bmi.toFixed(1);
    cat.textContent = data.cat.toUpperCase();
    const pct = (clamped - 12) / (40 - 12);
    arc.setAttribute("stroke-dashoffset", 251 - 251 * pct);
  }

  // -------------------- Recompute everything --------------------
  let eeDoughnutChart, eeStackedChart, trendChart;
  function renderEnergyCharts() {
    const ee = computeEnergy();
    const ctx1 = $("#eeDoughnut")?.getContext("2d");
    const ctx2 = $("#eeStacked")?.getContext("2d");
    if (!ctx1 || !ctx2) return;
    const data = ee ? [ee.bmr, ee.neat, ee.exercise, ee.tef] : [0, 0, 0, 0];
    const colors = ["#14b8a6", "#38bdf8", "#f59e0b", "#a78bfa"];
    const labels = ["BMR", "NEAT", "Exercise", "TEF"];
    const isDark = state.theme === "dark";
    const txt = isDark ? "#e6f1f1" : "#0b1620";
    if (eeDoughnutChart) eeDoughnutChart.destroy();
    eeDoughnutChart = new Chart(ctx1, {
      type: "doughnut",
      data: {
        labels,
        datasets: [
          { data, backgroundColor: colors, borderWidth: 0, hoverOffset: 6 },
        ],
      },
      options: {
        cutout: "68%",
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: isDark ? "#102330" : "#fff",
            titleColor: txt,
            bodyColor: txt,
            borderColor: "#14b8a6",
            borderWidth: 1,
          },
        },
        animation: { animateRotate: true, duration: 700 },
      },
    });
    if (eeStackedChart) eeStackedChart.destroy();
    eeStackedChart = new Chart(ctx2, {
      type: "bar",
      data: {
        labels: ["Today"],
        datasets: labels.map((lab, i) => ({
          label: lab,
          data: [data[i]],
          backgroundColor: colors[i],
          borderWidth: 0,
          borderRadius: 6,
        })),
      },
      options: {
        indexAxis: "y",
        scales: {
          x: {
            stacked: true,
            ticks: { color: txt },
            grid: { color: "rgba(148,163,184,0.15)" },
          },
          y: { stacked: true, ticks: { color: txt }, grid: { display: false } },
        },
        plugins: {
          legend: {
            labels: { color: txt, boxWidth: 10, font: { weight: "600" } },
          },
          tooltip: {
            backgroundColor: isDark ? "#102330" : "#fff",
            titleColor: txt,
            bodyColor: txt,
            borderColor: "#14b8a6",
            borderWidth: 1,
          },
        },
        animation: { duration: 700 },
      },
    });
  }

  function recomputeAll() {
    syncProfileFromInputs();
    const bmi = computeBMI();
    const bmr = computeBMR();
    const prot = computeProtein();
    const water = computeWater();
    const ee = computeEnergy();

    // Dashboard KPIs
    $("#kpiBmi").textContent = bmi ? bmi.bmi.toFixed(1) : "—";
    $("#kpiBmiCat").textContent = bmi ? bmi.cat : "Set profile";
    $("#kpiBmr").textContent = bmr ? Math.round(bmr) : "—";
    $("#kpiProtein").textContent = prot ? prot.maint : "—";
    $("#kpiWater").textContent = water ? water.l.toFixed(1) + " L" : "—";

    // Calculator displays
    $("#bmrValue").textContent = bmr ? Math.round(bmr) : "—";
    $("#protMaint").textContent = prot ? prot.maint : "—";
    $("#protGain").textContent = prot ? prot.gain : "—";
    $("#protLoss").textContent = prot ? prot.loss : "—";
    $("#waterL").textContent = water ? water.l.toFixed(1) : "—";
    $("#waterMl").textContent = water ? water.ml : "—";
    $("#waterOz").textContent = water ? water.oz : "—";

    // Water glasses (1 glass = 250ml)
    const glassEl = $("#waterGlasses");
    if (glassEl) {
      const n = water ? Math.round(water.ml / 250) : 0;
      glassEl.innerHTML = Array(Math.min(n, 12))
        .fill('<div class="glass-cup"></div>')
        .join("");
    }

    // BMI gauge
    updateBMIGauge();

    // Energy expenditure
    if (ee) {
      $("#eeTotal").textContent = ee.tdee.toLocaleString();
      const total = ee.tdee || 1;
      const setBar = (id, fillId, pctId, val) => {
        const pct = Math.round((val / total) * 100);
        $("#" + id).textContent = val.toLocaleString();
        $("#" + pctId).textContent = pct;
        $("#" + fillId).style.width = pct + "%";
      };
      setBar("eeBmr", "eeBmrFill", "eeBmrPct", ee.bmr);
      setBar("eeNeat", "eeNeatFill", "eeNeatPct", ee.neat);
      setBar("eeEx", "eeExFill", "eeExPct", ee.exercise);
      setBar("eeTef", "eeTefFill", "eeTefPct", ee.tef);
    } else {
      $("#eeTotal").textContent = "—";
      ["eeBmr", "eeNeat", "eeEx", "eeTef"].forEach(
        (id) => ($("#" + id).textContent = "0"),
      );
      ["eeBmrPct", "eeNeatPct", "eeExPct", "eeTefPct"].forEach(
        (id) => ($("#" + id).textContent = "0"),
      );
      ["eeBmrFill", "eeNeatFill", "eeExFill", "eeTefFill"].forEach(
        (id) => ($("#" + id).style.width = "0%"),
      );
    }

    // KPI streak/completion
    const stats = computeStats();
    $("#kpiCompleted").textContent = stats.totalWorkouts;
    $("#kpiStreak").textContent = stats.currentStreak;
    $("#kpiLongest").textContent = Math.max(
      stats.longestStreak,
      state.longestEver,
    );
    $("#kpiRate").textContent = stats.rate30;

    renderEnergyCharts();
    // greeting
    const t = new Date();
    $("#todayLabel").textContent = fmtShort(t);
    $("#dashGreeting").textContent = state.profile.name
      ? `Welcome back, ${state.profile.name}. Snapshot for today.`
      : "Here's your wellness snapshot for today.";
  }

  // -------------------- Stats --------------------
  function isDoneWorkout(dateKey, w) {
    const day = state.completion[dateKey] || {};
    const wkc = day[w.id] || {};
    if (!w.exercises.length) return false;
    return w.exercises.every((ex) => wkc[ex.rowId]);
  }
  function dayHasAnyCompletion(dateKey) {
    const day = state.completion[dateKey] || {};
    for (const wid in day) {
      const wkc = day[wid];
      for (const ex in wkc) if (wkc[ex]) return true;
    }
    return false;
  }
  function computeStats() {
    let totalWorkouts = 0,
      totalExercises = 0;
    const allDates = Object.keys(state.completion);
    allDates.forEach((dk) => {
      const day = state.completion[dk] || {};
      for (const wid in day) {
        const wkc = day[wid];
        let exDone = 0;
        for (const exId in wkc) if (wkc[exId]) exDone++;
        totalExercises += exDone;
        const wkList = state.workouts[dk] || [];
        const w = wkList.find((x) => x.id === wid);
        if (w && w.exercises.length && w.exercises.every((e) => wkc[e.rowId]))
          totalWorkouts++;
      }
    });

    // Streak — count consecutive days backwards from today that are either rest day or have all-workouts done OR any completion
    let currentStreak = 0;
    let cursor = new Date();
    while (true) {
      const k = todayKey(cursor);
      const isRest = !!state.rest[k];
      const hasAny = dayHasAnyCompletion(k);
      if (isRest || hasAny) {
        currentStreak++;
        cursor.setDate(cursor.getDate() - 1);
      } else break;
      if (currentStreak > 365) break;
    }

    // Longest streak by scanning union of rest days + completion days
    const dayMarks = new Set([
      ...Object.keys(state.rest).filter((k) => state.rest[k]),
      ...allDates.filter(dayHasAnyCompletion),
    ]);
    let longest = 0;
    if (dayMarks.size) {
      const sorted = Array.from(dayMarks).sort();
      let run = 1;
      for (let i = 1; i < sorted.length; i++) {
        const prev = fromKey(sorted[i - 1]);
        const cur = fromKey(sorted[i]);
        const diff = Math.round((cur - prev) / 86400000);
        if (diff === 1) {
          run++;
          longest = Math.max(longest, run);
        } else run = 1;
      }
      longest = Math.max(longest, run);
    }
    if (longest > state.longestEver) {
      state.longestEver = longest;
      save(LS.streakLongest, longest);
    }

    // Last 30 days completion rate (planned vs completed workouts)
    const now = new Date();
    let planned = 0,
      completed = 0;
    for (let i = 0; i < 30; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const k = todayKey(d);
      const list = state.workouts[k] || [];
      planned += list.length;
      list.forEach((w) => {
        if (isDoneWorkout(k, w)) completed++;
      });
    }
    const rate30 = planned ? Math.round((completed / planned) * 100) : 0;

    // Weekly / Monthly
    let wPlan = 0,
      wDone = 0,
      mPlan = 0,
      mDone = 0;
    for (let i = 0; i < 30; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const k = todayKey(d);
      const list = state.workouts[k] || [];
      const done = list.filter((w) => isDoneWorkout(k, w)).length;
      mPlan += list.length;
      mDone += done;
      if (i < 7) {
        wPlan += list.length;
        wDone += done;
      }
    }
    const weeklyPct = wPlan ? Math.round((wDone / wPlan) * 100) : 0;
    const monthlyPct = mPlan ? Math.round((mDone / mPlan) * 100) : 0;
    const activeDays = new Set(allDates.filter(dayHasAnyCompletion)).size;

    return {
      totalWorkouts,
      totalExercises,
      currentStreak,
      longestStreak: longest,
      rate30,
      weeklyPct,
      monthlyPct,
      activeDays,
    };
  }

  // -------------------- Calendar --------------------
  function renderCalendar() {
    const { y, m } = state.calCursor;
    const first = new Date(y, m, 1);
    const last = new Date(y, m + 1, 0);
    const startDow = (first.getDay() + 6) % 7; // Mon=0
    const daysInMonth = last.getDate();
    const prevLast = new Date(y, m, 0).getDate();

    $("#calMonthYear").textContent = first.toLocaleDateString(undefined, {
      month: "long",
      year: "numeric",
    });
    const grid = $("#calGrid");
    grid.innerHTML = "";
    const todayK = todayKey();
    const cells = [];
    for (let i = startDow - 1; i >= 0; i--)
      cells.push({ d: prevLast - i, muted: true, dateKey: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const dk = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({ d, muted: false, dateKey: dk });
    }
    const tail = 42 - cells.length;
    for (let i = 1; i <= tail; i++)
      cells.push({ d: i, muted: true, dateKey: null });

    cells.forEach((c) => {
      const cell = document.createElement("button");
      cell.className = "cal-cell" + (c.muted ? " muted" : "");
      cell.textContent = c.d;
      if (!c.muted) {
        if (c.dateKey === todayK) cell.classList.add("today");
        if (c.dateKey === state.selectedDate) cell.classList.add("selected");
        const list = state.workouts[c.dateKey] || [];
        const isRest = !!state.rest[c.dateKey];
        const allDone =
          list.length && list.every((w) => isDoneWorkout(c.dateKey, w));
        const markers = [];
        if (allDone) markers.push('<i class="mk-done"></i>');
        else if (list.length) markers.push('<i class="mk-plan"></i>');
        if (isRest) markers.push('<i class="mk-rest"></i>');
        if (markers.length) {
          const m = document.createElement("span");
          m.className = "marker";
          m.innerHTML = markers.join("");
          cell.appendChild(m);
        }
        cell.addEventListener("click", () => {
          state.selectedDate = c.dateKey;
          save(LS.selectedDate, c.dateKey);
          renderCalendar();
          renderDayDetail();
        });
      } else cell.disabled = true;
      grid.appendChild(cell);
    });
  }

  // -------------------- Day detail / Workouts --------------------
  function renderDayDetail() {
    const dk = state.selectedDate;
    const d = fromKey(dk);
    $("#ddDateLabel").textContent = fmtLong(d);
    $("#wkDateLabel").textContent = fmtLong(d);
    const list = state.workouts[dk] || [];
    const isRest = !!state.rest[dk];
    const root = $("#ddWorkouts");
    root.innerHTML = "";

    if (isRest && !list.length) {
      const card = document.createElement("div");
      card.className = "wk-card rest";
      card.innerHTML = `
        <div class="wk-card-head">
          <div><h4 class="wk-name">Rest day</h4><div class="wk-meta">Recovery & mobility recommended</div></div>
          <div class="wk-actions"><button class="wk-iconbtn danger" title="Remove rest day" data-action="unrest"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button></div>
        </div>`;
      card
        .querySelector("[data-action=unrest]")
        .addEventListener("click", () => {
          delete state.rest[dk];
          save(LS.rest, state.rest);
          renderDayDetail();
          renderCalendar();
          recomputeAll();
        });
      root.appendChild(card);
    }

    if (!list.length && !isRest) {
      root.innerHTML = `<div class="empty-ex" data-testid="empty-workouts">No workouts yet. Add one or apply a template.</div>`;
    } else {
      list.forEach((w) => root.appendChild(buildWorkoutCard(w, dk)));
    }

    // Notes
    $("#ddNotes").value = state.notes[dk] || "";

    // Update workouts panel mirror
    renderWorkouts();
  }

  function renderWorkouts() {
    const dk = state.selectedDate;
    const list = state.workouts[dk] || [];
    const root = $("#workoutsList");
    root.innerHTML = "";
    if (!list.length)
      root.innerHTML = `<div class="empty-ex">No workouts for this day yet.</div>`;
    else list.forEach((w) => root.appendChild(buildWorkoutCard(w, dk)));
  }

  function buildWorkoutCard(w, dk) {
    const card = document.createElement("div");
    card.className = "wk-card";
    card.dataset.testid = "workout-card";
    const dayComp = state.completion[dk]?.[w.id] || {};
    const done = w.exercises.filter((e) => dayComp[e.rowId]).length;
    const pct = w.exercises.length
      ? Math.round((done / w.exercises.length) * 100)
      : 0;

    card.innerHTML = `
      <div class="wk-card-head">
        <div>
          <h4 class="wk-name">${escapeHtml(w.name || "Untitled workout")}</h4>
          <div class="wk-meta">${w.exercises.length} exercises · ${done}/${w.exercises.length} done</div>
        </div>
        <div class="wk-actions">
          <button class="wk-iconbtn" title="Edit" data-act="edit"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/></svg></button>
          <button class="wk-iconbtn" title="Duplicate" data-act="duplicate"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></button>
          <button class="wk-iconbtn" title="Move" data-act="move"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="5 9 2 12 5 15"/><polyline points="9 5 12 2 15 5"/><polyline points="15 19 12 22 9 19"/><polyline points="19 9 22 12 19 15"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/></svg></button>
          <button class="wk-iconbtn danger" title="Delete" data-act="delete"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6"/></svg></button>
        </div>
      </div>
      <div class="wk-progress" aria-label="Workout progress"><div class="fill" style="width:${pct}%"></div></div>
      <div class="wk-ex-list"></div>
    `;

    const exList = card.querySelector(".wk-ex-list");
    w.exercises.forEach((ex) => {
      const row = document.createElement("div");
      row.className = "wk-ex" + (dayComp[ex.rowId] ? " done" : "");
      const dur = ex.duration ? `${ex.duration}s` : "";
      const meta = [
        ex.sets ? `${ex.sets}×${ex.reps || "—"}` : null,
        dur || null,
      ]
        .filter(Boolean)
        .join(" · ");
      row.innerHTML = `
        <input type="checkbox" class="cb" ${dayComp[ex.rowId] ? "checked" : ""} aria-label="Mark complete" data-testid="exercise-checkbox" />
        <span class="wk-ex-name" data-testid="exercise-name">${escapeHtml(ex.name)}</span>
        <span class="wk-ex-meta">${meta}</span>
        <button class="wk-ex-info-btn" title="Info" data-testid="exercise-info-button"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg></button>
      `;
      row
        .querySelector(".cb")
        .addEventListener("change", (e) =>
          toggleExerciseComplete(dk, w.id, ex.rowId, e.target.checked),
        );
      row
        .querySelector(".wk-ex-name")
        .addEventListener("click", () => showExerciseInfo(ex));
      row
        .querySelector(".wk-ex-info-btn")
        .addEventListener("click", () => showExerciseInfo(ex));
      exList.appendChild(row);
    });

    card
      .querySelector("[data-act=edit]")
      .addEventListener("click", () => openWorkoutEditor(w));
    card
      .querySelector("[data-act=duplicate]")
      .addEventListener("click", () => duplicateWorkout(dk, w.id));
    card
      .querySelector("[data-act=move]")
      .addEventListener("click", () => beginMoveWorkout(w.id));
    card
      .querySelector("[data-act=delete]")
      .addEventListener("click", () => deleteWorkout(dk, w.id));

    return card;
  }

  function toggleExerciseComplete(dk, wid, exRowId, checked) {
    state.completion[dk] = state.completion[dk] || {};
    state.completion[dk][wid] = state.completion[dk][wid] || {};
    if (checked) state.completion[dk][wid][exRowId] = true;
    else delete state.completion[dk][wid][exRowId];
    save(LS.completion, state.completion);
    renderDayDetail();
    renderCalendar();
    recomputeAll();
  }

  function deleteWorkout(dk, wid) {
    state.workouts[dk] = (state.workouts[dk] || []).filter((w) => w.id !== wid);
    if (!state.workouts[dk].length) delete state.workouts[dk];
    if (state.completion[dk]) {
      delete state.completion[dk][wid];
      if (!Object.keys(state.completion[dk]).length)
        delete state.completion[dk];
    }
    save(LS.workouts, state.workouts);
    save(LS.completion, state.completion);
    renderDayDetail();
    renderCalendar();
    recomputeAll();
    toast("Workout deleted");
  }

  function duplicateWorkout(dk, wid) {
    const w = (state.workouts[dk] || []).find((x) => x.id === wid);
    if (!w) return;
    const copy = JSON.parse(JSON.stringify(w));
    copy.id = uid();
    copy.name = w.name + " (copy)";
    copy.exercises.forEach((e) => (e.rowId = uid()));
    state.workouts[dk] = state.workouts[dk] || [];
    state.workouts[dk].push(copy);
    save(LS.workouts, state.workouts);
    renderDayDetail();
    renderCalendar();
    toast("Workout duplicated", "success");
  }

  function beginMoveWorkout(wid) {
    state.editing.moveWorkoutId = wid;
    $("#moveDateInput").value = state.selectedDate;
    openModal("modalMove");
  }
  function commitMoveWorkout() {
    const newDate = $("#moveDateInput").value;
    const src = state.selectedDate;
    const wid = state.editing.moveWorkoutId;
    if (!newDate || newDate === src) {
      closeModal("modalMove");
      return;
    }
    const list = state.workouts[src] || [];
    const w = list.find((x) => x.id === wid);
    if (!w) return;
    state.workouts[src] = list.filter((x) => x.id !== wid);
    if (!state.workouts[src].length) delete state.workouts[src];
    state.workouts[newDate] = state.workouts[newDate] || [];
    state.workouts[newDate].push(w);
    // Move completion data along
    const comp = state.completion[src]?.[wid];
    if (comp) {
      state.completion[newDate] = state.completion[newDate] || {};
      state.completion[newDate][wid] = comp;
      delete state.completion[src][wid];
      if (!Object.keys(state.completion[src] || {}).length)
        delete state.completion[src];
    }
    save(LS.workouts, state.workouts);
    save(LS.completion, state.completion);
    closeModal("modalMove");
    renderDayDetail();
    renderCalendar();
    toast("Workout moved", "success");
  }

  // -------------------- Workout editor --------------------
  function openWorkoutEditor(w) {
    state.editing.mode = "workout";
    state.editing.workout = w
      ? JSON.parse(JSON.stringify(w))
      : { id: uid(), name: "", exercises: [] };
    $("#modalWorkoutTitle").textContent = w ? "Edit workout" : "New workout";
    $("#wkName").value = state.editing.workout.name || "";
    renderEditorExList("wkExList", state.editing.workout.exercises);
    openModal("modalWorkout");
  }
  function renderEditorExList(rootId, exercises) {
    const root = $("#" + rootId);
    root.innerHTML = "";
    if (!exercises.length) {
      root.innerHTML = `<div class="empty-ex">No exercises yet. Add from library or custom.</div>`;
      return;
    }
    exercises.forEach((ex, idx) => {
      const row = document.createElement("div");
      row.className = "ex-edit-row";
      row.innerHTML = `
        <input type="text" class="name" placeholder="Exercise name" value="${escapeHtml(ex.name || "")}" />
        <input type="number" placeholder="Sets" value="${ex.sets ?? ""}" min="0"/>
        <input type="number" placeholder="Reps" value="${ex.reps ?? ""}" min="0"/>
        <button class="ex-rm-btn" title="Remove"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6"/></svg></button>
      `;
      const inputs = row.querySelectorAll("input");
      inputs[0].addEventListener(
        "input",
        (e) => (exercises[idx].name = e.target.value),
      );
      inputs[1].addEventListener(
        "input",
        (e) => (exercises[idx].sets = parseInt(e.target.value) || 0),
      );
      inputs[2].addEventListener(
        "input",
        (e) => (exercises[idx].reps = parseInt(e.target.value) || 0),
      );
      row.querySelector(".ex-rm-btn").addEventListener("click", () => {
        exercises.splice(idx, 1);
        renderEditorExList(rootId, exercises);
      });
      root.appendChild(row);
    });
  }

  function saveWorkout() {
    const w = state.editing.workout;
    w.name = ($("#wkName").value || "").trim() || "Untitled workout";
    if (!w.exercises.length) {
      toast("Add at least one exercise", "danger");
      return;
    }
    w.exercises.forEach((e) => {
      if (!e.rowId) e.rowId = uid();
      if (!e.name) e.name = "Exercise";
    });
    const dk = state.selectedDate;
    const list = state.workouts[dk] || [];
    const idx = list.findIndex((x) => x.id === w.id);
    if (idx >= 0) list[idx] = w;
    else list.push(w);
    state.workouts[dk] = list;
    save(LS.workouts, state.workouts);
    closeModal("modalWorkout");
    renderDayDetail();
    renderCalendar();
    recomputeAll();
    toast("Workout saved", "success");
  }

  // -------------------- Exercise picker --------------------
  function openExPicker(targetList) {
    state.picker.target = targetList;
    state.picker.filter = "All";
    state.picker.query = "";
    $("#exPickerSearch").value = "";
    renderExPickerChips();
    renderExPickerList();
    openModal("modalExPicker");
  }
  function renderExPickerChips() {
    const root = $("#exPickerChips");
    root.innerHTML = "";
    CATEGORIES.forEach((c) => {
      const b = document.createElement("button");
      b.className = "chip" + (state.picker.filter === c ? " active" : "");
      b.textContent = c;
      b.addEventListener("click", () => {
        state.picker.filter = c;
        renderExPickerChips();
        renderExPickerList();
      });
      root.appendChild(b);
    });
  }
  function renderExPickerList() {
    const root = $("#exPickerList");
    root.innerHTML = "";
    const q = state.picker.query.toLowerCase();
    const filtered = EXERCISES.filter((ex) => {
      if (state.picker.filter !== "All" && ex.category !== state.picker.filter)
        return false;
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.primary.join(" ").toLowerCase().includes(q) ||
        ex.secondary.join(" ").toLowerCase().includes(q)
      );
    });
    if (!filtered.length) {
      root.innerHTML = `<div class="empty-ex">No exercises found.</div>`;
      return;
    }
    filtered.forEach((ex) => {
      const item = document.createElement("div");
      item.className = "ex-pick-item";
      item.innerHTML = `
        <div>
          <div class="epi-name">${escapeHtml(ex.name)}</div>
          <div class="epi-muscles">${ex.primary.join(", ")}${ex.secondary.length ? " · " + ex.secondary.join(", ") : ""}</div>
        </div>
        <span class="epi-diff">${ex.difficulty}</span>
      `;
      item.addEventListener("click", () => {
        state.picker.target.push({
          rowId: uid(),
          exId: ex.id,
          name: ex.name,
          sets: ex.dSets || 3,
          reps: ex.dReps || 0,
          duration: ex.dDur || 0,
          notes: "",
        });
        if (state.editing.mode === "workout")
          renderEditorExList("wkExList", state.editing.workout.exercises);
        else if (state.editing.mode === "template")
          renderEditorExList("tplExList", state.editing.template.exercises);
        closeModal("modalExPicker");
      });
      root.appendChild(item);
    });
  }

  // -------------------- Exercise info --------------------
  function showExerciseInfo(ex) {
    const lib = ex.exId ? EX_BY_ID[ex.exId] : null;
    $("#exInfoName").textContent = ex.name;
    const body = $("#exInfoBody");
    body.innerHTML = "";
    if (lib) {
      body.innerHTML = `
        <div class="exi-section"><h5>Difficulty</h5><span class="diff-pill ${lib.difficulty.toLowerCase()}">${lib.difficulty}</span></div>
        <div class="exi-section"><h5>Equipment</h5><div>${escapeHtml(lib.equipment)}</div></div>
        <div class="exi-section"><h5>Primary muscles</h5><div class="exi-tags">${lib.primary.map((m) => `<span class="exi-tag primary">${escapeHtml(m)}</span>`).join("")}</div></div>
        ${lib.secondary.length ? `<div class="exi-section"><h5>Secondary muscles</h5><div class="exi-tags">${lib.secondary.map((m) => `<span class="exi-tag">${escapeHtml(m)}</span>`).join("")}</div></div>` : ""}
        <div class="exi-section"><h5>Form tips</h5><ul class="exi-list">${lib.tips.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul></div>
        <div class="exi-section"><h5>Common mistakes</h5><ul class="exi-list">${lib.mistakes.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul></div>
        ${ex.notes ? `<div class="exi-section"><h5>Your notes</h5><div>${escapeHtml(ex.notes)}</div></div>` : ""}
      `;
    } else {
      body.innerHTML = `<div class="empty-ex">Custom exercise — no library info available.${ex.notes ? `<br><br><strong>Notes:</strong> ${escapeHtml(ex.notes)}` : ""}</div>`;
    }
    openModal("modalExInfo");
  }

  // -------------------- Templates --------------------
  function renderTemplates() {
    const root = $("#templatesGrid");
    root.innerHTML = "";
    if (!state.templates.length) {
      root.innerHTML = `<div class="empty-ex" style="grid-column:1 / -1">No templates yet. Create your first template to reuse workouts quickly.</div>`;
      return;
    }
    state.templates.forEach((t) => {
      const card = document.createElement("div");
      card.className = "tpl-card glass";
      card.dataset.testid = "template-card";
      const chips =
        t.exercises
          .slice(0, 5)
          .map((e) => `<span class="tpl-chip">${escapeHtml(e.name)}</span>`)
          .join("") +
        (t.exercises.length > 5
          ? `<span class="tpl-chip">+${t.exercises.length - 5}</span>`
          : "");
      card.innerHTML = `
        <h3>${escapeHtml(t.name)}</h3>
        <div class="tpl-meta">${t.exercises.length} exercises</div>
        <div class="tpl-ex-preview">${chips || `<span class="tpl-chip">empty</span>`}</div>
        <div class="tpl-card-actions">
          <button class="btn small primary" data-act="apply">Apply</button>
          <button class="btn small ghost" data-act="edit">Edit</button>
          <button class="btn small ghost" data-act="delete">Delete</button>
        </div>
      `;
      card
        .querySelector("[data-act=apply]")
        .addEventListener("click", () => openApplyTplSpecific(t.id));
      card
        .querySelector("[data-act=edit]")
        .addEventListener("click", () => openTemplateEditor(t));
      card.querySelector("[data-act=delete]").addEventListener("click", () => {
        state.templates = state.templates.filter((x) => x.id !== t.id);
        save(LS.templates, state.templates);
        renderTemplates();
        toast("Template deleted");
      });
      root.appendChild(card);
    });
  }

  function openTemplateEditor(t) {
    state.editing.mode = "template";
    state.editing.template = t
      ? JSON.parse(JSON.stringify(t))
      : { id: uid(), name: "", exercises: [] };
    $("#modalTemplateTitle").textContent = t ? "Edit template" : "New template";
    $("#tplName").value = state.editing.template.name || "";
    renderEditorExList("tplExList", state.editing.template.exercises);
    openModal("modalTemplate");
  }
  function saveTemplate() {
    const t = state.editing.template;
    t.name = ($("#tplName").value || "").trim() || "Untitled template";
    t.exercises.forEach((e) => {
      if (!e.rowId) e.rowId = uid();
      if (!e.name) e.name = "Exercise";
    });
    const idx = state.templates.findIndex((x) => x.id === t.id);
    if (idx >= 0) state.templates[idx] = t;
    else state.templates.push(t);
    save(LS.templates, state.templates);
    closeModal("modalTemplate");
    renderTemplates();
    toast("Template saved", "success");
  }

  function openApplyTpl() {
    $("#applyTplDate").textContent = fmtLong(fromKey(state.selectedDate));
    const root = $("#applyTplList");
    root.innerHTML = "";
    if (!state.templates.length) {
      root.innerHTML = `<div class="empty-ex">No templates available. Create one first.</div>`;
    } else
      state.templates.forEach((t) => {
        const row = document.createElement("div");
        row.className = "apply-tpl-item";
        row.innerHTML = `<span>${escapeHtml(t.name)} <small style="color:var(--text-muted)">· ${t.exercises.length} ex.</small></span><button class="btn small primary">Apply</button>`;
        row
          .querySelector("button")
          .addEventListener("click", () => applyTemplateToSelected(t.id));
        root.appendChild(row);
      });
    openModal("modalApplyTpl");
  }
  function openApplyTplSpecific(tid) {
    applyTemplateToSelected(tid);
  }

  function applyTemplateToSelected(tid) {
    const t = state.templates.find((x) => x.id === tid);
    if (!t) return;
    const w = {
      id: uid(),
      name: t.name,
      exercises: t.exercises.map((e) => ({ ...e, rowId: uid() })),
    };
    state.workouts[state.selectedDate] =
      state.workouts[state.selectedDate] || [];
    state.workouts[state.selectedDate].push(w);
    save(LS.workouts, state.workouts);
    closeModal("modalApplyTpl");
    renderDayDetail();
    renderCalendar();
    toast(`Applied "${t.name}"`, "success");
  }

  // -------------------- Progress --------------------
  function renderProgress() {
    const s = computeStats();
    $("#psTotal").textContent = s.totalWorkouts;
    $("#psWeekly").textContent = s.weeklyPct;
    $("#psMonthly").textContent = s.monthlyPct;
    $("#psStreak").textContent = s.currentStreak;
    $("#psLongest").textContent = Math.max(s.longestStreak, state.longestEver);
    $("#psExercises").textContent = s.totalExercises;
    $("#psActive").textContent = s.activeDays;
    const weeks = Math.max(1, Math.ceil(s.activeDays / 7));
    $("#psAvg").textContent = (s.totalWorkouts / weeks).toFixed(1);

    // Heatmap: last 30 days, intensity by completed exercises
    const hm = $("#progHeatmap");
    hm.innerHTML = "";
    const now = new Date();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const dk = todayKey(d);
      let count = 0;
      const day = state.completion[dk] || {};
      for (const wid in day)
        for (const ex in day[wid]) if (day[wid][ex]) count++;
      const lvl =
        count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 9 ? 3 : 4;
      const cell = document.createElement("div");
      cell.className = "hm-cell";
      cell.dataset.lvl = lvl;
      cell.title = `${fmtShort(d)} — ${count} exercise${count === 1 ? "" : "s"}`;
      hm.appendChild(cell);
    }
    renderTrendChart();
  }

  function renderTrendChart() {
    const ctx = $("#progTrend")?.getContext("2d");
    if (!ctx) return;
    const isDark = state.theme === "dark";
    const txt = isDark ? "#e6f1f1" : "#0b1620";
    const labels = [];
    const data = [];
    const now = new Date();
    for (let i = 11; i >= 0; i--) {
      const start = new Date(now);
      start.setDate(now.getDate() - i * 7 - 6);
      const end = new Date(now);
      end.setDate(now.getDate() - i * 7);
      let count = 0;
      for (let j = 0; j < 7; j++) {
        const d = new Date(start);
        d.setDate(start.getDate() + j);
        const dk = todayKey(d);
        const list = state.workouts[dk] || [];
        list.forEach((w) => {
          if (isDoneWorkout(dk, w)) count++;
        });
      }
      labels.push(`${start.getMonth() + 1}/${start.getDate()}`);
      data.push(count);
    }
    if (trendChart) trendChart.destroy();
    trendChart = new Chart(ctx, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Workouts done / week",
            data,
            borderColor: "#14b8a6",
            backgroundColor: "rgba(20,184,166,0.18)",
            fill: true,
            tension: 0.4,
            pointBackgroundColor: "#14b8a6",
            pointRadius: 3,
          },
        ],
      },
      options: {
        plugins: { legend: { labels: { color: txt } } },
        scales: {
          x: {
            ticks: { color: txt },
            grid: { color: "rgba(148,163,184,0.12)" },
          },
          y: {
            ticks: { color: txt },
            grid: { color: "rgba(148,163,184,0.12)" },
            beginAtZero: true,
            precision: 0,
          },
        },
      },
    });
  }

  // -------------------- Settings --------------------
  function openSettings() {
    fillCalcInputs();
    $$("#modalSettings .unit-toggle .unit-opt").forEach((b) =>
      b.classList.toggle("active", b.dataset.units === state.units),
    );
    openModal("modalSettings");
  }
  function saveSettings() {
    state.profile.name = $("#setName").value.trim();
    const age = parseInt($("#setAge").value);
    if (!isNaN(age)) state.profile.age = age;
    state.profile.gender = $("#setGender").value;
    const h = parseFloat($("#setHeight").value);
    if (!isNaN(h) && h > 0)
      state.profile.heightCm = state.units === "imperial" ? inToCm(h) : h;
    const w = parseFloat($("#setWeight").value);
    if (!isNaN(w) && w > 0)
      state.profile.weightKg = state.units === "imperial" ? lbToKg(w) : w;
    state.theme = $("#setDark").checked ? "dark" : "light";
    save(LS.profile, state.profile);
    applyTheme();
    applyUnits();
    recomputeAll();
    closeModal("modalSettings");
    toast("Settings saved", "success");
  }
  function resetAllData() {
    if (!confirm("Reset all data? This cannot be undone.")) return;
    Object.values(LS).forEach((k) => localStorage.removeItem(k));
    location.reload();
  }

  // -------------------- Helpers --------------------
  function escapeHtml(s) {
    return String(s || "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  }

  // -------------------- Event wiring --------------------
  function wire() {
    // Tabs
    $$(".tab-btn, .btab, .drawer-link").forEach((b) =>
      b.addEventListener("click", () => switchTab(b.dataset.tab)),
    );
    $("#mobileMenuBtn").addEventListener("click", () =>
      $("#mobileDrawer").classList.toggle("open"),
    );

    // Header
    $("#themeToggle").addEventListener("click", toggleTheme);
    $("#settingsBtn").addEventListener("click", openSettings);

    // Modals close
    $$("[data-close-modal]").forEach((b) =>
      b.addEventListener("click", (e) =>
        closeModal(e.currentTarget.dataset.closeModal),
      ),
    );
    $$(".modal").forEach((m) =>
      m.addEventListener("click", (e) => {
        if (e.target === m) closeModal(m.id);
      }),
    );

    // Calendar
    $("#calPrev").addEventListener("click", () => {
      state.calCursor.m--;
      if (state.calCursor.m < 0) {
        state.calCursor.m = 11;
        state.calCursor.y--;
      }
      renderCalendar();
    });
    $("#calNext").addEventListener("click", () => {
      state.calCursor.m++;
      if (state.calCursor.m > 11) {
        state.calCursor.m = 0;
        state.calCursor.y++;
      }
      renderCalendar();
    });
    $("#calToday").addEventListener("click", () => {
      const t = new Date();
      state.calCursor = { y: t.getFullYear(), m: t.getMonth() };
      state.selectedDate = todayKey();
      save(LS.selectedDate, state.selectedDate);
      renderCalendar();
      renderDayDetail();
    });

    // Day detail
    $("#ddAddWorkoutBtn").addEventListener("click", () =>
      openWorkoutEditor(null),
    );
    $("#ddRestDayBtn").addEventListener("click", () => {
      const dk = state.selectedDate;
      state.rest[dk] = !state.rest[dk];
      if (!state.rest[dk]) delete state.rest[dk];
      save(LS.rest, state.rest);
      renderDayDetail();
      renderCalendar();
      recomputeAll();
      toast(state.rest[dk] ? "Marked as rest day" : "Rest day removed");
    });
    let notesTimer;
    $("#ddNotes").addEventListener("input", (e) => {
      const dk = state.selectedDate;
      state.notes[dk] = e.target.value;
      $("#notesSavedHint").textContent = "Saving…";
      clearTimeout(notesTimer);
      notesTimer = setTimeout(() => {
        save(LS.notes, state.notes);
        $("#notesSavedHint").textContent = "Auto-saved";
      }, 400);
    });

    // Workouts tab
    $("#wkAddBtn").addEventListener("click", () => openWorkoutEditor(null));
    $("#wkApplyTemplateBtn").addEventListener("click", openApplyTpl);

    // Workout editor
    $("#wkPickExBtn").addEventListener("click", () =>
      openExPicker(state.editing.workout.exercises),
    );
    $("#wkAddCustomExBtn").addEventListener("click", () => {
      state.editing.workout.exercises.push({
        rowId: uid(),
        name: "",
        sets: 3,
        reps: 10,
        duration: 0,
        notes: "",
      });
      renderEditorExList("wkExList", state.editing.workout.exercises);
    });
    $("#wkSaveBtn").addEventListener("click", saveWorkout);
    $("#wkName").addEventListener(
      "input",
      (e) => (state.editing.workout.name = e.target.value),
    );

    // Templates
    $("#tplNewBtn").addEventListener("click", () => openTemplateEditor(null));
    $("#tplPickExBtn").addEventListener("click", () =>
      openExPicker(state.editing.template.exercises),
    );
    $("#tplAddCustomExBtn").addEventListener("click", () => {
      state.editing.template.exercises.push({
        rowId: uid(),
        name: "",
        sets: 3,
        reps: 10,
        duration: 0,
        notes: "",
      });
      renderEditorExList("tplExList", state.editing.template.exercises);
    });
    $("#tplSaveBtn").addEventListener("click", saveTemplate);
    $("#tplName").addEventListener(
      "input",
      (e) => (state.editing.template.name = e.target.value),
    );

    // Exercise picker
    $("#exPickerSearch").addEventListener("input", (e) => {
      state.picker.query = e.target.value;
      renderExPickerList();
    });

    // Move
    $("#moveConfirmBtn").addEventListener("click", commitMoveWorkout);

    // Calculators inputs (live)
    [
      "bmiHeight",
      "bmiWeight",
      "bmrAge",
      "bmrGender",
      "bmrHeight",
      "bmrWeight",
    ].forEach((id) => {
      const el = $("#" + id);
      el.addEventListener("input", () => recomputeAll());
      el.addEventListener("change", () => recomputeAll());
    });

    // Unit toggle (calc)
    $$(".unit-toggle .unit-opt").forEach((b) =>
      b.addEventListener("click", () => {
        state.units = b.dataset.units;
        applyUnits();
        recomputeAll();
      }),
    );

    // Energy expenditure controls
    $("#eeActivity").addEventListener("change", (e) => {
      state.energy.activity = parseFloat(e.target.value);
      save(LS.energy, state.energy);
      recomputeAll();
    });
    $("#eeDuration").addEventListener("input", (e) => {
      state.energy.duration = parseInt(e.target.value) || 0;
      save(LS.energy, state.energy);
      recomputeAll();
    });
    $("#eeIntensity").addEventListener("change", (e) => {
      state.energy.intensity = parseFloat(e.target.value);
      save(LS.energy, state.energy);
      recomputeAll();
    });

    // Settings
    $("#setSaveBtn").addEventListener("click", saveSettings);
    $("#setResetBtn").addEventListener("click", resetAllData);

    // JSON Backup & Restore
    $("#setExportBtn").addEventListener("click", () => {
      const dump = {};
      Object.values(LS).forEach((k) => {
        const val = localStorage.getItem(k);
        if (val) dump[k] = JSON.parse(val);
      });
      const blob = new Blob([JSON.stringify(dump, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `pulse_backup_${todayKey()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast("Data exported successfully", "success");
    });

    $("#setImportBtn").addEventListener("click", () =>
      $("#importFile").click(),
    );

    $("#importFile").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const data = JSON.parse(ev.target.result);
          Object.keys(data).forEach((k) =>
            localStorage.setItem(k, JSON.stringify(data[k])),
          );
          toast("Data restored! Reloading...", "success");
          setTimeout(() => location.reload(), 1200);
        } catch (err) {
          toast("Invalid backup file", "danger");
        }
      };
      reader.readAsText(file);
    });

    // ESC closes any open modal
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape")
        $$(".modal.open").forEach((m) => closeModal(m.id));
    });
  }

  // -------------------- Init --------------------
  function init() {
    applyTheme();
    applyUnits();
    wire();
    switchTab("dashboard");
    renderCalendar();
    renderDayDetail();
    fillCalcInputs();
    recomputeAll();
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init);
  else init();
})();
