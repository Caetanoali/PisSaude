const SUPABASE_URL = "https://vpgsifisqeszgbyjonmr.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_2ubEaDMH1nqmDLReRb97EQ_ItnuIxqc"; // Lembre de colocar sua chave anon aqui

const db = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Dados dos cartões baseados nas imagens reais
const infoMedicos = {
    naiara: {
        nome: "Naiara C. Rios Dornas",
        especialidade: "Psicóloga | CRP 06/179774",
        tags: "• Presencial | Online •",
        publico: "Atendimento adulto e infantil",
        foto: "https://vpgsifisqeszgbyjonmr.supabase.co/storage/v1/object/public/Fotos%20Medicos/Naiara.jpg"
    },
    lucas: {
        nome: "Lucas Dornas",
        especialidade: "Médico - Psiquiatria | CREMESP 210777",
        tags: "• Presencial •",
        publico: "Atendimento adulto e especializado",
        foto: "https://vpgsifisqeszgbyjonmr.supabase.co/storage/v1/object/public/Fotos%20Medicos/lucas.jpg"
    }
};

async function buscarMedicosEHorariosDoDia() {
    const inputData = document.getElementById('data-agenda-cliente');
    const container = document.getElementById('container-profissionais-dia');
    const boxDados = document.getElementById('box-passo-dados');
    
    // Esconde o formulário final se o usuário trocar a data
    boxDados.style.display = 'none';
    container.innerHTML = '';

    const dataSelecionada = inputData.value;
    if (!dataSelecionada) return;

    // Descobre o dia da semana (0 = Domingo, 1 = Segunda, etc.)
    const dataObjeto = new Date(dataSelecionada + 'T00:00:00');
    const diaSemana = dataObjeto.getDay();

    container.innerHTML = '<p class="text-center">Buscando profissionais e horários disponíveis...</p>';

    try {
        // 1. Busca os horários da agenda fixa para o dia da semana
        const { data: horariosBase, error: errBase } = await db
            .from('agenda_base')
            .select('*')
            .eq('dia_semana', diaSemana);

        if (errBase) throw errBase;

        // 2. Busca o que já está ocupado ou bloqueado nessa data
        const { data: ocupados, error: errOcupados } = await db
            .from('agendamentos')
            .select('*')
            .eq('data', dataSelecionada);

        if (errOcupados) throw errOcupados;

        container.innerHTML = ''; 

        const medicosIds = ['naiara', 'lucas'];
        let algumHorarioDisponivelNoDia = false;

        medicosIds.forEach(medicoId => {
            // Filtra horários da base para este médico
            const horasConfiguradas = horariosBase.filter(h => h.medico_id === medicoId);
            if (horasConfiguradas.length === 0) return; 

            // Filtra horários ocupados para este médico hoje
            const horasOcupadas = ocupados
                .filter(o => o.medico_id === medicoId)
                .map(o => o.horario.substring(0, 5)); 

            // Determina os horários realmente livres
            const horasLivres = horasConfiguradas
                .map(h => h.horario.substring(0, 5))
                .filter(hora => !horasOcupadas.includes(hora));

            horasLivres.sort((a, b) => a.localeCompare(b));

            // Cria o bloco com o card e o grid de horários
            const dadosMedico = infoMedicos[medicoId];
            const divMedicoWrap = document.createElement('div');
            divMedicoWrap.className = 'bloco-medico-agenda-wrap';

            let htmlCard = `
                <div class="card-medico-publico">
                    <div class="foto-medico-container">
                        <img src="${dadosMedico.foto}" alt="${dadosMedico.nome}" class="foto-medico" onerror="this.src='https://via.placeholder.com/150/4a0e1a/ffffff?text=Foto'">
                    </div>
                    <div class="info-medico-publico">
                        <h3>${dadosMedico.nome}</h3>
                        <p class="especialidade">${dadosMedico.especialidade}</p>
                        <div class="tags-atendimento">
                            <span>${dadosMedico.tags}</span>
                        </div>
                        <p class="publico-alvo">${dadosMedico.publico}</p>
                    </div>
                </div>
                <div class="vagas-horarios-container">
                    <h4>Horários disponíveis:</h4>
                    <div class="vagas-horarios-grid" id="grid-horas-${medicoId}"></div>
                </div>
            `;

            divMedicoWrap.innerHTML = htmlCard;
            container.appendChild(divMedicoWrap);

            const gridHoras = document.getElementById(`grid-horas-${medicoId}`);
            
            if (horasLivres.length === 0) {
                gridHoras.innerHTML = '<p class="text-muted">Todos os horários preenchidos.</p>';
            } else {
                algumHorarioDisponivelNoDia = true;
                horasLivres.forEach(hora => {
                    const btnHora = document.createElement('button');
                    btnHora.className = 'btn-vaga-hora';
                    btnHora.type = 'button';
                    btnHora.innerText = hora;
                    btnHora.onclick = () => selecionarHorarioDefinitivo(medicoId, hora, btnHora);
                    gridHoras.appendChild(btnHora);
                });
            }
        });

        if (!algumHorarioDisponivelNoDia && container.innerHTML === '') {
            container.innerHTML = '<p class="text-center text-muted">Nenhum profissional atende neste dia.</p>';
        }

    } catch (error) {
        console.error("Erro ao processar agenda:", error);
        container.innerHTML = '<p class="text-center text-danger">Erro ao carregar os dados.</p>';
    }
}

function selecionarHorarioDefinitivo(medicoId, hora, botaoClicado) {
    document.querySelectorAll('.btn-vaga-hora').forEach(btn => btn.classList.remove('selecionado'));
    botaoClicado.classList.add('selecionado');

    document.getElementById('medico-selecionado-final').value = medicoId;
    document.getElementById('horario-selecionado-final').value = hora;

    document.getElementById('box-passo-dados').style.display = 'block';
    document.getElementById('box-passo-dados').scrollIntoView({ behavior: 'smooth' });
}

async function salvarAgendamentoCliente(event) {
    event.preventDefault();

    const data = document.getElementById('data-agenda-cliente').value;
    
    // --- Nova Validação de Segurança ---
    const hoje = new Date().toISOString().split('T')[0];
    if (data < hoje) {
        alert("Erro: Não é possível agendar para uma data passada.");
        return; 
    }
    // ------------------------------------

    const medicoId = document.getElementById('medico-selecionado-final').value;
    const horario = document.getElementById('horario-selecionado-final').value;
    const nome = document.getElementById('nome-cliente').value;
    const whatsapp = document.getElementById('whatsapp-cliente').value;

    try {
        const { error } = await db
            .from('agendamentos')
            .insert([{ 
                medico_id: medicoId, 
                data: data, 
                horario: horario, 
                nome_paciente: nome, 
                whatsapp: whatsapp, 
                tipo: 'consulta' 
            }]);

        if (error) throw error;

        alert(`Sucesso! Agendado para ${data.split('-').reverse().join('/')} às ${horario}.`);
        document.getElementById('form-cliente-agendar').reset();
        buscarMedicosEHorariosDoDia();

    } catch (error) {
        console.error("Erro ao salvar:", error);
        alert("Erro ao confirmar agendamento.");
    }
}