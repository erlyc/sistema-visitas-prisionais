import { UserORM, UserRole, type UserModel } from "@/sdk/database/orm/orm_user";
import { ReligiousInstitutionORM, ReligiousInstitutionInstitutionType, type ReligiousInstitutionModel } from "@/sdk/database/orm/orm_religious_institution";
import { PrisonVisitORM, PrisonVisitVisitStatus, type PrisonVisitModel } from "@/sdk/database/orm/orm_prison_visit";
import { RecurringVisitScheduleORM, RecurringVisitScheduleRecurrenceType, type RecurringVisitScheduleModel } from "@/sdk/database/orm/orm_recurring_visit_schedule";
import { AuthorizedReligiousMemberORM, AuthorizedReligiousMemberMemberRole, type AuthorizedReligiousMemberModel } from "@/sdk/database/orm/orm_authorized_religious_member";

export type EntityType = "users" | "institutions" | "visits" | "schedules" | "members";

export interface MigrationResult {
	success: boolean;
	total: number;
	imported: number;
	errors: string[];
}

export interface ExportResult {
	success: boolean;
	data: any[];
	filename: string;
}

/**
 * Data Migration utility for import/export of system entities
 */
export class DataMigration {
	/**
	 * Export data from a specific entity
	 */
	static async exportData(entityType: EntityType): Promise<ExportResult> {
		try {
			let data: any[] = [];
			let filename = "";

			switch (entityType) {
				case "users": {
					const orm = UserORM.getInstance();
					data = await orm.getAllUser();
					filename = `users_export_${this.getTimestamp()}.json`;
					break;
				}
				case "institutions": {
					const orm = ReligiousInstitutionORM.getInstance();
					data = await orm.getAllReligiousInstitution();
					filename = `institutions_export_${this.getTimestamp()}.json`;
					break;
				}
				case "visits": {
					const orm = PrisonVisitORM.getInstance();
					data = await orm.getAllPrisonVisit();
					filename = `visits_export_${this.getTimestamp()}.json`;
					break;
				}
				case "schedules": {
					const orm = RecurringVisitScheduleORM.getInstance();
					data = await orm.getAllRecurringVisitSchedule();
					filename = `schedules_export_${this.getTimestamp()}.json`;
					break;
				}
				case "members": {
					const orm = AuthorizedReligiousMemberORM.getInstance();
					data = await orm.getAllAuthorizedReligiousMember();
					filename = `members_export_${this.getTimestamp()}.json`;
					break;
				}
			}

			return { success: true, data, filename };
		} catch (error) {
			console.error("Export error:", error);
			return { success: false, data: [], filename: "" };
		}
	}

	/**
	 * Export data as JSON file
	 */
	static downloadJSON(data: any[], filename: string) {
		const json = JSON.stringify(data, null, 2);
		const blob = new Blob([json], { type: "application/json" });
		const url = URL.createObjectURL(blob);
		const link = document.createElement("a");
		link.href = url;
		link.download = filename;
		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);
		URL.revokeObjectURL(url);
	}

	/**
	 * Export data as CSV file
	 */
	static downloadCSV(data: any[], filename: string) {
		if (data.length === 0) return;

		// Get all unique keys from all objects
		const allKeys = new Set<string>();
		data.forEach(item => {
			Object.keys(item).forEach(key => allKeys.add(key));
		});

		const keys = Array.from(allKeys);
		const csvContent = [
			keys.join(","),
			...data.map(item =>
				keys.map(key => {
					const value = item[key];
					if (value === null || value === undefined) return "";
					const stringValue = String(value);
					// Escape commas and quotes
					if (stringValue.includes(",") || stringValue.includes('"')) {
						return `"${stringValue.replace(/"/g, '""')}"`;
					}
					return stringValue;
				}).join(",")
			)
		].join("\n");

		const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
		const url = URL.createObjectURL(blob);
		const link = document.createElement("a");
		link.href = url;
		link.download = filename.replace(".json", ".csv");
		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);
		URL.revokeObjectURL(url);
	}

	/**
	 * Import data from JSON
	 */
	static async importData(entityType: EntityType, jsonData: any[], currentUserId: string): Promise<MigrationResult> {
		const result: MigrationResult = {
			success: false,
			total: jsonData.length,
			imported: 0,
			errors: [],
		};

		if (!Array.isArray(jsonData) || jsonData.length === 0) {
			result.errors.push("Dados inválidos ou vazios");
			return result;
		}

		try {
			switch (entityType) {
				case "users":
					await this.importUsers(jsonData, result);
					break;
				case "institutions":
					await this.importInstitutions(jsonData, currentUserId, result);
					break;
				case "visits":
					await this.importVisits(jsonData, currentUserId, result);
					break;
				case "schedules":
					await this.importSchedules(jsonData, currentUserId, result);
					break;
				case "members":
					await this.importMembers(jsonData, currentUserId, result);
					break;
			}

			result.success = result.imported > 0;
		} catch (error) {
			console.error("Import error:", error);
			result.errors.push(`Erro geral: ${error}`);
		}

		return result;
	}

	/**
	 * Import users
	 */
	private static async importUsers(data: any[], result: MigrationResult) {
		const orm = UserORM.getInstance();
		const existingUsers = await orm.getAllUser();
		const existingEmails = new Set(existingUsers.map(u => u.email));

		for (const item of data) {
			try {
				if (existingEmails.has(item.email)) {
					result.errors.push(`Email já existe: ${item.email}`);
					continue;
				}

				const user: Partial<UserModel> = {
					email: item.email,
					password_hash: item.password_hash,
					full_name: item.full_name,
					role: item.role || UserRole.User,
				};

				await orm.insertUser([user as UserModel]);
				result.imported++;
			} catch (error) {
				result.errors.push(`Erro ao importar usuário ${item.email}: ${error}`);
			}
		}
	}

	/**
	 * Import institutions
	 */
	private static async importInstitutions(data: any[], currentUserId: string, result: MigrationResult) {
		const orm = ReligiousInstitutionORM.getInstance();

		for (const item of data) {
			try {
				const institution: Partial<ReligiousInstitutionModel> = {
					institution_name: item.institution_name,
					cnpj: item.cnpj,
					religious_leader_name: item.religious_leader_name,
					institution_type: item.institution_type || ReligiousInstitutionInstitutionType.Other,
					address_street: item.address_street,
					address_number: item.address_number,
					address_complement: item.address_complement || null,
					address_neighborhood: item.address_neighborhood,
					address_city: item.address_city,
					address_state: item.address_state,
					address_zip_code: item.address_zip_code,
					user_id: currentUserId,
				};

				await orm.insertReligiousInstitution([institution as ReligiousInstitutionModel]);
				result.imported++;
			} catch (error) {
				result.errors.push(`Erro ao importar instituição ${item.institution_name}: ${error}`);
			}
		}
	}

	/**
	 * Import visits
	 */
	private static async importVisits(data: any[], currentUserId: string, result: MigrationResult) {
		const orm = PrisonVisitORM.getInstance();

		for (const item of data) {
			try {
				const visit: Partial<PrisonVisitModel> = {
					prison_unit_name: item.prison_unit_name,
					visit_date: item.visit_date,
					visit_time: item.visit_time,
					institution_id: item.institution_id,
					visit_status: item.visit_status || PrisonVisitVisitStatus.Scheduled,
					observations: item.observations || null,
					created_by_user: currentUserId,
				};

				await orm.insertPrisonVisit([visit as PrisonVisitModel]);
				result.imported++;
			} catch (error) {
				result.errors.push(`Erro ao importar visita: ${error}`);
			}
		}
	}

	/**
	 * Import recurring schedules
	 */
	private static async importSchedules(data: any[], currentUserId: string, result: MigrationResult) {
		const orm = RecurringVisitScheduleORM.getInstance();

		for (const item of data) {
			try {
				const schedule: Partial<RecurringVisitScheduleModel> = {
					schedule_name: item.schedule_name,
					institution_id: item.institution_id,
					prison_unit_name: item.prison_unit_name,
					recurrence_type: item.recurrence_type || RecurringVisitScheduleRecurrenceType.Weekly,
					day_of_week: item.day_of_week ?? null,
					day_of_month: item.day_of_month ?? null,
					month: item.month ?? null,
					visit_time: item.visit_time,
					is_active: item.is_active !== undefined ? item.is_active : true,
					start_date: item.start_date,
					end_date: item.end_date || null,
					observations: item.observations || null,
					created_by_user: currentUserId,
				};

				await orm.insertRecurringVisitSchedule([schedule as RecurringVisitScheduleModel]);
				result.imported++;
			} catch (error) {
				result.errors.push(`Erro ao importar cronograma ${item.schedule_name}: ${error}`);
			}
		}
	}

	/**
	 * Import authorized members
	 */
	private static async importMembers(data: any[], currentUserId: string, result: MigrationResult) {
		const orm = AuthorizedReligiousMemberORM.getInstance();
		const existingMembers = await orm.getAllAuthorizedReligiousMember();
		const existingCPFs = new Set(existingMembers.map(m => m.cpf));

		for (const item of data) {
			try {
				if (existingCPFs.has(item.cpf)) {
					result.errors.push(`CPF já existe: ${item.cpf}`);
					continue;
				}

				const member: Partial<AuthorizedReligiousMemberModel> = {
					full_name: item.full_name,
					cpf: item.cpf,
					phone: item.phone || null,
					email: item.email || null,
					institution_id: item.institution_id,
					prison_unit_name: item.prison_unit_name,
					member_role: item.member_role || AuthorizedReligiousMemberMemberRole.Member,
					authorization_date: item.authorization_date,
					is_active: item.is_active !== undefined ? item.is_active : true,
					photo_url: item.photo_url || null,
					observations: item.observations || null,
					created_by_user: currentUserId,
				};

				await orm.insertAuthorizedReligiousMember([member as AuthorizedReligiousMemberModel]);
				result.imported++;
			} catch (error) {
				result.errors.push(`Erro ao importar membro ${item.full_name}: ${error}`);
			}
		}
	}

	/**
	 * Parse CSV to JSON
	 */
	static parseCSV(csvText: string): any[] {
		const lines = csvText.split("\n").filter(line => line.trim());
		if (lines.length < 2) return [];

		const headers = this.parseCSVLine(lines[0]);
		const data: any[] = [];

		for (let i = 1; i < lines.length; i++) {
			const values = this.parseCSVLine(lines[i]);
			if (values.length === headers.length) {
				const obj: any = {};
				headers.forEach((header, index) => {
					obj[header] = values[index];
				});
				data.push(obj);
			}
		}

		return data;
	}

	/**
	 * Parse a single CSV line handling quotes
	 */
	private static parseCSVLine(line: string): string[] {
		const result: string[] = [];
		let current = "";
		let inQuotes = false;

		for (let i = 0; i < line.length; i++) {
			const char = line[i];

			if (char === '"') {
				if (inQuotes && line[i + 1] === '"') {
					current += '"';
					i++;
				} else {
					inQuotes = !inQuotes;
				}
			} else if (char === "," && !inQuotes) {
				result.push(current);
				current = "";
			} else {
				current += char;
			}
		}

		result.push(current);
		return result;
	}

	/**
	 * Get timestamp for filenames
	 */
	private static getTimestamp(): string {
		const now = new Date();
		return now.toISOString().replace(/[:.]/g, "-").slice(0, 19);
	}

	/**
	 * Get entity display name
	 */
	static getEntityName(entityType: EntityType): string {
		const names = {
			users: "Usuários",
			institutions: "Instituições",
			visits: "Visitas",
			schedules: "Cronogramas",
			members: "Membros Autorizados",
		};
		return names[entityType];
	}

	/**
	 * Export all data as backup
	 */
	static async exportAllData(): Promise<{ [key: string]: any[] }> {
		const backup: { [key: string]: any[] } = {};

		const entities: EntityType[] = ["users", "institutions", "visits", "schedules", "members"];

		for (const entity of entities) {
			const result = await this.exportData(entity);
			if (result.success) {
				backup[entity] = result.data;
			}
		}

		return backup;
	}

	/**
	 * Download complete backup
	 */
	static async downloadCompleteBackup() {
		const backup = await this.exportAllData();
		const filename = `complete_backup_${this.getTimestamp()}.json`;
		const json = JSON.stringify(backup, null, 2);
		const blob = new Blob([json], { type: "application/json" });
		const url = URL.createObjectURL(blob);
		const link = document.createElement("a");
		link.href = url;
		link.download = filename;
		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);
		URL.revokeObjectURL(url);
	}
}
