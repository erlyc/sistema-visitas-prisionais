import { useState, useEffect } from "react";
import { PrisonVisitORM, PrisonVisitVisitStatus, type PrisonVisitModel } from "@/sdk/database/orm/orm_prison_visit";
import { ReligiousInstitutionORM, type ReligiousInstitutionModel } from "@/sdk/database/orm/orm_religious_institution";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, MapPin, Edit, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

export function SchedulePage() {
	const { isAdmin } = useAuth();
	const [visits, setVisits] = useState<PrisonVisitModel[]>([]);
	const [institutions, setInstitutions] = useState<ReligiousInstitutionModel[]>([]);
	const [loading, setLoading] = useState(true);
	const [filterDate, setFilterDate] = useState("");
	const [filterStatus, setFilterStatus] = useState<string>("all");

	useEffect(() => {
		loadData();
	}, []);

	const loadData = async () => {
		setLoading(true);
		try {
			const visitORM = PrisonVisitORM.getInstance();
			const instORM = ReligiousInstitutionORM.getInstance();

			const [visitsData, institutionsData] = await Promise.all([
				visitORM.getAllPrisonVisit(),
				instORM.getAllReligiousInstitution(),
			]);

			setVisits(visitsData);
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

	const getStatusBadge = (status: PrisonVisitVisitStatus) => {
		const badges = {
			[PrisonVisitVisitStatus.Scheduled]: { label: "Agendada", variant: "default" as const },
			[PrisonVisitVisitStatus.Confirmed]: { label: "Confirmada", variant: "default" as const },
			[PrisonVisitVisitStatus.Completed]: { label: "Concluída", variant: "secondary" as const },
			[PrisonVisitVisitStatus.Cancelled]: { label: "Cancelada", variant: "destructive" as const },
			[PrisonVisitVisitStatus.Unspecified]: { label: "Não especificada", variant: "outline" as const },
		};
		return badges[status];
	};

	const handleDelete = async (visitId: string) => {
		if (!window.confirm("Tem certeza que deseja excluir esta visita?")) {
			return;
		}

		try {
			const orm = PrisonVisitORM.getInstance();
			await orm.deletePrisonVisitByIDs([visitId]);
			loadData();
		} catch (error) {
			console.error("Error deleting visit:", error);
			alert("Erro ao excluir visita");
		}
	};

	const filteredVisits = visits
		.filter(visit => {
			const matchesDate = !filterDate || visit.visit_date === filterDate;
			const matchesStatus = filterStatus === "all" || String(visit.visit_status) === filterStatus;
			return matchesDate && matchesStatus;
		})
		.sort((a, b) => {
			const dateCompare = a.visit_date.localeCompare(b.visit_date);
			if (dateCompare !== 0) return dateCompare;
			return a.visit_time.localeCompare(b.visit_time);
		});

	const groupedByDate = filteredVisits.reduce((acc, visit) => {
		const date = visit.visit_date;
		if (!acc[date]) {
			acc[date] = [];
		}
		acc[date].push(visit);
		return acc;
	}, {} as Record<string, PrisonVisitModel[]>);

	if (loading) {
		return <div className="text-center py-12">Carregando agenda...</div>;
	}

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-3xl font-bold text-gray-900">Agenda de Visitas</h1>
				<p className="text-gray-600 mt-1">Visualize e gerencie todas as visitas programadas</p>
			</div>

			{/* Filters */}
			<Card className="bg-white shadow-lg">
				<CardHeader>
					<CardTitle className="text-lg">Filtros</CardTitle>
				</CardHeader>
				<CardContent>
					<div className="flex flex-col md:flex-row gap-4">
						<div className="flex-1">
							<label className="text-sm font-medium text-gray-700 mb-2 block">Data</label>
							<Input
								type="date"
								value={filterDate}
								onChange={(e) => setFilterDate(e.target.value)}
								placeholder="Filtrar por data"
							/>
						</div>
						<div className="flex-1">
							<label className="text-sm font-medium text-gray-700 mb-2 block">Status</label>
							<select
								className="w-full h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors"
								value={filterStatus}
								onChange={(e) => setFilterStatus(e.target.value)}
							>
								<option value="all">Todos os status</option>
								<option value={String(PrisonVisitVisitStatus.Scheduled)}>Agendada</option>
								<option value={String(PrisonVisitVisitStatus.Confirmed)}>Confirmada</option>
								<option value={String(PrisonVisitVisitStatus.Completed)}>Concluída</option>
								<option value={String(PrisonVisitVisitStatus.Cancelled)}>Cancelada</option>
							</select>
						</div>
						<div className="flex items-end">
							<Button
								variant="outline"
								onClick={() => {
									setFilterDate("");
									setFilterStatus("all");
								}}
							>
								Limpar Filtros
							</Button>
						</div>
					</div>
				</CardContent>
			</Card>

			{/* Visits by Date */}
			{Object.keys(groupedByDate).length === 0 ? (
				<Card className="bg-white shadow-lg">
					<CardContent className="py-12 text-center text-gray-500">
						Nenhuma visita encontrada
					</CardContent>
				</Card>
			) : (
				<div className="space-y-6">
					{Object.entries(groupedByDate).map(([date, dateVisits]) => (
						<Card key={date} className="bg-white shadow-lg">
							<CardHeader>
								<div className="flex items-center gap-2">
									<Calendar className="h-5 w-5 text-[#1e3a8a]" />
									<CardTitle className="text-xl text-gray-900">
										{new Date(date).toLocaleDateString("pt-BR", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
									</CardTitle>
								</div>
								<CardDescription>{dateVisits.length} visita(s) agendada(s)</CardDescription>
							</CardHeader>
							<CardContent>
								<div className="space-y-3">
									{dateVisits.map((visit) => {
										const badge = getStatusBadge(visit.visit_status);
										return (
											<div
												key={visit.id}
												className="flex items-start justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors border border-gray-200"
											>
												<div className="flex-1">
													<div className="flex items-center gap-3 mb-2">
														<Badge variant={badge.variant}>{badge.label}</Badge>
														<div className="flex items-center text-sm text-gray-600">
															<Clock className="h-4 w-4 mr-1" />
															{visit.visit_time}
														</div>
													</div>
													<h4 className="font-semibold text-gray-900 mb-1">
														{getInstitutionName(visit.institution_id)}
													</h4>
													<div className="flex items-center text-sm text-gray-600">
														<MapPin className="h-4 w-4 mr-1" />
														{visit.prison_unit_name}
													</div>
													{visit.observations && (
														<p className="text-sm text-gray-500 mt-2 italic">{visit.observations}</p>
													)}
												</div>
												{isAdmin && (
													<div className="flex gap-2 ml-4">
														<Button
															variant="ghost"
															size="icon"
															onClick={() => handleDelete(visit.id)}
															title="Excluir"
														>
															<Trash2 className="h-4 w-4 text-red-600" />
														</Button>
													</div>
												)}
											</div>
										);
									})}
								</div>
							</CardContent>
						</Card>
					))}
				</div>
			)}
		</div>
	);
}
