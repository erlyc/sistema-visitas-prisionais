import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { ReligiousInstitutionORM, ReligiousInstitutionInstitutionType, type ReligiousInstitutionModel } from "@/sdk/database/orm/orm_religious_institution";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2 } from "lucide-react";
import { useState } from "react";

const institutionSchema = z.object({
	institution_name: z.string().min(3, "Nome deve ter pelo menos 3 caracteres"),
	cnpj: z.string().regex(/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/, "CNPJ inválido. Use o formato XX.XXX.XXX/XXXX-XX"),
	religious_leader_name: z.string().min(3, "Nome do líder deve ter pelo menos 3 caracteres"),
	institution_type: z.number().refine((val) => val !== ReligiousInstitutionInstitutionType.Unspecified, {
		message: "Selecione um tipo de instituição",
	}),
	address_street: z.string().min(3, "Rua é obrigatória"),
	address_number: z.string().min(1, "Número é obrigatório"),
	address_complement: z.string().optional(),
	address_neighborhood: z.string().min(3, "Bairro é obrigatório"),
	address_city: z.string().min(3, "Cidade é obrigatória"),
	address_state: z.string().length(2, "Estado deve ter 2 caracteres (UF)"),
	address_zip_code: z.string().regex(/^\d{5}-\d{3}$/, "CEP inválido. Use o formato XXXXX-XXX"),
});

type InstitutionFormData = z.infer<typeof institutionSchema>;

interface InstitutionFormProps {
	onSuccess: () => void;
	editingInstitution?: ReligiousInstitutionModel | null;
	onCancel?: () => void;
}

export function InstitutionForm({ onSuccess, editingInstitution, onCancel }: InstitutionFormProps) {
	const { currentUser } = useAuth();
	const [error, setError] = useState<string>("");
	const [isLoading, setIsLoading] = useState(false);

	const form = useForm<InstitutionFormData>({
		resolver: zodResolver(institutionSchema),
		defaultValues: editingInstitution ? {
			institution_name: editingInstitution.institution_name,
			cnpj: editingInstitution.cnpj,
			religious_leader_name: editingInstitution.religious_leader_name,
			institution_type: editingInstitution.institution_type,
			address_street: editingInstitution.address_street,
			address_number: editingInstitution.address_number,
			address_complement: editingInstitution.address_complement || "",
			address_neighborhood: editingInstitution.address_neighborhood,
			address_city: editingInstitution.address_city,
			address_state: editingInstitution.address_state,
			address_zip_code: editingInstitution.address_zip_code,
		} : {
			institution_name: "",
			cnpj: "",
			religious_leader_name: "",
			institution_type: ReligiousInstitutionInstitutionType.Unspecified,
			address_street: "",
			address_number: "",
			address_complement: "",
			address_neighborhood: "",
			address_city: "",
			address_state: "",
			address_zip_code: "",
		},
	});

	const onSubmit = async (data: InstitutionFormData) => {
		if (!currentUser) return;

		setIsLoading(true);
		setError("");

		try {
			const orm = ReligiousInstitutionORM.getInstance();

			if (editingInstitution) {
				const updatedInstitution: ReligiousInstitutionModel = {
					...editingInstitution,
					...data,
					address_complement: data.address_complement || null,
				};
				await orm.setReligiousInstitutionById(editingInstitution.id, updatedInstitution);
			} else {
				const newInstitution: Partial<ReligiousInstitutionModel> = {
					...data,
					address_complement: data.address_complement || null,
					user_id: currentUser.id,
				};
				await orm.insertReligiousInstitution([newInstitution as ReligiousInstitutionModel]);
			}

			form.reset();
			onSuccess();
		} catch (err) {
			console.error("Error saving institution:", err);
			setError("Erro ao salvar instituição. Verifique se o CNPJ já não está cadastrado.");
		} finally {
			setIsLoading(false);
		}
	};

	const formatCNPJ = (value: string) => {
		const numbers = value.replace(/\D/g, "");
		if (numbers.length <= 2) return numbers;
		if (numbers.length <= 5) return `${numbers.slice(0, 2)}.${numbers.slice(2)}`;
		if (numbers.length <= 8) return `${numbers.slice(0, 2)}.${numbers.slice(2, 5)}.${numbers.slice(5)}`;
		if (numbers.length <= 12) return `${numbers.slice(0, 2)}.${numbers.slice(2, 5)}.${numbers.slice(5, 8)}/${numbers.slice(8)}`;
		return `${numbers.slice(0, 2)}.${numbers.slice(2, 5)}.${numbers.slice(5, 8)}/${numbers.slice(8, 12)}-${numbers.slice(12, 14)}`;
	};

	const formatCEP = (value: string) => {
		const numbers = value.replace(/\D/g, "");
		if (numbers.length <= 5) return numbers;
		return `${numbers.slice(0, 5)}-${numbers.slice(5, 8)}`;
	};

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
				{error && (
					<Alert variant="destructive">
						<AlertDescription>{error}</AlertDescription>
					</Alert>
				)}

				<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
					<FormField
						control={form.control}
						name="institution_name"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Nome da Instituição</FormLabel>
								<FormControl>
									<Input placeholder="Igreja Batista Central" {...field} />
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name="cnpj"
						render={({ field }) => (
							<FormItem>
								<FormLabel>CNPJ</FormLabel>
								<FormControl>
									<Input
										placeholder="00.000.000/0000-00"
										{...field}
										onChange={(e) => field.onChange(formatCNPJ(e.target.value))}
										maxLength={18}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name="religious_leader_name"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Nome do Líder Religioso</FormLabel>
								<FormControl>
									<Input placeholder="Padre João Silva" {...field} />
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name="institution_type"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Tipo de Instituição</FormLabel>
								<Select onValueChange={(value) => field.onChange(Number(value))} value={String(field.value)}>
									<FormControl>
										<SelectTrigger>
											<SelectValue placeholder="Selecione o tipo" />
										</SelectTrigger>
									</FormControl>
									<SelectContent>
										<SelectItem value={String(ReligiousInstitutionInstitutionType.Church)}>Igreja</SelectItem>
										<SelectItem value={String(ReligiousInstitutionInstitutionType.Temple)}>Templo</SelectItem>
										<SelectItem value={String(ReligiousInstitutionInstitutionType.Mosque)}>Mesquita</SelectItem>
										<SelectItem value={String(ReligiousInstitutionInstitutionType.Synagogue)}>Sinagoga</SelectItem>
										<SelectItem value={String(ReligiousInstitutionInstitutionType.Other)}>Outro</SelectItem>
									</SelectContent>
								</Select>
								<FormMessage />
							</FormItem>
						)}
					/>
				</div>

				<div className="space-y-4">
					<h3 className="text-lg font-semibold">Endereço</h3>

					<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
						<FormField
							control={form.control}
							name="address_street"
							render={({ field }) => (
								<FormItem className="md:col-span-2">
									<FormLabel>Rua</FormLabel>
									<FormControl>
										<Input placeholder="Rua das Flores" {...field} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

						<FormField
							control={form.control}
							name="address_number"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Número</FormLabel>
									<FormControl>
										<Input placeholder="123" {...field} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>
					</div>

					<FormField
						control={form.control}
						name="address_complement"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Complemento (opcional)</FormLabel>
								<FormControl>
									<Input placeholder="Sala 10" {...field} />
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

					<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
						<FormField
							control={form.control}
							name="address_neighborhood"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Bairro</FormLabel>
									<FormControl>
										<Input placeholder="Centro" {...field} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

						<FormField
							control={form.control}
							name="address_city"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Cidade</FormLabel>
									<FormControl>
										<Input placeholder="São Paulo" {...field} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

						<FormField
							control={form.control}
							name="address_state"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Estado (UF)</FormLabel>
									<FormControl>
										<Input placeholder="SP" {...field} maxLength={2} onChange={(e) => field.onChange(e.target.value.toUpperCase())} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

						<FormField
							control={form.control}
							name="address_zip_code"
							render={({ field }) => (
								<FormItem>
									<FormLabel>CEP</FormLabel>
									<FormControl>
										<Input
											placeholder="00000-000"
											{...field}
											onChange={(e) => field.onChange(formatCEP(e.target.value))}
											maxLength={9}
										/>
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>
					</div>
				</div>

				<div className="flex gap-2 justify-end">
					{onCancel && (
						<Button type="button" variant="outline" onClick={onCancel}>
							Cancelar
						</Button>
					)}
					<Button type="submit" disabled={isLoading}>
						{isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
						{editingInstitution ? "Salvar Alterações" : "Cadastrar"}
					</Button>
				</div>
			</form>
		</Form>
	);
}
