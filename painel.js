const senhaCorreta = "179774"; // Defina a senha da cliente aqui
const senhaDigitada = prompt("Digite a senha de acesso ao Painel:");

if (senhaDigitada !== senhaCorreta) {
    document.body.innerHTML = "<h1>Acesso Negado</h1>";
    throw new Error("Acesso não autorizado");
}


const SUPABASE_URL = "https://vpgsifisqeszgbyjonmr.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_2ubEaDMH1nqmDLReRb97EQ_ItnuIxqc"; // Lembre de colar sua key pública aqui

const db = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const medicosPainel = ['naiara', 'lucas'];

// Array global para guardar os dados do histórico baixados e permitir filtro rápido em tempo real
let dadosHistoricoGlobal = [];

window.onload = () => {
    carregarListaHorariosBase();
    carregarHistoricoGeral();
};

/* ==========================================================================
   SEÇÃO 1: LÓGICA DE VISUALIZAÇÃO E BLOQUEIO DE CONSULTAS DO DIA
   ========================================================================== */

async function buscarAgendamentosDoDia() {
    const inputData = document.getElementById('filtro-data');
    if (!inputData) return;
    
    const dataFormatada = inputData.value;
    if (!dataFormatada) return;

    document.getElementById('consultas-naiara').innerHTML = '<p class="status-carregando">Buscando...</p>';
    document.getElementById('consultas-lucas').innerHTML = '<p class="status-carregando">Buscando...</p>';

    try {
        const { data, error } = await db
            .from('agendamentos')
            .select('*')
            .eq('data', dataFormatada);

        if (error) throw error;
        renderizarPainelAdmin(data);

    } catch (error) {
        console.error("Erro ao carregar dados do painel:", error);
    }
}

function renderizarPainelAdmin(agendamentosDoBanco) {
    medicosPainel.forEach(medicoId => {
        const container = document.getElementById(`consultas-${medicoId}`);
        if (!container) return;
        
        container.innerHTML = ''; 
        const consultasDoMedico = agendamentosDoBanco.filter(ag => ag.medico_id === medicoId);

        if (consultasDoMedico.length === 0) {
            container.innerHTML = '<p class="sem-registro">Nenhum agendamento ou bloqueio para hoje.</p>';
            return;
        }

        consultasDoMedico.sort((a, b) => a.horario.localeCompare(b.horario));

        consultasDoMedico.forEach(ag => {
            const card = document.createElement('div');
            
            if (ag.tipo === 'bloqueio' || ag.nome_paciente === 'HORÁRIO BLOQUEADO') {
                card.className = 'card-consulta-bloqueada';
                card.innerHTML = `
                    <div class="info-agendamento"><strong>${ag.horario}</strong> - 🚫 BLOQUEADO</div>
                    <button onclick="removerAgendamento('${ag.id}')" class="btn-remover">Remover</button>
                `;
            } else {
                card.className = 'card-consulta-paciente';
                card.innerHTML = `
                    <div class="info-agendamento">
                        <strong>${ag.horario}</strong> - ${ag.nome_paciente}
                        <span class="whatsapp-link">💬 Cel: ${ag.whatsapp}</span>
                    </div>
                    <button onclick="removerAgendamento('${ag.id}')" class="btn-remover">Remover</button>
                `;
            }
            container.appendChild(card);
        });
    });
}

function abrirModalBloqueio(medicoId) {
    const inputData = document.getElementById('filtro-data').value;
    if (!inputData) {
        alert("Escolha uma data primeiro antes de bloquear um horário.");
        return;
    }
    document.getElementById('modal-bloqueio-medico-id').value = medicoId;
    document.getElementById('modal-bloqueio-data').value = inputData;
    document.getElementById('modal-bloquear-horario').style.display = 'flex';
}

function fecharModalBloqueio() {
    document.getElementById('modal-bloquear-horario').style.display = 'none';
    document.getElementById('form-bloqueio').reset();
}

async function confirmarBloqueioVaga(event) {
    event.preventDefault();
    const medicoId = document.getElementById('modal-bloqueio-medico-id').value;
    const data = document.getElementById('modal-bloqueio-data').value;
    const horario = document.getElementById('select-horario-bloqueio').value;

    try {
        const { error } = await db
            .from('agendamentos')
            .insert([{ medico_id: medicoId, data: data, horario: horario, nome_paciente: 'HORÁRIO BLOQUEADO', tipo: 'bloqueio', whatsapp: 'N/A' }]);

        if (error) throw error;
        alert('Horário bloqueado com sucesso!');
        fecharModalBloqueio();
        buscarAgendamentosDoDia();
        carregarHistoricoGeral(); // Atualiza o histórico também
    } catch (error) {
        alert("Erro ao salvar bloqueio.");
    }
}

async function removerAgendamento(idRegistro) {
    if (!confirm("Deseja remover este registro?")) return;
    try {
        const { error } = await db.from('agendamentos').delete().eq('id', idRegistro);
        if (error) throw error;
        alert('Removido com sucesso!');
        buscarAgendamentosDoDia();
        carregarHistoricoGeral(); // Atualiza o histórico também
    } catch (error) {
        alert("Erro ao remover registro.");
    }
}

/* ==========================================================================
   SEÇÃO 2: LÓGICA DO GERENCIADOR DE HORÁRIOS DA AGENDA BASE (DIAS/HORAS)
   ========================================================================== */

async function carregarListaHorariosBase() {
    const diaSelecionado = document.getElementById('config-dia').value;
    
    document.getElementById('lista-base-naiara').innerHTML = 'carregando...';
    document.getElementById('lista-base-lucas').innerHTML = 'carregando...';

    try {
        const { data, error } = await db
            .from('agenda_base')
            .select('*')
            .eq('dia_semana', parseInt(diaSelecionado));

        if (error) throw error;

        medicosPainel.forEach(medicoId => {
            const container = document.getElementById(`lista-base-${medicoId}`);
            if (!container) return;
            container.innerHTML = '';

            const filtrados = data.filter(item => item.medico_id === medicoId);
            filtrados.sort((a, b) => a.horario.localeCompare(b.horario));

            if (filtrados.length === 0) {
                container.innerHTML = '<p class="text-muted">Nenhum horário.</p>';
                return;
            }

            filtrados.forEach(item => {
                const itemDiv = document.createElement('div');
                itemDiv.className = 'item-horario-base-gerenciar';
                itemDiv.innerHTML = `
                    <span>⏰ ${item.horario}</span>
                    <button onclick="deletarHorarioBase('${item.id}')" class="btn-remover-minimo">❌</button>
                `;
                container.appendChild(itemDiv);
            });
        });

    } catch (error) {
        console.error("Erro ao buscar agenda base:", error);
    }
}

async function cadastrarHorarioBase(event) {
    event.preventDefault();
    const medicoId = document.getElementById('config-medico').value;
    const diaSemana = parseInt(document.getElementById('config-dia').value);
    const horario = document.getElementById('config-hora').value;

    try {
        const { error } = await db
            .from('agenda_base')
            .insert([{ medico_id: medicoId, dia_semana: diaSemana, horario: horario }]);

        if (error) throw error;
        alert('Horário de atendimento cadastrado com sucesso!');
        document.getElementById('config-hora').value = ''; 
        carregarListaHorariosBase(); 
    } catch (error) {
        alert("Erro ao salvar configuração.");
    }
}

async function deletarHorarioBase(idHorario) {
    if (!confirm("Tem certeza que deseja remover este horário?")) return;
    try {
        const { error } = await db.from('agenda_base').delete().eq('id', idHorario);
        if (error) throw error;
        alert('Horário de atendimento removido!');
        carregarListaHorariosBase(); 
    } catch (error) {
        alert("Erro ao remover horário base.");
    }
}

/* ==========================================================================
   SEÇÃO 3: LÓGICA DO HISTÓRICO GERAL DE CONSULTAS
   ========================================================================== */

// Puxa absolutamente todos os registros salvos na tabela agendamentos do banco
async function carregarHistoricoGeral() {
    try {
        const { data, error } = await db
            .from('agendamentos')
            .select('*');

        if (error) throw error;

        // Ordena por data decrescente (mais recentes primeiro) e horário
        data.sort((a, b) => b.data.localeCompare(a.data) || a.horario.localeCompare(b.horario));
        
        dadosHistoricoGlobal = data; // Salva na memória global para buscas rápidas
        renderizarTabelaHistorico(dadosHistoricoGlobal);

    } catch (error) {
        console.error("Erro ao carregar histórico:", error);
        document.getElementById('corpo-tabela-historico').innerHTML = `<tr><td colspan="6" class="text-center text-danger">Erro ao carregar dados.</td></tr>`;
    }
}

// Renderiza as linhas da tabela de histórico na tela
function renderizarTabelaHistorico(listaAgendamentos) {
    const corpoTabela = document.getElementById('corpo-tabela-historico');
    if (!corpoTabela) return;

    corpoTabela.innerHTML = '';

    if (listaAgendamentos.length === 0) {
        corpoTabela.innerHTML = `<tr><td colspan="6" class="text-center text-muted">Nenhum registro encontrado com esses filtros.</td></tr>`;
        return;
    }

    listaAgendamentos.forEach(reg => {
        const tr = document.createElement('tr');
        
        // Formata data de YYYY-MM-DD para DD/MM/YYYY
        const partes = reg.data.split('-');
        const dataBr = `${partes[2]}/${partes[1]}/${partes[0]}`;
        
        const nomeMedico = reg.medico_id === 'naiara' ? 'Dra. Naiara Rios' : 'Dr. Lucas Dornas';
        const ehBloqueio = reg.tipo === 'bloqueio' || reg.nome_paciente === 'HORÁRIO BLOQUEADO';

        tr.innerHTML = `
            <td><strong>${dataBr}</strong></td>
            <td>${reg.horario}</td>
            <td>${nomeMedico}</td>
            <td>${ehBloqueio ? '<span class="text-muted">--</span>' : reg.nome_paciente}</td>
            <td>${ehBloqueio ? '<span class="text-muted">--</span>' : reg.whatsapp}</td>
            <td>
                <span class="badge-status ${ehBloqueio ? 'status-tab-bloqueio' : 'status-tab-consulta'}">
                    ${ehBloqueio ? '🚫 Bloqueio' : '📅 Consulta'}
                </span>
            </td>
        `;
        corpoTabela.appendChild(tr);
    });
}

// Filtra dinamicamente na tela digitando o nome do paciente ou alterando o select do médico
function filtrarHistoricoNaTela() {
    const textoBusca = document.getElementById('busca-historico-nome').value.toLowerCase();
    const medicoSelecionado = document.getElementById('busca-historico-medico').value;

    const dadosFiltrados = dadosHistoricoGlobal.filter(reg => {
        const bateMedico = medicoSelecionado === 'todos' || reg.medico_id === medicoSelecionado;
        const bateNome = reg.nome_paciente.toLowerCase().includes(textoBusca);
        
        return bateMedico && bateNome;
    });

    renderizarTabelaHistorico(dadosFiltrados);
}

/* ==========================================================================
   FUNÇÃO DE LIMPEZA DO BANCO DE DADOS (SUPABASE)
   ========================================================================== */

document.getElementById('btn-limpar-historico').addEventListener('click', async () => {
    // 1. Confirmação de segurança dupla (essencial para evitar desastres)
    if (!confirm("⚠️ ATENÇÃO: Você tem absoluta certeza que deseja APAGAR TODOS os registros de agendamentos? Esta ação não pode ser desfeita.")) {
        return;
    }

    const btn = document.getElementById('btn-limpar-historico');
    const textoOriginal = btn.textContent;
    
    btn.textContent = "Limpando registros...";
    btn.disabled = true;

    try {
        // 2. Comando Supabase para deletar toda a tabela
        // O .neq('id', 0) garante que estamos deletando tudo, já que nenhum ID será 0
        const { error } = await db
            .from('agendamentos')
            .delete()
            .neq('id', 0); 

        if (error) throw error;

        alert("✅ Histórico limpo com sucesso!");
        
        // 3. Recarrega as views na tela
        buscarAgendamentosDoDia();
        carregarHistoricoGeral();
        
    } catch (error) {
        console.error("Erro ao limpar histórico:", error);
        alert("❌ Erro ao limpar o histórico. Verifique a conexão com o banco.");
    } finally {
        btn.textContent = textoOriginal;
        btn.disabled = false;
    }
});