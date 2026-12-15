/* ============================================================
   GROWLY — Data Layer (localStorage)
   ============================================================ */

const GrowlyData = (() => {
  const KEYS = {
    habits: 'growly_habits',
    goals:  'growly_goals',
  };

  /* ── Utilities ─────────────────────────────────────────── */
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  const load = key => {
    try { return JSON.parse(localStorage.getItem(key) || '[]'); }
    catch { return []; }
  };
  const save = (key, val) => localStorage.setItem(key, JSON.stringify(val));

  /* ── Habits ────────────────────────────────────────────── */
  const getHabits = () => load(KEYS.habits);
  const saveHabits = h => save(KEYS.habits, h);

  const getHabit = id => getHabits().find(h => h.id === id) || null;

  const createHabit = data => {
    const habits = getHabits();
    const habit = {
      id: uid(),
      name: data.name || 'Novo Hábito',
      color: data.color || '#22C55E',
      activeDays: data.activeDays ?? [0,1,2,3,4,5,6],
      goalId: data.goalId || null,
      enabled: true,
      createdAt: new Date().toISOString(),
      logs: {},
    };
    habits.push(habit);
    saveHabits(habits);
    return habit;
  };

  const updateHabit = (id, patch) => {
    const habits = getHabits();
    const idx = habits.findIndex(h => h.id === id);
    if (idx === -1) return null;
    habits[idx] = { ...habits[idx], ...patch };
    saveHabits(habits);
    return habits[idx];
  };

  const deleteHabit = id => saveHabits(getHabits().filter(h => h.id !== id));

  /* ── Logs ─────────────────────────────────────────────── */
  // dateStr format: "YYYY-MM-DD"
  // status: 0=empty, 1=green(done), 2=orange(partial), 3=red(missed)
  const cycleLog = (habitId, dateStr) => {
    const habits = getHabits();
    const idx = habits.findIndex(h => h.id === habitId);
    if (idx === -1) return 0;
    const cur = habits[idx].logs?.[dateStr] ?? 0;
    const next = (cur + 1) % 4;
    if (!habits[idx].logs) habits[idx].logs = {};
    if (next === 0) delete habits[idx].logs[dateStr];
    else habits[idx].logs[dateStr] = next;
    saveHabits(habits);
    return next;
  };

  const getLog = (habitId, dateStr) => {
    const h = getHabit(habitId);
    return h?.logs?.[dateStr] ?? 0;
  };

  /* ── Goals ─────────────────────────────────────────────── */
  const getGoals = () => load(KEYS.goals);
  const saveGoals = g => save(KEYS.goals, g);

  const getGoal = id => getGoals().find(g => g.id === id) || null;

  const createGoal = data => {
    const goals = getGoals();
    const goal = {
      id: uid(),
      name: data.name || 'Nova Meta',
      description: data.description || '',
      habitId: data.habitId || null,
      status: data.status || 'active',
      checklist: (data.checklist || []).map(item =>
        typeof item === 'string'
          ? { id: uid(), text: item, done: false }
          : { id: uid(), text: item.text || '', done: item.done || false }
      ),
      createdAt: new Date().toISOString(),
    };
    goals.push(goal);
    saveGoals(goals);
    return goal;
  };

  const updateGoal = (id, patch) => {
    const goals = getGoals();
    const idx = goals.findIndex(g => g.id === id);
    if (idx === -1) return null;
    goals[idx] = { ...goals[idx], ...patch };
    saveGoals(goals);
    return goals[idx];
  };

  const deleteGoal = id => {
    saveGoals(getGoals().filter(g => g.id !== id));
    // unlink habit that had this goal
    const habits = getHabits().map(h =>
      h.goalId === id ? { ...h, goalId: null } : h
    );
    saveHabits(habits);
  };

  /* ── Stats helpers ─────────────────────────────────────── */
  const getMonthStats = (habitId, year, month) => {
    const habit = getHabit(habitId);
    if (!habit) return { total: 0, done: 0, partial: 0, missed: 0, streak: 0 };
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    let done = 0, partial = 0, missed = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      const ds = `${year}-${String(month + 1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const dow = new Date(year, month, d).getDay();
      if (!habit.activeDays.includes(dow)) continue;
      const s = habit.logs?.[ds] ?? 0;
      if (s === 1) done++;
      else if (s === 2) partial++;
      else if (s === 3) missed++;
    }
    // streak: consecutive done days up to today
    const today = new Date();
    let streak = 0;
    let cur = new Date(today);
    while (true) {
      const dow = cur.getDay();
      if (!habit.activeDays.includes(dow)) { cur.setDate(cur.getDate() - 1); continue; }
      const ds = `${cur.getFullYear()}-${String(cur.getMonth()+1).padStart(2,'0')}-${String(cur.getDate()).padStart(2,'0')}`;
      if ((habit.logs?.[ds] ?? 0) === 1) { streak++; cur.setDate(cur.getDate() - 1); }
      else break;
    }
    return { done, partial, missed, streak };
  };

  /* ── Seed sample data ───────────────────────────────────── */
  const seed = () => {
    if (getHabits().length > 0) return;

    // Goals
    const g1 = createGoal({
      name: 'Treinar 3x por semana',
      description: 'Manter consistência no Muay Thai treinando pelo menos 3 vezes por semana durante 3 meses seguidos.',
      status: 'active',
      checklist: [
        { text: 'Completar 1º mês (12 treinos)', done: true },
        { text: 'Completar 2º mês (12 treinos)', done: false },
        { text: 'Completar 3º mês (12 treinos)', done: false },
      ],
    });

    const g2 = createGoal({
      name: 'Leitura 30 livros no ano',
      description: 'Ler pelo menos 30 livros em 2026, explorando diferentes gêneros.',
      status: 'active',
      checklist: [
        { text: 'Ficção científica (5 livros)', done: false },
        { text: 'Desenvolvimento pessoal (5 livros)', done: false },
        { text: 'Clássicos (5 livros)', done: false },
      ],
    });

    createGoal({
      name: 'Correr 5km sem parar',
      description: 'Construir resistência cardiovascular para conseguir correr 5km contínuos.',
      status: 'paused',
      checklist: [
        { text: 'Correr 1km sem parar', done: true },
        { text: 'Correr 2km sem parar', done: true },
        { text: 'Correr 3km sem parar', done: false },
        { text: 'Correr 5km sem parar', done: false },
      ],
    });

    // Habits
    const h1 = createHabit({
      name: 'Muay Thai',
      color: '#EF4444',
      activeDays: [1, 3, 5],
      goalId: g1.id,
    });

    const h2 = createHabit({
      name: 'Beber 2L de Água',
      color: '#3B82F6',
      activeDays: [0,1,2,3,4,5,6],
    });

    const h3 = createHabit({
      name: 'Meditação',
      color: '#8B5CF6',
      activeDays: [0,1,2,3,4,5,6],
    });

    const h4 = createHabit({
      name: 'Leitura',
      color: '#F97316',
      activeDays: [0,1,2,3,4,5,6],
      goalId: g2.id,
    });

    // Fill January and February 2026 with sample logs
    const fillLogs = (habitId, activeDays, year, month, fill) => {
      const days = new Date(year, month + 1, 0).getDate();
      for (let d = 1; d <= days; d++) {
        const dow = new Date(year, month, d).getDay();
        if (!activeDays.includes(dow)) continue;
        const ds = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
        const s = fill[Math.floor(Math.random() * fill.length)];
        if (s !== 0) {
          const habits = load(KEYS.habits);
          const idx = habits.findIndex(h => h.id === habitId);
          if (idx !== -1) {
            if (!habits[idx].logs) habits[idx].logs = {};
            habits[idx].logs[ds] = s;
            saveHabits(habits);
          }
        }
      }
    };

    // Muay Thai (mostly done, some misses)
    const h1Logs_jan = { 1:1,3:1,5:1,8:1,10:2,12:1,15:3,17:1,19:1,22:1,24:1,26:1,29:1,31:1 };
    [1,3,5,8,10,12,15,17,19,22,24,26,29,31].forEach(d => {
      const ds = `2026-01-${String(d).padStart(2,'0')}`;
      const dow = new Date(2026, 0, d).getDay();
      if ([1,3,5].includes(dow)) {
        const habits = load(KEYS.habits);
        const idx = habits.findIndex(h => h.id === h1.id);
        if (idx !== -1) {
          if (!habits[idx].logs) habits[idx].logs = {};
          habits[idx].logs[ds] = h1Logs_jan[d] || 1;
          saveHabits(habits);
        }
      }
    });

    fillLogs(h2.id, [0,1,2,3,4,5,6], 2026, 0, [1,1,1,1,2,3]);
    fillLogs(h3.id, [0,1,2,3,4,5,6], 2026, 0, [1,1,1,2,0]);
    fillLogs(h4.id, [0,1,2,3,4,5,6], 2026, 0, [1,1,1,1,1,2]);

    fillLogs(h1.id, [1,3,5], 2026, 1, [1,1,1,2,3]);
    fillLogs(h2.id, [0,1,2,3,4,5,6], 2026, 1, [1,1,1,2,3]);
    fillLogs(h3.id, [0,1,2,3,4,5,6], 2026, 1, [1,1,1,2,0]);
    fillLogs(h4.id, [0,1,2,3,4,5,6], 2026, 1, [1,1,1,1,2]);
  };

  /* ── Public API ─────────────────────────────────────────── */
  return {
    getHabits, getHabit, createHabit, updateHabit, deleteHabit,
    cycleLog, getLog,
    getGoals, getGoal, createGoal, updateGoal, deleteGoal,
    getMonthStats,
    seed,
    uid,
  };
})();
