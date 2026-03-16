import { type ReligiousInstitutionModel, ReligiousInstitutionInstitutionType } from "@/sdk/database/orm/orm_religious_institution";

export class PDFGenerator {
	static getTypeName(type: ReligiousInstitutionInstitutionType): string {
		switch (type) {
			case ReligiousInstitutionInstitutionType.Church: return "Igreja";
			case ReligiousInstitutionInstitutionType.Temple: return "Templo";
			case ReligiousInstitutionInstitutionType.Mosque: return "Mesquita";
			case ReligiousInstitutionInstitutionType.Synagogue: return "Sinagoga";
			case ReligiousInstitutionInstitutionType.Other: return "Outro";
			default: return "Não especificado";
		}
	}

	static generateSingleInstitutionPDF(institution: ReligiousInstitutionModel) {
		const content = this.generateInstitutionHTML([institution]);
		this.downloadPDF(content, `instituicao-${institution.cnpj.replace(/[^\d]/g, "")}.pdf`);
	}

	static generateBatchInstitutionsPDF(institutions: ReligiousInstitutionModel[]) {
		const content = this.generateInstitutionHTML(institutions);
		const date = new Date().toISOString().split("T")[0];
		this.downloadPDF(content, `instituicoes-${date}.pdf`);
	}

	private static generateInstitutionHTML(institutions: ReligiousInstitutionModel[]): string {
		const institutionsHTML = institutions.map((inst) => `
			<div style="margin-bottom: 30px; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
				<h2 style="margin: 0 0 15px 0; color: #333;">${inst.institution_name}</h2>
				<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
					<div><strong>CNPJ:</strong> ${inst.cnpj}</div>
					<div><strong>Tipo:</strong> ${this.getTypeName(inst.institution_type)}</div>
					<div><strong>Líder Religioso:</strong> ${inst.religious_leader_name}</div>
					<div style="grid-column: 1 / -1;"><strong>Endereço:</strong></div>
					<div style="grid-column: 1 / -1; margin-left: 20px;">
						${inst.address_street}, ${inst.address_number}${inst.address_complement ? ` - ${inst.address_complement}` : ""}<br/>
						${inst.address_neighborhood}, ${inst.address_city} - ${inst.address_state}<br/>
						CEP: ${inst.address_zip_code}
					</div>
				</div>
			</div>
		`).join("");

		return `
			<!DOCTYPE html>
			<html>
			<head>
				<meta charset="UTF-8">
				<title>Relatório de Instituições Religiosas</title>
				<style>
					body { font-family: Arial, sans-serif; margin: 40px; }
					h1 { color: #333; border-bottom: 2px solid #333; padding-bottom: 10px; }
					.header { margin-bottom: 30px; }
					.date { color: #666; }
				</style>
			</head>
			<body>
				<div class="header">
					<h1>Relatório de Instituições Religiosas</h1>
					<p class="date">Gerado em: ${new Date().toLocaleDateString("pt-BR")} às ${new Date().toLocaleTimeString("pt-BR")}</p>
					<p><strong>Total de instituições:</strong> ${institutions.length}</p>
				</div>
				${institutionsHTML}
			</body>
			</html>
		`;
	}

	private static downloadPDF(htmlContent: string, filename: string) {
		const blob = new Blob([htmlContent], { type: "text/html" });
		const url = URL.createObjectURL(blob);
		const link = document.createElement("a");
		link.href = url;
		link.download = filename.replace(".pdf", ".html");
		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);
		URL.revokeObjectURL(url);
	}
}
