#!/usr/bin/env node

/**
 * Script para resetar a senha do usuário Erlyc
 * Nova senha: Erlyc123
 */

import crypto from 'crypto';

// Função de hash SHA-256 (mesma do auth-context.tsx)
async function hashPassword(password) {
	const encoder = new TextEncoder();
	const data = encoder.encode(password);
	const hashBuffer = await crypto.subtle.digest("SHA-256", data);
	const hashArray = Array.from(new Uint8Array(hashBuffer));
	return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

// Simular o UserORM usando a API Creao diretamente
const CREAO_API = "https://api-production.creao.ai";
const NAMESPACE = "01987547fc6c72ecb453bd2736bd4ea0";
const ENTITY_ID = "102019bd64b962f7cfc968cd92f34a97e4c";

async function getAllUsers(token) {
	const response = await fetch(`${CREAO_API}/namespace/${NAMESPACE}/entity/${ENTITY_ID}/all`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			'Authorization': `Bearer ${token}`
		},
		body: JSON.stringify({
			format: { structured: true }
		})
	});

	if (!response.ok) {
		throw new Error(`Erro ao buscar usuários: ${response.statusText}`);
	}

	const result = await response.json();
	return result.data?.values || [];
}

async function updateUserById(token, userId, userData) {
	// Criar valores estruturados
	const values = [
		{ name: 'id', type: 'string', string: userData.id },
		{ name: 'data_creator', type: 'string', string: userData.data_creator },
		{ name: 'data_updater', type: 'string', string: userData.data_updater },
		{ name: 'create_time', type: 'string', string: userData.create_time },
		{ name: 'update_time', type: 'string', string: userData.update_time },
		{ name: 'email', type: 'string', string: userData.email },
		{ name: 'password_hash', type: 'string', string: userData.password_hash },
		{ name: 'full_name', type: 'string', string: userData.full_name },
		{ name: 'role', type: 'enumeration', enumeration: userData.role }
	];

	const response = await fetch(`${CREAO_API}/namespace/${NAMESPACE}/entity/${ENTITY_ID}/set`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			'Authorization': `Bearer ${token}`
		},
		body: JSON.stringify({
			index: {
				fields: ['id'],
				values: [{ name: 'id', type: 'string', string: userId }]
			},
			data: {
				structured: values
			},
			format: { structured: true }
		})
	});

	if (!response.ok) {
		throw new Error(`Erro ao atualizar usuário: ${response.statusText}`);
	}

	return await response.json();
}

function parseUserFromData(data) {
	if (!data.structured || data.structured.length === 0) {
		return null;
	}

	const user = {};
	for (const field of data.structured) {
		switch (field.name) {
			case 'id':
			case 'data_creator':
			case 'data_updater':
			case 'create_time':
			case 'update_time':
			case 'email':
			case 'password_hash':
			case 'full_name':
				user[field.name] = field.string || '';
				break;
			case 'role':
				user.role = field.enumeration || 0;
				break;
		}
	}
	return user;
}

async function main() {
	// Verificar se o token está disponível
	const token = process.env.CREAO_AUTH_TOKEN;
	if (!token) {
		console.error('❌ Erro: Variável CREAO_AUTH_TOKEN não definida');
		console.error('   Execute: export CREAO_AUTH_TOKEN="seu-token-aqui"');
		process.exit(1);
	}

	console.log('🔍 Buscando usuário Erlyc...');

	try {
		// Buscar todos os usuários
		const allUsers = await getAllUsers(token);

		// Encontrar Erlyc
		const erlycData = allUsers.find(data => {
			const user = parseUserFromData(data);
			return user && user.full_name.toLowerCase() === 'erlyc';
		});

		if (!erlycData) {
			console.error('❌ Usuário Erlyc não encontrado no sistema');
			process.exit(1);
		}

		const erlyc = parseUserFromData(erlycData);
		console.log(`✅ Usuário encontrado:`);
		console.log(`   ID: ${erlyc.id}`);
		console.log(`   Email: ${erlyc.email}`);
		console.log(`   Nome: ${erlyc.full_name}`);
		console.log(`   Role: ${erlyc.role === 1 ? 'Admin' : 'User'}`);

		// Nova senha
		const newPassword = 'Erlyc123';
		console.log(`\n🔐 Gerando hash para nova senha: ${newPassword}`);

		const newPasswordHash = await hashPassword(newPassword);
		console.log(`   Hash: ${newPasswordHash}`);

		// Atualizar senha
		console.log('\n💾 Atualizando senha no banco de dados...');

		const updatedUser = {
			...erlyc,
			password_hash: newPasswordHash
		};

		await updateUserById(token, erlyc.id, updatedUser);

		console.log('\n✅ Senha resetada com sucesso!');
		console.log('\n📋 Informações de login:');
		console.log(`   Email: ${erlyc.email}`);
		console.log(`   Senha: ${newPassword}`);
		console.log('\n⚠️  IMPORTANTE: Oriente o usuário a trocar esta senha temporária após o primeiro login.');

	} catch (error) {
		console.error('❌ Erro ao resetar senha:', error.message);
		process.exit(1);
	}
}

main();
