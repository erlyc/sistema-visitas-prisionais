import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { ReligiousInstitutionORM, type ReligiousInstitutionModel, ReligiousInstitutionInstitutionType } from "@/sdk/database/orm/orm_religious_institution";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { InstitutionForm } from "@/components/InstitutionForm";
import { InstitutionList } from "@/components/InstitutionList";
import { LogOut, Plus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function Dashboard() {
	const { currentUser, logout, isAdmin } = useAuth();
	const [institutions, setInstitutions] = useState<ReligiousInstitutionModel[]>([]);
	const [loading, setLoading] = useState(true);
	const [isFormOpen, setIsFormOpen] = useState(false);
	const [editingInstitution, setEditingInstitution] = useState<ReligiousInstitutionModel | null>(null);

	const loadInstitutions = async () => {
		setLoading(true);
		try {
			const orm = ReligiousInstitutionORM.getInstance();
			const data = await orm.getAllReligiousInstitution();
			setInstitutions(data);
		} catch (error) {
			console.error("Error loading institutions:", error);
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		loadInstitutions();
	}, []);

	const handleFormSuccess = () => {
		setIsFormOpen(false);
		setEditingInstitution(null);
		loadInstitutions();
	};

	const handleEdit = (institution: ReligiousInstitutionModel) => {
		setEditingInstitution(institution);
		setIsFormOpen(true);
	};

	const handleDelete = async (institutionId: string) => {
		if (!window.confirm("Tem certeza que deseja excluir esta instituição?")) {
			return;
		}

		try {
			const orm = ReligiousInstitutionORM.getInstance();
			await orm.deleteReligiousInstitutionByIDs([institutionId]);
			loadInstitutions();
		} catch (error) {
			console.error("Error deleting institution:", error);
			alert("Erro ao excluir instituição");
		}
	};

	const handleCloseDialog = () => {
		setIsFormOpen(false);
		setEditingInstitution(null);
	};

	return (
		<div className="container mx-auto p-4 max-w-7xl">
			<div className="flex justify-between items-center mb-6">
				<div>
					<h1 className="text-3xl font-bold">Sistema de Instituições Religiosas</h1>
					<p className="text-muted-foreground mt-1">
						Bem-vindo, {currentUser?.full_name} {isAdmin && "(Administrador)"}
					</p>
				</div>
				<Button variant="outline" onClick={logout}>
					<LogOut className="mr-2 h-4 w-4" />
					Sair
				</Button>
			</div>

			<div className="mb-6">
				<Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
					<DialogTrigger asChild>
						<Button onClick={() => { setEditingInstitution(null); setIsFormOpen(true); }}>
							<Plus className="mr-2 h-4 w-4" />
							Nova Instituição
						</Button>
					</DialogTrigger>
					<DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
						<DialogHeader>
							<DialogTitle>
								{editingInstitution ? "Editar Instituição" : "Cadastrar Nova Instituição"}
							</DialogTitle>
						</DialogHeader>
						<InstitutionForm
							onSuccess={handleFormSuccess}
							editingInstitution={editingInstitution}
							onCancel={handleCloseDialog}
						/>
					</DialogContent>
				</Dialog>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Instituições Cadastradas</CardTitle>
					<CardDescription>
						{institutions.length} {institutions.length === 1 ? "instituição cadastrada" : "instituições cadastradas"}
					</CardDescription>
				</CardHeader>
				<CardContent>
					{loading ? (
						<div className="text-center py-8">Carregando...</div>
					) : (
						<InstitutionList
							institutions={institutions}
							onEdit={handleEdit}
							onDelete={handleDelete}
							isAdmin={isAdmin}
						/>
					)}
				</CardContent>
			</Card>
		</div>
	);
}
