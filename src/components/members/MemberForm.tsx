import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { AuthorizedReligiousMemberORM, AuthorizedReligiousMemberMemberRole, type AuthorizedReligiousMemberModel } from "@/sdk/database/orm/orm_authorized_religious_member";
import { type ReligiousInstitutionModel } from "@/sdk/database/orm/orm_religious_institution";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Upload, X } from "lucide-react";
import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";

const memberSchema = z.object({
	full_name: z.string().min(3, "Nome completo é obrigatório"),
	cpf: z.string().regex(/^\d{3}\.\d{3}\.\d{3}-\d{2}$/, "CPF inválido. Use o formato XXX.XXX.XXX-XX"),
	phone: z.string().optional(),
	email: z.string().email("Email inválido").optional().or(z.literal("")),
	institution_id: z.string().min(1, "Selecione uma instituição"),
	prison_unit_name: z.string().min(3, "Nome da unidade prisional é obrigatório"),
	member_role: z.number().refine((val) => val !== AuthorizedReligiousMemberMemberRole.Unspecified, {
		message: "Selecione um perfil",
	}),
	authorization_date: z.string().min(1, "Data de autorização é obrigatória"),
	is_active: z.boolean(),
	observations: z.string().optional(),
});

type MemberFormData = z.infer<typeof memberSchema>;

interface MemberFormProps {
	onSuccess: () => void;
	editingMember?: AuthorizedReligiousMemberModel | null;
	onCancel?: () => void;
	institutions: ReligiousInstitutionModel[];
}

export function MemberForm({ onSuccess, editingMember, onCancel, institutions }: MemberFormProps) {
	const { currentUser } = useAuth();
	const [error, setError] = useState("");
	const [isLoading, setIsLoading] = useState(false);
	const [photoPreview, setPhotoPreview] = useState<string | null>(editingMember?.photo_url || null);
	const [photoFile, setPhotoFile] = useState<File | null>(null);

	const formatCPFForDisplay = (cpf: string) => {
		const numbers = cpf.replace(/\D/g, "");
		if (numbers.length !== 11) return cpf;
		return `${numbers.slice(0, 3)}.${numbers.slice(3, 6)}.${numbers.slice(6, 9)}-${numbers.slice(9, 11)}`;
	};

	const form = useForm<MemberFormData>({
		resolver: zodResolver(memberSchema),
		defaultValues: editingMember ? {
			full_name: editingMember.full_name,
			cpf: formatCPFForDisplay(editingMember.cpf),
			phone: editingMember.phone || "",
			email: editingMember.email || "",
			institution_id: editingMember.institution_id,
			prison_unit_name: editingMember.prison_unit_name,
			member_role: editingMember.member_role,
			authorization_date: editingMember.authorization_date,
			is_active: editingMember.is_active,
			observations: editingMember.observations || "",
		} : {
			full_name: "",
			cpf: "",
			phone: "",
			email: "",
			institution_id: "",
			prison_unit_name: "",
			member_role: AuthorizedReligiousMemberMemberRole.Unspecified,
			authorization_date: "",
			is_active: true,
			observations: "",
		},
	});

	const formatCPF = (value: string) => {
		const numbers = value.replace(/\D/g, "");
		if (numbers.length <= 3) return numbers;
		if (numbers.length <= 6) return `${numbers.slice(0, 3)}.${numbers.slice(3)}`;
		if (numbers.length <= 9) return `${numbers.slice(0, 3)}.${numbers.slice(3, 6)}.${numbers.slice(6)}`;
		return `${numbers.slice(0, 3)}.${numbers.slice(3, 6)}.${numbers.slice(6, 9)}-${numbers.slice(9, 11)}`;
	};

	const formatPhone = (value: string) => {
		const numbers = value.replace(/\D/g, "");
		if (numbers.length <= 2) return numbers;
		if (numbers.length <= 6) return `(${numbers.slice(0, 2)}) ${numbers.slice(2)}`;
		if (numbers.length <= 10) return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 6)}-${numbers.slice(6)}`;
		return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7, 11)}`;
	};

	const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;

		if (!file.type.startsWith("image/")) {
			setError("Por favor, selecione apenas imagens");
			return;
		}

		if (file.size > 5 * 1024 * 1024) {
			setError("A imagem deve ter no máximo 5MB");
			return;
		}

		setPhotoFile(file);

		const reader = new FileReader();
		reader.onloadend = () => {
			setPhotoPreview(reader.result as string);
		};
		reader.readAsDataURL(file);
	};

	const handleRemovePhoto = () => {
		setPhotoFile(null);
		setPhotoPreview(null);
	};

	const onSubmit = async (data: MemberFormData) => {
		if (!currentUser) return;

		setIsLoading(true);
		setError("");

		try {
			const orm = AuthorizedReligiousMemberORM.getInstance();

			let photoUrl = editingMember?.photo_url || null;
			if (photoFile) {
				photoUrl = photoPreview;
			}

			const cpfOnlyNumbers = data.cpf.replace(/\D/g, "");

			if (editingMember) {
				const updatedMember: AuthorizedReligiousMemberModel = {
					...editingMember,
					full_name: data.full_name,
					cpf: cpfOnlyNumbers,
					phone: data.phone || null,
					email: data.email || null,
					institution_id: data.institution_id,
					prison_unit_name: data.prison_unit_name,
					member_role: data.member_role,
					authorization_date: data.authorization_date,
					is_active: data.is_active,
					observations: data.observations || null,
					photo_url: photoUrl,
				};
				await orm.setAuthorizedReligiousMemberById(editingMember.id, updatedMember);
			} else {
				const newMember = {
					id: "",
					data_creator: "",
					data_updater: "",
					create_time: "",
					update_time: "",
					full_name: data.full_name,
					cpf: cpfOnlyNumbers,
					phone: data.phone || null,
					email: data.email || null,
					institution_id: data.institution_id,
					prison_unit_name: data.prison_unit_name,
					member_role: data.member_role,
					authorization_date: data.authorization_date,
					is_active: data.is_active,
					photo_url: photoUrl,
					observations: data.observations || null,
					created_by_user: currentUser.id,
				} as AuthorizedReligiousMemberModel;

				await orm.insertAuthorizedReligiousMember([newMember]);
			}

			form.reset();
			onSuccess();
		} catch (err) {
			console.error("Error saving member:", err);
			const errorMessage = err instanceof Error ? err.message : String(err);
			console.error("Error details:", errorMessage);
			setError(`Erro ao salvar membro: ${errorMessage}`);
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
				{error && (
					<Alert variant="destructive">
						<AlertDescription>{error}</AlertDescription>
					</Alert>
				)}

				<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
					<FormField
						control={form.control}
						name="full_name"
						render={({ field }) => (
							<FormItem className="md:col-span-2">
								<FormLabel>Nome Completo</FormLabel>
								<FormControl>
									<Input placeholder="João da Silva" {...field} />
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name="cpf"
						render={({ field }) => (
							<FormItem>
								<FormLabel>CPF</FormLabel>
								<FormControl>
									<Input
										placeholder="000.000.000-00"
										{...field}
										onChange={(e) => field.onChange(formatCPF(e.target.value))}
										maxLength={14}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name="authorization_date"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Data de Autorização</FormLabel>
								<FormControl>
									<Input type="date" {...field} />
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name="phone"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Telefone (Opcional)</FormLabel>
								<FormControl>
									<Input
										placeholder="(00) 00000-0000"
										{...field}
										onChange={(e) => field.onChange(formatPhone(e.target.value))}
										maxLength={15}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name="email"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Email (Opcional)</FormLabel>
								<FormControl>
									<Input type="email" placeholder="email@exemplo.com" {...field} />
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name="institution_id"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Instituição Religiosa</FormLabel>
								<Select onValueChange={field.onChange} value={field.value}>
									<FormControl>
										<SelectTrigger>
											<SelectValue placeholder="Selecione a instituição" />
										</SelectTrigger>
									</FormControl>
									<SelectContent>
										{institutions.map((inst) => (
											<SelectItem key={inst.id} value={inst.id}>
												{inst.institution_name}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
								<FormMessage />
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name="prison_unit_name"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Unidade Prisional Autorizada</FormLabel>
								<FormControl>
									<Input placeholder="Ex: Penitenciária Estadual" {...field} />
								</FormControl>
								<FormDescription>Unidade onde o membro está autorizado a visitar</FormDescription>
								<FormMessage />
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name="member_role"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Perfil do Membro</FormLabel>
								<Select onValueChange={(value) => field.onChange(Number(value))} value={String(field.value)}>
									<FormControl>
										<SelectTrigger>
											<SelectValue placeholder="Selecione o perfil" />
										</SelectTrigger>
									</FormControl>
									<SelectContent>
										<SelectItem value={String(AuthorizedReligiousMemberMemberRole.Coordinator)}>Coordenador</SelectItem>
										<SelectItem value={String(AuthorizedReligiousMemberMemberRole.Supervisor)}>Supervisor</SelectItem>
										<SelectItem value={String(AuthorizedReligiousMemberMemberRole.Member)}>Membro</SelectItem>
									</SelectContent>
								</Select>
								<FormDescription>Define o nível de responsabilidade nas visitas</FormDescription>
								<FormMessage />
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name="is_active"
						render={({ field }) => (
							<FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4 md:col-span-2">
								<FormControl>
									<Checkbox
										checked={field.value}
										onCheckedChange={field.onChange}
									/>
								</FormControl>
								<div className="space-y-1 leading-none">
									<FormLabel>Membro Ativo</FormLabel>
									<FormDescription>
										Apenas membros ativos estão autorizados a realizar visitas
									</FormDescription>
								</div>
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name="observations"
						render={({ field }) => (
							<FormItem className="md:col-span-2">
								<FormLabel>Observações (opcional)</FormLabel>
								<FormControl>
									<Textarea
										placeholder="Observações sobre o membro..."
										className="min-h-[80px]"
										{...field}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

					<div className="md:col-span-2 border rounded-lg p-4">
						<FormLabel>Foto 3x4 (opcional)</FormLabel>
						<FormDescription className="mb-4">
							Foto do membro para a credencial. Máximo 5MB.
						</FormDescription>

						{photoPreview ? (
							<div className="flex items-start gap-4">
								<div className="relative">
									<img
										src={photoPreview}
										alt="Foto do membro"
										className="w-32 h-40 object-cover rounded border-2 border-gray-200"
									/>
									<Button
										type="button"
										variant="destructive"
										size="icon"
										className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
										onClick={handleRemovePhoto}
									>
										<X className="h-4 w-4" />
									</Button>
								</div>
								<div className="flex-1">
									<p className="text-sm text-gray-600">
										Foto carregada com sucesso. Clique no X para remover.
									</p>
								</div>
							</div>
						) : (
							<div>
								<label
									htmlFor="photo-upload"
									className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-[#1e3a8a] hover:bg-gray-50 transition-colors"
								>
									<div className="flex flex-col items-center justify-center pt-5 pb-6">
										<Upload className="w-10 h-10 mb-3 text-gray-400" />
										<p className="mb-2 text-sm text-gray-500">
											<span className="font-semibold">Clique para fazer upload</span> ou arraste a imagem
										</p>
										<p className="text-xs text-gray-500">PNG, JPG ou JPEG (MAX. 5MB)</p>
									</div>
									<Input
										id="photo-upload"
										type="file"
										className="hidden"
										accept="image/png,image/jpeg,image/jpg"
										onChange={handlePhotoChange}
									/>
								</label>
							</div>
						)}
					</div>
				</div>

				<div className="flex justify-end gap-4">
					{onCancel && (
						<Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
							Cancelar
						</Button>
					)}
					<Button type="submit" disabled={isLoading} className="bg-[#1e3a8a] hover:bg-[#1e3a8a]/90">
						{isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
						{editingMember ? "Salvar Alterações" : "Cadastrar Membro"}
					</Button>
				</div>
			</form>
		</Form>
	);
}
