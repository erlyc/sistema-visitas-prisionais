import { useState } from "react";
import { ReligiousInstitutionInstitutionType, type ReligiousInstitutionModel } from "@/sdk/database/orm/orm_religious_institution";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Edit, Trash2, Download, FileText } from "lucide-react";
import { PDFGenerator } from "@/lib/pdf-generator";

interface InstitutionListProps {
	institutions: ReligiousInstitutionModel[];
	onEdit: (institution: ReligiousInstitutionModel) => void;
	onDelete: (institutionId: string) => void;
	isAdmin: boolean;
}

export function InstitutionList({ institutions, onEdit, onDelete, isAdmin }: InstitutionListProps) {
	const [searchTerm, setSearchTerm] = useState("");
	const [typeFilter, setTypeFilter] = useState<string>("all");
	const [selectedInstitutions, setSelectedInstitutions] = useState<Set<string>>(new Set());

	const getTypeName = (type: ReligiousInstitutionInstitutionType): string => {
		switch (type) {
			case ReligiousInstitutionInstitutionType.Church: return "Igreja";
			case ReligiousInstitutionInstitutionType.Temple: return "Templo";
			case ReligiousInstitutionInstitutionType.Mosque: return "Mesquita";
			case ReligiousInstitutionInstitutionType.Synagogue: return "Sinagoga";
			case ReligiousInstitutionInstitutionType.Other: return "Outro";
			default: return "Não especificado";
		}
	};

	const getTypeColor = (type: ReligiousInstitutionInstitutionType): "default" | "secondary" | "destructive" | "outline" => {
		switch (type) {
			case ReligiousInstitutionInstitutionType.Church: return "default";
			case ReligiousInstitutionInstitutionType.Temple: return "secondary";
			case ReligiousInstitutionInstitutionType.Mosque: return "outline";
			case ReligiousInstitutionInstitutionType.Synagogue: return "outline";
			default: return "outline";
		}
	};

	const filteredInstitutions = institutions.filter((institution) => {
		const matchesSearch =
			institution.institution_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
			institution.cnpj.includes(searchTerm) ||
			institution.religious_leader_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
			institution.address_city.toLowerCase().includes(searchTerm.toLowerCase());

		const matchesType = typeFilter === "all" || String(institution.institution_type) === typeFilter;

		return matchesSearch && matchesType;
	});

	const handleSelectAll = (checked: boolean) => {
		if (checked) {
			setSelectedInstitutions(new Set(filteredInstitutions.map(i => i.id)));
		} else {
			setSelectedInstitutions(new Set());
		}
	};

	const handleSelectInstitution = (institutionId: string, checked: boolean) => {
		const newSelected = new Set(selectedInstitutions);
		if (checked) {
			newSelected.add(institutionId);
		} else {
			newSelected.delete(institutionId);
		}
		setSelectedInstitutions(newSelected);
	};

	const handleDownloadPDF = (institution: ReligiousInstitutionModel) => {
		PDFGenerator.generateSingleInstitutionPDF(institution);
	};

	const handleDownloadBatchPDF = () => {
		const selected = institutions.filter(i => selectedInstitutions.has(i.id));
		if (selected.length === 0) {
			alert("Selecione pelo menos uma instituição");
			return;
		}
		PDFGenerator.generateBatchInstitutionsPDF(selected);
	};

	if (filteredInstitutions.length === 0) {
		return (
			<div className="text-center py-8 text-muted-foreground">
				{institutions.length === 0 ? "Nenhuma instituição cadastrada" : "Nenhuma instituição encontrada"}
			</div>
		);
	}

	return (
		<div className="space-y-4">
			<div className="flex flex-col md:flex-row gap-4">
				<Input
					placeholder="Buscar por nome, CNPJ, líder ou cidade..."
					value={searchTerm}
					onChange={(e) => setSearchTerm(e.target.value)}
					className="md:flex-1"
				/>
				<Select value={typeFilter} onValueChange={setTypeFilter}>
					<SelectTrigger className="md:w-[200px]">
						<SelectValue placeholder="Filtrar por tipo" />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="all">Todos os tipos</SelectItem>
						<SelectItem value={String(ReligiousInstitutionInstitutionType.Church)}>Igreja</SelectItem>
						<SelectItem value={String(ReligiousInstitutionInstitutionType.Temple)}>Templo</SelectItem>
						<SelectItem value={String(ReligiousInstitutionInstitutionType.Mosque)}>Mesquita</SelectItem>
						<SelectItem value={String(ReligiousInstitutionInstitutionType.Synagogue)}>Sinagoga</SelectItem>
						<SelectItem value={String(ReligiousInstitutionInstitutionType.Other)}>Outro</SelectItem>
					</SelectContent>
				</Select>
				{selectedInstitutions.size > 0 && (
					<Button onClick={handleDownloadBatchPDF} variant="outline">
						<Download className="mr-2 h-4 w-4" />
						Baixar PDF ({selectedInstitutions.size})
					</Button>
				)}
			</div>

			<div className="rounded-md border overflow-x-auto">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead className="w-12">
								<input
									type="checkbox"
									checked={selectedInstitutions.size === filteredInstitutions.length && filteredInstitutions.length > 0}
									onChange={(e) => handleSelectAll(e.target.checked)}
									className="rounded"
								/>
							</TableHead>
							<TableHead>Nome</TableHead>
							<TableHead>CNPJ</TableHead>
							<TableHead>Tipo</TableHead>
							<TableHead>Líder</TableHead>
							<TableHead>Cidade/UF</TableHead>
							<TableHead className="text-right">Ações</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{filteredInstitutions.map((institution) => (
							<TableRow key={institution.id}>
								<TableCell>
									<input
										type="checkbox"
										checked={selectedInstitutions.has(institution.id)}
										onChange={(e) => handleSelectInstitution(institution.id, e.target.checked)}
										className="rounded"
									/>
								</TableCell>
								<TableCell className="font-medium">{institution.institution_name}</TableCell>
								<TableCell>{institution.cnpj}</TableCell>
								<TableCell>
									<Badge variant={getTypeColor(institution.institution_type)}>
										{getTypeName(institution.institution_type)}
									</Badge>
								</TableCell>
								<TableCell>{institution.religious_leader_name}</TableCell>
								<TableCell>{institution.address_city}/{institution.address_state}</TableCell>
								<TableCell className="text-right">
									<div className="flex gap-2 justify-end">
										<Button
											variant="ghost"
											size="icon"
											onClick={() => handleDownloadPDF(institution)}
											title="Baixar PDF"
										>
											<FileText className="h-4 w-4" />
										</Button>
										<Button
											variant="ghost"
											size="icon"
											onClick={() => onEdit(institution)}
											title="Editar"
										>
											<Edit className="h-4 w-4" />
										</Button>
										{isAdmin && (
											<Button
												variant="ghost"
												size="icon"
												onClick={() => onDelete(institution.id)}
												title="Excluir"
											>
												<Trash2 className="h-4 w-4 text-destructive" />
											</Button>
										)}
									</div>
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</div>
		</div>
	);
}
