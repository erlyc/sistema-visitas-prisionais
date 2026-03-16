import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { CredentialSettingsORM, type CredentialSettingsModel } from "@/sdk/database/orm/orm_credential_settings";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Upload, X, Save, Settings, Type, Eye } from "lucide-react";

export function CredentialSettingsPage() {
	const { currentUser, isAdmin } = useAuth();
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");
	const [success, setSuccess] = useState("");
	const [settings, setSettings] = useState<CredentialSettingsModel | null>(null);
	const [logoPreview, setLogoPreview] = useState<string | null>(null);
	const [logoFile, setLogoFile] = useState<File | null>(null);
	const [stateLogoPreview, setStateLogoPreview] = useState<string | null>(null);
	const [stateLogoFile, setStateLogoFile] = useState<File | null>(null);

	const [formData, setFormData] = useState({
		organization_name: "",
		header_color: "#1e3a8a",
		show_organization_logo: true,
		show_organization_name: true,
		footer_text: "",
		font_size_header: 6.5,
		font_size_body: 6,
		font_size_data: 6,
		show_religious_institution: true,
		show_prison_units: true,
		show_document_issuer: true,
		show_document_issue_date: true,
		show_address: true,
		show_registration_number: true,
		show_registration_date: true,
		show_coordinator_name: true,
	});

	useEffect(() => {
		loadSettings();
	}, []);

	const loadSettings = async () => {
		setLoading(true);
		try {
			const orm = CredentialSettingsORM.getInstance();
			const allSettings = await orm.getAllCredentialSettings();
			const activeSetting = allSettings.find(s => s.is_active);

			if (activeSetting) {
				setSettings(activeSetting);
				setFormData({
					organization_name: activeSetting.organization_name,
					header_color: activeSetting.header_color,
					show_organization_logo: activeSetting.show_organization_logo,
					show_organization_name: activeSetting.show_organization_name,
					footer_text: activeSetting.footer_text || "",
					font_size_header: activeSetting.font_size_header ?? 6.5,
					font_size_body: activeSetting.font_size_body ?? 6,
					font_size_data: activeSetting.font_size_data ?? 6,
					show_religious_institution: activeSetting.show_religious_institution ?? true,
					show_prison_units: activeSetting.show_prison_units ?? true,
					show_document_issuer: activeSetting.show_document_issuer ?? true,
					show_document_issue_date: activeSetting.show_document_issue_date ?? true,
					show_address: activeSetting.show_address ?? true,
					show_registration_number: activeSetting.show_registration_number ?? true,
					show_registration_date: activeSetting.show_registration_date ?? true,
					show_coordinator_name: activeSetting.show_coordinator_name ?? true,
				});
				setLogoPreview(activeSetting.organization_logo_url || null);
			setStateLogoPreview(activeSetting.state_logo_url || null);
			}
		} catch (err) {
			console.error("Error loading settings:", err);
			setError("Erro ao carregar configurações");
		} finally {
			setLoading(false);
		}
	};

	const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;

		if (!file.type.startsWith("image/")) {
			setError("Por favor, selecione apenas imagens");
			return;
		}

		if (file.size > 2 * 1024 * 1024) {
			setError("A imagem deve ter no máximo 2MB");
			return;
		}

		setLogoFile(file);

		const reader = new FileReader();
		reader.onloadend = () => {
			setLogoPreview(reader.result as string);
		};
		reader.readAsDataURL(file);
	};

	const handleRemoveLogo = () => {
		setLogoFile(null);
		setLogoPreview(null);
	};

	const handleStateLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;

		if (!file.type.startsWith("image/")) {
			setError("Por favor, selecione apenas imagens");
			return;
		}

		if (file.size > 2 * 1024 * 1024) {
			setError("A imagem deve ter no máximo 2MB");
			return;
		}

		setStateLogoFile(file);

		const reader = new FileReader();
		reader.onloadend = () => {
			setStateLogoPreview(reader.result as string);
		};
		reader.readAsDataURL(file);
	};

	const handleRemoveStateLogo = () => {
		setStateLogoFile(null);
		setStateLogoPreview(null);
	};

	const handleSave = async () => {
		if (!currentUser) return;

		if (!formData.organization_name.trim()) {
			setError("Nome da organização é obrigatório");
			return;
		}

		setSaving(true);
		setError("");
		setSuccess("");

		try {
			const orm = CredentialSettingsORM.getInstance();

			let logoUrl = settings?.organization_logo_url || null;
			if (logoFile) {
				logoUrl = logoPreview;
			} else if (!logoPreview) {
				logoUrl = null;
			}

			let stateLogoUrl = settings?.state_logo_url || null;
			if (stateLogoFile) {
				stateLogoUrl = stateLogoPreview;
			} else if (!stateLogoPreview) {
				stateLogoUrl = null;
			}

			const settingsData = {
				organization_name: formData.organization_name,
				organization_logo_url: logoUrl,
				state_logo_url: stateLogoUrl,
				header_color: formData.header_color,
				show_organization_logo: formData.show_organization_logo,
				show_organization_name: formData.show_organization_name,
				footer_text: formData.footer_text || null,
				is_active: true,
				created_by_user: currentUser.id,
				font_size_header: formData.font_size_header,
				font_size_body: formData.font_size_body,
				font_size_data: formData.font_size_data,
				show_religious_institution: formData.show_religious_institution,
				show_prison_units: formData.show_prison_units,
				show_document_issuer: formData.show_document_issuer,
				show_document_issue_date: formData.show_document_issue_date,
				show_address: formData.show_address,
				show_registration_number: formData.show_registration_number,
				show_registration_date: formData.show_registration_date,
				show_coordinator_name: formData.show_coordinator_name,
			};

			if (settings) {
				const updatedSettings: CredentialSettingsModel = {
					...settings,
					...settingsData,
				};
				await orm.setCredentialSettingsById(settings.id, updatedSettings);
			} else {
				const newSettings = {
					id: "",
					data_creator: "",
					data_updater: "",
					create_time: "",
					update_time: "",
					...settingsData,
				} as CredentialSettingsModel;

				await orm.insertCredentialSettings([newSettings]);
			}

			setSuccess("Configurações salvas com sucesso!");
			await loadSettings();
		} catch (err) {
			console.error("Error saving settings:", err);
			const errorMessage = err instanceof Error ? err.message : String(err);
			setError(`Erro ao salvar configurações: ${errorMessage}`);
		} finally {
			setSaving(false);
		}
	};

	if (!isAdmin) {
		return (
			<div className="text-center py-12">
				<Alert variant="destructive">
					<AlertDescription>
						Apenas administradores podem acessar as configurações de credenciais.
					</AlertDescription>
				</Alert>
			</div>
		);
	}

	if (loading) {
		return <div className="text-center py-12">Carregando configurações...</div>;
	}

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-3xl font-bold text-gray-900">Configurações de Credenciais</h1>
				<p className="text-gray-600 mt-1">
					Personalize a aparência das credenciais geradas para os membros religiosos
				</p>
			</div>

			{error && (
				<Alert variant="destructive">
					<AlertDescription>{error}</AlertDescription>
				</Alert>
			)}

			{success && (
				<Alert className="bg-green-50 border-green-200 text-green-800">
					<AlertDescription>{success}</AlertDescription>
				</Alert>
			)}

			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Settings className="h-5 w-5" />
						Dados da Organização
					</CardTitle>
					<CardDescription>
						Informações que aparecerão nas credenciais impressas
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-6">
					<div>
						<Label htmlFor="organization_name">Nome do Órgão Prisional *</Label>
						<Input
							id="organization_name"
							value={formData.organization_name}
							onChange={(e) =>
								setFormData({ ...formData, organization_name: e.target.value })
							}
							placeholder="Ex: Secretaria de Administração Penitenciária"
							className="mt-1"
						/>
					</div>

					<div className="border rounded-lg p-4">
						<Label>Logomarca da Organização (opcional)</Label>
						<p className="text-sm text-gray-500 mb-4">
							Logo que aparecerá no cabeçalho da credencial. Máximo 2MB.
						</p>

						{logoPreview ? (
							<div className="flex items-start gap-4">
								<div className="relative">
									<img
										src={logoPreview}
										alt="Logo da organização"
										className="w-32 h-32 object-contain rounded border-2 border-gray-200 bg-white p-2"
									/>
									<Button
										type="button"
										variant="destructive"
										size="icon"
										className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
										onClick={handleRemoveLogo}
									>
										<X className="h-4 w-4" />
									</Button>
								</div>
								<div className="flex-1">
									<p className="text-sm text-gray-600">
										Logo carregado com sucesso. Clique no X para remover.
									</p>
								</div>
							</div>
						) : (
							<div>
								<label
									htmlFor="logo-upload"
									className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-[#1e3a8a] hover:bg-gray-50 transition-colors"
								>
									<div className="flex flex-col items-center justify-center pt-5 pb-6">
										<Upload className="w-10 h-10 mb-3 text-gray-400" />
										<p className="mb-2 text-sm text-gray-500">
											<span className="font-semibold">Clique para fazer upload</span>
										</p>
										<p className="text-xs text-gray-500">PNG, JPG ou JPEG (MAX. 2MB)</p>
									</div>
									<Input
										id="logo-upload"
										type="file"
										className="hidden"
										accept="image/png,image/jpeg,image/jpg"
										onChange={handleLogoChange}
									/>
								</label>
							</div>
						)}
					</div>

					<div className="border rounded-lg p-4">
						<Label>Logomarca do Estado (opcional)</Label>
						<p className="text-sm text-gray-500 mb-4">
							Logo do governo estadual que aparecerá no cabeçalho da credencial. Máximo 2MB.
						</p>

						{stateLogoPreview ? (
							<div className="flex items-start gap-4">
								<div className="relative">
									<img
										src={stateLogoPreview}
										alt="Logo do Estado"
										className="w-32 h-32 object-contain rounded border-2 border-gray-200 bg-white p-2"
									/>
									<Button
										type="button"
										variant="destructive"
										size="icon"
										className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
										onClick={handleRemoveStateLogo}
									>
										<X className="h-4 w-4" />
									</Button>
								</div>
								<div className="flex-1">
									<p className="text-sm text-gray-600">
										Logo do estado carregado com sucesso. Clique no X para remover.
									</p>
								</div>
							</div>
						) : (
							<div>
								<label
									htmlFor="state-logo-upload"
									className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-[#1e3a8a] hover:bg-gray-50 transition-colors"
								>
									<div className="flex flex-col items-center justify-center pt-5 pb-6">
										<Upload className="w-10 h-10 mb-3 text-gray-400" />
										<p className="mb-2 text-sm text-gray-500">
											<span className="font-semibold">Clique para fazer upload</span>
										</p>
										<p className="text-xs text-gray-500">PNG, JPG ou JPEG (MAX. 2MB)</p>
									</div>
									<Input
										id="state-logo-upload"
										type="file"
										className="hidden"
										accept="image/png,image/jpeg,image/jpg"
										onChange={handleStateLogoChange}
									/>
								</label>
							</div>
						)}
					</div>

					<div>
						<Label htmlFor="header_color">Cor do Cabeçalho</Label>
						<div className="flex gap-4 items-center mt-1">
							<Input
								id="header_color"
								type="color"
								value={formData.header_color}
								onChange={(e) =>
									setFormData({ ...formData, header_color: e.target.value })
								}
								className="w-24 h-10"
							/>
							<Input
								type="text"
								value={formData.header_color}
								onChange={(e) =>
									setFormData({ ...formData, header_color: e.target.value })
								}
								placeholder="#1e3a8a"
								className="flex-1"
							/>
						</div>
					</div>

					<div className="space-y-4">
						<div className="flex items-center justify-between p-4 border rounded-lg">
							<div>
								<Label htmlFor="show_logo">Exibir Logomarca</Label>
								<p className="text-sm text-gray-500">
									Mostrar o logo da organização nas credenciais
								</p>
							</div>
							<Switch
								id="show_logo"
								checked={formData.show_organization_logo}
								onCheckedChange={(checked) =>
									setFormData({ ...formData, show_organization_logo: checked })
								}
							/>
						</div>

						<div className="flex items-center justify-between p-4 border rounded-lg">
							<div>
								<Label htmlFor="show_name">Exibir Nome da Organização</Label>
								<p className="text-sm text-gray-500">
									Mostrar o nome do órgão nas credenciais
								</p>
							</div>
							<Switch
								id="show_name"
								checked={formData.show_organization_name}
								onCheckedChange={(checked) =>
									setFormData({ ...formData, show_organization_name: checked })
								}
							/>
						</div>
					</div>

					<div>
						<Label htmlFor="footer_text">Texto do Rodapé (opcional)</Label>
						<Textarea
							id="footer_text"
							value={formData.footer_text}
							onChange={(e) =>
								setFormData({ ...formData, footer_text: e.target.value })
							}
							placeholder="Ex: Credencial válida em todo território nacional"
							className="mt-1 min-h-[80px]"
						/>
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Type className="h-5 w-5" />
						Personalização de Fontes
					</CardTitle>
					<CardDescription>
						Ajuste o tamanho das fontes em diferentes seções da credencial
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
						<div>
							<Label htmlFor="font_size_header">
								Tamanho do Cabeçalho
								<span className="text-xs text-gray-500 ml-1">(px)</span>
							</Label>
							<Input
								id="font_size_header"
								type="number"
								min="4"
								max="12"
								step="0.5"
								value={formData.font_size_header}
								onChange={(e) =>
									setFormData({ ...formData, font_size_header: parseFloat(e.target.value) || 6.5 })
								}
								className="mt-1"
							/>
							<p className="text-xs text-gray-500 mt-1">Recomendado: 6.5px</p>
						</div>

						<div>
							<Label htmlFor="font_size_body">
								Tamanho dos Rótulos
								<span className="text-xs text-gray-500 ml-1">(px)</span>
							</Label>
							<Input
								id="font_size_body"
								type="number"
								min="4"
								max="12"
								step="0.5"
								value={formData.font_size_body}
								onChange={(e) =>
									setFormData({ ...formData, font_size_body: parseFloat(e.target.value) || 6 })
								}
								className="mt-1"
							/>
							<p className="text-xs text-gray-500 mt-1">Recomendado: 6px</p>
						</div>

						<div>
							<Label htmlFor="font_size_data">
								Tamanho dos Dados
								<span className="text-xs text-gray-500 ml-1">(px)</span>
							</Label>
							<Input
								id="font_size_data"
								type="number"
								min="4"
								max="12"
								step="0.5"
								value={formData.font_size_data}
								onChange={(e) =>
									setFormData({ ...formData, font_size_data: parseFloat(e.target.value) || 6 })
								}
								className="mt-1"
							/>
							<p className="text-xs text-gray-500 mt-1">Recomendado: 6px</p>
						</div>
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Eye className="h-5 w-5" />
						Campos Visíveis
					</CardTitle>
					<CardDescription>
						Escolha quais campos devem aparecer nas credenciais impressas
					</CardDescription>
				</CardHeader>
				<CardContent>
					<div className="grid grid-cols-1 md:grid-cols-2 gap-3">
						<div className="flex items-center justify-between p-3 border rounded-lg">
							<div>
								<Label htmlFor="show_religious_institution" className="cursor-pointer">
									Instituição Religiosa
								</Label>
								<p className="text-xs text-gray-500">Nome da instituição</p>
							</div>
							<Switch
								id="show_religious_institution"
								checked={formData.show_religious_institution}
								onCheckedChange={(checked) =>
									setFormData({ ...formData, show_religious_institution: checked })
								}
							/>
						</div>

						<div className="flex items-center justify-between p-3 border rounded-lg">
							<div>
								<Label htmlFor="show_prison_units" className="cursor-pointer">
									Unidades Prisionais
								</Label>
								<p className="text-xs text-gray-500">Locais de atuação</p>
							</div>
							<Switch
								id="show_prison_units"
								checked={formData.show_prison_units}
								onCheckedChange={(checked) =>
									setFormData({ ...formData, show_prison_units: checked })
								}
							/>
						</div>

						<div className="flex items-center justify-between p-3 border rounded-lg">
							<div>
								<Label htmlFor="show_document_issuer" className="cursor-pointer">
									Órgão Emissor
								</Label>
								<p className="text-xs text-gray-500">Do documento</p>
							</div>
							<Switch
								id="show_document_issuer"
								checked={formData.show_document_issuer}
								onCheckedChange={(checked) =>
									setFormData({ ...formData, show_document_issuer: checked })
								}
							/>
						</div>

						<div className="flex items-center justify-between p-3 border rounded-lg">
							<div>
								<Label htmlFor="show_document_issue_date" className="cursor-pointer">
									Data de Emissão
								</Label>
								<p className="text-xs text-gray-500">Do documento</p>
							</div>
							<Switch
								id="show_document_issue_date"
								checked={formData.show_document_issue_date}
								onCheckedChange={(checked) =>
									setFormData({ ...formData, show_document_issue_date: checked })
								}
							/>
						</div>

						<div className="flex items-center justify-between p-3 border rounded-lg">
							<div>
								<Label htmlFor="show_address" className="cursor-pointer">
									Endereço
								</Label>
								<p className="text-xs text-gray-500">Endereço completo</p>
							</div>
							<Switch
								id="show_address"
								checked={formData.show_address}
								onCheckedChange={(checked) =>
									setFormData({ ...formData, show_address: checked })
								}
							/>
						</div>

						<div className="flex items-center justify-between p-3 border rounded-lg">
							<div>
								<Label htmlFor="show_registration_number" className="cursor-pointer">
									Número do Cadastro
								</Label>
								<p className="text-xs text-gray-500">ID da credencial</p>
							</div>
							<Switch
								id="show_registration_number"
								checked={formData.show_registration_number}
								onCheckedChange={(checked) =>
									setFormData({ ...formData, show_registration_number: checked })
								}
							/>
						</div>

						<div className="flex items-center justify-between p-3 border rounded-lg">
							<div>
								<Label htmlFor="show_registration_date" className="cursor-pointer">
									Data de Cadastro
								</Label>
								<p className="text-xs text-gray-500">Data de registro</p>
							</div>
							<Switch
								id="show_registration_date"
								checked={formData.show_registration_date}
								onCheckedChange={(checked) =>
									setFormData({ ...formData, show_registration_date: checked })
								}
							/>
						</div>

						<div className="flex items-center justify-between p-3 border rounded-lg">
							<div>
								<Label htmlFor="show_coordinator_name" className="cursor-pointer">
									Nome do Coordenador
								</Label>
								<p className="text-xs text-gray-500">Coordenador responsável</p>
							</div>
							<Switch
								id="show_coordinator_name"
								checked={formData.show_coordinator_name}
								onCheckedChange={(checked) =>
									setFormData({ ...formData, show_coordinator_name: checked })
								}
							/>
						</div>
					</div>
				</CardContent>
			</Card>

			<div className="flex justify-end">
				<Button
					onClick={handleSave}
					disabled={saving}
					className="bg-[#1e3a8a] hover:bg-[#1e3a8a]/90"
				>
					{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
					<Save className="mr-2 h-4 w-4" />
					Salvar Configurações
				</Button>
			</div>
		</div>
	);
}
