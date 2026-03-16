# 🔐 Instruções para Resetar Senha do Usuário Erlyc

## ✅ Método 1: Via Interface Web (RECOMENDADO)

A funcionalidade de reset de senha já está **integrada no sistema**!

### Passos:

1. **Faça login** como administrador no sistema
2. **Navegue** até a página "Usuários" no menu lateral
3. **Localize** o usuário "Erlyc" na lista
4. **Clique** no botão de chave (🔑) ao lado do nome do usuário
5. **Confirme** a ação no diálogo
6. A **nova senha temporária** será exibida e automaticamente copiada para sua área de transferência
7. **Informe** a nova senha ao usuário Erlyc

### Características:
- ✅ A senha temporária é gerada automaticamente no formato: `Erlyc123`
- ✅ A senha é copiada automaticamente para sua área de transferência
- ✅ Totalmente integrado ao sistema de gerenciamento de usuários
- ✅ Sem necessidade de acesso ao servidor ou linha de comando

---

## 🔧 Método 2: Via Script Node.js

Caso precise resetar a senha sem acessar a interface web, use o script abaixo.

### Pré-requisitos:

1. Ter o token de autenticação Creao
2. Node.js instalado

### Passos:

1. **Obtenha o token** de autenticação (do localStorage do navegador ou variável de ambiente)

2. **Execute o script:**

```bash
# Defina o token como variável de ambiente
export CREAO_AUTH_TOKEN="seu-token-aqui"

# Execute o script
node /home/user/vite-template/reset-erlyc-password.mjs
```

3. O script irá:
   - Buscar o usuário "Erlyc" no banco de dados
   - Gerar um novo hash SHA-256 para a senha `Erlyc123`
   - Atualizar o banco de dados
   - Exibir a nova senha temporária

---

## 📋 Informações Técnicas

### Sistema de Senhas

O sistema usa **SHA-256** para hash de senhas:

```javascript
async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}
```

### Padrão de Senha Temporária

O padrão de senha temporária é: **`[PrimeiroNome]123`**

Exemplos:
- Usuário "Erlyc Silva" → Senha: `Erlyc123`
- Usuário "João Pedro" → Senha: `João123`
- Usuário "Maria" → Senha: `Maria123`

### Banco de Dados

- **API**: `https://api-production.creao.ai`
- **Namespace**: `01987547fc6c72ecb453bd2736bd4ea0`
- **Entity ID**: `102019bd64b962f7cfc968cd92f34a97e4c`

---

## ⚠️ Importante

1. **Sempre peça** ao usuário para alterar a senha temporária no primeiro login
2. **Não compartilhe** senhas por canais inseguros (use meios seguros de comunicação)
3. **Confirme a identidade** do usuário antes de fornecer a senha resetada
4. A funcionalidade de reset de senha **só está disponível para administradores**

---

## 🆘 Solução de Problemas

### Erro: "Usuário Erlyc não encontrado"
- Verifique se o usuário existe no sistema
- Confirme a grafia exata do nome (case-insensitive)

### Erro: "CREAO_AUTH_TOKEN não definida"
- Certifique-se de que a variável de ambiente está configurada
- Obtenha um token válido do sistema Creao

### Erro ao atualizar senha
- Verifique se o token tem permissões adequadas
- Confirme que a API está acessível
- Verifique a conexão com a internet

---

## ✅ Status

**Implementado com sucesso!**

A funcionalidade de reset de senha foi adicionada à página de Gerenciamento de Usuários e está totalmente funcional.

**Arquivo**: `src/components/users/UserManagementPage.tsx:103-142`
