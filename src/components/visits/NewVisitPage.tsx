import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { PrisonVisitORM, PrisonVisitVisitStatus, type PrisonVisitModel } from "@/sdk/database/orm/orm_prison_visit";
import { ReligiousInstitutionORM, type ReligiousInstitutionModel } from "@/sdk/database/orm/orm_religious_institution";
import { useAuth } from "@/lib/auth-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, CheckCircle } from "lucide-react";

const visitSchema = z.object({
	prison_unit_name: z.string().min(3, "Nome da unidade prisional é obrigatório"),
	visit_date: z.string().min(1, "Data da visita é obrigatória"),
	visit_time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Horário inválido. Use o formato HH:MM"),
	institution_id: z.string().min(1, "Selecione uma instituição"),
	visit_status: z.number().refine((val) => val !== PrisonVisitVisitStatus.Unspecified, {
		message: "Selecione um status",
	}),
	observations: z.string().optional(),
});

type VisitFormData = z.infer<typeof visitSchema>;

export function NewVisitPage() {
	const { currentUser } = useAuth();
	const [institutions, setInstitutions] = useState<ReligiousInstitutionModel[]>([]);
	const [loading, setLoading] = useState(false);
	const [success, setSuccess] = useState(false);
	const [error, setError] = useState("");

	const form = useForm<VisitFormData>({
		resolver: zodResolver(visitSchema),
		defaultValues: {
			prison_unit_name: "",
			visit_date: "",
			visit_time: "",
			institution_id: "",
			visit_status: PrisonVisitVisitStatus.Scheduled,
			observations: "",
		},
	});

	useEffect(() => {
		loadInstitutions();
	}, []);

	const loadInstitutions = async () => {
		try {
			const orm = ReligiousInstitutionORM.getInstance();
			const data = await orm.getAllReligiousInstitution();
			setInstitutions(data);
		} catch (err) {
			console.error("Error loading institutions:", err);
		}
	};

	const onSubmit = async (data: VisitFormData) => {
		if (!currentUser) return;

		setLoading(true);
		setError("");
		setSuccess(false);

		try {
			const orm = PrisonVisitORM.getInstance();

			const newVisit: Partial<PrisonVisitModel> = {
				...data,
				observations: data.observations || null,
				created_by_user: currentUser.id,
			};

			await orm.insertPrisonVisit([newVisit as PrisonVisitModel]);

			setSuccess(true);
			form.reset();

			setTimeout(() => setSuccess(false), 5000);
		} catch (err) {
			console.error("Error creating visit:", err);
			setError("Erro ao registrar visita. Tente novamente.");
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="max-w-4xl mx-auto space-y-4 md:space-y-6">
			<div>
				<h1 className="text-2xl md:text-3xl font-bold text-gray-900">Nova Visita</h1>
				<p className="text-sm md:text-base text-gray-600 mt-1">Registre uma nova visita religiosa em unidade prisional</p>
			</div>

			{success && (
				<Alert className="bg-green-50 border-green-200">
					<CheckCircle className="h-4 w-4 text-green-600" />
					<AlertDescription className="text-green-800">
						Visita registrada com sucesso!
					</AlertDescription>
				</Alert>
			)}

			<Card className="bg-white shadow-lg">
				<CardHeader>
					<CardTitle className="text-lg md:text-xl text-gray-900">Dados da Visita</CardTitle>
					<CardDescription className="text-xs md:text-sm">Preencha as informações da visita religiosa</CardDescription>
				</CardHeader>
				<CardContent>
					<Form {...form}>
						<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 md:space-y-6">
							{error && (
								<Alert variant="destructive">
									<AlertDescription>{error}</AlertDescription>
								</Alert>
							)}

							<div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
								<FormField
									control={form.control}
									name="prison_unit_name"
									render={({ field }) => (
										<FormItem className="md:col-span-2">
											<FormLabel>Unidade Prisional</FormLabel>
											<FormControl>
												<Input placeholder="Ex: Penitenciária Estadual de São Paulo" {...field} />
											</FormControl>
											<FormMessage />
										</FormItem>
									)}
								/>

								<FormField
									control={form.control}
									name="visit_date"
									render={({ field }) => (
										<FormItem>
											<FormLabel>Data da Visita</FormLabel>
											<FormControl>
												<Input type="date" {...field} />
											</FormControl>
											<FormMessage />
										</FormItem>
									)}
								/>

								<FormField
									control={form.control}
									name="visit_time"
									render={({ field }) => (
										<FormItem>
											<FormLabel>Horário</FormLabel>
											<FormControl>
												<Input type="time" placeholder="14:00" {...field} />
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
									name="visit_status"
									render={({ field }) => (
										<FormItem>
											<FormLabel>Status</FormLabel>
											<Select onValueChange={(value) => field.onChange(Number(value))} value={String(field.value)}>
												<FormControl>
													<SelectTrigger>
														<SelectValue placeholder="Selecione o status" />
													</SelectTrigger>
												</FormControl>
												<SelectContent>
													<SelectItem value={String(PrisonVisitVisitStatus.Scheduled)}>Agendada</SelectItem>
													<SelectItem value={String(PrisonVisitVisitStatus.Confirmed)}>Confirmada</SelectItem>
													<SelectItem value={String(PrisonVisitVisitStatus.Completed)}>Concluída</SelectItem>
													<SelectItem value={String(PrisonVisitVisitStatus.Cancelled)}>Cancelada</SelectItem>
												</SelectContent>
											</Select>
											<FormMessage />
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
													placeholder="Observações sobre a visita..."
													className="min-h-[100px]"
													{...field}
												/>
											</FormControl>
											<FormMessage />
										</FormItem>
									)}
								/>
							</div>

							<div className="flex flex-col sm:flex-row sm:justify-end gap-3 md:gap-4">
								<Button
									type="button"
									variant="outline"
									onClick={() => form.reset()}
									disabled={loading}
									className="w-full sm:w-auto"
								>
									Limpar
								</Button>
								<Button type="submit" disabled={loading} className="bg-[#1e3a8a] hover:bg-[#1e3a8a]/90 w-full sm:w-auto">
									{loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
									Registrar Visita
								</Button>
							</div>
						</form>
					</Form>
				</CardContent>
			</Card>
		</div>
	);
}
