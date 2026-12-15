/* ============================================================
   GROWLY — Habits Management Page Logic
   ============================================================ */

const HABIT_COLORS = [
  '#22C55E','#3B82F6','#8B5CF6','#EC4899',
  '#F97316','#EAB308','#EF4444','#14B8A6',
  '#6366F1','#F43F5E','#0EA5E9','#84CC16',
];

const PT_DOW = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];

let currentFilter = 'all';
let searchQuery   = '';
let editingId     = null;

/* ── Render habits list ─────────────────────────────────────── */
function renderHabits() {
  const habits = GrowlyData.getHabits();
  const grid   = document.getElementById('habits-grid');

  let filtered = habits.filter(h => {
    const matchSearch = !searchQuery ||
      h.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchSearch;
  });

  if (!filtered.length) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <i class="fas fa-list-check"></i>
        <h3>Nenhum hábito encontrado</h3>
        <p>${searchQuery ? 'Tente outro termo de busca.' : 'Crie seu primeiro hábito!'}</p>
      </div>`;
    return;
  }

  grid.innerHTML = filtered.map(habit => buildHabitCard(habit)).join('');
}

function buildHabitCard(habit) {
  const goal = habit.goalId ? GrowlyData.getGoal(habit.goalId) : null;
  const allDays = habit.activeDays.length === 7;

  const daysHtml = PT_DOW.map((d, i) =>
    `<span class="day-badge ${habit.activeDays.includes(i) ? '' : 'off'}">${d}</span>`
  ).join('');

  const goalHtml = goal ? `
    <div style="display:flex;align-items:center;gap:6px;font-size:0.8rem;color:var(--text-muted)">
      <i class="fas fa-medal" style="color:var(--gold)"></i>
      <span>${goal.name}</span>
    </div>` : '';

  const stats = GrowlyData.getMonthStats(habit.id, new Date().getFullYear(), new Date().getMonth());
  const total = stats.done + stats.partial + stats.missed;
  const pct   = total ? Math.round(stats.done / total * 100) : 0;

  return `
    <div class="item-card" style="border-top:3px solid ${habit.color}">
      <div class="item-card-header">
        <div class="item-card-icon" style="background:${habit.color}22;color:${habit.color}">
          <i class="fas fa-seedling"></i>
        </div>
        <div style="flex:1;min-width:0">
          <div class="item-card-title">${habit.name}</div>
          <div class="item-card-sub">${allDays ? 'Todos os dias' : `${habit.activeDays.length}x por semana`}</div>
        </div>
        <div class="item-card-actions">
          <button class="btn btn-sm btn-secondary btn-icon"
            title="Editar" onclick="openEditModal('${habit.id}')">
            <i class="fas fa-pen"></i>
          </button>
          <button class="btn btn-sm btn-danger btn-icon"
            title="Excluir" onclick="deleteHabitConfirm('${habit.id}')">
            <i class="fas fa-trash"></i>
          </button>
        </div>
      </div>

      <div class="days-badges">${daysHtml}</div>

      ${goalHtml}

      <div class="progress-bar-wrap">
        <div class="progress-bar-label">
          <span>Mês atual</span>
          <span>${stats.done} feito${stats.done !== 1 ? 's' : ''}</span>
        </div>
        <div class="progress-bar-track">
          <div class="progress-bar-fill" style="width:${pct}%;background:${habit.color}"></div>
        </div>
      </div>
    </div>`;
}

/* ── Create / Edit Modal ────────────────────────────────────── */
function openCreateModal() {
  editingId = null;
  showHabitModal({
    name: '',
    color: HABIT_COLORS[0],
    activeDays: [0,1,2,3,4,5,6],
    goalId: null,
  }, false);
}

function openEditModal(id) {
  editingId = id;
  const habit = GrowlyData.getHabit(id);
  if (!habit) return;
  showHabitModal(habit, true);
}

function showHabitModal(habit, isEdit) {
  const goals = GrowlyData.getGoals();
  const goalOptions = goals.map(g =>
    `<option value="${g.id}" ${habit.goalId === g.id ? 'selected' : ''}>${g.name}</option>`
  ).join('');

  const colorSwatches = HABIT_COLORS.map(c =>
    `<button class="color-swatch ${c === habit.color ? 'selected' : ''}"
       style="background:${c}" data-color="${c}"
       onclick="selectColor('${c}',this)"></button>`
  ).join('');

  const dayToggles = PT_DOW.map((d, i) =>
    `<button class="day-toggle ${habit.activeDays.includes(i) ? 'on' : ''}"
       data-day="${i}" onclick="this.classList.toggle('on')">${d}</button>`
  ).join('');

  const html = `
    <div class="modal-overlay" id="habit-modal" onclick="if(event.target===this)closeHabitModal()">
      <div class="modal">
        <div class="modal-header">
          <h2><i class="fas fa-${isEdit ? 'pen' : 'plus-circle'}"></i>
            ${isEdit ? 'Editar Hábito' : 'Novo Hábito'}
          </h2>
          <button class="modal-close" onclick="closeHabitModal()">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">Nome do hábito</label>
            <input id="hm-name" type="text" class="form-input"
              value="${habit.name}" placeholder="Ex: Correr 30 minutos">
          </div>
          <div class="form-group">
            <label class="form-label">Cor</label>
            <div class="color-picker">${colorSwatches}</div>
            <input type="hidden" id="hm-color" value="${habit.color}">
          </div>
          <div class="form-group">
            <label class="form-label">Dias de execução</label>
            <p style="font-size:0.78rem;color:var(--text-muted);margin-bottom:6px">
              Selecione os dias em que este hábito deve ser executado.
            </p>
            <div class="days-picker" id="hm-days">${dayToggles}</div>
          </div>
          <div class="form-group">
            <label class="form-label">Meta vinculada (opcional)</label>
            <select id="hm-goal" class="form-select">
              <option value="">— Sem meta —</option>
              ${goalOptions}
            </select>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="closeHabitModal()">Cancelar</button>
          <button class="btn btn-primary" onclick="saveHabit()">
            <i class="fas fa-check"></i> ${isEdit ? 'Salvar' : 'Criar Hábito'}
          </button>
        </div>
      </div>
    </div>`;

  document.body.insertAdjacentHTML('beforeend', html);
  document.getElementById('hm-name').focus();
}

function closeHabitModal() {
  const el = document.getElementById('habit-modal');
  if (el) el.remove();
}

function selectColor(color, btn) {
  document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('selected'));
  btn.classList.add('selected');
  document.getElementById('hm-color').value = color;
}

function saveHabit() {
  const name = document.getElementById('hm-name').value.trim();
  if (!name) { showToast('Digite o nome do hábito.', 'error'); return; }

  const color = document.getElementById('hm-color').value;
  const goalId = document.getElementById('hm-goal').value || null;
  const activeDays = Array.from(
    document.querySelectorAll('#hm-days .day-toggle.on')
  ).map(b => parseInt(b.dataset.day));

  if (!activeDays.length) { showToast('Selecione pelo menos um dia.', 'error'); return; }

  if (editingId) {
    GrowlyData.updateHabit(editingId, { name, color, activeDays, goalId });
    showToast('Hábito atualizado!', 'success');
  } else {
    GrowlyData.createHabit({ name, color, activeDays, goalId });
    showToast(`Hábito "${name}" criado!`, 'success');
  }

  closeHabitModal();
  renderHabits();
}

/* ── Delete ─────────────────────────────────────────────────── */
function deleteHabitConfirm(id) {
  const habit = GrowlyData.getHabit(id);
  if (!habit) return;

  const html = `
    <div class="modal-overlay" id="confirm-modal" onclick="if(event.target===this)closeConfirm()">
      <div class="modal" style="max-width:360px">
        <div class="modal-header">
          <h2><i class="fas fa-triangle-exclamation" style="color:var(--red)"></i>Excluir Hábito</h2>
          <button class="modal-close" onclick="closeConfirm()"><i class="fas fa-times"></i></button>
        </div>
        <div class="modal-body">
          <p style="font-size:0.9rem;color:var(--text-mid)">
            Tem certeza que deseja excluir o hábito <strong>"${habit.name}"</strong>?
            <br><br>Todos os registros de progresso serão perdidos permanentemente.
          </p>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="closeConfirm()">Cancelar</button>
          <button class="btn btn-danger" onclick="confirmDelete('${id}')">
            <i class="fas fa-trash"></i> Excluir
          </button>
        </div>
      </div>
    </div>`;
  document.body.insertAdjacentHTML('beforeend', html);
}

function closeConfirm() {
  const el = document.getElementById('confirm-modal');
  if (el) el.remove();
}

function confirmDelete(id) {
  const habit = GrowlyData.getHabit(id);
  GrowlyData.deleteHabit(id);
  closeConfirm();
  renderHabits();
  showToast(`Hábito "${habit?.name}" excluído.`, 'info');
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

/* ── Search & Filter ────────────────────────────────────────── */
function onSearch(val) {
  searchQuery = val;
  renderHabits();
}

/* ── Init ───────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  GrowlyData.seed();
  renderHabits();

  // Check URL param for ?edit=ID
  const params = new URLSearchParams(location.search);
  if (params.get('edit')) openEditModal(params.get('edit'));
});
