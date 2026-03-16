import { useState, useRef } from "react";
import { useAuth } from "@/lib/auth-context";
import { DataMigration, type EntityType, type MigrationResult } from "@/lib/data-migration";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download, Upload, Database, FileJson, FileSpreadsheet, PackageOpen, AlertCircle, CheckCircle2 } from "lucide-react";

export function DataMigrationPage() {
	const { currentUser, isAdmin } = useAuth();
	const [selectedEntity, setSelectedEntity] = useState<EntityType>("institutions");
	const [isExporting, setIsExporting] = useState(false);
	const [isImporting, setIsImporting] = useState(false);
	const [importResult, setImportResult] = useState<MigrationResult | null>(null);
	const [importFile, setImportFile] = useState<File | null>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);

	const entities: { value: EntityType; label: string; description: string }[] = [
		{ value: "institutions", label: "Instituições Religiosas", description: "Cadastros de igrejas, templos e mesquitas" },
		{ value: "visits", label: "Visitas", description: "Registros de visitas realizadas" },
		{ value: "schedules", label: "Cronogramas", description: "Cronogramas recorrentes de visitas" },
		{ value: "members", label: "Membros Autorizados", description: "Pessoas autorizadas a realizar visitas" },
		{ value: "users", label: "Usuários", description: "Contas de usuários do sistema (apenas admin)" },
	];

	const handleExportJSON = async () => {
		setIsExporting(true);
		try {
			const result = await DataMigration.exportData(selectedEntity);
			if (result.success) {
				DataMigration.downloadJSON(result.data, result.filename);
			} else {
				alert("Erro ao exportar dados");
			}
		} catch (error) {
			console.error("Export error:", error);
			alert("Erro ao exportar dados");
		} finally {
			setIsExporting(false);
		}
	};

	const handleExportCSV = async () => {
		setIsExporting(true);
		try {
			const result = await DataMigration.exportData(selectedEntity);
			if (result.success) {
				DataMigration.downloadCSV(result.data, result.filename);
			} else {
				alert("Erro ao exportar dados");
			}
		} catch (error) {
			console.error("Export error:", error);
			alert("Erro ao exportar dados");
		} finally {
			setIsExporting(false);
		}
	};

	const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		if (file) {
			setImportFile(file);
			setImportResult(null);
		}
	};

	const handleImport = async () => {
		if (!importFile || !currentUser) {
			alert("Selecione um arquivo primeiro");
			return;
		}

		setIsImporting(true);
		setImportResult(null);

		try {
			const text = await importFile.text();
			let jsonData: any[];

			if (importFile.name.endsWith(".csv")) {
				jsonData = DataMigration.parseCSV(text);
			} else {
				jsonData = JSON.parse(text);
			}

			const result = await DataMigration.importData(selectedEntity, jsonData, currentUser.id);
			setImportResult(result);

			if (result.success) {
				setImportFile(null);
				if (fileInputRef.current) {
					fileInputRef.current.value = "";
				}
			}
		} catch (error) {
			console.error("Import error:", error);
			setImportResult({
				success: false,
				total: 0,
				imported: 0,
				errors: [`Erro ao processar arquivo: ${error}`],
			});
		} finally {
			setIsImporting(false);
		}
	};

	const handleCompleteBackup = async () => {
		if (!window.confirm("Deseja exportar um backup completo de todos os dados do sistema?")) {
			return;
		}

		setIsExporting(true);
		try {
			await DataMigration.downloadCompleteBackup();
		} catch (error) {
			console.error("Backup error:", error);
			alert("Erro ao criar backup");
		} finally {
			setIsExporting(false);
		}
	};

	const canAccessUsers = isAdmin && selectedEntity === "users";
	const showUserWarning = selectedEntity === "users" && !isAdmin;

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-3xl font-bold text-gray-900">Migração de Dados</h1>
				<p className="text-gray-600 mt-1">Importar e exportar dados do sistema</p>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
				<Card className="bg-white shadow-md border-l-4 border-l-blue-500">
					<CardContent className="pt-6">
						<div className="flex items-center justify-between">
							<div>
								<div className="text-sm text-gray-600">Exportar Dados</div>
								<div className="text-2xl font-bold text-blue-600 mt-1">JSON / CSV</div>
							</div>
							<Download className="h-8 w-8 text-blue-500" />
						</div>
					</CardContent>
				</Card>

				<Card className="bg-white shadow-md border-l-4 border-l-green-500">
					<CardContent className="pt-6">
						<div className="flex items-center justify-between">
							<div>
								<div className="text-sm text-gray-600">Importar Dados</div>
								<div className="text-2xl font-bold text-green-600 mt-1">JSON / CSV</div>
							</div>
							<Upload className="h-8 w-8 text-green-500" />
						</div>
					</CardContent>
				</Card>

				<Card className="bg-white shadow-md border-l-4 border-l-purple-500">
					<CardContent className="pt-6">
						<div className="flex items-center justify-between">
							<div>
								<div className="text-sm text-gray-600">Backup Completo</div>
								<div className="text-2xl font-bold text-purple-600 mt-1">Todas Entidades</div>
							</div>
							<Database className="h-8 w-8 text-purple-500" />
						</div>
					</CardContent>
				</Card>
			</div>

			<Card className="bg-white shadow-lg">
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<PackageOpen className="h-5 w-5" />
						Selecione a Entidade
					</CardTitle>
					<CardDescription>Escolha qual tipo de dado deseja importar ou exportar</CardDescription>
				</CardHeader>
				<CardContent>
					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
						{entities.map((entity) => (
							<button
								key={entity.value}
								onClick={() => setSelectedEntity(entity.value)}
								disabled={entity.value === "users" && !isAdmin}
								className={`p-4 rounded-lg border-2 transition-all text-left ${
									selectedEntity === entity.value
										? "border-[#1e3a8a] bg-blue-50"
										: "border-gray-200 hover:border-gray-300"
								} ${entity.value === "users" && !isAdmin ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
							>
								<div className="font-semibold text-gray-900">{entity.label}</div>
								<div className="text-sm text-gray-600 mt-1">{entity.description}</div>
								{entity.value === "users" && !isAdmin && (
									<div className="text-xs text-red-600 mt-2">Apenas administradores</div>
								)}
							</button>
						))}
					</div>
				</CardContent>
			</Card>

			{showUserWarning && (
				<Alert variant="destructive">
					<AlertCircle className="h-4 w-4" />
					<AlertDescription>
						Apenas administradores podem importar/exportar dados de usuários.
					</AlertDescription>
				</Alert>
			)}

			<Tabs defaultValue="export" className="w-full">
				<TabsList className="grid w-full grid-cols-2">
					<TabsTrigger value="export">Exportar</TabsTrigger>
					<TabsTrigger value="import">Importar</TabsTrigger>
				</TabsList>

				<TabsContent value="export">
					<Card className="bg-white shadow-lg">
						<CardHeader>
							<CardTitle>Exportar {DataMigration.getEntityName(selectedEntity)}</CardTitle>
							<CardDescription>
								Baixe os dados em formato JSON ou CSV
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-4">
							<div className="flex gap-4">
								<Button
									onClick={handleExportJSON}
									disabled={isExporting || showUserWarning}
									className="bg-[#1e3a8a] hover:bg-[#1e3a8a]/90"
								>
									<FileJson className="mr-2 h-4 w-4" />
									{isExporting ? "Exportando..." : "Exportar JSON"}
								</Button>

								<Button
									onClick={handleExportCSV}
									disabled={isExporting || showUserWarning}
									variant="outline"
								>
									<FileSpreadsheet className="mr-2 h-4 w-4" />
									{isExporting ? "Exportando..." : "Exportar CSV"}
								</Button>
							</div>

							<div className="pt-4 border-t">
								<Button
									onClick={handleCompleteBackup}
									disabled={isExporting}
									variant="outline"
									className="border-purple-600 text-purple-600 hover:bg-purple-50"
								>
									<Database className="mr-2 h-4 w-4" />
									Backup Completo do Sistema
								</Button>
								<p className="text-sm text-gray-600 mt-2">
									Exporta todas as entidades em um único arquivo JSON
								</p>
							</div>
						</CardContent>
					</Card>
				</TabsContent>

				<TabsContent value="import">
					<Card className="bg-white shadow-lg">
						<CardHeader>
							<CardTitle>Importar {DataMigration.getEntityName(selectedEntity)}</CardTitle>
							<CardDescription>
								Carregue dados de um arquivo JSON ou CSV
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-4">
							<Alert>
								<AlertCircle className="h-4 w-4" />
								<AlertDescription>
									<strong>Atenção:</strong> A importação criará novos registros. Dados duplicados (emails, CPFs, CNPJs) serão ignorados.
								</AlertDescription>
							</Alert>

							<div className="space-y-4">
								<div>
									<input
										ref={fileInputRef}
										type="file"
										accept=".json,.csv"
										onChange={handleFileSelect}
										className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
										disabled={showUserWarning}
									/>
									{importFile && (
										<p className="text-sm text-gray-600 mt-2">
											Arquivo selecionado: {importFile.name}
										</p>
									)}
								</div>

								<Button
									onClick={handleImport}
									disabled={!importFile || isImporting || showUserWarning}
									className="bg-green-600 hover:bg-green-700"
								>
									<Upload className="mr-2 h-4 w-4" />
									{isImporting ? "Importando..." : "Iniciar Importação"}
								</Button>
							</div>

							{isImporting && (
								<div className="space-y-2">
									<Progress value={50} className="w-full" />
									<p className="text-sm text-gray-600">Processando arquivo...</p>
								</div>
							)}

							{importResult && (
								<Alert variant={importResult.success ? "default" : "destructive"}>
									{importResult.success ? (
										<CheckCircle2 className="h-4 w-4 text-green-600" />
									) : (
										<AlertCircle className="h-4 w-4" />
									)}
									<AlertDescription>
										<div className="space-y-2">
											<div>
												<strong>Resultado da Importação:</strong>
											</div>
											<div>Total de registros: {importResult.total}</div>
											<div className="text-green-600">Importados com sucesso: {importResult.imported}</div>
											{importResult.errors.length > 0 && (
												<div className="mt-2">
													<strong>Erros ({importResult.errors.length}):</strong>
													<ul className="list-disc list-inside mt-1 max-h-40 overflow-y-auto">
														{importResult.errors.slice(0, 10).map((error, index) => (
															<li key={index} className="text-sm">{error}</li>
														))}
														{importResult.errors.length > 10 && (
															<li className="text-sm">... e mais {importResult.errors.length - 10} erros</li>
														)}
													</ul>
												</div>
											)}
										</div>
									</AlertDescription>
								</Alert>
							)}
						</CardContent>
					</Card>
				</TabsContent>
			</Tabs>

			<Card className="bg-blue-50 border-blue-200">
				<CardHeader>
					<CardTitle className="text-lg">Instruções de Uso</CardTitle>
				</CardHeader>
				<CardContent className="space-y-3 text-sm">
					<div>
						<strong>Exportar:</strong>
						<ul className="list-disc list-inside mt-1 ml-4 text-gray-700">
							<li>Selecione a entidade desejada</li>
							<li>Clique em "Exportar JSON" ou "Exportar CSV"</li>
							<li>O arquivo será baixado automaticamente</li>
						</ul>
					</div>
					<div>
						<strong>Importar:</strong>
						<ul className="list-disc list-inside mt-1 ml-4 text-gray-700">
							<li>Selecione a entidade correspondente aos dados</li>
							<li>Escolha um arquivo JSON ou CSV</li>
							<li>Clique em "Iniciar Importação"</li>
							<li>Verifique o resultado e possíveis erros</li>
						</ul>
					</div>
					<div>
						<strong>Formato dos Arquivos:</strong>
						<ul className="list-disc list-inside mt-1 ml-4 text-gray-700">
							<li>JSON: Array de objetos com os campos da entidade</li>
							<li>CSV: Primeira linha com cabeçalhos, demais linhas com dados</li>
							<li>Campos com ID, timestamps e criadores serão preenchidos automaticamente</li>
						</ul>
					</div>
				</CardContent>
			</Card>
		</div>
	);
}
