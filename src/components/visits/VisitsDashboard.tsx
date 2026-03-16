import { useState, useEffect } from "react";
import { PrisonVisitORM, PrisonVisitVisitStatus, type PrisonVisitModel } from "@/sdk/database/orm/orm_prison_visit";
import { ReligiousInstitutionORM, type ReligiousInstitutionModel } from "@/sdk/database/orm/orm_religious_institution";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, CheckCircle, Clock, XCircle, TrendingUp } from "lucide-react";

export function VisitsDashboard() {
	const [visits, setVisits] = useState<PrisonVisitModel[]>([]);
	const [institutions, setInstitutions] = useState<ReligiousInstitutionModel[]>([]);
	const [loading, setLoading] = useState(true);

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

	const getStats = () => {
		const total = visits.length;
		const scheduled = visits.filter(v => v.visit_status === PrisonVisitVisitStatus.Scheduled).length;
		const confirmed = visits.filter(v => v.visit_status === PrisonVisitVisitStatus.Confirmed).length;
		const completed = visits.filter(v => v.visit_status === PrisonVisitVisitStatus.Completed).length;
		const cancelled = visits.filter(v => v.visit_status === PrisonVisitVisitStatus.Cancelled).length;

		return { total, scheduled, confirmed, completed, cancelled };
	};

	const getRecentVisits = () => {
		return visits
			.sort((a, b) => b.visit_date.localeCompare(a.visit_date))
			.slice(0, 5);
	};

	const getInstitutionName = (institutionId: string) => {
		const institution = institutions.find(i => i.id === institutionId);
		return institution?.institution_name || "Desconhecida";
	};

	const getStatusBadge = (status: PrisonVisitVisitStatus) => {
		const badges = {
			[PrisonVisitVisitStatus.Scheduled]: { label: "Agendada", color: "bg-blue-100 text-blue-800" },
			[PrisonVisitVisitStatus.Confirmed]: { label: "Confirmada", color: "bg-green-100 text-green-800" },
			[PrisonVisitVisitStatus.Completed]: { label: "Concluída", color: "bg-gray-100 text-gray-800" },
			[PrisonVisitVisitStatus.Cancelled]: { label: "Cancelada", color: "bg-red-100 text-red-800" },
			[PrisonVisitVisitStatus.Unspecified]: { label: "Não especificada", color: "bg-gray-100 text-gray-600" },
		};
		return badges[status];
	};

	if (loading) {
		return <div className="text-center py-12">Carregando dados...</div>;
	}

	const stats = getStats();
	const recentVisits = getRecentVisits();

	return (
		<div className="space-y-4 md:space-y-6">
			<div>
				<h1 className="text-2xl md:text-3xl font-bold text-gray-900">Dashboard</h1>
				<p className="text-sm md:text-base text-gray-600 mt-1">Visão geral do sistema de visitas religiosas</p>
			</div>

			{/* Statistics Cards */}
			<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
				<Card className="bg-white shadow-lg border-l-4 border-l-[#1e3a8a]">
					<CardHeader className="pb-2 md:pb-3">
						<CardDescription className="text-xs md:text-sm text-gray-600">Total de Visitas</CardDescription>
						<CardTitle className="text-2xl md:text-3xl font-bold text-[#1e3a8a]">{stats.total}</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="flex items-center text-xs md:text-sm text-gray-600">
							<TrendingUp className="h-3 w-3 md:h-4 md:w-4 mr-1" />
							<span>Todas as visitas</span>
						</div>
					</CardContent>
				</Card>

				<Card className="bg-white shadow-lg border-l-4 border-l-blue-500">
					<CardHeader className="pb-2 md:pb-3">
						<CardDescription className="text-xs md:text-sm text-gray-600">Agendadas</CardDescription>
						<CardTitle className="text-2xl md:text-3xl font-bold text-blue-600">{stats.scheduled}</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="flex items-center text-xs md:text-sm text-gray-600">
							<Clock className="h-3 w-3 md:h-4 md:w-4 mr-1" />
							<span>Aguardando confirmação</span>
						</div>
					</CardContent>
				</Card>

				<Card className="bg-white shadow-lg border-l-4 border-l-green-500">
					<CardHeader className="pb-2 md:pb-3">
						<CardDescription className="text-xs md:text-sm text-gray-600">Confirmadas</CardDescription>
						<CardTitle className="text-2xl md:text-3xl font-bold text-green-600">{stats.confirmed}</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="flex items-center text-xs md:text-sm text-gray-600">
							<CheckCircle className="h-3 w-3 md:h-4 md:w-4 mr-1" />
							<span>Prontas para realizar</span>
						</div>
					</CardContent>
				</Card>

				<Card className="bg-white shadow-lg border-l-4 border-l-gray-500">
					<CardHeader className="pb-2 md:pb-3">
						<CardDescription className="text-xs md:text-sm text-gray-600">Concluídas</CardDescription>
						<CardTitle className="text-2xl md:text-3xl font-bold text-gray-600">{stats.completed}</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="flex items-center text-xs md:text-sm text-gray-600">
							<Calendar className="h-3 w-3 md:h-4 md:w-4 mr-1" />
							<span>Já realizadas</span>
						</div>
					</CardContent>
				</Card>
			</div>

			{/* Recent Visits */}
			<Card className="bg-white shadow-lg">
				<CardHeader>
					<CardTitle className="text-lg md:text-xl text-gray-900">Visitas Recentes</CardTitle>
					<CardDescription className="text-xs md:text-sm">Últimas visitas registradas no sistema</CardDescription>
				</CardHeader>
				<CardContent>
					{recentVisits.length === 0 ? (
						<p className="text-center py-8 text-sm text-gray-500">Nenhuma visita registrada ainda</p>
					) : (
						<div className="space-y-3 md:space-y-4">
							{recentVisits.map((visit) => {
								const badge = getStatusBadge(visit.visit_status);
								return (
									<div key={visit.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3 md:p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
										<div className="flex-1 min-w-0">
											<h4 className="font-semibold text-sm md:text-base text-gray-900 truncate">{visit.prison_unit_name}</h4>
											<p className="text-xs md:text-sm text-gray-600 truncate">{getInstitutionName(visit.institution_id)}</p>
											<p className="text-xs text-gray-500 mt-1">
												{new Date(visit.visit_date).toLocaleDateString("pt-BR")} às {visit.visit_time}
											</p>
										</div>
										<div className={`px-2 md:px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap self-start sm:self-center ${badge.color}`}>
											{badge.label}
										</div>
									</div>
								);
							})}
						</div>
					)}
				</CardContent>
			</Card>

			{/* Quick Stats */}
			<div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-6">
				<Card className="bg-white shadow-lg">
					<CardHeader>
						<CardTitle className="text-lg md:text-xl text-gray-900">Instituições Cadastradas</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-3xl md:text-4xl font-bold text-[#1e3a8a]">{institutions.length}</div>
						<p className="text-xs md:text-sm text-gray-600 mt-2">Total de instituições religiosas</p>
					</CardContent>
				</Card>

				<Card className="bg-white shadow-lg">
					<CardHeader>
						<CardTitle className="text-lg md:text-xl text-gray-900">Taxa de Conclusão</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-3xl md:text-4xl font-bold text-green-600">
							{stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0}%
						</div>
						<p className="text-xs md:text-sm text-gray-600 mt-2">Visitas concluídas do total</p>
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
