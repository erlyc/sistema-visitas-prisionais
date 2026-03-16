# Sistema de Customização de Credenciais

## Visão Geral

O sistema permite que administradores personalizem a aparência e informações das credenciais geradas para membros religiosos, incluindo logomarca da organização, cores, e textos customizados.

## Funcionalidades Implementadas

### 1. **Página de Configurações** (Apenas Administradores)

Acesse através do menu: **Config. Credenciais** (visível apenas para administradores)

#### Campos Disponíveis:

**Dados da Organização:**
- **Nome do Órgão Prisional*** (obrigatório)
  - Nome que aparecerá no cabeçalho da credencial
  - Ex: "Secretaria de Administração Penitenciária do Estado"

**Logomarca:**
- **Upload de Logo** (opcional)
  - Formatos aceitos: PNG, JPG, JPEG
  - Tamanho máximo: 2MB
  - Recomendação: Logo em alta resolução com fundo transparente
  - Aparece no topo do cabeçalho da credencial

**Personalização Visual:**
- **Cor do Cabeçalho**
  - Seletor de cor visual
  - Campo de texto para código hexadecimal
  - Padrão: #1e3a8a (azul escuro)
  - Afeta: bordas, títulos e destaques

**Opções de Exibição:**
- **Exibir Logomarca** (switch on/off)
  - Controla se o logo aparece na credencial

- **Exibir Nome da Organização** (switch on/off)
  - Controla se o nome do órgão aparece no cabeçalho

**Rodapé Personalizado:**
- **Texto do Rodapé** (opcional)
  - Texto customizado que aparece no final da credencial
  - Ex: "Credencial válida em todo território nacional"
  - Se vazio, usa texto padrão do sistema

### 2. **Aplicação Automática nas Credenciais**

As configurações são aplicadas automaticamente quando você gera uma credencial:

1. Acesse **Membros** no menu
2. Clique no ícone de cartão (🎫) do membro
3. Preencha os dados do documento
4. Visualize a credencial com as customizações aplicadas
5. Imprima

### 3. **Elementos Customizáveis na Credencial**

#### Cabeçalho:
- Logo da organização (se habilitado)
- Título "CREDENCIAL DE MEMBRO RELIGIOSO" (cor personalizável)
- Nome do órgão prisional (se habilitado)
- "Sistema Penitenciário"

#### Corpo:
- Cor da seção "Dados da Credencial" (segue cor do cabeçalho)
- Cor do número de cadastro (segue cor do cabeçalho)
- Bordas do card (segue cor do cabeçalho)

#### Rodapé:
- Texto customizado OU texto padrão
- Espaço para assinatura do coordenador

## Como Configurar

### Primeira Configuração:

1. **Login como Administrador**
   - Apenas administradores têm acesso

2. **Acesse Config. Credenciais**
   - Menu lateral → "Config. Credenciais"

3. **Preencha os Dados**
   - Nome do Órgão Prisional (obrigatório)
   - Faça upload do logo (recomendado)
   - Escolha a cor do cabeçalho
   - Configure opções de exibição
   - Adicione texto do rodapé (opcional)

4. **Salve as Configurações**
   - Clique em "Salvar Configurações"
   - Mensagem de sucesso será exibida

### Atualização de Configurações:

1. Acesse **Config. Credenciais**
2. As configurações atuais serão carregadas automaticamente
3. Modifique os campos desejados
4. Clique em "Salvar Configurações"

### Remoção do Logo:

1. Na seção de logomarca, clique no **X** vermelho
2. O logo será removido da pré-visualização
3. Salve as configurações para aplicar

## Estrutura de Dados

### Banco de Dados - `credential_settings`:

```typescript
{
  id: string;                      // Gerado automaticamente
  organization_name: string;       // Nome do órgão
  organization_logo_url: string;   // URL do logo (Base64)
  header_color: string;            // Cor em hexadecimal
  show_organization_logo: boolean; // Exibir logo
  show_organization_name: boolean; // Exibir nome
  footer_text: string;             // Texto do rodapé
  is_active: boolean;              // Configuração ativa
  created_by_user: string;         // ID do criador
  data_creator: string;            // Auditoria
  data_updater: string;            // Auditoria
  create_time: string;             // Timestamp
  update_time: string;             // Timestamp
}
```

### Como Funciona:

1. **Armazenamento**: Uma única configuração ativa por vez
2. **Logo**: Armazenado em Base64 no campo `organization_logo_url`
3. **Carregamento**: Ao gerar credencial, busca configuração com `is_active = true`
4. **Aplicação**: Dados são mesclados com informações do membro

## Exemplos de Uso

### Exemplo 1: Órgão Estadual
```
Nome: Secretaria de Administração Penitenciária de São Paulo
Logo: Brasão do estado
Cor: #1e3a8a (azul institucional)
Rodapé: "Válido em todo território do Estado de São Paulo"
```

### Exemplo 2: Órgão Federal
```
Nome: Departamento Penitenciário Nacional - DEPEN
Logo: Brasão da República
Cor: #006633 (verde federal)
Rodapé: "Credencial nacional - Válida em todo território brasileiro"
```

### Exemplo 3: Mínima
```
Nome: Sistema Penitenciário
Logo: (sem logo)
Cor: #1e3a8a
Exibir Logo: Não
Exibir Nome: Sim
Rodapé: (padrão)
```

## Boas Práticas

### Para o Logo:
- ✅ Use imagens em alta resolução (mínimo 300 DPI)
- ✅ Prefira PNG com fundo transparente
- ✅ Mantenha proporção quadrada ou horizontal
- ✅ Teste a impressão antes de distribuir
- ❌ Evite logos muito complexos ou com detalhes finos
- ❌ Não use imagens muito grandes (>2MB)

### Para as Cores:
- ✅ Use cores institucionais oficiais
- ✅ Teste o contraste (texto branco sobre a cor escolhida)
- ✅ Considere impressão em preto e branco
- ❌ Evite cores muito claras (difícil leitura)
- ❌ Evite cores muito vibrantes (podem não imprimir bem)

### Para os Textos:
- ✅ Seja conciso e objetivo
- ✅ Use termos oficiais e formais
- ✅ Revise ortografia e gramática
- ❌ Evite textos muito longos no rodapé
- ❌ Não use gírias ou linguagem informal

## Segurança e Permissões

- **Acesso Restrito**: Apenas administradores podem configurar
- **Auditoria**: Sistema registra quem criou/modificou
- **Validação**: Campos obrigatórios são validados
- **Mensagens de Erro**: Feedback claro em caso de problemas

## Troubleshooting

### "Apenas administradores podem acessar"
- Faça login com uma conta de administrador
- Verifique suas permissões com o administrador do sistema

### Logo não aparece na credencial
- Verifique se "Exibir Logomarca" está ativado
- Confirme que o upload foi bem-sucedido
- Verifique o tamanho do arquivo (<2MB)

### Cor não está aplicando
- Use formato hexadecimal correto (#RRGGBB)
- Salve as configurações após alterar
- Recarregue a página de geração de credencial

### Configurações não estão salvando
- Verifique conexão com internet
- Confirme que preencheu campos obrigatórios
- Verifique mensagens de erro no console

## Arquivos Relacionados

### Frontend:
- `src/components/credentials/CredentialSettingsPage.tsx` - Página de configurações
- `src/components/credentials/CredentialGenerator.tsx` - Gerador de credenciais
- `src/components/credentials/MemberCredential.tsx` - Layout da credencial
- `src/lib/credential-types.ts` - Tipos e conversores

### Backend (ORM):
- `src/sdk/database/orm/orm_credential_settings.ts` - ORM gerado automaticamente
- `src/sdk/database/resource/credential_settings.json` - Schema do banco

### Rotas:
- `src/routes/index.tsx` - Roteamento da aplicação
- `src/components/MainLayout.tsx` - Menu de navegação

## Compatibilidade

- ✅ Funciona em todos navegadores modernos
- ✅ Responsivo (mobile e desktop)
- ✅ Compatível com impressoras
- ✅ Suporta cores na impressão
- ✅ Base64 para armazenamento de imagens

## Próximos Passos

Possíveis melhorias futuras:
- [ ] Múltiplos templates de credencial
- [ ] Prévia em tempo real ao editar
- [ ] Histórico de configurações
- [ ] Exportação de configurações
- [ ] Importação de logos de URL
