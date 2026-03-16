import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { RecurringVisitScheduleORM, RecurringVisitScheduleRecurrenceType, type RecurringVisitScheduleModel } from "@/sdk/database/orm/orm_recurring_visit_schedule";
import { ReligiousInstitutionORM, type ReligiousInstitutionModel } from "@/sdk/database/orm/orm_religious_institution";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Edit, Trash2, Calendar, Clock, ToggleLeft, ToggleRight, Zap } from "lucide-react";
import { ScheduleForm } from "./ScheduleForm";
import { VisitGenerator } from "@/lib/visit-generator";

export function RecurringSchedulesPage() {
	const { isAdmin, currentUser } = useAuth();
	const [schedules, setSchedules] = useState<RecurringVisitScheduleModel[]>([]);
	const [institutions, setInstitutions] = useState<ReligiousInstitutionModel[]>([]);
	const [loading, setLoading] = useState(true);
	const [isFormOpen, setIsFormOpen] = useState(false);
	const [editingSchedule, setEditingSchedule] = useState<RecurringVisitScheduleModel | null>(null);
	const [isGenerating, setIsGenerating] = useState(false);

	useEffect(() => {
		loadData();
	}, []);

	const loadData = async () => {
		setLoading(true);
		try {
			const scheduleORM = RecurringVisitScheduleORM.getInstance();
			const instORM = ReligiousInstitutionORM.getInstance();

			const [schedulesData, institutionsData] = await Promise.all([
				scheduleORM.getAllRecurringVisitSchedule(),
				instORM.getAllReligiousInstitution(),
			]);

			setSchedules(schedulesData);
			setInstitutions(institutionsData);
		} catch (error) {
			console.error("Error loading data:", error);
		} finally {
			setLoading(false);
		}
	};

	const getInstitutionName = (institutionId: string) => {
		const institution = institutions.find(i => i.id === institutionId);
		return institution?.institution_name || "Desconhecida";
	};

	const getRecurrenceLabel = (schedule: RecurringVisitScheduleModel) => {
		switch (schedule.recurrence_type) {
			case RecurringVisitScheduleRecurrenceType.Weekly:
				const days = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
				return `Semanal - ${days[schedule.day_of_week || 0]}`;
			case RecurringVisitScheduleRecurrenceType.Monthly:
				return `Mensal - Dia ${schedule.day_of_month}`;
			case RecurringVisitScheduleRecurrenceType.Yearly:
				const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
				return `Anual - ${schedule.day_of_month}/${months[(schedule.month || 1) - 1]}`;
			default:
				return "Não especificado";
		}
	};

	const handleToggleActive = async (schedule: RecurringVisitScheduleModel) => {
		try {
			const orm = RecurringVisitScheduleORM.getInstance();
			const updatedSchedule = { ...schedule, is_active: !schedule.is_active };
			await orm.setRecurringVisitScheduleById(schedule.id, updatedSchedule);
			loadData();
		} catch (error) {
			console.error("Error toggling schedule:", error);
			alert("Erro ao alterar status do cronograma");
		}
	};

	const handleEdit = (schedule: RecurringVisitScheduleModel) => {
		setEditingSchedule(schedule);
		setIsFormOpen(true);
	};

	const handleDelete = async (scheduleId: string) => {
		if (!window.confirm("Tem certeza que deseja excluir este cronograma?")) {
			return;
		}

		try {
			const orm = RecurringVisitScheduleORM.getInstance();
			await orm.deleteRecurringVisitScheduleByIDs([scheduleId]);
			loadData();
		} catch (error) {
			console.error("Error deleting schedule:", error);
			alert("Erro ao excluir cronograma");
		}
	};

	const handleFormSuccess = () => {
		setIsFormOpen(false);
		setEditingSchedule(null);
		loadData();
	};

	const handleCloseDialog = () => {
		setIsFormOpen(false);
		setEditingSchedule(null);
	};

	const handleGenerateVisits = async () => {
		if (!window.confirm("Deseja gerar visitas para o próximo mês a partir dos cronogramas ativos?")) {
			return;
		}

		setIsGenerating(true);
		try {
			const count = await VisitGenerator.generateNextMonthVisits();
			alert(`${count} visita(s) gerada(s) com sucesso!`);
		} catch (error) {
			console.error("Error generating visits:", error);
			alert("Erro ao gerar visitas. Tente novamente.");
		} finally {
			setIsGenerating(false);
		}
	};

	if (loading) {
		return <div className="text-center py-12">Carregando cronogramas...</div>;
	}

	return (
		<div className="space-y-6">
			<div className="flex justify-between items-center">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Cronogramas Recorrentes</h1>
					<p className="text-gray-600 mt-1">Gerencie cronogramas fixos de visitas (semanal, mensal, anual)</p>
				</div>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
				<Card className="bg-white shadow-md border-l-4 border-l-[#1e3a8a]">
					<CardContent className="pt-6">
						<div className="text-2xl font-bold text-[#1e3a8a]">{schedules.length}</div>
						<p className="text-sm text-gray-600 mt-1">Total de Cronogramas</p>
					</CardContent>
				</Card>
				<Card className="bg-white shadow-md border-l-4 border-l-green-500">
					<CardContent className="pt-6">
						<div className="text-2xl font-bold text-green-600">
							{schedules.filter(s => s.is_active).length}
						</div>
						<p className="text-sm text-gray-600 mt-1">Ativos</p>
					</CardContent>
				</Card>
				<Card className="bg-white shadow-md border-l-4 border-l-gray-500">
					<CardContent className="pt-6">
						<div className="text-2xl font-bold text-gray-600">
							{schedules.filter(s => !s.is_active).length}
						</div>
						<p className="text-sm text-gray-600 mt-1">Inativos</p>
					</CardContent>
				</Card>
			</div>

			<div className="mb-6 flex gap-4">
				<Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
					<DialogTrigger asChild>
						<Button
							onClick={() => {
								setEditingSchedule(null);
								setIsFormOpen(true);
							}}
							className="bg-[#1e3a8a] hover:bg-[#1e3a8a]/90"
						>
							<Plus className="mr-2 h-4 w-4" />
							Novo Cronograma
						</Button>
					</DialogTrigger>
					<DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
						<DialogHeader>
							<DialogTitle>
								{editingSchedule ? "Editar Cronograma" : "Criar Novo Cronograma"}
							</DialogTitle>
						</DialogHeader>
						<ScheduleForm
							onSuccess={handleFormSuccess}
							editingSchedule={editingSchedule}
							onCancel={handleCloseDialog}
							institutions={institutions}
						/>
					</DialogContent>
				</Dialog>

				<Button
					onClick={handleGenerateVisits}
					disabled={isGenerating || schedules.filter(s => s.is_active).length === 0}
					variant="outline"
					className="border-green-600 text-green-600 hover:bg-green-50"
				>
					<Zap className="mr-2 h-4 w-4" />
					{isGenerating ? "Gerando..." : "Gerar Visitas do Próximo Mês"}
				</Button>
			</div>

			<Card className="bg-white shadow-lg">
				<CardHeader>
					<CardTitle className="text-xl flex items-center gap-2">
						<Calendar className="h-5 w-5" />
						Cronogramas Cadastrados
					</CardTitle>
					<CardDescription>{schedules.length} cronograma(s) cadastrado(s)</CardDescription>
				</CardHeader>
				<CardContent>
					{schedules.length === 0 ? (
						<div className="text-center py-12 text-gray-500">
							Nenhum cronograma cadastrado ainda
						</div>
					) : (
						<div className="rounded-md border overflow-x-auto">
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Nome</TableHead>
										<TableHead>Instituição</TableHead>
										<TableHead>Unidade</TableHead>
										<TableHead>Recorrência</TableHead>
										<TableHead>Horário</TableHead>
										<TableHead>Período</TableHead>
										<TableHead>Status</TableHead>
										<TableHead className="text-right">Ações</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{schedules.map((schedule) => (
										<TableRow key={schedule.id}>
											<TableCell className="font-medium">{schedule.schedule_name}</TableCell>
											<TableCell>{getInstitutionName(schedule.institution_id)}</TableCell>
											<TableCell>{schedule.prison_unit_name}</TableCell>
											<TableCell>{getRecurrenceLabel(schedule)}</TableCell>
											<TableCell>
												<div className="flex items-center gap-1">
													<Clock className="h-4 w-4" />
													{schedule.visit_time}
												</div>
											</TableCell>
											<TableCell>
												<div className="text-sm">
													<div>{new Date(schedule.start_date).toLocaleDateString("pt-BR")}</div>
													{schedule.end_date && (
														<div className="text-gray-500">até {new Date(schedule.end_date).toLocaleDateString("pt-BR")}</div>
													)}
												</div>
											</TableCell>
											<TableCell>
												<Badge variant={schedule.is_active ? "default" : "secondary"}>
													{schedule.is_active ? "Ativo" : "Inativo"}
												</Badge>
											</TableCell>
											<TableCell className="text-right">
												<div className="flex gap-2 justify-end">
													<Button
														variant="ghost"
														size="icon"
														onClick={() => handleToggleActive(schedule)}
														title={schedule.is_active ? "Desativar" : "Ativar"}
													>
														{schedule.is_active ? (
															<ToggleRight className="h-4 w-4 text-green-600" />
														) : (
															<ToggleLeft className="h-4 w-4 text-gray-400" />
														)}
													</Button>
													<Button
														variant="ghost"
														size="icon"
														onClick={() => handleEdit(schedule)}
														title="Editar"
													>
														<Edit className="h-4 w-4" />
													</Button>
													{isAdmin && (
														<Button
															variant="ghost"
															size="icon"
															onClick={() => handleDelete(schedule.id)}
															title="Excluir"
														>
															<Trash2 className="h-4 w-4 text-red-600" />
														</Button>
													)}
												</div>
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</div>
					)}
				</CardContent>
			</Card>
		</div>
	);
}
