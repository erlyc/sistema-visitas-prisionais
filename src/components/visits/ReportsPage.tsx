import { useState, useEffect } from "react";
import { PrisonVisitORM, PrisonVisitVisitStatus, type PrisonVisitModel } from "@/sdk/database/orm/orm_prison_visit";
import { ReligiousInstitutionORM, type ReligiousInstitutionModel } from "@/sdk/database/orm/orm_religious_institution";
import { RecurringVisitScheduleORM, RecurringVisitScheduleRecurrenceType, type RecurringVisitScheduleModel } from "@/sdk/database/orm/orm_recurring_visit_schedule";
import { AuthorizedReligiousMemberORM, AuthorizedReligiousMemberMemberRole, type AuthorizedReligiousMemberModel } from "@/sdk/database/orm/orm_authorized_religious_member";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download, Calendar, Building, Users, CalendarClock, ChevronDown, ChevronRight } from "lucide-react";

type PeriodType = "daily" | "weekly" | "monthly" | "yearly" | "custom";

const MONTH_NAMES = [
	"Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
	"Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

const DAY_OF_WEEK_NAMES = [
	"Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira",
	"Quinta-feira", "Sexta-feira", "Sábado"
];

function formatDateWithDayOfWeek(dateStr: string): string {
	const date = new Date(dateStr);
	const dayName = DAY_OF_WEEK_NAMES[date.getDay()];
	const formatted = date.toLocaleDateString("pt-BR");
	return `${formatted} (${dayName})`;
}

function getMemberRoleLabel(role: AuthorizedReligiousMemberMemberRole): string {
	switch (role) {
		case AuthorizedReligiousMemberMemberRole.Coordinator: return "Coordenador(a)";
		case AuthorizedReligiousMemberMemberRole.Supervisor: return "Supervisor(a)";
		case AuthorizedReligiousMemberMemberRole.Member: return "Membro";
		default: return "Não especificado";
	}
}

function getRecurrenceLabel(schedule: RecurringVisitScheduleModel): string {
	switch (schedule.recurrence_type) {
		case RecurringVisitScheduleRecurrenceType.Weekly:
			return `Semanal - ${schedule.day_of_week != null ? DAY_OF_WEEK_NAMES[schedule.day_of_week] : ""}`;
		case RecurringVisitScheduleRecurrenceType.Monthly:
			return `Mensal - Dia ${schedule.day_of_month ?? ""}`;
		case RecurringVisitScheduleRecurrenceType.Yearly:
			return `Anual - Dia ${schedule.day_of_month ?? ""}/${schedule.month != null ? MONTH_NAMES[schedule.month - 1] : ""}`;
		default:
			return "Não especificado";
	}
}

interface PrisonUnitData {
	unitName: string;
	visits: PrisonVisitModel[];
	schedules: RecurringVisitScheduleModel[];
	institutions: ReligiousInstitutionModel[];
	members: AuthorizedReligiousMemberModel[];
}

export function ReportsPage() {
	const [visits, setVisits] = useState<PrisonVisitModel[]>([]);
	const [institutions, setInstitutions] = useState<ReligiousInstitutionModel[]>([]);
	const [schedules, setSchedules] = useState<RecurringVisitScheduleModel[]>([]);
	const [members, setMembers] = useState<AuthorizedReligiousMemberModel[]>([]);
	const [loading, setLoading] = useState(true);
	const [periodType, setPeriodType] = useState<PeriodType>("monthly");
	const [startDate, setStartDate] = useState("");
	const [endDate, setEndDate] = useState("");
	const [reportMonth, setReportMonth] = useState(() => {
		const now = new Date();
		return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
	});
	const [expandedUnits, setExpandedUnits] = useState<Set<string>>(new Set());
	const [selectedUnit, setSelectedUnit] = useState<string>("all");

	useEffect(() => {
		loadData();
	}, []);

	const loadData = async () => {
		setLoading(true);
		try {
			const visitORM = PrisonVisitORM.getInstance();
			const instORM = ReligiousInstitutionORM.getInstance();
			const scheduleORM = RecurringVisitScheduleORM.getInstance();
			const memberORM = AuthorizedReligiousMemberORM.getInstance();

			const [visitsData, institutionsData, schedulesData, membersData] = await Promise.all([
				visitORM.getAllPrisonVisit(),
				instORM.getAllReligiousInstitution(),
				scheduleORM.getAllRecurringVisitSchedule(),
				memberORM.getAllAuthorizedReligiousMember(),
			]);

			setVisits(visitsData);
			setInstitutions(institutionsData);
			setSchedules(schedulesData);
			setMembers(membersData);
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

	const getStatusLabel = (status: PrisonVisitVisitStatus) => {
		const labels = {
			[PrisonVisitVisitStatus.Scheduled]: "Agendada",
			[PrisonVisitVisitStatus.Confirmed]: "Confirmada",
			[PrisonVisitVisitStatus.Completed]: "Concluída",
			[PrisonVisitVisitStatus.Cancelled]: "Cancelada",
			[PrisonVisitVisitStatus.Unspecified]: "Não especificada",
		};
		return labels[status];
	};

	const getFilteredVisits = () => {
		const now = new Date();
		let start: Date;
		let end: Date = now;

		switch (periodType) {
			case "daily":
				start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
				break;
			case "weekly":
				start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
				break;
			case "monthly":
				start = new Date(now.getFullYear(), now.getMonth(), 1);
				break;
			case "yearly":
				start = new Date(now.getFullYear(), 0, 1);
				break;
			case "custom":
				if (!startDate || !endDate) return visits;
				start = new Date(startDate);
				end = new Date(endDate);
				break;
			default:
				return visits;
		}

		return visits.filter(visit => {
			const visitDate = new Date(visit.visit_date);
			return visitDate >= start && visitDate <= end;
		});
	};

	const generateReport = () => {
		const filteredVisits = getFilteredVisits();

		const reportHTML = `
			<!DOCTYPE html>
			<html>
			<head>
				<meta charset="UTF-8">
				<title>Relatório de Visitas</title>
				<style>
					body { font-family: Arial, sans-serif; margin: 40px; }
					h1 { color: #1e3a8a; border-bottom: 3px solid #1e3a8a; padding-bottom: 10px; }
					.header { margin-bottom: 30px; }
					.summary { background: #f3f4f6; padding: 20px; border-radius: 8px; margin-bottom: 30px; }
					table { width: 100%; border-collapse: collapse; margin-top: 20px; }
					th { background: #1e3a8a; color: white; padding: 12px; text-align: left; }
					td { padding: 10px; border-bottom: 1px solid #ddd; }
					tr:hover { background: #f9fafb; }
					.status { padding: 4px 8px; border-radius: 4px; font-size: 12px; }
					.status-scheduled { background: #dbeafe; color: #1e40af; }
					.status-confirmed { background: #d1fae5; color: #065f46; }
					.status-completed { background: #f3f4f6; color: #374151; }
					.status-cancelled { background: #fee2e2; color: #991b1b; }
				</style>
			</head>
			<body>
				<div class="header">
					<h1>Relatório de Visitas Religiosas</h1>
					<p><strong>Período:</strong> ${periodType === "custom" ? `${startDate} a ${endDate}` : periodType === "daily" ? "Hoje" : periodType === "weekly" ? "Últimos 7 dias" : periodType === "monthly" ? "Este mês" : "Este ano"}</p>
					<p><strong>Gerado em:</strong> ${new Date().toLocaleDateString("pt-BR")} às ${new Date().toLocaleTimeString("pt-BR")}</p>
				</div>

				<div class="summary">
					<h2>Resumo</h2>
					<p><strong>Total de visitas:</strong> ${filteredVisits.length}</p>
					<p><strong>Agendadas:</strong> ${filteredVisits.filter(v => v.visit_status === PrisonVisitVisitStatus.Scheduled).length}</p>
					<p><strong>Confirmadas:</strong> ${filteredVisits.filter(v => v.visit_status === PrisonVisitVisitStatus.Confirmed).length}</p>
					<p><strong>Concluídas:</strong> ${filteredVisits.filter(v => v.visit_status === PrisonVisitVisitStatus.Completed).length}</p>
					<p><strong>Canceladas:</strong> ${filteredVisits.filter(v => v.visit_status === PrisonVisitVisitStatus.Cancelled).length}</p>
				</div>

				<h2>Detalhes das Visitas</h2>
				<table>
					<thead>
						<tr>
							<th>Data (Dia da Semana)</th>
							<th>Horário</th>
							<th>Unidade Prisional</th>
							<th>Instituição</th>
							<th>Status</th>
						</tr>
					</thead>
					<tbody>
						${filteredVisits.map(visit => `
							<tr>
								<td>${formatDateWithDayOfWeek(visit.visit_date)}</td>
								<td>${visit.visit_time}</td>
								<td>${visit.prison_unit_name}</td>
								<td>${getInstitutionName(visit.institution_id)}</td>
								<td><span class="status status-${getStatusLabel(visit.visit_status).toLowerCase()}">${getStatusLabel(visit.visit_status)}</span></td>
							</tr>
						`).join("")}
					</tbody>
				</table>
			</body>
			</html>
		`;

		const blob = new Blob([reportHTML], { type: "text/html" });
		const url = URL.createObjectURL(blob);
		const link = document.createElement("a");
		link.href = url;
		link.download = `relatorio-visitas-${new Date().toISOString().split("T")[0]}.html`;
		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);
		URL.revokeObjectURL(url);
	};

	// --- Monthly Prison Unit Report Logic ---

	const getMonthlyPrisonUnitData = (): PrisonUnitData[] => {
		const [yearStr, monthStr] = reportMonth.split("-");
		const year = parseInt(yearStr);
		const month = parseInt(monthStr);
		const monthStart = new Date(year, month - 1, 1);
		const monthEnd = new Date(year, month, 0, 23, 59, 59);

		// Filter visits for the selected month (non-cancelled)
		const monthVisits = visits.filter(v => {
			const vd = new Date(v.visit_date);
			return vd >= monthStart && vd <= monthEnd && v.visit_status !== PrisonVisitVisitStatus.Cancelled;
		});

		// Filter active recurring schedules that are active in the selected month
		const activeSchedules = schedules.filter(s => {
			if (!s.is_active) return false;
			const startD = new Date(s.start_date);
			if (startD > monthEnd) return false;
			if (s.end_date) {
				const endD = new Date(s.end_date);
				if (endD < monthStart) return false;
			}
			return true;
		});

		// Filter active members
		const activeMembers = members.filter(m => m.is_active);

		// Get unique prison unit names from visits, schedules, and members
		const unitNames = new Set<string>();
		monthVisits.forEach(v => unitNames.add(v.prison_unit_name));
		activeSchedules.forEach(s => unitNames.add(s.prison_unit_name));
		activeMembers.forEach(m => unitNames.add(m.prison_unit_name));

		const sortedUnits = Array.from(unitNames).sort();

		// Filter by selected unit if not "all"
		const filteredUnits = selectedUnit === "all" ? sortedUnits : sortedUnits.filter(u => u === selectedUnit);

		return filteredUnits.map(unitName => {
			const unitVisits = monthVisits.filter(v => v.prison_unit_name === unitName);
			const unitSchedules = activeSchedules.filter(s => s.prison_unit_name === unitName);
			const unitMembers = activeMembers.filter(m => m.prison_unit_name === unitName);

			// Collect unique institution IDs from visits, schedules, and members for this unit
			const instIds = new Set<string>();
			unitVisits.forEach(v => instIds.add(v.institution_id));
			unitSchedules.forEach(s => instIds.add(s.institution_id));
			unitMembers.forEach(m => instIds.add(m.institution_id));

			const unitInstitutions = institutions.filter(i => instIds.has(i.id));

			return {
				unitName,
				visits: unitVisits.sort((a, b) => new Date(a.visit_date).getTime() - new Date(b.visit_date).getTime()),
				schedules: unitSchedules,
				institutions: unitInstitutions,
				members: unitMembers.sort((a, b) => a.full_name.localeCompare(b.full_name)),
			};
		});
	};

	const toggleUnit = (unitName: string) => {
		setExpandedUnits(prev => {
			const next = new Set(prev);
			if (next.has(unitName)) {
				next.delete(unitName);
			} else {
				next.add(unitName);
			}
			return next;
		});
	};

	const expandAll = () => {
		const data = getMonthlyPrisonUnitData();
		setExpandedUnits(new Set(data.map(d => d.unitName)));
	};

	const collapseAll = () => {
		setExpandedUnits(new Set());
	};

	// Get all unique prison unit names for the filter dropdown
	const allPrisonUnits = (() => {
		const names = new Set<string>();
		visits.forEach(v => names.add(v.prison_unit_name));
		schedules.forEach(s => names.add(s.prison_unit_name));
		members.forEach(m => names.add(m.prison_unit_name));
		return Array.from(names).sort();
	})();

	const generateMonthlyUnitReport = () => {
		const data = getMonthlyPrisonUnitData();
		const [yearStr, monthStr] = reportMonth.split("-");
		const month = parseInt(monthStr);
		const monthLabel = `${MONTH_NAMES[month - 1]} de ${yearStr}`;

		const unitSections = data.map(unit => {
			const scheduleRows = unit.schedules.map(s => `
				<tr>
					<td>${s.schedule_name}</td>
					<td>${getInstitutionName(s.institution_id)}</td>
					<td>${getRecurrenceLabel(s)}</td>
					<td>${s.visit_time}</td>
				</tr>
			`).join("");

			const visitRows = unit.visits.map(v => `
				<tr>
					<td>${formatDateWithDayOfWeek(v.visit_date)}</td>
					<td>${v.visit_time}</td>
					<td>${getInstitutionName(v.institution_id)}</td>
					<td><span class="status status-${getStatusLabel(v.visit_status).toLowerCase()}">${getStatusLabel(v.visit_status)}</span></td>
				</tr>
			`).join("");

			const institutionRows = unit.institutions.map(i => `
				<tr>
					<td>${i.institution_name}</td>
					<td>${i.cnpj}</td>
					<td>${i.religious_leader_name}</td>
					<td>${i.address_city}/${i.address_state}</td>
				</tr>
			`).join("");

			const memberRows = unit.members.map(m => `
				<tr>
					<td>${m.full_name}</td>
					<td>${m.cpf}</td>
					<td>${getMemberRoleLabel(m.member_role)}</td>
					<td>${getInstitutionName(m.institution_id)}</td>
					<td>${new Date(m.authorization_date).toLocaleDateString("pt-BR")}</td>
				</tr>
			`).join("");

			return `
				<div class="unit-section">
					<h2 class="unit-title">${unit.unitName}</h2>

					<h3>Cronograma de Visitas Recorrentes (${unit.schedules.length})</h3>
					${unit.schedules.length > 0 ? `
					<table>
						<thead>
							<tr>
								<th>Nome do Cronograma</th>
								<th>Instituição</th>
								<th>Recorrência</th>
								<th>Horário</th>
							</tr>
						</thead>
						<tbody>${scheduleRows}</tbody>
					</table>` : '<p class="empty">Nenhum cronograma recorrente ativo para esta unidade no período.</p>'}

					<h3>Visitas Agendadas no Período (${unit.visits.length})</h3>
					${unit.visits.length > 0 ? `
					<table>
						<thead>
							<tr>
								<th>Data (Dia da Semana)</th>
								<th>Horário</th>
								<th>Instituição</th>
								<th>Status</th>
							</tr>
						</thead>
						<tbody>${visitRows}</tbody>
					</table>` : '<p class="empty">Nenhuma visita agendada para esta unidade no período.</p>'}

					<h3>Instituições Autorizadas (${unit.institutions.length})</h3>
					${unit.institutions.length > 0 ? `
					<table>
						<thead>
							<tr>
								<th>Instituição</th>
								<th>CNPJ</th>
								<th>Líder Religioso</th>
								<th>Cidade/UF</th>
							</tr>
						</thead>
						<tbody>${institutionRows}</tbody>
					</table>` : '<p class="empty">Nenhuma instituição vinculada a esta unidade.</p>'}

					<h3>Membros Autorizados a Ingressar (${unit.members.length})</h3>
					${unit.members.length > 0 ? `
					<table>
						<thead>
							<tr>
								<th>Nome</th>
								<th>CPF</th>
								<th>Função</th>
								<th>Instituição</th>
								<th>Data de Autorização</th>
							</tr>
						</thead>
						<tbody>${memberRows}</tbody>
					</table>` : '<p class="empty">Nenhum membro autorizado para esta unidade.</p>'}
				</div>
			`;
		}).join("");

		const totalVisits = data.reduce((sum, u) => sum + u.visits.length, 0);
		const totalInstitutions = new Set(data.flatMap(u => u.institutions.map(i => i.id))).size;
		const totalMembers = new Set(data.flatMap(u => u.members.map(m => m.id))).size;

		const reportHTML = `
			<!DOCTYPE html>
			<html>
			<head>
				<meta charset="UTF-8">
				<title>Relatório Mensal para Unidades Prisionais - ${monthLabel}</title>
				<style>
					body { font-family: Arial, sans-serif; margin: 40px; color: #333; }
					h1 { color: #1e3a8a; border-bottom: 3px solid #1e3a8a; padding-bottom: 10px; }
					h2.unit-title { color: #1e3a8a; background: #eff6ff; padding: 12px 16px; border-left: 4px solid #1e3a8a; margin-top: 40px; font-size: 18px; }
					h3 { color: #374151; border-bottom: 1px solid #e5e7eb; padding-bottom: 6px; margin-top: 24px; font-size: 15px; }
					.header { margin-bottom: 30px; }
					.header p { margin: 4px 0; }
					.summary { background: #f3f4f6; padding: 20px; border-radius: 8px; margin-bottom: 30px; display: flex; gap: 30px; flex-wrap: wrap; }
					.summary-item { text-align: center; }
					.summary-item .value { font-size: 28px; font-weight: bold; color: #1e3a8a; }
					.summary-item .label { font-size: 13px; color: #6b7280; }
					table { width: 100%; border-collapse: collapse; margin-top: 10px; margin-bottom: 20px; font-size: 13px; }
					th { background: #1e3a8a; color: white; padding: 10px 12px; text-align: left; }
					td { padding: 8px 12px; border-bottom: 1px solid #e5e7eb; }
					tr:nth-child(even) { background: #f9fafb; }
					.unit-section { page-break-inside: avoid; margin-bottom: 40px; border: 1px solid #e5e7eb; padding: 20px; border-radius: 8px; }
					.status { padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; }
					.status-agendada { background: #dbeafe; color: #1e40af; }
					.status-confirmada { background: #d1fae5; color: #065f46; }
					.status-concluída { background: #f3f4f6; color: #374151; }
					.empty { color: #9ca3af; font-style: italic; font-size: 13px; }
					.footer { margin-top: 40px; border-top: 2px solid #e5e7eb; padding-top: 15px; font-size: 12px; color: #9ca3af; text-align: center; }
					@media print { .unit-section { page-break-inside: avoid; } body { margin: 20px; } }
				</style>
			</head>
			<body>
				<div class="header">
					<h1>Relatório Mensal para Unidades Prisionais</h1>
					<p><strong>Coordenadoria de Assistência Religiosa - SEAP</strong></p>
					<p><strong>Período de Referência:</strong> ${monthLabel}</p>
					<p><strong>Gerado em:</strong> ${new Date().toLocaleDateString("pt-BR")} às ${new Date().toLocaleTimeString("pt-BR")}</p>
				</div>

				<div class="summary">
					<div class="summary-item">
						<div class="value">${data.length}</div>
						<div class="label">Unidades Prisionais</div>
					</div>
					<div class="summary-item">
						<div class="value">${totalVisits}</div>
						<div class="label">Visitas no Período</div>
					</div>
					<div class="summary-item">
						<div class="value">${totalInstitutions}</div>
						<div class="label">Instituições Envolvidas</div>
					</div>
					<div class="summary-item">
						<div class="value">${totalMembers}</div>
						<div class="label">Membros Autorizados</div>
					</div>
				</div>

				${unitSections}

				<div class="footer">
					<p>Documento gerado automaticamente pelo Sistema de Assistência Religiosa - SEAP</p>
					<p>Este relatório é destinado ao controle interno das unidades prisionais.</p>
				</div>
			</body>
			</html>
		`;

		const blob = new Blob([reportHTML], { type: "text/html" });
		const url = URL.createObjectURL(blob);
		const link = document.createElement("a");
		link.href = url;
		link.download = `relatorio-mensal-unidades-${reportMonth}.html`;
		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);
		URL.revokeObjectURL(url);
	};

	const filteredVisits = getFilteredVisits();
	const monthlyData = getMonthlyPrisonUnitData();

	if (loading) {
		return <div className="text-center py-12">Carregando relatórios...</div>;
	}

	const [yearStr, monthStr] = reportMonth.split("-");
	const monthLabel = `${MONTH_NAMES[parseInt(monthStr) - 1]} de ${yearStr}`;
	const totalMonthlyVisits = monthlyData.reduce((sum, u) => sum + u.visits.length, 0);
	const totalMonthlyInstitutions = new Set(monthlyData.flatMap(u => u.institutions.map(i => i.id))).size;
	const totalMonthlyMembers = new Set(monthlyData.flatMap(u => u.members.map(m => m.id))).size;

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-3xl font-bold text-gray-900">Relatórios</h1>
				<p className="text-gray-600 mt-1">Gere relatórios detalhados sobre visitas e unidades prisionais</p>
			</div>

			<Tabs defaultValue="monthly-unit" className="w-full">
				<TabsList className="grid w-full grid-cols-2">
					<TabsTrigger value="monthly-unit">Relatório Mensal por Unidade</TabsTrigger>
					<TabsTrigger value="visits">Relatório de Visitas</TabsTrigger>
				</TabsList>

				{/* ========== MONTHLY PRISON UNIT REPORT ========== */}
				<TabsContent value="monthly-unit" className="space-y-6">
					{/* Month Selector */}
					<Card className="bg-white shadow-lg">
						<CardHeader>
							<CardTitle className="text-xl flex items-center gap-2">
								<CalendarClock className="h-5 w-5" />
								Relatório Mensal para Unidades Prisionais
							</CardTitle>
							<CardDescription>
								Informe mensal com cronograma, instituições e membros autorizados a ingressar no período
							</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="flex flex-wrap gap-4 items-end">
								<div className="flex-1 min-w-[200px]">
									<label className="text-sm font-medium text-gray-700 mb-2 block">Mês de Referência</label>
									<Input
										type="month"
										value={reportMonth}
										onChange={(e) => setReportMonth(e.target.value)}
									/>
								</div>
								<div className="flex-1 min-w-[200px]">
									<label className="text-sm font-medium text-gray-700 mb-2 block">Unidade Prisional</label>
									<Select value={selectedUnit} onValueChange={setSelectedUnit}>
										<SelectTrigger>
											<SelectValue placeholder="Todas as unidades" />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="all">Todas as unidades</SelectItem>
											{allPrisonUnits.map(unit => (
												<SelectItem key={unit} value={unit}>{unit}</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>
								<Button onClick={generateMonthlyUnitReport} className="bg-[#1e3a8a] hover:bg-[#1e3a8a]/90">
									<Download className="mr-2 h-4 w-4" />
									Baixar Relatório
								</Button>
							</div>
						</CardContent>
					</Card>

					{/* Summary Cards */}
					<div className="grid grid-cols-2 md:grid-cols-4 gap-4">
						<Card className="bg-white shadow-md">
							<CardContent className="pt-6">
								<div className="text-2xl font-bold text-[#1e3a8a]">{monthlyData.length}</div>
								<p className="text-sm text-gray-600 mt-1">Unidades Prisionais</p>
							</CardContent>
						</Card>
						<Card className="bg-white shadow-md">
							<CardContent className="pt-6">
								<div className="text-2xl font-bold text-blue-600">{totalMonthlyVisits}</div>
								<p className="text-sm text-gray-600 mt-1">Visitas no Período</p>
							</CardContent>
						</Card>
						<Card className="bg-white shadow-md">
							<CardContent className="pt-6">
								<div className="text-2xl font-bold text-green-600">{totalMonthlyInstitutions}</div>
								<p className="text-sm text-gray-600 mt-1">Instituições</p>
							</CardContent>
						</Card>
						<Card className="bg-white shadow-md">
							<CardContent className="pt-6">
								<div className="text-2xl font-bold text-purple-600">{totalMonthlyMembers}</div>
								<p className="text-sm text-gray-600 mt-1">Membros Autorizados</p>
							</CardContent>
						</Card>
					</div>

					{/* Expand/Collapse controls */}
					{monthlyData.length > 0 && (
						<div className="flex gap-2">
							<Button variant="outline" size="sm" onClick={expandAll}>Expandir Tudo</Button>
							<Button variant="outline" size="sm" onClick={collapseAll}>Recolher Tudo</Button>
						</div>
					)}

					{/* Prison Unit Sections */}
					{monthlyData.length === 0 ? (
						<Card className="bg-white shadow-md">
							<CardContent className="py-12 text-center text-gray-500">
								Nenhum dado encontrado para {monthLabel}.
							</CardContent>
						</Card>
					) : (
						monthlyData.map(unit => (
							<Card key={unit.unitName} className="bg-white shadow-lg">
								<CardHeader
									className="cursor-pointer hover:bg-gray-50 transition-colors"
									onClick={() => toggleUnit(unit.unitName)}
								>
									<div className="flex items-center justify-between">
										<div className="flex items-center gap-3">
											{expandedUnits.has(unit.unitName) ? (
												<ChevronDown className="h-5 w-5 text-gray-500" />
											) : (
												<ChevronRight className="h-5 w-5 text-gray-500" />
											)}
											<CardTitle className="text-lg text-[#1e3a8a]">{unit.unitName}</CardTitle>
										</div>
										<div className="flex gap-3">
											<Badge variant="outline" className="gap-1">
												<CalendarClock className="h-3 w-3" /> {unit.schedules.length} cronograma(s)
											</Badge>
											<Badge variant="outline" className="gap-1">
												<Building className="h-3 w-3" /> {unit.institutions.length} instituição(ões)
											</Badge>
											<Badge variant="outline" className="gap-1">
												<Users className="h-3 w-3" /> {unit.members.length} membro(s)
											</Badge>
										</div>
									</div>
								</CardHeader>

								{expandedUnits.has(unit.unitName) && (
									<CardContent className="space-y-6 pt-0">
										{/* Recurring Schedules */}
										<div>
											<h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
												<CalendarClock className="h-4 w-4" />
												Cronograma de Visitas Recorrentes
											</h3>
											{unit.schedules.length === 0 ? (
												<p className="text-sm text-gray-400 italic">Nenhum cronograma recorrente ativo.</p>
											) : (
												<div className="rounded-md border overflow-x-auto">
													<Table>
														<TableHeader>
															<TableRow>
																<TableHead>Nome</TableHead>
																<TableHead>Instituição</TableHead>
																<TableHead>Recorrência</TableHead>
																<TableHead>Horário</TableHead>
															</TableRow>
														</TableHeader>
														<TableBody>
															{unit.schedules.map(s => (
																<TableRow key={s.id}>
																	<TableCell className="font-medium">{s.schedule_name}</TableCell>
																	<TableCell>{getInstitutionName(s.institution_id)}</TableCell>
																	<TableCell>{getRecurrenceLabel(s)}</TableCell>
																	<TableCell>{s.visit_time}</TableCell>
																</TableRow>
															))}
														</TableBody>
													</Table>
												</div>
											)}
										</div>

										{/* Scheduled Visits for the month */}
										<div>
											<h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
												<Calendar className="h-4 w-4" />
												Visitas Agendadas em {monthLabel}
											</h3>
											{unit.visits.length === 0 ? (
												<p className="text-sm text-gray-400 italic">Nenhuma visita agendada no período.</p>
											) : (
												<div className="rounded-md border overflow-x-auto">
													<Table>
														<TableHeader>
															<TableRow>
																<TableHead>Data</TableHead>
																<TableHead>Dia da Semana</TableHead>
																<TableHead>Horário</TableHead>
																<TableHead>Instituição</TableHead>
																<TableHead>Status</TableHead>
															</TableRow>
														</TableHeader>
														<TableBody>
															{unit.visits.map(v => (
																<TableRow key={v.id}>
																	<TableCell>{new Date(v.visit_date).toLocaleDateString("pt-BR")}</TableCell>
																	<TableCell>{DAY_OF_WEEK_NAMES[new Date(v.visit_date).getDay()]}</TableCell>
																	<TableCell>{v.visit_time}</TableCell>
																	<TableCell>{getInstitutionName(v.institution_id)}</TableCell>
																	<TableCell>
																		<Badge variant={
																			v.visit_status === PrisonVisitVisitStatus.Confirmed ? "default" :
																			v.visit_status === PrisonVisitVisitStatus.Completed ? "secondary" :
																			"outline"
																		}>
																			{getStatusLabel(v.visit_status)}
																		</Badge>
																	</TableCell>
																</TableRow>
															))}
														</TableBody>
													</Table>
												</div>
											)}
										</div>

										{/* Authorized Institutions */}
										<div>
											<h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
												<Building className="h-4 w-4" />
												Instituições Autorizadas
											</h3>
											{unit.institutions.length === 0 ? (
												<p className="text-sm text-gray-400 italic">Nenhuma instituição vinculada.</p>
											) : (
												<div className="rounded-md border overflow-x-auto">
													<Table>
														<TableHeader>
															<TableRow>
																<TableHead>Instituição</TableHead>
																<TableHead>CNPJ</TableHead>
																<TableHead>Líder Religioso</TableHead>
																<TableHead>Cidade/UF</TableHead>
															</TableRow>
														</TableHeader>
														<TableBody>
															{unit.institutions.map(i => (
																<TableRow key={i.id}>
																	<TableCell className="font-medium">{i.institution_name}</TableCell>
																	<TableCell>{i.cnpj}</TableCell>
																	<TableCell>{i.religious_leader_name}</TableCell>
																	<TableCell>{i.address_city}/{i.address_state}</TableCell>
																</TableRow>
															))}
														</TableBody>
													</Table>
												</div>
											)}
										</div>

										{/* Authorized Members */}
										<div>
											<h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
												<Users className="h-4 w-4" />
												Membros Autorizados a Ingressar
											</h3>
											{unit.members.length === 0 ? (
												<p className="text-sm text-gray-400 italic">Nenhum membro autorizado para esta unidade.</p>
											) : (
												<div className="rounded-md border overflow-x-auto">
													<Table>
														<TableHeader>
															<TableRow>
																<TableHead>Nome</TableHead>
																<TableHead>CPF</TableHead>
																<TableHead>Função</TableHead>
																<TableHead>Instituição</TableHead>
																<TableHead>Data de Autorização</TableHead>
															</TableRow>
														</TableHeader>
														<TableBody>
															{unit.members.map(m => (
																<TableRow key={m.id}>
																	<TableCell className="font-medium">{m.full_name}</TableCell>
																	<TableCell>{m.cpf}</TableCell>
																	<TableCell>
																		<Badge variant={
																			m.member_role === AuthorizedReligiousMemberMemberRole.Coordinator ? "default" :
																			m.member_role === AuthorizedReligiousMemberMemberRole.Supervisor ? "secondary" :
																			"outline"
																		}>
																			{getMemberRoleLabel(m.member_role)}
																		</Badge>
																	</TableCell>
																	<TableCell>{getInstitutionName(m.institution_id)}</TableCell>
																	<TableCell>{new Date(m.authorization_date).toLocaleDateString("pt-BR")}</TableCell>
																</TableRow>
															))}
														</TableBody>
													</Table>
												</div>
											)}
										</div>
									</CardContent>
								)}
							</Card>
						))
					)}
				</TabsContent>

				{/* ========== EXISTING VISITS REPORT ========== */}
				<TabsContent value="visits" className="space-y-6">
					{/* Period Selection */}
					<Card className="bg-white shadow-lg">
						<CardHeader>
							<CardTitle className="text-xl flex items-center gap-2">
								<Calendar className="h-5 w-5" />
								Selecionar Período
							</CardTitle>
							<CardDescription>Escolha o período para o relatório</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="space-y-4">
								<div className="flex flex-wrap gap-2">
									<Button
										variant={periodType === "daily" ? "default" : "outline"}
										onClick={() => setPeriodType("daily")}
										className={periodType === "daily" ? "bg-[#1e3a8a]" : ""}
									>
										Diário
									</Button>
									<Button
										variant={periodType === "weekly" ? "default" : "outline"}
										onClick={() => setPeriodType("weekly")}
										className={periodType === "weekly" ? "bg-[#1e3a8a]" : ""}
									>
										Semanal
									</Button>
									<Button
										variant={periodType === "monthly" ? "default" : "outline"}
										onClick={() => setPeriodType("monthly")}
										className={periodType === "monthly" ? "bg-[#1e3a8a]" : ""}
									>
										Mensal
									</Button>
									<Button
										variant={periodType === "yearly" ? "default" : "outline"}
										onClick={() => setPeriodType("yearly")}
										className={periodType === "yearly" ? "bg-[#1e3a8a]" : ""}
									>
										Anual
									</Button>
									<Button
										variant={periodType === "custom" ? "default" : "outline"}
										onClick={() => setPeriodType("custom")}
										className={periodType === "custom" ? "bg-[#1e3a8a]" : ""}
									>
										Personalizado
									</Button>
								</div>

								{periodType === "custom" && (
									<div className="flex gap-4">
										<div className="flex-1">
											<label className="text-sm font-medium text-gray-700 mb-2 block">Data Inicial</label>
											<Input
												type="date"
												value={startDate}
												onChange={(e) => setStartDate(e.target.value)}
											/>
										</div>
										<div className="flex-1">
											<label className="text-sm font-medium text-gray-700 mb-2 block">Data Final</label>
											<Input
												type="date"
												value={endDate}
												onChange={(e) => setEndDate(e.target.value)}
											/>
										</div>
									</div>
								)}
							</div>
						</CardContent>
					</Card>

					{/* Summary */}
					<div className="grid grid-cols-2 md:grid-cols-4 gap-4">
						<Card className="bg-white shadow-md">
							<CardContent className="pt-6">
								<div className="text-2xl font-bold text-[#1e3a8a]">{filteredVisits.length}</div>
								<p className="text-sm text-gray-600 mt-1">Total</p>
							</CardContent>
						</Card>
						<Card className="bg-white shadow-md">
							<CardContent className="pt-6">
								<div className="text-2xl font-bold text-blue-600">
									{filteredVisits.filter(v => v.visit_status === PrisonVisitVisitStatus.Scheduled).length}
								</div>
								<p className="text-sm text-gray-600 mt-1">Agendadas</p>
							</CardContent>
						</Card>
						<Card className="bg-white shadow-md">
							<CardContent className="pt-6">
								<div className="text-2xl font-bold text-green-600">
									{filteredVisits.filter(v => v.visit_status === PrisonVisitVisitStatus.Confirmed).length}
								</div>
								<p className="text-sm text-gray-600 mt-1">Confirmadas</p>
							</CardContent>
						</Card>
						<Card className="bg-white shadow-md">
							<CardContent className="pt-6">
								<div className="text-2xl font-bold text-gray-600">
									{filteredVisits.filter(v => v.visit_status === PrisonVisitVisitStatus.Completed).length}
								</div>
								<p className="text-sm text-gray-600 mt-1">Concluídas</p>
							</CardContent>
						</Card>
					</div>

					{/* Data Table */}
					<Card className="bg-white shadow-lg">
						<CardHeader className="flex flex-row items-center justify-between">
							<div>
								<CardTitle className="text-xl">Dados do Relatório</CardTitle>
								<CardDescription>{filteredVisits.length} visita(s) encontrada(s)</CardDescription>
							</div>
							<Button onClick={generateReport} className="bg-[#1e3a8a] hover:bg-[#1e3a8a]/90">
								<Download className="mr-2 h-4 w-4" />
								Baixar Relatório
							</Button>
						</CardHeader>
						<CardContent>
							<div className="rounded-md border overflow-x-auto">
								<Table>
									<TableHeader>
										<TableRow>
											<TableHead>Data</TableHead>
											<TableHead>Dia da Semana</TableHead>
											<TableHead>Horário</TableHead>
											<TableHead>Unidade</TableHead>
											<TableHead>Instituição</TableHead>
											<TableHead>Status</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{filteredVisits.length === 0 ? (
											<TableRow>
												<TableCell colSpan={6} className="text-center py-8 text-gray-500">
													Nenhuma visita encontrada no período selecionado
												</TableCell>
											</TableRow>
										) : (
											filteredVisits.map((visit) => (
												<TableRow key={visit.id}>
													<TableCell>{new Date(visit.visit_date).toLocaleDateString("pt-BR")}</TableCell>
													<TableCell>{DAY_OF_WEEK_NAMES[new Date(visit.visit_date).getDay()]}</TableCell>
													<TableCell>{visit.visit_time}</TableCell>
													<TableCell>{visit.prison_unit_name}</TableCell>
													<TableCell>{getInstitutionName(visit.institution_id)}</TableCell>
													<TableCell>
														<Badge variant={
															visit.visit_status === PrisonVisitVisitStatus.Confirmed ? "default" :
															visit.visit_status === PrisonVisitVisitStatus.Completed ? "secondary" :
															visit.visit_status === PrisonVisitVisitStatus.Cancelled ? "destructive" :
															"outline"
														}>
															{getStatusLabel(visit.visit_status)}
														</Badge>
													</TableCell>
												</TableRow>
											))
										)}
									</TableBody>
								</Table>
							</div>
						</CardContent>
					</Card>
				</TabsContent>
			</Tabs>
		</div>
	);
}
