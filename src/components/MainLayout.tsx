import { useState, useEffect, type ReactNode } from "react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Home, Calendar, FileText, Building2, LogOut, Menu, X, ClipboardList, CalendarClock, Users, Database, Settings, UserCog } from "lucide-react";
import { CredentialSettingsORM, type CredentialSettingsModel } from "@/sdk/database/orm/orm_credential_settings";

interface MainLayoutProps {
	children: ReactNode;
	currentPage: "dashboard" | "visits" | "schedule" | "reports" | "institutions" | "recurring-schedules" | "members" | "migration" | "credential-settings" | "users";
	onNavigate: (page: "dashboard" | "visits" | "schedule" | "reports" | "institutions" | "recurring-schedules" | "members" | "migration" | "credential-settings" | "users") => void;
}

export function MainLayout({ children, currentPage, onNavigate }: MainLayoutProps) {
	const { currentUser, logout, isAdmin } = useAuth();
	const [isSidebarOpen, setIsSidebarOpen] = useState(false);
	const [credentialSettings, setCredentialSettings] = useState<CredentialSettingsModel | null>(null);

	useEffect(() => {
		const loadSettings = async () => {
			try {
				const orm = CredentialSettingsORM.getInstance();
				const allSettings = await orm.getAllCredentialSettings();
				const activeSetting = allSettings.find(s => s.is_active);
				if (activeSetting) {
					setCredentialSettings(activeSetting);
				}
			} catch (err) {
				console.error("Error loading credential settings for sidebar:", err);
			}
		};
		loadSettings();
	}, []);

	const navItems = [
		{ id: "dashboard" as const, label: "Dashboard", icon: Home },
		{ id: "visits" as const, label: "Nova Visita", icon: ClipboardList },
		{ id: "schedule" as const, label: "Agenda", icon: Calendar },
		{ id: "recurring-schedules" as const, label: "Cronogramas", icon: CalendarClock },
		{ id: "members" as const, label: "Membros", icon: Users },
		{ id: "reports" as const, label: "Relatórios", icon: FileText },
		{ id: "institutions" as const, label: "Instituições", icon: Building2 },
		{ id: "migration" as const, label: "Migração", icon: Database },
		...(isAdmin ? [
			{ id: "users" as const, label: "Usuários", icon: UserCog },
			{ id: "credential-settings" as const, label: "Config. Credenciais", icon: Settings }
		] : []),
	];

	return (
		<div className="flex h-screen bg-gray-50">
			{/* Sidebar - Desktop */}
			<aside className="hidden md:flex md:flex-col w-64 bg-[#1e3a8a] text-white">
				<div className="p-4 border-b border-blue-700">
					{(credentialSettings?.organization_logo_url || credentialSettings?.state_logo_url) && (
						<div className="flex items-center justify-center gap-3 mb-3">
							{credentialSettings.organization_logo_url && (
								<img
									src={credentialSettings.organization_logo_url}
									alt="Logo da Organização"
									className="h-12 w-12 object-contain rounded bg-white/10 p-1"
								/>
							)}
							{credentialSettings.state_logo_url && (
								<img
									src={credentialSettings.state_logo_url}
									alt="Logo do Estado"
									className="h-12 w-12 object-contain rounded bg-white/10 p-1"
								/>
							)}
						</div>
					)}
					<h1 className="text-lg font-bold text-center">Sistema de Visitas</h1>
					<p className="text-xs text-blue-200 mt-1 text-center">Instituições Religiosas</p>
				</div>

				<nav className="flex-1 p-4 space-y-2">
					{navItems.map((item) => {
						const Icon = item.icon;
						return (
							<button
								key={item.id}
								onClick={() => onNavigate(item.id)}
								className={cn(
									"w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all",
									currentPage === item.id
										? "bg-blue-700 text-white shadow-lg"
										: "text-blue-100 hover:bg-blue-800 hover:text-white"
								)}
							>
								<Icon className="h-5 w-5" />
								<span className="font-medium">{item.label}</span>
							</button>
						);
					})}
				</nav>

				<div className="p-4 border-t border-blue-700">
					<div className="mb-3 px-2">
						<p className="text-sm font-medium text-blue-100">{currentUser?.full_name}</p>
						<p className="text-xs text-blue-300">{isAdmin ? "Administrador" : "Usuário"}</p>
					</div>
					<Button
						variant="ghost"
						className="w-full justify-start text-blue-100 hover:bg-blue-800 hover:text-white"
						onClick={logout}
					>
						<LogOut className="mr-2 h-4 w-4" />
						Sair
					</Button>
				</div>
			</aside>

			{/* Mobile Sidebar */}
			{isSidebarOpen && (
				<div className="fixed inset-0 z-50 md:hidden">
					<div className="absolute inset-0 bg-black/50" onClick={() => setIsSidebarOpen(false)} />
					<aside className="absolute left-0 top-0 bottom-0 w-64 bg-[#1e3a8a] text-white shadow-xl">
						<div className="p-4 border-b border-blue-700">
							<div className="flex justify-between items-start">
								<div className="flex-1">
									{(credentialSettings?.organization_logo_url || credentialSettings?.state_logo_url) && (
										<div className="flex items-center gap-2 mb-2">
											{credentialSettings.organization_logo_url && (
												<img
													src={credentialSettings.organization_logo_url}
													alt="Logo da Organização"
													className="h-10 w-10 object-contain rounded bg-white/10 p-1"
												/>
											)}
											{credentialSettings.state_logo_url && (
												<img
													src={credentialSettings.state_logo_url}
													alt="Logo do Estado"
													className="h-10 w-10 object-contain rounded bg-white/10 p-1"
												/>
											)}
										</div>
									)}
									<h1 className="text-lg font-bold">Sistema de Visitas</h1>
									<p className="text-xs text-blue-200 mt-1">Instituições Religiosas</p>
								</div>
								<button onClick={() => setIsSidebarOpen(false)}>
									<X className="h-6 w-6" />
								</button>
							</div>
						</div>

						<nav className="p-4 space-y-2">
							{navItems.map((item) => {
								const Icon = item.icon;
								return (
									<button
										key={item.id}
										onClick={() => {
											onNavigate(item.id);
											setIsSidebarOpen(false);
										}}
										className={cn(
											"w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all",
											currentPage === item.id
												? "bg-blue-700 text-white shadow-lg"
												: "text-blue-100 hover:bg-blue-800 hover:text-white"
										)}
									>
										<Icon className="h-5 w-5" />
										<span className="font-medium">{item.label}</span>
									</button>
								);
							})}
						</nav>

						<div className="absolute bottom-0 left-0 right-0 p-4 border-t border-blue-700">
							<div className="mb-3 px-2">
								<p className="text-sm font-medium text-blue-100">{currentUser?.full_name}</p>
								<p className="text-xs text-blue-300">{isAdmin ? "Administrador" : "Usuário"}</p>
							</div>
							<Button
								variant="ghost"
								className="w-full justify-start text-blue-100 hover:bg-blue-800 hover:text-white"
								onClick={logout}
							>
								<LogOut className="mr-2 h-4 w-4" />
								Sair
							</Button>
						</div>
					</aside>
				</div>
			)}

			{/* Main Content */}
			<main className="flex-1 flex flex-col overflow-hidden">
				{/* Mobile Header */}
				<header className="md:hidden bg-white border-b px-4 py-3 flex items-center justify-between">
					<button onClick={() => setIsSidebarOpen(true)}>
						<Menu className="h-6 w-6" />
					</button>
					<h1 className="font-bold text-lg">Sistema de Visitas</h1>
					<div className="w-6" />
				</header>

				{/* Content Area */}
				<div className="flex-1 overflow-auto p-4 md:p-6">
					{children}
				</div>
			</main>
		</div>
	);
}
