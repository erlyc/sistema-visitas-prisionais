import { UserORM, type UserModel } from "@/sdk/database/orm/orm_user";
import crypto from "crypto";

/**
 * Hash password using SHA-256 (same as auth-context.tsx)
 */
async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Reset password for user Erlyc
 */
async function resetErlycPassword(): Promise<void> {
  try {
    console.log("Iniciando reset de senha para usuário Erlyc...\n");

    const userORM = UserORM.getInstance();

    // Get all users
    console.log("Buscando todos os usuários...");
    const allUsers = await userORM.getAllUser();
    console.log(`Total de usuários encontrados: ${allUsers.length}\n`);

    // Find Erlyc user
    const erlyc = allUsers.find((u) => u.full_name.toLowerCase() === "erlyc");

    if (!erlyc) {
      console.error('❌ ERRO: Usuário "Erlyc" não encontrado!');
      console.log("\nUsuários disponíveis:");
      allUsers.forEach((u) => {
        console.log(`  - ${u.full_name} (${u.email})`);
      });
      process.exit(1);
    }

    console.log("--- USUÁRIO ENCONTRADO ---");
    console.log(`ID: ${erlyc.id}`);
    console.log(`Email: ${erlyc.email}`);
    console.log(`Nome Completo: ${erlyc.full_name}`);
    console.log(`Role: ${erlyc.role}\n`);

    // Generate new password hash
    const newPassword = "Erlyc2024";
    const newPasswordHash = await hashPassword(newPassword);

    console.log("--- REDEFININDO SENHA ---");
    console.log(`Nova senha (texto plano): ${newPassword}`);
    console.log(`Hash SHA-256: ${newPasswordHash}\n`);

    // Update the user
    console.log("Atualizando usuário no banco de dados...");
    const updatedUser: UserModel = {
      ...erlyc,
      password_hash: newPasswordHash,
    };

    const result = await userORM.setUserById(erlyc.id, updatedUser);

    if (result && result.length > 0) {
      console.log("\n✓ SUCESSO! Senha atualizada com sucesso!\n");
      console.log("--- DADOS DO USUÁRIO ATUALIZADO ---");
      const updated = result[0];
      console.log(`ID: ${updated.id}`);
      console.log(`Email: ${updated.email}`);
      console.log(`Nome Completo: ${updated.full_name}`);
      console.log(`Role: ${updated.role}`);
      console.log(`Timestamp de atualização: ${updated.update_time}\n`);

      console.log("--- CREDENCIAIS DE ACESSO ---");
      console.log(`Email: ${updated.email}`);
      console.log(`Senha temporária: ${newPassword}\n`);

      process.exit(0);
    } else {
      console.error("❌ ERRO: Falha ao atualizar usuário!");
      process.exit(1);
    }
  } catch (error) {
    console.error("❌ ERRO:", error);
    process.exit(1);
  }
}

// Execute the function
resetErlycPassword();
