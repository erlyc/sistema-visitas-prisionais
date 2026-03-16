# Sistema de Geração de Credenciais para Membros Religiosos

## Visão Geral

O sistema permite a geração e impressão de credenciais oficiais para membros religiosos autorizados a realizar visitas em unidades prisionais. As credenciais incluem todos os dados necessários para identificação e validação dos membros.

## Funcionalidades Implementadas

### 1. Upload de Foto do Membro
- Campo de upload de foto 3x4 no formulário de cadastro/edição de membros
- Validação de formato (PNG, JPG, JPEG)
- Limite de tamanho: 5MB
- Pré-visualização da foto carregada
- Opção de remoção da foto
- Armazenamento da foto em Base64 no campo `photo_url`

### 2. Dados da Credencial

A credencial inclui os seguintes campos:

#### Dados da Instituição e Autorização
- **Instituição Religiosa**: Nome da instituição religiosa do membro
- **Unidade(s) Prisional(is)**: Nome da(s) unidade(s) onde o membro está autorizado

#### Dados Pessoais
- **Nome Completo**: Nome completo do membro cadastrado
- **Foto 3x4**: Foto do membro (opcional)

#### Documento de Identificação
- **Tipo de Documento**: RG, CNH, etc.
- **Número do Documento**: Número de identificação
- **Órgão Emissor**: SSP, DETRAN, etc.
- **Data de Emissão do Documento**: Data de emissão do documento

#### Dados de Cadastro
- **Nº do Cadastro**: Número único de registro (primeiros 8 caracteres do ID)
- **Data do Cadastro**: Data de registro no sistema

#### Tipo de Credencial
- **Coordenador**: Responsável pela coordenação das visitas
- **Supervisor**: Supervisor das atividades religiosas
- **Membro**: Membro autorizado a realizar visitas

#### Validade
- **Data de Expedição**: Data de emissão da credencial
- **Data de Validade**: Validade de 1 ano a partir da expedição
- **Espaço para Assinatura**: Área para assinatura do coordenador responsável

### 3. Geração de Credencial

#### Como Gerar uma Credencial:

1. **Acesse a página de Membros Autorizados**
   - Navegue até "Membros" no menu principal

2. **Selecione o Membro**
   - Localize o membro na lista
   - Clique no ícone de cartão (🎫) na coluna "Ações"

3. **Preencha os Dados do Documento**
   - Tipo de Documento (ex: RG, CNH)
   - Número do Documento
   - Órgão Emissor (ex: SSP/SP, DETRAN/RJ)
   - Data de Emissão do Documento

4. **Visualize a Credencial**
   - Clique em "Mostrar Pré-visualização" para ver como ficará a credencial
   - Verifique se todos os dados estão corretos

5. **Imprima a Credencial**
   - Clique em "Imprimir Credencial"
   - Será aberta uma nova janela de impressão
   - Configure sua impressora (recomendado: A4, retrato)
   - Confirme a impressão

### 4. Layout da Credencial

A credencial possui um layout profissional em formato A4 com:

- **Cabeçalho**: Título e identificação do sistema penitenciário
- **Seção de Foto**: Espaço para foto 3x4 do membro
- **Seção de Dados**: Informações completas organizadas em campos
- **Seção de Tipo**: Destaque para o tipo de credencial (Coordenador/Supervisor/Membro)
- **Rodapé**: Datas de expedição/validade e espaço para assinatura
- **Nota de Autenticidade**: Informações sobre validade e autenticação

### 5. Características Técnicas

#### Validação de Dados
- Todos os campos obrigatórios são validados antes da geração
- Foto é opcional, mas recomendada para identificação
- Datas são formatadas automaticamente (DD/MM/YYYY)

#### Impressão
- Layout otimizado para impressão em A4
- Cores preservadas na impressão
- Estilos CSS aplicados corretamente
- Compatível com qualquer impressora

#### Segurança
- Número de cadastro único por membro
- Data de cadastro imutável (timestamp do sistema)
- Data de validade automática (1 ano)
- Nota sobre necessidade de documento com foto

## Fluxo de Trabalho Recomendado

1. **Cadastro do Membro**
   - Cadastre o membro com todos os dados pessoais
   - Faça upload da foto 3x4 (recomendado)
   - Salve o cadastro

2. **Geração da Credencial**
   - Acesse a lista de membros
   - Clique no botão de credencial
   - Preencha os dados do documento de identificação
   - Visualize a credencial

3. **Validação**
   - Verifique todos os dados na pré-visualização
   - Confirme que a foto está nítida e adequada
   - Verifique as datas de expedição e validade

4. **Impressão**
   - Imprima em papel de boa qualidade
   - Utilize impressora colorida para melhor resultado
   - Plastifique a credencial para maior durabilidade

5. **Assinatura**
   - O coordenador responsável deve assinar a credencial
   - Utilize caneta azul ou preta
   - Assine no espaço indicado

## Campos Armazenados no Banco de Dados

Os seguintes campos do membro são utilizados para gerar a credencial:

```typescript
{
  id: string;                    // Usado para gerar o número de cadastro
  full_name: string;             // Nome completo do membro
  institution_id: string;        // Vinculado à instituição religiosa
  prison_unit_name: string;      // Unidade prisional autorizada
  member_role: enum;             // Tipo de credencial (1=Coord, 2=Supervisor, 3=Membro)
  photo_url: string | null;      // Foto do membro (Base64)
  create_time: string;           // Data do cadastro (timestamp)
}
```

## Observações Importantes

1. **Foto do Membro**
   - Embora opcional, é altamente recomendada
   - Deve ser uma foto 3x4 recente
   - Fundo claro e uniforme preferencial
   - Rosto bem visível e centralizado

2. **Dados do Documento**
   - São preenchidos no momento da geração da credencial
   - Não são armazenados no banco de dados
   - Devem ser conferidos antes da impressão

3. **Validade**
   - Credenciais têm validade de 1 ano
   - Data de expedição é a data atual
   - Verifique regularmente credenciais vencidas

4. **Atualização de Dados**
   - Se os dados do membro mudarem, gere uma nova credencial
   - A credencial antiga deve ser inutilizada

## Suporte Técnico

Para problemas com:
- Upload de fotos: Verifique formato e tamanho do arquivo
- Impressão: Permita pop-ups no navegador
- Dados incorretos: Edite o cadastro do membro antes de gerar a credencial
