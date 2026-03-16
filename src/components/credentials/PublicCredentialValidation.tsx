import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, QrCode, Search, ShieldCheck } from "lucide-react";
import { Separator } from "@/components/ui/separator";

interface CredentialData {
	id: string;
	nome: string;
	tipo: string;
	validade: string;
	documento: string;
	instituicao: string;
}

interface ValidationResult {
	valid: boolean;
	data?: CredentialData;
	error?: string;
}

export function PublicCredentialValidation() {
	const [qrCodeInput, setQrCodeInput] = useState("");
	const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
	const [isValidating, setIsValidating] = useState(false);

	// Auto-validate when URL contains data parameter
	useEffect(() => {
		const urlParams = new URLSearchParams(window.location.hash.split('?')[1] || '');
		const encodedData = urlParams.get('data');

		if (encodedData) {
			try {
				// Decode base64 data
				const decodedData = atob(encodedData);
				setQrCodeInput(decodedData);

				// Auto-validate after a brief delay to show the data was loaded
				setTimeout(() => {
					validateCredentialData(decodedData);
				}, 500);
			} catch (error) {
				console.error('Error decoding URL data:', error);
				setValidationResult({
					valid: false,
					error: "Erro ao decodificar dados da URL. Link pode estar corrompido.",
				});
			}
		}
	}, []);

	const validateCredentialData = (jsonData: string) => {
		setIsValidating(true);
		setValidationResult(null);

		try {
			// Tenta fazer o parse do JSON do QR Code
			const data = JSON.parse(jsonData) as CredentialData;

			// Validação básica dos campos obrigatórios
			if (!data.id || !data.nome || !data.tipo || !data.validade) {
				setValidationResult({
					valid: false,
					error: "Dados da credencial incompletos ou inválidos",
				});
				return;
			}

			// Verifica se a credencial está dentro da validade
			const expiryDate = new Date(data.validade);
			const today = new Date();
			today.setHours(0, 0, 0, 0);
			expiryDate.setHours(0, 0, 0, 0);

			const isExpired = expiryDate < today;

			setValidationResult({
				valid: !isExpired,
				data,
				error: isExpired ? "Credencial vencida" : undefined,
			});
		} catch (error) {
			setValidationResult({
				valid: false,
				error: "Formato de QR Code inválido. Certifique-se de que os dados foram copiados corretamente.",
			});
		} finally {
			setIsValidating(false);
		}
	};

	const validateCredential = async () => {
		validateCredentialData(qrCodeInput);
	};

	const formatDate = (dateString: string) => {
		const [year, month, day] = dateString.split("-");
		return `${day}/${month}/${year}`;
	};

	const resetValidation = () => {
		setQrCodeInput("");
		setValidationResult(null);
	};

	return (
		<div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 p-4 md:p-8">
			<div className="max-w-4xl mx-auto space-y-6">
				{/* Header */}
				<div className="text-center space-y-2">
					<div className="flex items-center justify-center gap-3">
						<ShieldCheck className="w-10 h-10 md:w-12 md:h-12 text-blue-600" />
						<h1 className="text-2xl md:text-4xl font-bold text-gray-900">
							Validação de Credencial
						</h1>
					</div>
					<p className="text-sm md:text-base text-gray-600 max-w-2xl mx-auto">
						Sistema público de verificação de credenciais de assistência religiosa da SEAP
					</p>
				</div>

				{/* Instruções */}
				<Card className="border-blue-200 bg-blue-50/50">
					<CardHeader>
						<CardTitle className="flex items-center gap-2 text-base md:text-lg">
							<QrCode className="w-5 h-5" />
							Como validar uma credencial
						</CardTitle>
					</CardHeader>
					<CardContent className="space-y-2 text-xs md:text-sm text-gray-700">
						<p className="flex items-start gap-2">
							<span className="font-bold min-w-5">1.</span>
							<span>Utilize um leitor de QR Code no verso da credencial</span>
						</p>
						<p className="flex items-start gap-2">
							<span className="font-bold min-w-5">2.</span>
							<span>Cole os dados obtidos no campo abaixo</span>
						</p>
						<p className="flex items-start gap-2">
							<span className="font-bold min-w-5">3.</span>
							<span>Clique em "Validar Credencial" para verificar a autenticidade</span>
						</p>
					</CardContent>
				</Card>

				{/* Formulário de Validação */}
				<Card>
					<CardHeader>
						<CardTitle className="text-lg md:text-xl">Dados do QR Code</CardTitle>
						<CardDescription className="text-xs md:text-sm">
							Cole aqui os dados lidos do QR Code da credencial
						</CardDescription>
					</CardHeader>
					<CardContent className="space-y-4">
						<Textarea
							value={qrCodeInput}
							onChange={(e) => setQrCodeInput(e.target.value)}
							placeholder='{"id":"ABC12345","nome":"João Silva","tipo":"Membro","validade":"2026-12-31","documento":"123456789","instituicao":"Igreja Exemplo"}'
							className="min-h-32 font-mono text-xs md:text-sm"
							disabled={isValidating}
						/>

						<div className="flex flex-col sm:flex-row gap-3">
							<Button
								onClick={validateCredential}
								disabled={!qrCodeInput.trim() || isValidating}
								className="flex-1"
								size="lg"
							>
								<Search className="w-4 h-4 mr-2" />
								{isValidating ? "Validando..." : "Validar Credencial"}
							</Button>
							{validationResult && (
								<Button
									onClick={resetValidation}
									variant="outline"
									size="lg"
									className="sm:w-auto"
								>
									Nova Consulta
								</Button>
							)}
						</div>
					</CardContent>
				</Card>

				{/* Resultado da Validação */}
				{validationResult && (
					<Card className={validationResult.valid ? "border-green-500 bg-green-50" : "border-red-500 bg-red-50"}>
						<CardHeader>
							<CardTitle className="flex items-center gap-2 text-lg md:text-xl">
								{validationResult.valid ? (
									<>
										<CheckCircle2 className="w-6 h-6 text-green-600" />
										<span className="text-green-900">Credencial Válida</span>
									</>
								) : (
									<>
										<XCircle className="w-6 h-6 text-red-600" />
										<span className="text-red-900">Credencial Inválida</span>
									</>
								)}
							</CardTitle>
						</CardHeader>
						<CardContent className="space-y-4">
							{validationResult.error && (
								<Alert variant="destructive">
									<AlertDescription className="text-xs md:text-sm">{validationResult.error}</AlertDescription>
								</Alert>
							)}

							{validationResult.data && (
								<div className="bg-white rounded-lg p-4 md:p-6 space-y-4">
									<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
										<div>
											<p className="text-xs md:text-sm font-semibold text-gray-600 mb-1">Número de Cadastro</p>
											<p className="text-base md:text-lg font-bold text-gray-900">{validationResult.data.id}</p>
										</div>
										<div>
											<p className="text-xs md:text-sm font-semibold text-gray-600 mb-1">Tipo de Credencial</p>
											<Badge variant="secondary" className="text-xs md:text-sm">
												{validationResult.data.tipo}
											</Badge>
										</div>
									</div>

									<Separator />

									<div>
										<p className="text-xs md:text-sm font-semibold text-gray-600 mb-1">Nome do Credenciado</p>
										<p className="text-base md:text-lg font-semibold text-gray-900">{validationResult.data.nome}</p>
									</div>

									{validationResult.data.documento && (
										<div>
											<p className="text-xs md:text-sm font-semibold text-gray-600 mb-1">Documento</p>
											<p className="text-sm md:text-base text-gray-900">{validationResult.data.documento}</p>
										</div>
									)}

									<div>
										<p className="text-xs md:text-sm font-semibold text-gray-600 mb-1">Instituição Religiosa</p>
										<p className="text-sm md:text-base text-gray-900">{validationResult.data.instituicao}</p>
									</div>

									<Separator />

									<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-gray-50 p-3 rounded-lg">
										<div>
											<p className="text-xs md:text-sm font-semibold text-gray-600">Validade</p>
											<p className="text-base md:text-lg font-bold text-gray-900">
												{formatDate(validationResult.data.validade)}
											</p>
										</div>
										{validationResult.valid ? (
											<Badge className="bg-green-600 text-white text-xs md:text-sm self-start sm:self-auto">
												<CheckCircle2 className="w-3 h-3 md:w-4 md:h-4 mr-1" />
												Dentro da Validade
											</Badge>
										) : (
											<Badge variant="destructive" className="text-xs md:text-sm self-start sm:self-auto">
												<XCircle className="w-3 h-3 md:w-4 md:h-4 mr-1" />
												Vencida
											</Badge>
										)}
									</div>
								</div>
							)}

							<Alert className={validationResult.valid ? "border-green-300 bg-green-100" : "border-yellow-300 bg-yellow-100"}>
								<AlertDescription className="text-xs md:text-sm text-gray-800">
									{validationResult.valid ? (
										<>
											<strong>Atenção:</strong> Esta credencial está válida e pode ser verificada.
											Certifique-se de que a foto e documento de identificação correspondem aos dados apresentados.
										</>
									) : (
										<>
											<strong>Importante:</strong> Esta credencial não está válida para uso.
											Entre em contato com a SEAP para regularização.
										</>
									)}
								</AlertDescription>
							</Alert>
						</CardContent>
					</Card>
				)}

				{/* Footer */}
				<div className="text-center text-xs md:text-sm text-gray-500 space-y-1 pt-4">
					<p>Governo do Estado do Pará</p>
					<p>Secretaria de Estado de Administração Penitenciária (SEAP)</p>
					<p className="font-semibold">Sistema de Validação de Credenciais de Assistência Religiosa</p>
				</div>
			</div>
		</div>
	);
}
