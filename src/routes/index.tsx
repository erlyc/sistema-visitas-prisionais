import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { LoginForm } from "@/components/LoginForm";
import { RegisterForm } from "@/components/RegisterForm";
import { MainLayout } from "@/components/MainLayout";
import { VisitsDashboard } from "@/components/visits/VisitsDashboard";
import { NewVisitPage } from "@/components/visits/NewVisitPage";
import { SchedulePage } from "@/components/visits/SchedulePage";
import { ReportsPage } from "@/components/visits/ReportsPage";
import { InstitutionsPage } from "@/components/visits/InstitutionsPage";
import { RecurringSchedulesPage } from "@/components/schedules/RecurringSchedulesPage";
import { AuthorizedMembersPage } from "@/components/members/AuthorizedMembersPage";
import { DataMigrationPage } from "@/components/migration/DataMigrationPage";
import { CredentialSettingsPage } from "@/components/credentials/CredentialSettingsPage";
import { UserManagementPage } from "@/components/users/UserManagementPage";
import { PublicCredentialValidation } from "@/components/credentials/PublicCredentialValidation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
	component: App,
});

function App() {
	const { isAuthenticated, loading } = useAuth();
	const [currentPage, setCurrentPage] = useState<"dashboard" | "visits" | "schedule" | "reports" | "institutions" | "recurring-schedules" | "members" | "migration" | "credential-settings" | "users">("dashboard");
	const [showValidation, setShowValidation] = useState(false);

	// Check URL hash for validation mode
	useEffect(() => {
		if (window.location.hash === "#validar") {
			setShowValidation(true);
		}
	}, []);

	// If validation mode is active, show only validation page
	if (showValidation) {
		return <PublicCredentialValidation />;
	}

	if (loading) {
		return (
			<div className="flex items-center justify-center min-h-screen bg-gray-50">
				<div className="text-lg">Carregando...</div>
			</div>
		);
	}

	if (isAuthenticated) {
		return (
			<MainLayout currentPage={currentPage} onNavigate={setCurrentPage}>
				{currentPage === "dashboard" && <VisitsDashboard />}
				{currentPage === "visits" && <NewVisitPage />}
				{currentPage === "schedule" && <SchedulePage />}
				{currentPage === "recurring-schedules" && <RecurringSchedulesPage />}
				{currentPage === "members" && <AuthorizedMembersPage />}
				{currentPage === "reports" && <ReportsPage />}
				{currentPage === "institutions" && <InstitutionsPage />}
				{currentPage === "migration" && <DataMigrationPage />}
				{currentPage === "credential-settings" && <CredentialSettingsPage />}
				{currentPage === "users" && <UserManagementPage />}
			</MainLayout>
		);
	}

	return <AuthenticationPage onShowValidation={() => setShowValidation(true)} />;
}

function AuthenticationPage({ onShowValidation }: { onShowValidation: () => void }) {
	return (
		<div className="container mx-auto flex items-center justify-center min-h-screen p-4">
			<Card className="w-full max-w-md">
				<CardHeader>
					<CardTitle className="text-2xl">Sistema de Instituições Religiosas</CardTitle>
					<CardDescription>Faça login ou crie uma conta para continuar</CardDescription>
				</CardHeader>
				<CardContent>
					<Tabs defaultValue="login">
						<TabsList className="grid w-full grid-cols-3">
							<TabsTrigger value="login">Login</TabsTrigger>
							<TabsTrigger value="register">Criar Conta</TabsTrigger>
							<TabsTrigger value="validar">Validar</TabsTrigger>
						</TabsList>
						<TabsContent value="login">
							<LoginForm />
						</TabsContent>
						<TabsContent value="register">
							<RegisterForm />
						</TabsContent>
						<TabsContent value="validar">
							<div className="space-y-4 py-4">
								<p className="text-sm text-gray-600 text-center">
									Acesse o sistema público de validação de credenciais
								</p>
								<Button onClick={onShowValidation} className="w-full" size="lg">
									Acessar Validação Pública
								</Button>
							</div>
						</TabsContent>
					</Tabs>
				</CardContent>
			</Card>
		</div>
	);
}
