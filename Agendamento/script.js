const form = document.getElementById("form-agendamento");
const lista = document.getElementById("lista-agendamentos");
const CHAVE_STORAGE = "agendamentos_v1";

let agendamentos = JSON.parse(localStorage.getItem(CHAVE_STORAGE)) || [];

function salvar() {
  localStorage.setItem(CHAVE_STORAGE, JSON.stringify(agendamentos));
}

function ordenar(itens) {
  return [...itens].sort((a, b) => {
    const dtA = new Date(`${a.data}T${a.hora}`);
    const dtB = new Date(`${b.data}T${b.hora}`);
    return dtA - dtB;
  });
}

function renderizar() {
  lista.innerHTML = "";
  const ordenados = ordenar(agendamentos);

  for (const item of ordenados) {
    const li = document.createElement("li");
    li.className = "item";
    li.innerHTML = `
      <div>
        😎 <strong>${item.cliente}</strong> ‐ ✆ Whastsapp: ${item.phone} <br />               
        ✂︎ Serviço: ${item.resultado} <br />
		🧔‍ Profissional: ${item.barbeiro} <br />
		🕓 <small>${item.data} </small> <br />
		⌦ Total valor R$ <small>${item.totalvalor} </small> <br />
		● Observações: ${item.observacoes}
      </div>
      <button class="btn-remover" data-id="${item.id}">Cancelar</button>
    `;
    lista.appendChild(li);
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
    
  const cliente = document.getElementById("cliente").value.trim();
  const phone = document.getElementById("phone").value.trim();
  const resultado = document.getElementById("resultado").value.trim();
  const data = document.getElementById("data").value;  
  const barbeiro = document.getElementById("barbeiro").value.trim();
  const totalvalor = document.getElementById("totalvalor").value.trim();   
  const observacoes = document.getElementById("observacoes").value.trim();

  if (!cliente || !phone || !resultado || !data || !barbeiro || !totalvalor || !observacoes) return;

  const conflito = agendamentos.some((a) => a.data === data);
  if (conflito) {
    alert("⚠️ Atenção! Aviso: Esse horário já está ocupado nessa data.");
    return;
  }

  agendamentos.push({
    id: crypto.randomUUID(),
    cliente,
	phone,
    resultado,
    data,
	barbeiro,
	totalvalor,
	observacoes
  });

  salvar();
  renderizar();
  form.reset();
});

lista.addEventListener("click", (e) => {
  if (!e.target.classList.contains("btn-remover")) return;
  const id = e.target.dataset.id;
  agendamentos = agendamentos.filter((a) => a.id !== id);
  salvar();
  renderizar();
});

renderizar();

