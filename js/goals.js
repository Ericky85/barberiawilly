/* ============================================================
   GROWLY — Goals Management Page Logic
   ============================================================ */

let goalsSearchQuery = '';
let goalsFilter      = 'all';
let goalsEditingId   = null;

/* ── Render ─────────────────────────────────────────────────── */
function renderGoals() {
  const goals  = GrowlyData.getGoals();
  const habits = GrowlyData.getHabits();
  const grid   = document.getElementById('goals-grid');

  let filtered = goals.filter(g => {
    const matchSearch = !goalsSearchQuery ||
      g.name.toLowerCase().includes(goalsSearchQuery.toLowerCase()) ||
      g.description.toLowerCase().includes(goalsSearchQuery.toLowerCase());
    const matchFilter = goalsFilter === 'all' || g.status === goalsFilter;
    return matchSearch && matchFilter;
  });

  // Update filter chip counts
  document.querySelectorAll('.filter-chip[data-status]').forEach(chip => {
    const s = chip.dataset.status;
    const count = s === 'all' ? goals.length : goals.filter(g => g.status === s).length;
    chip.querySelector('.chip-count').textContent = count;
    chip.classList.toggle('active', s === goalsFilter);
  });

  if (!filtered.length) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <i class="fas fa-bullseye"></i>
        <h3>Nenhuma meta encontrada</h3>
        <p>${goalsSearchQuery ? 'Tente outro termo de busca.' : 'Crie sua primeira meta!'}</p>
      </div>`;
    return;
  }

  grid.innerHTML = filtered.map(goal => buildGoalCard(goal, habits)).join('');
}

function buildGoalCard(goal, habits) {
  const linkedHabit = habits.find(h => h.goalId === goal.id);
  const total = goal.checklist.length;
  const done  = goal.checklist.filter(i => i.done).length;
  const pct   = total ? Math.round(done / total * 100) : 0;

  const statusMap = { active:'Em andamento', completed:'Concluída', paused:'Pausada' };
  const statusIco = { active:'fa-play-circle', completed:'fa-circle-check', paused:'fa-pause-circle' };

  const checklistHtml = goal.checklist.slice(0,4).map(item => `
    <div class="check-row ${item.done ? 'done-row' : ''}">
      <i class="fas ${item.done ? 'fa-circle-check chk' : 'fa-circle unchk'}"></i>
      ${item.text}
    </div>`).join('');

  const moreItems = goal.checklist.length > 4
    ? `<div style="font-size:0.75rem;color:var(--text-faint);margin-top:2px">
         + ${goal.checklist.length - 4} itens a mais
       </div>` : '';

  const habitLink = linkedHabit ? `
    <div style="display:flex;align-items:center;gap:6px;font-size:0.78rem;color:var(--text-muted)">
      <span class="habit-color-dot" style="background:${linkedHabit.color}"></span>
      ${linkedHabit.name}
    </div>` : `<span style="font-size:0.75rem;color:var(--text-faint)">Meta independente</span>`;

  const accentColor = goal.status === 'completed' ? 'var(--primary)' :
                      goal.status === 'paused'    ? 'var(--orange)'  : 'var(--green)';

  return `
    <div class="item-card" style="border-top:3px solid ${accentColor}">
      <div class="item-card-header">
        <div class="item-card-icon" style="background:${accentColor}22;color:${accentColor}">
          <i class="fas fa-medal"></i>
        </div>
        <div style="flex:1;min-width:0">
          <div class="item-card-title">${goal.name}</div>
          <div class="item-card-sub">
            <span class="status-badge ${goal.status}">
              <i class="fas ${statusIco[goal.status]}"></i>
              ${statusMap[goal.status]}
            </span>
          </div>
        </div>
        <div class="item-card-actions">
          <button class="btn btn-sm btn-secondary btn-icon"
            title="Editar" onclick="openGoalEdit('${goal.id}')">
            <i class="fas fa-pen"></i>
          </button>
          <button class="btn btn-sm btn-danger btn-icon"
            title="Excluir" onclick="deleteGoalConfirm('${goal.id}')">
            <i class="fas fa-trash"></i>
          </button>
        </div>
      </div>

      ${goal.description ? `<p class="item-card-body">${goal.description}</p>` : ''}

      ${total ? `
        <div>
          <div class="progress-bar-wrap">
            <div class="progress-bar-label">
              <span>Progresso</span>
              <span>${done}/${total} itens • ${pct}%</span>
            </div>
            <div class="progress-bar-track">
              <div class="progress-bar-fill" style="width:${pct}%;background:${accentColor}"></div>
            </div>
          </div>
          <div class="checklist-preview" style="margin-top:8px">
            ${checklistHtml}
            ${moreItems}
          </div>
        </div>` : ''}

      <div class="item-card-footer">
        <i class="fas fa-link" style="font-size:0.75rem;color:var(--text-faint)"></i>
        ${habitLink}
      </div>
    </div>`;
}

/* ── Create / Edit Modal ────────────────────────────────────── */
function openGoalCreate() {
  goalsEditingId = null;
  showGoalModal({
    name: '',
    description: '',
    status: 'active',
    habitId: null,
    checklist: [],
  }, false);
}

function openGoalEdit(id) {
  goalsEditingId = id;
  const goal = GrowlyData.getGoal(id);
  if (!goal) return;
  showGoalModal(goal, true);
}

function showGoalModal(goal, isEdit) {
  const habits = GrowlyData.getHabits();
  const habitOptions = habits.map(h =>
    `<option value="${h.id}" ${goal.habitId === h.id ? 'selected' : ''}>${h.name}</option>`
  ).join('');

  const checklistHtml = goal.checklist.map((item, i) => buildCheckItem(item, i)).join('');

  const html = `
    <div class="modal-overlay" id="goal-modal" onclick="if(event.target===this)closeGoalModal()">
      <div class="modal" style="max-width:520px">
        <div class="modal-header">
          <h2><i class="fas fa-${isEdit ? 'pen' : 'plus-circle'}"></i>
            ${isEdit ? 'Editar Meta' : 'Nova Meta'}
          </h2>
          <button class="modal-close" onclick="closeGoalModal()">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">Nome da meta</label>
            <input id="gm-name" type="text" class="form-input"
              value="${goal.name}" placeholder="Ex: Correr 5km sem parar">
          </div>
          <div class="form-group">
            <label class="form-label">Descrição</label>
            <textarea id="gm-desc" class="form-textarea"
              placeholder="Descreva sua meta, motivações e como vai alcançá-la...">${goal.description}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label">Status</label>
            <select id="gm-status" class="form-select">
              <option value="active"    ${goal.status==='active'?'selected':''}>Em andamento</option>
              <option value="completed" ${goal.status==='completed'?'selected':''}>Concluída</option>
              <option value="paused"    ${goal.status==='paused'?'selected':''}>Pausada</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Vincular ao hábito (opcional)</label>
            <select id="gm-habit" class="form-select">
              <option value="">— Meta independente —</option>
              ${habitOptions}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Checklist</label>
            <div class="checklist-wrap" id="gm-checklist">
              ${checklistHtml}
            </div>
            <button class="add-check-btn" onclick="addCheckItem()" style="margin-top:6px">
              <i class="fas fa-plus"></i> Adicionar item
            </button>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="closeGoalModal()">Cancelar</button>
          <button class="btn btn-primary" onclick="saveGoal()">
            <i class="fas fa-check"></i> ${isEdit ? 'Salvar' : 'Criar Meta'}
          </button>
        </div>
      </div>
    </div>`;

  document.body.insertAdjacentHTML('beforeend', html);
  document.getElementById('gm-name').focus();
}

function buildCheckItem(item, i) {
  return `
    <div class="checklist-item" data-idx="${i}">
      <input type="checkbox" ${item.done ? 'checked' : ''}>
      <input type="text" value="${item.text.replace(/"/g, '&quot;')}"
        placeholder="Descreva o item...">
      <button class="del-check" onclick="removeCheckItem(${i})" title="Remover">
        <i class="fas fa-times"></i>
      </button>
    </div>`;
}

let tmpChecklist = [];

function openGoalEdit_withChecklist(id) {
  goalsEditingId = id;
  const goal = GrowlyData.getGoal(id);
  tmpChecklist = goal ? JSON.parse(JSON.stringify(goal.checklist)) : [];
  showGoalModal(goal || {}, true);
}

// Called from modal
function addCheckItem() {
  const wrap = document.getElementById('gm-checklist');
  const idx  = wrap.children.length;
  const div  = document.createElement('div');
  div.innerHTML = buildCheckItem({ text: '', done: false }, idx);
  wrap.appendChild(div.firstElementChild);
  wrap.lastElementChild.querySelector('input[type=text]').focus();
}

function removeCheckItem(i) {
  const items = document.querySelectorAll('#gm-checklist .checklist-item');
  if (items[i]) items[i].remove();
  // Re-index
  document.querySelectorAll('#gm-checklist .checklist-item').forEach((el, ni) => {
    el.dataset.idx = ni;
    el.querySelector('.del-check').setAttribute('onclick', `removeCheckItem(${ni})`);
  });
}

function getChecklistFromDOM() {
  return Array.from(
    document.querySelectorAll('#gm-checklist .checklist-item')
  ).map(el => ({
    id: GrowlyData.uid ? GrowlyData.uid() : Date.now().toString(36),
    text: el.querySelector('input[type=text]').value.trim(),
    done: el.querySelector('input[type=checkbox]').checked,
  })).filter(i => i.text);
}

function closeGoalModal() {
  const el = document.getElementById('goal-modal');
  if (el) el.remove();
}

function saveGoal() {
  const name = document.getElementById('gm-name').value.trim();
  if (!name) { showToast('Digite o nome da meta.', 'error'); return; }

  const description = document.getElementById('gm-desc').value.trim();
  const status      = document.getElementById('gm-status').value;
  const habitId     = document.getElementById('gm-habit').value || null;
  const checklist   = getChecklistFromDOM();

  if (goalsEditingId) {
    // If linked habit changed, update old habit too
    const oldGoal = GrowlyData.getGoal(goalsEditingId);
    if (oldGoal) {
      const habits = GrowlyData.getHabits();
      // Unlink from any habit that previously had this goal
      habits.forEach(h => {
        if (h.goalId === goalsEditingId && h.id !== habitId) {
          GrowlyData.updateHabit(h.id, { goalId: null });
        }
      });
    }
    GrowlyData.updateGoal(goalsEditingId, { name, description, status, habitId, checklist });
    // Link new habit
    if (habitId) GrowlyData.updateHabit(habitId, { goalId: goalsEditingId });
    showToast('Meta atualizada!', 'success');
  } else {
    const goal = GrowlyData.createGoal({ name, description, status, habitId, checklist });
    if (habitId) GrowlyData.updateHabit(habitId, { goalId: goal.id });
    showToast(`Meta "${name}" criada!`, 'success');
  }

  closeGoalModal();
  renderGoals();
}

/* ── Delete ─────────────────────────────────────────────────── */
function deleteGoalConfirm(id) {
  const goal = GrowlyData.getGoal(id);
  if (!goal) return;

  const html = `
    <div class="modal-overlay" id="gconfirm-modal" onclick="if(event.target===this)closeGConfirm()">
      <div class="modal" style="max-width:360px">
        <div class="modal-header">
          <h2><i class="fas fa-triangle-exclamation" style="color:var(--red)"></i>Excluir Meta</h2>
          <button class="modal-close" onclick="closeGConfirm()"><i class="fas fa-times"></i></button>
        </div>
        <div class="modal-body">
          <p style="font-size:0.9rem;color:var(--text-mid)">
            Tem certeza que deseja excluir a meta <strong>"${goal.name}"</strong>?
            <br><br>O hábito vinculado perderá a referência a esta meta.
          </p>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="closeGConfirm()">Cancelar</button>
          <button class="btn btn-danger" onclick="confirmGoalDelete('${id}')">
            <i class="fas fa-trash"></i> Excluir
          </button>
        </div>
      </div>
    </div>`;
  document.body.insertAdjacentHTML('beforeend', html);
}

function closeGConfirm() {
  const el = document.getElementById('gconfirm-modal');
  if (el) el.remove();
}

function confirmGoalDelete(id) {
  const goal = GrowlyData.getGoal(id);
  GrowlyData.deleteGoal(id);
  closeGConfirm();
  renderGoals();
  showToast(`Meta "${goal?.name}" excluída.`, 'info');
}

/* ── Filters & Search ───────────────────────────────────────── */
function setGoalsFilter(status) {
  goalsFilter = status;
  renderGoals();
}

function onGoalsSearch(val) {
  goalsSearchQuery = val;
  renderGoals();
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

/* ── Init ───────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  GrowlyData.seed();
  renderGoals();
});
