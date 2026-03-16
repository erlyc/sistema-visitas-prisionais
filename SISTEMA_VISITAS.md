# Sistema de Controle de Visitas Religiosas em Unidades Prisionais

## 📋 Visão Geral

Sistema completo e sofisticado para gerenciar visitas de instituições religiosas em unidades prisionais, com design moderno e funcionalidades abrangentes.

## ✨ Funcionalidades Implementadas

### 1. **Dashboard Principal** 📊
- **Estatísticas consolidadas** com cards informativos
- Métricas em tempo real:
  - Total de visitas
  - Visitas agendadas
  - Visitas confirmadas
  - Visitas concluídas
- **Visitas recentes** com status visual
- **Taxa de conclusão** de visitas
- Total de instituições cadastradas

**Localização:** `src/components/visits/VisitsDashboard.tsx`

### 2. **Cadastro de Visitas** 📝
- Formulário completo com validação
- Campos:
  - Unidade prisional (nome)
  - Data da visita
  - Horário (formato HH:MM)
  - Instituição religiosa (dropdown)
  - Status da visita (Agendada, Confirmada, Concluída, Cancelada)
  - Observações (campo opcional)
- Feedback visual de sucesso
- Validação com Zod schema
- Limpeza automática após registro

**Localização:** `src/components/visits/NewVisitPage.tsx`

### 3. **Agenda de Visitas** 📅
- Visualização organizada por data
- Filtros avançados:
  - Por data específica
  - Por status da visita
- Agrupamento automático por dia
- Cards informativos com:
  - Horário
  - Status com badges coloridos
  - Instituição responsável
  - Unidade prisional
  - Observações
- Função de exclusão (apenas admin)
- Formatação de datas em português

**Localização:** `src/components/visits/SchedulePage.tsx`

### 4. **Relatórios** 📈
- **Períodos configuráveis:**
  - Diário
  - Semanal
  - Mensal
  - Anual
  - Personalizado (data inicial e final)
- **Estatísticas resumidas** por período
- **Tabela detalhada** de visitas
- **Exportação em HTML** com formatação profissional
- Visualização clara com badges de status

**Localização:** `src/components/visits/ReportsPage.tsx`

### 5. **Gerenciamento de Instituições** 🏛️
- Lista completa de instituições cadastradas
- Busca e filtros (herdados do componente existente)
- CRUD completo:
  - Criar nova instituição
  - Editar instituição existente
  - Excluir instituição (apenas admin)
- Exportação de relatórios PDF

**Localização:** `src/components/visits/InstitutionsPage.tsx`

### 6. **Autenticação e Controle de Acesso** 🔐
- Sistema de login e registro
- Persistência de sessão
- Controle de permissões (Admin/Usuário)
- Funções exclusivas para administradores

## 🎨 Design Sofisticado

### Paleta de Cores
- **Azul profundo (#1e3a8a)**: Cor principal, transmite confiança e profissionalismo
- **Cinza elegante (#64748b)**: Textos secundários e elementos neutros
- **Verde (#10b981)**: Confirmações e status positivos
- **Tons suaves**: Backgrounds e cards em cinza claro (#f8fafc)

### Características Visuais
- ✅ **Layout clean e respirável** com espaçamento adequado
- ✅ **Cards com elevação** e sombras suaves
- ✅ **Navegação lateral minimalista** com ícones intuitivos
- ✅ **Tipografia moderna** com hierarquia clara
- ✅ **Tabelas com hover states** elegantes
- ✅ **Transições suaves** em todas as interações
- ✅ **Responsivo** para desktop e mobile
- ✅ **Badges coloridos** para status visuais
- ✅ **Efeitos de hover** em cards e botões

### CSS Customizado
Arquivo: `src/styles/custom.css`
- Animações suaves
- Efeitos de hover elegantes
- Gradientes sofisticados
- Scrollbar personalizada
- Estados de loading com shimmer

## 📁 Estrutura de Arquivos

```
src/
├── components/
│   ├── visits/
│   │   ├── VisitsDashboard.tsx    # Dashboard principal
│   │   ├── NewVisitPage.tsx       # Cadastro de visitas
│   │   ├── SchedulePage.tsx       # Agenda
│   │   ├── ReportsPage.tsx        # Relatórios
│   │   └── InstitutionsPage.tsx   # Gerenciar instituições
│   ├── MainLayout.tsx             # Layout com navegação
│   ├── LoginForm.tsx              # Formulário de login
│   ├── RegisterForm.tsx           # Formulário de registro
│   ├── InstitutionForm.tsx        # Formulário de instituições
│   └── InstitutionList.tsx        # Lista de instituições
├── lib/
│   ├── auth-context.tsx           # Contexto de autenticação
│   └── pdf-generator.ts           # Gerador de PDFs
├── sdk/database/orm/
│   ├── orm_prison_visit.ts        # ORM de visitas
│   ├── orm_religious_institution.ts
│   └── orm_user.ts
├── styles/
│   └── custom.css                 # Estilos customizados
└── routes/
    └── index.tsx                  # Roteamento principal
```

## 🗄️ Banco de Dados

### Tabela: prison_visit
- `id`: Identificador único
- `prison_unit_name`: Nome da unidade prisional
- `visit_date`: Data da visita
- `visit_time`: Horário da visita
- `institution_id`: ID da instituição (FK)
- `visit_status`: Status (enum: Scheduled, Confirmed, Completed, Cancelled)
- `observations`: Observações opcionais
- `created_by_user`: ID do usuário criador (FK)
- Campos de auditoria automáticos

### Tabela: religious_institution
- Informações completas da instituição
- CNPJ, endereço, líder religioso, tipo

### Tabela: user
- Autenticação e controle de acesso
- Roles: Admin e User

## 🚀 Como Usar

### 1. Login/Registro
- Acesse o sistema e crie uma conta ou faça login
- Primeira conta criada pode ser definida como admin no banco

### 2. Cadastrar Visita
- Clique em "Nova Visita" no menu lateral
- Preencha todos os campos obrigatórios
- Selecione a instituição e o status
- Adicione observações se necessário
- Clique em "Registrar Visita"

### 3. Visualizar Agenda
- Acesse "Agenda" no menu
- Use os filtros para encontrar visitas específicas
- Visualize todas as visitas organizadas por data

### 4. Gerar Relatórios
- Acesse "Relatórios" no menu
- Selecione o período desejado
- Visualize as estatísticas
- Clique em "Baixar Relatório" para exportar

### 5. Gerenciar Instituições
- Acesse "Instituições" no menu
- Cadastre novas instituições
- Edite ou exclua (apenas admin)

## 🎯 Recursos Técnicos

- ✅ **TypeScript** para type safety
- ✅ **React 19** com hooks modernos
- ✅ **TanStack Router** para navegação
- ✅ **React Hook Form + Zod** para validação
- ✅ **shadcn/ui** componentes UI
- ✅ **Tailwind CSS v4** para estilização
- ✅ **ORM gerado** para acesso ao banco
- ✅ **Persistência de dados** completa
- ✅ **Responsivo** e acessível

## ✅ Status do Projeto

**COMPLETO E VALIDADO** ✨

- ✅ Autenticação implementada
- ✅ CRUD de visitas funcionando
- ✅ Dashboard com estatísticas
- ✅ Agenda interativa
- ✅ Relatórios exportáveis
- ✅ Gerenciamento de instituições
- ✅ Design sofisticado aplicado
- ✅ Validação TypeScript OK
- ✅ Código formatado e limpo
- ✅ Responsivo e acessível

## 🎨 Cores de Status

- **Agendada**: Azul (#3b82f6)
- **Confirmada**: Verde (#10b981)
- **Concluída**: Cinza (#6b7280)
- **Cancelada**: Vermelho (#ef4444)

## 📱 Responsividade

- Desktop: Navegação lateral completa
- Mobile: Menu hamburguer com sidebar deslizante
- Tabelas com scroll horizontal
- Cards adaptáveis
- Formulários responsivos

---

**Desenvolvido com ❤️ usando React, TypeScript e Tailwind CSS**
