import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { AuthorizedReligiousMemberORM, AuthorizedReligiousMemberMemberRole, type AuthorizedReligiousMemberModel } from "@/sdk/database/orm/orm_authorized_religious_member";
import { ReligiousInstitutionORM, type ReligiousInstitutionModel } from "@/sdk/database/orm/orm_religious_institution";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Edit, Trash2, Users, Search, ToggleLeft, ToggleRight, CreditCard } from "lucide-react";
import { MemberForm } from "./MemberForm";
import { CredentialGenerator } from "../credentials/CredentialGenerator";

export function AuthorizedMembersPage() {
	const { isAdmin } = useAuth();
	const [members, setMembers] = useState<AuthorizedReligiousMemberModel[]>([]);
	const [institutions, setInstitutions] = useState<ReligiousInstitutionModel[]>([]);
	const [loading, setLoading] = useState(true);
	const [isFormOpen, setIsFormOpen] = useState(false);
	const [editingMember, setEditingMember] = useState<AuthorizedReligiousMemberModel | null>(null);
	const [searchTerm, setSearchTerm] = useState("");
	const [isCredentialOpen, setIsCredentialOpen] = useState(false);
	const [credentialMember, setCredentialMember] = useState<AuthorizedReligiousMemberModel | null>(null);

	useEffect(() => {
		loadData();
	}, []);

	const loadData = async () => {
		setLoading(true);
		try {
			const memberORM = AuthorizedReligiousMemberORM.getInstance();
			const instORM = ReligiousInstitutionORM.getInstance();

			const [membersData, institutionsData] = await Promise.all([
				memberORM.getAllAuthorizedReligiousMember(),
				instORM.getAllReligiousInstitution(),
			]);

			setMembers(membersData);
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

	const getRoleLabel = (role: AuthorizedReligiousMemberMemberRole) => {
		const labels = {
			[AuthorizedReligiousMemberMemberRole.Coordinator]: "Coordenador",
			[AuthorizedReligiousMemberMemberRole.Supervisor]: "Supervisor",
			[AuthorizedReligiousMemberMemberRole.Member]: "Membro",
			[AuthorizedReligiousMemberMemberRole.Unspecified]: "Não especificado",
		};
		return labels[role];
	};

	const getRoleBadgeVariant = (role: AuthorizedReligiousMemberMemberRole) => {
		if (role === AuthorizedReligiousMemberMemberRole.Coordinator) return "default" as const;
		if (role === AuthorizedReligiousMemberMemberRole.Supervisor) return "secondary" as const;
		return "outline" as const;
	};

	const formatCPFDisplay = (cpf: string) => {
		const numbers = cpf.replace(/\D/g, "");
		if (numbers.length !== 11) return cpf;
		return `${numbers.slice(0, 3)}.${numbers.slice(3, 6)}.${numbers.slice(6, 9)}-${numbers.slice(9, 11)}`;
	};

	const handleToggleActive = async (member: AuthorizedReligiousMemberModel) => {
		try {
			const orm = AuthorizedReligiousMemberORM.getInstance();
			const updatedMember = { ...member, is_active: !member.is_active };
			await orm.setAuthorizedReligiousMemberById(member.id, updatedMember);
			loadData();
		} catch (error) {
			console.error("Error toggling member:", error);
			alert("Erro ao alterar status do membro");
		}
	};

	const handleEdit = (member: AuthorizedReligiousMemberModel) => {
		setEditingMember(member);
		setIsFormOpen(true);
	};

	const handleDelete = async (memberId: string) => {
		if (!window.confirm("Tem certeza que deseja excluir este membro?")) {
			return;
		}

		try {
			const orm = AuthorizedReligiousMemberORM.getInstance();
			await orm.deleteAuthorizedReligiousMemberByIDs([memberId]);
			loadData();
		} catch (error) {
			console.error("Error deleting member:", error);
			alert("Erro ao excluir membro");
		}
	};

	const handleFormSuccess = () => {
		setIsFormOpen(false);
		setEditingMember(null);
		loadData();
	};

	const handleCloseDialog = () => {
		setIsFormOpen(false);
		setEditingMember(null);
	};

	const handleGenerateCredential = (member: AuthorizedReligiousMemberModel) => {
		setCredentialMember(member);
		setIsCredentialOpen(true);
	};

	const handleCloseCredential = () => {
		setIsCredentialOpen(false);
		setCredentialMember(null);
	};

	const getInstitutionForMember = (institutionId: string) => {
		return institutions.find(i => i.id === institutionId);
	};

	const filteredMembers = members.filter(member =>
		member.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
		member.cpf.includes(searchTerm) ||
		member.prison_unit_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
		getInstitutionName(member.institution_id).toLowerCase().includes(searchTerm.toLowerCase())
	);

	if (loading) {
		return <div className="text-center py-12">Carregando membros...</div>;
	}

	return (
		<div className="space-y-6">
			<div className="flex justify-between items-center">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Membros Autorizados</h1>
					<p className="text-gray-600 mt-1">Gerencie membros religiosos autorizados a realizar visitas</p>
				</div>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
				<Card className="bg-white shadow-md border-l-4 border-l-[#1e3a8a]">
					<CardContent className="pt-6">
						<div className="text-2xl font-bold text-[#1e3a8a]">{members.length}</div>
						<p className="text-sm text-gray-600 mt-1">Total de Membros</p>
					</CardContent>
				</Card>
				<Card className="bg-white shadow-md border-l-4 border-l-green-500">
					<CardContent className="pt-6">
						<div className="text-2xl font-bold text-green-600">
							{members.filter(m => m.is_active).length}
						</div>
						<p className="text-sm text-gray-600 mt-1">Ativos</p>
					</CardContent>
				</Card>
				<Card className="bg-white shadow-md border-l-4 border-l-blue-500">
					<CardContent className="pt-6">
						<div className="text-2xl font-bold text-blue-600">
							{members.filter(m => m.member_role === AuthorizedReligiousMemberMemberRole.Coordinator).length}
						</div>
						<p className="text-sm text-gray-600 mt-1">Coordenadores</p>
					</CardContent>
				</Card>
				<Card className="bg-white shadow-md border-l-4 border-l-purple-500">
					<CardContent className="pt-6">
						<div className="text-2xl font-bold text-purple-600">
							{members.filter(m => m.member_role === AuthorizedReligiousMemberMemberRole.Supervisor).length}
						</div>
						<p className="text-sm text-gray-600 mt-1">Supervisores</p>
					</CardContent>
				</Card>
			</div>

			<div className="flex gap-4">
				<Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
					<DialogTrigger asChild>
						<Button
							onClick={() => {
								setEditingMember(null);
								setIsFormOpen(true);
							}}
							className="bg-[#1e3a8a] hover:bg-[#1e3a8a]/90"
						>
							<Plus className="mr-2 h-4 w-4" />
							Novo Membro
						</Button>
					</DialogTrigger>
					<DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
						<DialogHeader>
							<DialogTitle>
								{editingMember ? "Editar Membro" : "Cadastrar Novo Membro"}
							</DialogTitle>
						</DialogHeader>
						<MemberForm
							onSuccess={handleFormSuccess}
							editingMember={editingMember}
							onCancel={handleCloseDialog}
							institutions={institutions}
						/>
					</DialogContent>
				</Dialog>

				<div className="flex-1 relative">
					<Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
					<Input
						placeholder="Buscar por nome, CPF, unidade ou instituição..."
						value={searchTerm}
						onChange={(e) => setSearchTerm(e.target.value)}
						className="pl-10"
					/>
				</div>
			</div>

			<Card className="bg-white shadow-lg">
				<CardHeader>
					<CardTitle className="text-xl flex items-center gap-2">
						<Users className="h-5 w-5" />
						Membros Cadastrados
					</CardTitle>
					<CardDescription>{filteredMembers.length} membro(s) encontrado(s)</CardDescription>
				</CardHeader>
				<CardContent>
					{filteredMembers.length === 0 ? (
						<div className="text-center py-12 text-gray-500">
							Nenhum membro encontrado
						</div>
					) : (
						<div className="rounded-md border overflow-x-auto">
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Nome</TableHead>
										<TableHead>CPF</TableHead>
										<TableHead>Instituição</TableHead>
										<TableHead>Unidade Prisional</TableHead>
										<TableHead>Perfil</TableHead>
										<TableHead>Contato</TableHead>
										<TableHead>Status</TableHead>
										<TableHead className="text-right">Ações</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{filteredMembers.map((member) => (
										<TableRow key={member.id}>
											<TableCell className="font-medium">{member.full_name}</TableCell>
											<TableCell>{formatCPFDisplay(member.cpf)}</TableCell>
											<TableCell>{getInstitutionName(member.institution_id)}</TableCell>
											<TableCell>{member.prison_unit_name}</TableCell>
											<TableCell>
												<Badge variant={getRoleBadgeVariant(member.member_role)}>
													{getRoleLabel(member.member_role)}
												</Badge>
											</TableCell>
											<TableCell>
												<div className="text-sm">
													{member.phone && <div>{member.phone}</div>}
													{member.email && <div className="text-gray-500">{member.email}</div>}
												</div>
											</TableCell>
											<TableCell>
												<Badge variant={member.is_active ? "default" : "secondary"}>
													{member.is_active ? "Ativo" : "Inativo"}
												</Badge>
											</TableCell>
											<TableCell className="text-right">
												<div className="flex gap-2 justify-end">
													<Button
														variant="ghost"
														size="icon"
														onClick={() => handleGenerateCredential(member)}
														title="Gerar Credencial"
													>
														<CreditCard className="h-4 w-4 text-[#1e3a8a]" />
													</Button>
													<Button
														variant="ghost"
														size="icon"
														onClick={() => handleToggleActive(member)}
														title={member.is_active ? "Desativar" : "Ativar"}
													>
														{member.is_active ? (
															<ToggleRight className="h-4 w-4 text-green-600" />
														) : (
															<ToggleLeft className="h-4 w-4 text-gray-400" />
														)}
													</Button>
													<Button
														variant="ghost"
														size="icon"
														onClick={() => handleEdit(member)}
														title="Editar"
													>
														<Edit className="h-4 w-4" />
													</Button>
													{isAdmin && (
														<Button
															variant="ghost"
															size="icon"
															onClick={() => handleDelete(member.id)}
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

			<Dialog open={isCredentialOpen} onOpenChange={setIsCredentialOpen}>
				<DialogContent className="max-w-5xl max-h-[95vh] overflow-y-auto">
					<DialogHeader>
						<DialogTitle>Gerar Credencial - {credentialMember?.full_name}</DialogTitle>
					</DialogHeader>
					{credentialMember && getInstitutionForMember(credentialMember.institution_id) && (
						<CredentialGenerator
							member={credentialMember}
							institution={getInstitutionForMember(credentialMember.institution_id)!}
						/>
					)}
					<div className="flex justify-end mt-4">
						<Button variant="outline" onClick={handleCloseCredential}>
							Fechar
						</Button>
					</div>
				</DialogContent>
			</Dialog>
		</div>
	);
}
