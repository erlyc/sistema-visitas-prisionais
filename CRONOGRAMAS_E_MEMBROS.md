# Novos Módulos: Cronogramas Recorrentes e Membros Autorizados

## 📅 **1. Cronogramas Recorrentes (Visitas Periódicas)**

### Funcionalidades
- ✅ **Criação de cronogramas fixos** com recorrência:
  - **Semanal**: Escolha o dia da semana (Domingo a Sábado)
  - **Mensal**: Escolha o dia do mês (1-31)
  - **Anual**: Escolha o dia e mês específico

- ✅ **Configurações avançadas**:
  - Nome do cronograma
  - Instituição religiosa associada
  - Unidade prisional
  - Horário fixo
  - Data de início
  - Data de término (opcional, para cronogramas indefinidos)
  - Status ativo/inativo
  - Observações

- ✅ **Gerenciamento completo**:
  - Listar todos os cronogramas
  - Editar cronogramas existentes
  - Ativar/desativar cronogramas
  - Excluir cronogramas (apenas admin)
  - Estatísticas de cronogramas ativos/inativos

- ✅ **Geração automática de visitas**:
  - Botão "Gerar Visitas do Próximo Mês"
  - Cria automaticamente visitas agendadas baseadas nos cronogramas ativos
  - Evita duplicação de visitas
  - Visitas geradas vêm com status "Agendada"
  - Observação automática indicando origem do cronograma

### Casos de Uso
**Exemplo 1 - Cronograma Semanal:**
- Igreja Batista visita toda **Terça-feira às 14:00**
- Penitenciária Estadual de São Paulo
- Início: 01/02/2025 (sem data de término)
- Sistema gera automaticamente todas as terças-feiras do próximo mês

**Exemplo 2 - Cronograma Mensal:**
- Templo Budista visita todo **dia 15 às 10:00**
- Centro de Detenção Provisória
- Início: 01/01/2025 até 31/12/2025
- Sistema gera visita para dia 15 de cada mês

**Exemplo 3 - Cronograma Anual:**
- Mesquita realiza visita especial todo **dia 25 de Dezembro às 09:00**
- Presídio Municipal
- Evento anual recorrente

### Localização dos Arquivos
- **Página**: `src/components/schedules/RecurringSchedulesPage.tsx`
- **Formulário**: `src/components/schedules/ScheduleForm.tsx`
- **ORM**: `src/sdk/database/orm/orm_recurring_visit_schedule.ts`
- **Gerador**: `src/lib/visit-generator.ts`

---

## 👥 **2. Membros Religiosos Autorizados**

### Funcionalidades
- ✅ **Cadastro completo de membros**:
  - Nome completo
  - CPF (único, formatado automaticamente)
  - Telefone (formatado automaticamente)
  - Email
  - Instituição religiosa
  - Unidade prisional autorizada
  - Perfil/Cargo
  - Data de autorização
  - Status ativo/inativo
  - Observações

- ✅ **Perfis hierárquicos**:
  - **Coordenador**: Responsável geral pelas visitas
  - **Supervisor**: Supervisiona as atividades
  - **Membro**: Membro autorizado regular

- ✅ **Gerenciamento completo**:
  - Listar todos os membros
  - Busca avançada (nome, CPF, unidade, instituição)
  - Editar informações de membros
  - Ativar/desativar membros
  - Excluir membros (apenas admin)
  - Estatísticas por perfil e status

- ✅ **Controle de autorização**:
  - Cada membro é autorizado para uma unidade prisional específica
  - Vinculação com instituição religiosa
  - Controle de status ativo para gestão de permissões
  - Data de autorização para auditoria

### Casos de Uso
**Exemplo 1 - Coordenador:**
- Nome: Pe. João Silva
- CPF: 123.456.789-00
- Perfil: **Coordenador**
- Instituição: Igreja Católica Nossa Senhora
- Autorizado para: Penitenciária Estadual I
- Status: Ativo

**Exemplo 2 - Supervisor:**
- Nome: Pastor Carlos Santos
- CPF: 987.654.321-00
- Perfil: **Supervisor**
- Instituição: Igreja Batista Central
- Autorizado para: Centro de Detenção Provisória
- Status: Ativo

**Exemplo 3 - Membro:**
- Nome: Maria Oliveira
- CPF: 456.789.123-00
- Perfil: **Membro**
- Instituição: Templo Espírita
- Autorizado para: Presídio Feminino
- Status: Ativo

### Localização dos Arquivos
- **Página**: `src/components/members/AuthorizedMembersPage.tsx`
- **Formulário**: `src/components/members/MemberForm.tsx`
- **ORM**: `src/sdk/database/orm/orm_authorized_religious_member.ts`

---

## 🔧 **Integração com Sistema Existente**

### Navegação Atualizada
O menu lateral agora inclui:
1. Dashboard
2. Nova Visita
3. Agenda
4. **Cronogramas** ⭐ NOVO
5. **Membros** ⭐ NOVO
6. Relatórios
7. Instituições

### Banco de Dados
Duas novas tabelas foram criadas:
- `recurring_visit_schedule` - Cronogramas recorrentes
- `authorized_religious_member` - Membros autorizados

Ambas com relacionamento com as tabelas existentes:
- `user` (criador)
- `religious_institution` (instituição associada)

### Gerador Automático de Visitas
O utilitário `VisitGenerator` oferece:
- `generateNextMonthVisits()` - Gera visitas do próximo mês
- `generateNextWeekVisits()` - Gera visitas da próxima semana
- `generateVisitsForDateRange()` - Gera visitas para período customizado

**Lógica de geração:**
1. Busca todos os cronogramas ativos
2. Para cada cronograma, calcula as datas que correspondem à recorrência
3. Cria visitas com status "Agendada"
4. Verifica duplicatas antes de inserir
5. Adiciona observação indicando origem automática

---

## 📊 **Estatísticas e Visualização**

### Página de Cronogramas
Cards de métricas:
- Total de cronogramas cadastrados
- Cronogramas ativos
- Cronogramas inativos

Tabela com informações:
- Nome do cronograma
- Instituição
- Unidade prisional
- Recorrência (formatada em português)
- Horário
- Período de vigência
- Status com badges coloridos
- Ações (ativar/desativar, editar, excluir)

### Página de Membros
Cards de métricas:
- Total de membros cadastrados
- Membros ativos
- Coordenadores
- Supervisores

Tabela com informações:
- Nome do membro
- CPF
- Instituição
- Unidade autorizada
- Perfil com badges hierárquicos
- Contato (telefone e email)
- Status
- Ações (ativar/desativar, editar, excluir)

---

## ✅ **Validação e Qualidade**

- ✅ TypeScript: Sem erros de tipo
- ✅ ESLint: Código limpo e padronizado
- ✅ Formatação: Biome aplicado
- ✅ Validação de formulários: Zod schemas robustos
- ✅ Formatação automática: CPF, telefone, datas
- ✅ Controle de permissões: Admin/User
- ✅ Feedback visual: Loading states, alertas, confirmações
- ✅ Responsivo: Mobile e desktop

---

## 🎯 **Próximos Passos Sugeridos**

### Melhorias Futuras (Opcionais)
1. **Dashboard de Cronogramas**: Visualização de calendário com cronogramas
2. **Notificações**: Alertas para visitas geradas automaticamente
3. **Relatórios de Membros**: Exportar lista de membros autorizados
4. **Upload de Fotos**: Implementar upload de foto para membros
5. **Histórico de Visitas por Membro**: Rastrear quem realizou cada visita
6. **Validação de CPF**: Algoritmo de validação real de CPF
7. **Integração com Email**: Enviar convites/lembretes para membros
8. **Assinaturas Digitais**: Registro de presença em visitas

---

## 📖 **Como Usar**

### Criar Cronograma Recorrente
1. Acesse "Cronogramas" no menu
2. Clique em "Novo Cronograma"
3. Preencha os dados (nome, instituição, unidade, etc.)
4. Escolha a recorrência (semanal/mensal/anual)
5. Configure o dia/mês específico
6. Defina horário e período
7. Marque como "Ativo"
8. Salve

### Gerar Visitas Automaticamente
1. Acesse "Cronogramas"
2. Certifique-se de ter cronogramas ativos
3. Clique em "Gerar Visitas do Próximo Mês"
4. Confirme a ação
5. Sistema gera todas as visitas do próximo mês
6. Verifique as visitas geradas em "Agenda"

### Cadastrar Membro Autorizado
1. Acesse "Membros" no menu
2. Clique em "Novo Membro"
3. Preencha dados pessoais (nome, CPF, contato)
4. Selecione a instituição religiosa
5. Informe a unidade prisional autorizada
6. Escolha o perfil (Coordenador/Supervisor/Membro)
7. Defina data de autorização
8. Marque como "Ativo"
9. Adicione observações se necessário
10. Salve

---

**Sistema 100% funcional e integrado!** 🎉
