/* ============================================================
   GROWLY — Tracker Page Logic
   ============================================================ */

/* ── State ─────────────────────────────────────────────────── */
const TrackerState = {
  view: 'monthly',          // 'monthly' | 'annual'
  habitMonth: {},           // habitId -> { year, month }  (monthly view)
  openPicker: null,         // habitId whose month picker is open
};

const TODAY = new Date();
const CUR_YEAR  = TODAY.getFullYear();
const CUR_MONTH = TODAY.getMonth();

const PT_MONTHS = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho',
                   'Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const PT_DOW_SHORT = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];

/* ── Helpers ───────────────────────────────────────────────── */
const dateStr = (y, m, d) =>
  `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;

const isToday = (y, m, d) =>
  y === TODAY.getFullYear() && m === TODAY.getMonth() && d === TODAY.getDate();

const isFuture = (y, m, d) => new Date(y, m, d) > TODAY;

/* ── Month Card HTML ───────────────────────────────────────── */
function buildCalendarGrid(habit, year, month) {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDow    = new Date(year, month, 1).getDay(); // 0=Sun

  let html = '<div class="cal-grid">';

  // Day-of-week headers
  PT_DOW_SHORT.forEach(d => {
    html += `<div class="dow-cell">${d[0]}</div>`;
  });

  // Spacer cells before first day
  for (let i = 0; i < firstDow; i++) {
    html += '<div class="day-cell spacer"></div>';
  }

  // Day cells
  for (let d = 1; d <= daysInMonth; d++) {
    const dow      = new Date(year, month, d).getDay();
    const active   = habit.activeDays.includes(dow);
    const future   = isFuture(year, month, d);
    const today    = isToday(year, month, d);
    const ds       = dateStr(year, month, d);
    const status   = GrowlyData.getLog(habit.id, ds);

    let classes = 'day-cell';
    let attrs   = '';
    let label   = d;

    if (!active) {
      classes += ' inactive';
      label    = d;
    } else if (future) {
      classes += ' future';
    } else {
      classes += ` s${status} clickable`;
      attrs    = `onclick="handleDayClick('${habit.id}','${ds}',event,this)"`;
    }

    if (today) classes += ' today';

    html += `<div class="${classes}" ${attrs} title="${ds}">${label}</div>`;
  }

  html += '</div>';
  return html;
}

function buildStatsBar(habit, year, month) {
  const stats = GrowlyData.getMonthStats(habit.id, year, month);
  const total = stats.done + stats.partial + stats.missed;

  let streakHtml = '';
  if (stats.streak > 0) {
    streakHtml = `<span class="streak-badge"><i class="fas fa-fire"></i>${stats.streak}</span>`;
  }

  return `
    <div class="card-stats">
      <span class="stat-dot" style="background:var(--green)"></span>
      <span class="stat-val">${stats.done}</span>
      <span class="stat-label">feitos</span>
      <span class="stat-dot" style="background:var(--orange);margin-left:6px"></span>
      <span class="stat-val">${stats.partial}</span>
      <span class="stat-label">parciais</span>
      <span class="stat-dot" style="background:var(--red);margin-left:6px"></span>
      <span class="stat-val">${stats.missed}</span>
      <span class="stat-label">faltas</span>
      <span class="stat-spacer"></span>
      ${streakHtml}
    </div>`;
}

function buildMonthCard(habit, year, month, showLabel = false) {
  const pickerOpen = TrackerState.openPicker === `${habit.id}-${year}-${month}`;
  const labelHtml  = showLabel
    ? `<div class="month-card-label">${PT_MONTHS[month].substring(0,3)}</div>`
    : '';

  const pickerItems = PT_MONTHS.map((name, i) =>
    `<button class="month-picker-item ${i === month ? 'active' : ''}"
       onclick="selectMonth('${habit.id}',${year},${i})">${name.substring(0,3)}</button>`
  ).join('');

  const pickerDropdown = pickerOpen
    ? `<div class="month-picker-dropdown">${pickerItems}</div>`
    : '';

  const calHtml   = buildCalendarGrid(habit, year, month);
  const statsHtml = buildStatsBar(habit, year, month);

  const header = showLabel ? '' : `
    <div class="month-card-header">
      <button class="month-nav-btn" onclick="navMonth('${habit.id}',-1)">
        <i class="fas fa-chevron-left"></i>
      </button>
      <div class="month-picker-wrap" style="position:relative">
        <button class="month-title-btn"
          onclick="togglePicker('${habit.id}',${year},${month})">
          ${PT_MONTHS[month]} ${year}
        </button>
        ${pickerDropdown}
      </div>
      <button class="month-nav-btn" onclick="navMonth('${habit.id}',1)">
        <i class="fas fa-chevron-right"></i>
      </button>
    </div>`;

  return `
    <div class="month-card" style="border-top:4px solid ${habit.color}">
      ${labelHtml}
      ${header}
      ${calHtml}
      ${statsHtml}
    </div>`;
}

/* ── Habit Header HTML (annual row) ────────────────────────── */
function buildHabitHeader(habit) {
  const goal    = habit.goalId ? GrowlyData.getGoal(habit.goalId) : null;
  const medal   = goal
    ? `<button class="medal-btn" title="Ver meta" onclick="showGoalPopup('${goal.id}')">
         <i class="fas fa-medal"></i>
       </button>`
    : '';

  const daysLabel = habit.activeDays.length === 7
    ? '<span class="habit-tag">Todos os dias</span>'
    : habit.activeDays.map(i => `<span class="habit-tag">${PT_DOW_SHORT[i]}</span>`).join('');

  return `
    <div class="habit-row-header">
      <span class="habit-color-dot" style="background:${habit.color}"></span>
      <span class="habit-row-name">${habit.name}</span>
      ${medal}
      ${daysLabel}
      <button class="btn btn-sm btn-secondary btn-icon"
        title="Editar hábito"
        onclick="window.location='habits.html?edit=${habit.id}'" style="margin-left:auto">
        <i class="fas fa-pen"></i>
      </button>
    </div>`;
}

/* ── Monthly Solo Card (habit header embedded inside) ──────── */
function buildMonthCardSolo(habit, year, month) {
  const goal   = habit.goalId ? GrowlyData.getGoal(habit.goalId) : null;
  const medal  = goal
    ? `<button class="medal-btn" title="Ver meta" onclick="showGoalPopup('${goal.id}')" style="font-size:0.95rem">
         <i class="fas fa-medal"></i>
       </button>`
    : '';

  const daysLabel = habit.activeDays.length === 7
    ? '<span class="habit-tag">Todos os dias</span>'
    : habit.activeDays.map(i => `<span class="habit-tag">${PT_DOW_SHORT[i]}</span>`).join('');

  const pickerOpen  = TrackerState.openPicker === `${habit.id}-${year}-${month}`;
  const pickerItems = PT_MONTHS.map((name, i) =>
    `<button class="month-picker-item ${i === month ? 'active' : ''}"
       onclick="selectMonth('${habit.id}',${year},${i})">${name.substring(0,3)}</button>`
  ).join('');
  const pickerDropdown = pickerOpen
    ? `<div class="month-picker-dropdown">${pickerItems}</div>`
    : '';

  const calHtml   = buildCalendarGrid(habit, year, month);
  const statsHtml = buildStatsBar(habit, year, month);

  return `
    <div class="month-card solo-card" style="border-top:4px solid ${habit.color}">

      <!-- Habit identity row -->
      <div class="solo-habit-header">
        <span class="habit-color-dot" style="background:${habit.color};width:8px;height:8px"></span>
        <span class="solo-habit-name">${habit.name}</span>
        ${medal}
        <button class="btn btn-sm btn-secondary btn-icon solo-edit-btn"
          title="Editar hábito" onclick="window.location='habits.html?edit=${habit.id}'">
          <i class="fas fa-pen"></i>
        </button>
      </div>

      <!-- Days tags -->
      <div class="solo-days-row">${daysLabel}</div>

      <!-- Month navigation -->
      <div class="month-card-header">
        <button class="month-nav-btn" onclick="navMonth('${habit.id}',-1)">
          <i class="fas fa-chevron-left"></i>
        </button>
        <div class="month-picker-wrap">
          <button class="month-title-btn"
            onclick="togglePicker('${habit.id}',${year},${month})">
            ${PT_MONTHS[month]} ${year}
          </button>
          ${pickerDropdown}
        </div>
        <button class="month-nav-btn" onclick="navMonth('${habit.id}',1)">
          <i class="fas fa-chevron-right"></i>
        </button>
      </div>

      ${calHtml}
      ${statsHtml}
    </div>`;
}

/* ── Monthly View ──────────────────────────────────────────── */
function renderMonthlyView(habits) {
  if (!habits.length) {
    return `<div class="empty-state">
      <i class="fas fa-seedling"></i>
      <h3>Nenhum hábito cadastrado</h3>
      <p>Crie seu primeiro hábito clicando em "Novo Hábito" acima.</p>
    </div>`;
  }

  const cardsHtml = habits.map(habit => {
    if (!TrackerState.habitMonth[habit.id]) {
      TrackerState.habitMonth[habit.id] = { year: CUR_YEAR, month: CUR_MONTH };
    }
    const { year, month } = TrackerState.habitMonth[habit.id];
    return buildMonthCardSolo(habit, year, month);
  }).join('');

  return `<div class="monthly-grid">${cardsHtml}</div>`;
}

/* ── Annual View ────────────────────────────────────────────── */
function renderAnnualView(habits) {
  if (!habits.length) {
    return `<div class="empty-state">
      <i class="fas fa-seedling"></i>
      <h3>Nenhum hábito cadastrado</h3>
      <p>Crie seu primeiro hábito clicando em "Novo Hábito" acima.</p>
    </div>`;
  }

  return habits.map(habit => {
    const year = CUR_YEAR;
    const cardsHtml = Array.from({ length: 12 }, (_, m) =>
      buildMonthCard(habit, year, m, true)
    ).join('');

    return `
      <div class="annual-habit-block">
        ${buildHabitHeader(habit)}
        <div class="annual-scroll-wrap">
          <button class="scroll-arrow left btn" onclick="scrollHabit('${habit.id}',-1)">
            <i class="fas fa-chevron-left"></i>
          </button>
          <div class="annual-scroll-inner" id="scroll-${habit.id}">
            ${cardsHtml}
          </div>
          <button class="scroll-arrow right btn" onclick="scrollHabit('${habit.id}',1)">
            <i class="fas fa-chevron-right"></i>
          </button>
        </div>
      </div>`;
  }).join('');
}

/* ── Main Render ────────────────────────────────────────────── */
function renderTracker() {
  const habits  = GrowlyData.getHabits();
  const content = document.getElementById('tracker-content');
  const view    = TrackerState.view;

  content.className = view === 'monthly' ? 'monthly-view' : 'annual-view';
  content.innerHTML = view === 'monthly'
    ? renderMonthlyView(habits)
    : renderAnnualView(habits);

  // Auto-scroll annual view to current month
  if (view === 'annual') {
    habits.forEach(h => {
      const el = document.getElementById(`scroll-${h.id}`);
      if (el) el.scrollLeft = CUR_MONTH * 256;
    });
  }
}

/* ── Event Handlers ─────────────────────────────────────────── */
function handleDayClick(habitId, ds, event, cell) {
  event.stopPropagation();

  const newStatus = GrowlyData.cycleLog(habitId, ds);

  // Swap only the status class, keep everything else intact
  const base = cell.className.replace(/\bs[0-3]\b/g, '').replace(/\s+/g, ' ').trim();
  cell.className = `${base} s${newStatus}`;

  // Pop animation after class is set
  cell.classList.add('pop-anim');
  setTimeout(() => cell.classList.remove('pop-anim'), 200);
}

function setView(view) {
  TrackerState.view = view;
  document.getElementById('btn-monthly').classList.toggle('active', view === 'monthly');
  document.getElementById('btn-annual').classList.toggle('active',  view === 'annual');
  renderTracker();
}

function navMonth(habitId, delta) {
  const cur = TrackerState.habitMonth[habitId] ||
              { year: CUR_YEAR, month: CUR_MONTH };
  let { year, month } = cur;
  month += delta;
  if (month > 11) { month = 0; year++; }
  if (month < 0)  { month = 11; year--; }
  TrackerState.habitMonth[habitId] = { year, month };
  TrackerState.openPicker = null;
  renderTracker();
}

function selectMonth(habitId, year, month) {
  TrackerState.habitMonth[habitId] = { year, month };
  TrackerState.openPicker = null;
  renderTracker();
}

function togglePicker(habitId, year, month) {
  const key = `${habitId}-${year}-${month}`;
  TrackerState.openPicker = TrackerState.openPicker === key ? null : key;
  renderTracker();
}

function scrollHabit(habitId, dir) {
  const el = document.getElementById(`scroll-${habitId}`);
  if (el) el.scrollBy({ left: dir * 260, behavior: 'smooth' });
}

/* ── Goal Popup ─────────────────────────────────────────────── */
function showGoalPopup(goalId) {
  const goal = GrowlyData.getGoal(goalId);
  if (!goal) return;

  const statusMap = { active: 'Em andamento', completed: 'Concluída', paused: 'Pausada' };
  const checklistHtml = goal.checklist.map(item => `
    <div class="goal-check-item ${item.done ? 'done' : ''}">
      <i class="fas ${item.done ? 'fa-circle-check done-ico' : 'fa-circle todo-ico'}"></i>
      ${item.text}
    </div>`).join('');

  const total = goal.checklist.length;
  const done  = goal.checklist.filter(i => i.done).length;
  const pct   = total ? Math.round(done / total * 100) : 0;
  const progressHtml = total ? `
    <div class="progress-bar-wrap" style="margin-bottom:12px">
      <div class="progress-bar-label">
        <span>Progresso</span>
        <span>${done}/${total} itens</span>
      </div>
      <div class="progress-bar-track">
        <div class="progress-bar-fill" style="width:${pct}%"></div>
      </div>
    </div>` : '';

  const html = `
    <div class="goal-popup-overlay" onclick="closeGoalPopup(event)" id="goal-popup-overlay">
      <div class="goal-popup" onclick="event.stopPropagation()">
        <div class="goal-popup-header">
          <i class="fas fa-medal"></i>
          <h3>${goal.name}</h3>
        </div>
        ${goal.description ? `<p class="goal-popup-desc">${goal.description}</p>` : ''}
        ${progressHtml}
        ${total ? `<div class="goal-checklist">${checklistHtml}</div>` : ''}
        <span class="goal-status-badge ${goal.status}">
          <i class="fas fa-circle" style="font-size:0.5rem"></i>
          ${statusMap[goal.status] || goal.status}
        </span>
        <button class="goal-popup-close" onclick="closeGoalPopup()">Fechar</button>
      </div>
    </div>`;

  document.body.insertAdjacentHTML('beforeend', html);
}

function closeGoalPopup(e) {
  if (e && e.target.id !== 'goal-popup-overlay') return;
  const el = document.getElementById('goal-popup-overlay');
  if (el) el.remove();
}

/* ── New Habit Modal ────────────────────────────────────────── */
const HABIT_COLORS = [
  '#22C55E','#3B82F6','#8B5CF6','#EC4899',
  '#F97316','#EAB308','#EF4444','#14B8A6',
  '#6366F1','#F43F5E','#0EA5E9','#84CC16',
];

function openNewHabitModal() {
  const goals = GrowlyData.getGoals();
  const goalOptions = goals.map(g =>
    `<option value="${g.id}">${g.name}</option>`
  ).join('');

  const colorSwatches = HABIT_COLORS.map((c, i) =>
    `<button class="color-swatch ${i === 0 ? 'selected' : ''}"
       style="background:${c}" data-color="${c}"
       onclick="selectHabitColor('${c}',this)" aria-label="${c}"></button>`
  ).join('');

  const dayToggles = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map((d, i) =>
    `<button class="day-toggle on" data-day="${i}" onclick="toggleHabitDay(this)">${d}</button>`
  ).join('');

  const html = `
    <div class="modal-overlay" id="new-habit-modal" onclick="if(event.target===this)closeNewHabitModal()">
      <div class="modal">
        <div class="modal-header">
          <h2><i class="fas fa-plus-circle"></i>Novo Hábito</h2>
          <button class="modal-close" onclick="closeNewHabitModal()">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">Nome do hábito</label>
            <input id="nh-name" type="text" class="form-input"
              placeholder="Ex: Correr 30 minutos" autofocus>
          </div>
          <div class="form-group">
            <label class="form-label">Cor</label>
            <div class="color-picker" id="nh-colors">${colorSwatches}</div>
            <input type="hidden" id="nh-color" value="${HABIT_COLORS[0]}">
          </div>
          <div class="form-group">
            <label class="form-label">Dias ativos</label>
            <div class="days-picker" id="nh-days">${dayToggles}</div>
          </div>
          <div class="form-group">
            <label class="form-label">Vincular à meta (opcional)</label>
            <select id="nh-goal" class="form-select">
              <option value="">— Sem meta —</option>
              ${goalOptions}
            </select>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="closeNewHabitModal()">Cancelar</button>
          <button class="btn btn-primary" onclick="saveNewHabit()">
            <i class="fas fa-check"></i> Criar Hábito
          </button>
        </div>
      </div>
    </div>`;

  document.body.insertAdjacentHTML('beforeend', html);
  document.getElementById('nh-name').focus();
}

function closeNewHabitModal() {
  const el = document.getElementById('new-habit-modal');
  if (el) el.remove();
}

function selectHabitColor(color, btn) {
  document.querySelectorAll('#nh-colors .color-swatch').forEach(s => s.classList.remove('selected'));
  btn.classList.add('selected');
  document.getElementById('nh-color').value = color;
}

function toggleHabitDay(btn) {
  btn.classList.toggle('on');
}

function saveNewHabit() {
  const name = document.getElementById('nh-name').value.trim();
  if (!name) { showToast('Digite o nome do hábito.', 'error'); return; }

  const color = document.getElementById('nh-color').value;
  const goalId = document.getElementById('nh-goal').value || null;
  const activeDays = Array.from(
    document.querySelectorAll('#nh-days .day-toggle.on')
  ).map(b => parseInt(b.dataset.day));

  if (!activeDays.length) { showToast('Selecione pelo menos um dia.', 'error'); return; }

  GrowlyData.createHabit({ name, color, activeDays, goalId });
  closeNewHabitModal();
  renderTracker();
  showToast(`Hábito "${name}" criado!`, 'success');
}

/* ── Toast ──────────────────────────────────────────────────── */
function showToast(msg, type = 'info') {
  let wrap = document.getElementById('toast-wrap');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.id = 'toast-wrap';
    wrap.className = 'toast-wrap';
    document.body.appendChild(wrap);
  }

  const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', info: 'fa-circle-info' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<i class="fas ${icons[type] || icons.info}"></i> ${msg}`;
  wrap.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

/* ── Close picker on outside click ─────────────────────────── */
document.addEventListener('click', e => {
  if (TrackerState.openPicker && !e.target.closest('.month-picker-wrap')) {
    TrackerState.openPicker = null;
    renderTracker();
  }
});

/* ── Init ───────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  GrowlyData.seed();
  renderTracker();
});
