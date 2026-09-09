# Sistema de Agendamento - PsiPsi Saúde Mental

Plataforma web de agendamento de consultas desenvolvido para otimizar o atendimento de clínicas e profissionais da saúde, proporcionando autonomia para os pacientes e controle administrativo centralizado.

---

## Funcionalidades

* **Área do Paciente (Pública):**
  * Seleção dinâmica de datas (com bloqueio automático de datas retroativas).
  * Visualização de profissionais disponíveis com foto, especialidades e informações de atendimento.
  * Escolha de horários livres em tempo real.
  * Formulário de dados de contato para confirmação rápida do agendamento.

* **Painel Administrativo (Privado):**
  * Acesso restrito protegido por autenticação de senha.
  * Gestão e visualização de todos os agendamentos realizados.
  * Filtros por profissional, data e status do atendimento.

* **Tecnologia PWA (Progressive Web App):**
  * Pronto para ser instalado diretamente na tela inicial de dispositivos móveis (Android/iOS) como um aplicativo nativo.


##Tecnologias Utilizadas

Este projeto foi construído utilizando tecnologias modernas e leves de desenvolvimento web:

* **HTML5 & CSS3:** Estrutura e estilização responsiva.
* **JavaScript (ES6+):** Lógica de negócio, manipulação do DOM e integrações assíncronas.
* **Supabase:** Backend como serviço (BaaS) utilizado para armazenamento em banco de dados relacional e gerenciamento de arquivos.
* **Vercel:** Plataforma de hospedagem e *continuous deployment* (CI/CD).
