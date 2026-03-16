import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { RecurringVisitScheduleORM, RecurringVisitScheduleRecurrenceType, type RecurringVisitScheduleModel } from "@/sdk/database/orm/orm_recurring_visit_schedule";
import { type ReligiousInstitutionModel } from "@/sdk/database/orm/orm_religious_institution";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";

const scheduleSchema = z.object({
	schedule_name: z.string().min(3, "Nome do cronograma é obrigatório"),
	institution_id: z.string().min(1, "Selecione uma instituição"),
	prison_unit_name: z.string().min(3, "Nome da unidade prisional é obrigatório"),
	recurrence_type: z.number().refine((val) => val !== RecurringVisitScheduleRecurrenceType.Unspecified, {
		message: "Selecione o tipo de recorrência",
	}),
	day_of_week: z.number().optional(),
	day_of_month: z.number().optional(),
	month: z.number().optional(),
	visit_time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Horário inválido. Use o formato HH:MM"),
	is_active: z.boolean(),
	start_date: z.string().min(1, "Data de início é obrigatória"),
	end_date: z.string().optional(),
	observations: z.string().optional(),
});

type ScheduleFormData = z.infer<typeof scheduleSchema>;

interface ScheduleFormProps {
	onSuccess: () => void;
	editingSchedule?: RecurringVisitScheduleModel | null;
	onCancel?: () => void;
	institutions: ReligiousInstitutionModel[];
}

export function ScheduleForm({ onSuccess, editingSchedule, onCancel, institutions }: ScheduleFormProps) {
	const { currentUser } = useAuth();
	const [error, setError] = useState("");
	const [isLoading, setIsLoading] = useState(false);

	const form = useForm<ScheduleFormData>({
		resolver: zodResolver(scheduleSchema),
		defaultValues: editingSchedule ? {
			schedule_name: editingSchedule.schedule_name,
			institution_id: editingSchedule.institution_id,
			prison_unit_name: editingSchedule.prison_unit_name,
			recurrence_type: editingSchedule.recurrence_type,
			day_of_week: editingSchedule.day_of_week || undefined,
			day_of_month: editingSchedule.day_of_month || undefined,
			month: editingSchedule.month || undefined,
			visit_time: editingSchedule.visit_time,
			is_active: editingSchedule.is_active,
			start_date: editingSchedule.start_date,
			end_date: editingSchedule.end_date || "",
			observations: editingSchedule.observations || "",
		} : {
			schedule_name: "",
			institution_id: "",
			prison_unit_name: "",
			recurrence_type: RecurringVisitScheduleRecurrenceType.Unspecified,
			visit_time: "",
			is_active: true,
			start_date: "",
			end_date: "",
			observations: "",
		},
	});

	const recurrenceType = form.watch("recurrence_type");

	const onSubmit = async (data: ScheduleFormData) => {
		if (!currentUser) return;

		setIsLoading(true);
		setError("");

		try {
			const orm = RecurringVisitScheduleORM.getInstance();

			const scheduleData: Partial<RecurringVisitScheduleModel> = {
				...data,
				day_of_week: data.day_of_week ?? null,
				day_of_month: data.day_of_month ?? null,
				month: data.month ?? null,
				end_date: data.end_date || null,
				observations: data.observations || null,
				created_by_user: currentUser.id,
			};

			if (editingSchedule) {
				const updatedSchedule: RecurringVisitScheduleModel = {
					...editingSchedule,
					...scheduleData,
				};
				await orm.setRecurringVisitScheduleById(editingSchedule.id, updatedSchedule);
			} else {
				await orm.insertRecurringVisitSchedule([scheduleData as RecurringVisitScheduleModel]);
			}

			form.reset();
			onSuccess();
		} catch (err) {
			console.error("Error saving schedule:", err);
			setError("Erro ao salvar cronograma. Tente novamente.");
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
						name="schedule_name"
						render={({ field }) => (
							<FormItem className="md:col-span-2">
								<FormLabel>Nome do Cronograma</FormLabel>
								<FormControl>
									<Input placeholder="Ex: Visitas Semanais - Igreja Batista" {...field} />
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
								<FormLabel>Unidade Prisional</FormLabel>
								<FormControl>
									<Input placeholder="Ex: Penitenciária Estadual" {...field} />
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name="recurrence_type"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Tipo de Recorrência</FormLabel>
								<Select onValueChange={(value) => field.onChange(Number(value))} value={String(field.value)}>
									<FormControl>
										<SelectTrigger>
											<SelectValue placeholder="Selecione o tipo" />
										</SelectTrigger>
									</FormControl>
									<SelectContent>
										<SelectItem value={String(RecurringVisitScheduleRecurrenceType.Weekly)}>Semanal</SelectItem>
										<SelectItem value={String(RecurringVisitScheduleRecurrenceType.Monthly)}>Mensal</SelectItem>
										<SelectItem value={String(RecurringVisitScheduleRecurrenceType.Yearly)}>Anual</SelectItem>
									</SelectContent>
								</Select>
								<FormMessage />
							</FormItem>
						)}
					/>

					{recurrenceType === RecurringVisitScheduleRecurrenceType.Weekly && (
						<FormField
							control={form.control}
							name="day_of_week"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Dia da Semana</FormLabel>
									<Select onValueChange={(value) => field.onChange(Number(value))} value={String(field.value || "")}>
										<FormControl>
											<SelectTrigger>
												<SelectValue placeholder="Selecione o dia" />
											</SelectTrigger>
										</FormControl>
										<SelectContent>
											<SelectItem value="0">Domingo</SelectItem>
											<SelectItem value="1">Segunda-feira</SelectItem>
											<SelectItem value="2">Terça-feira</SelectItem>
											<SelectItem value="3">Quarta-feira</SelectItem>
											<SelectItem value="4">Quinta-feira</SelectItem>
											<SelectItem value="5">Sexta-feira</SelectItem>
											<SelectItem value="6">Sábado</SelectItem>
										</SelectContent>
									</Select>
									<FormMessage />
								</FormItem>
							)}
						/>
					)}

					{recurrenceType === RecurringVisitScheduleRecurrenceType.Monthly && (
						<FormField
							control={form.control}
							name="day_of_month"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Dia do Mês</FormLabel>
									<FormControl>
										<Input
											type="number"
											min="1"
											max="31"
											placeholder="1-31"
											{...field}
											onChange={(e) => field.onChange(Number(e.target.value))}
											value={field.value || ""}
										/>
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>
					)}

					{recurrenceType === RecurringVisitScheduleRecurrenceType.Yearly && (
						<>
							<FormField
								control={form.control}
								name="day_of_month"
								render={({ field }) => (
									<FormItem>
										<FormLabel>Dia</FormLabel>
										<FormControl>
											<Input
												type="number"
												min="1"
												max="31"
												placeholder="1-31"
												{...field}
												onChange={(e) => field.onChange(Number(e.target.value))}
												value={field.value || ""}
											/>
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
							<FormField
								control={form.control}
								name="month"
								render={({ field }) => (
									<FormItem>
										<FormLabel>Mês</FormLabel>
										<Select onValueChange={(value) => field.onChange(Number(value))} value={String(field.value || "")}>
											<FormControl>
												<SelectTrigger>
													<SelectValue placeholder="Selecione o mês" />
												</SelectTrigger>
											</FormControl>
											<SelectContent>
												<SelectItem value="1">Janeiro</SelectItem>
												<SelectItem value="2">Fevereiro</SelectItem>
												<SelectItem value="3">Março</SelectItem>
												<SelectItem value="4">Abril</SelectItem>
												<SelectItem value="5">Maio</SelectItem>
												<SelectItem value="6">Junho</SelectItem>
												<SelectItem value="7">Julho</SelectItem>
												<SelectItem value="8">Agosto</SelectItem>
												<SelectItem value="9">Setembro</SelectItem>
												<SelectItem value="10">Outubro</SelectItem>
												<SelectItem value="11">Novembro</SelectItem>
												<SelectItem value="12">Dezembro</SelectItem>
											</SelectContent>
										</Select>
										<FormMessage />
									</FormItem>
								)}
							/>
						</>
					)}

					<FormField
						control={form.control}
						name="visit_time"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Horário da Visita</FormLabel>
								<FormControl>
									<Input type="time" {...field} />
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name="start_date"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Data de Início</FormLabel>
								<FormControl>
									<Input type="date" {...field} />
								</FormControl>
								<FormDescription>Quando o cronograma deve começar</FormDescription>
								<FormMessage />
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name="end_date"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Data de Término (Opcional)</FormLabel>
								<FormControl>
									<Input type="date" {...field} />
								</FormControl>
								<FormDescription>Deixe vazio para cronograma indefinido</FormDescription>
								<FormMessage />
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name="is_active"
						render={({ field }) => (
							<FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
								<FormControl>
									<Checkbox
										checked={field.value}
										onCheckedChange={field.onChange}
									/>
								</FormControl>
								<div className="space-y-1 leading-none">
									<FormLabel>Cronograma Ativo</FormLabel>
									<FormDescription>
										Apenas cronogramas ativos geram visitas automaticamente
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
										placeholder="Observações sobre o cronograma..."
										className="min-h-[80px]"
										{...field}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
				</div>

				<div className="flex justify-end gap-4">
					{onCancel && (
						<Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
							Cancelar
						</Button>
					)}
					<Button type="submit" disabled={isLoading} className="bg-[#1e3a8a] hover:bg-[#1e3a8a]/90">
						{isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
						{editingSchedule ? "Salvar Alterações" : "Criar Cronograma"}
					</Button>
				</div>
			</form>
		</Form>
	);
}
