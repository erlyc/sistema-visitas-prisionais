import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { UserORM, UserRole, type UserModel } from "@/sdk/database/orm/orm_user";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Search, Shield, User, Trash2, RefreshCw, KeyRound } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

const LOCAL_USERS_KEY = "local_users_store";

function getLocalUsers(): UserModel[] {
	try {
		const raw = localStorage.getItem(LOCAL_USERS_KEY);
		if (!raw) return [];
		return JSON.parse(raw) as UserModel[];
	} catch {
		return [];
	}
}

function saveLocalUsers(users: UserModel[]) {
	localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
}

export function UserManagementPage() {
	const { isAdmin, currentUser } = useAuth();
	const [users, setUsers] = useState<UserModel[]>([]);
	const [loading, setLoading] = useState(true);
	const [searchTerm, setSearchTerm] = useState("");
	const [error, setError] = useState("");
	const [success, setSuccess] = useState("");
	const [useLocal, setUseLocal] = useState(false);

	useEffect(() => {
		loadUsers();
	}, []);

	const loadUsers = async () => {
		setLoading(true);
		setError("");
		try {
			const orm = UserORM.getInstance();
			const allUsers = await orm.getAllUser();
			setUsers(allUsers);
			setUseLocal(false);
		} catch {
			// DataStore unavailable, use local storage
			const localUsers = getLocalUsers();
			setUsers(localUsers);
			setUseLocal(true);
		} finally {
			setLoading(false);
		}
	};

	const handleRoleChange = async (user: UserModel, newRole: UserRole) => {
		if (user.id === currentUser?.id) {
			setError("Você não pode alterar seu próprio perfil");
			return;
		}

		setError("");
		setSuccess("");

		try {
			if (useLocal) {
				const allLocalUsers = getLocalUsers();
				const idx = allLocalUsers.findIndex(u => u.id === user.id);
				if (idx !== -1) {
					allLocalUsers[idx] = { ...allLocalUsers[idx], role: newRole };
					saveLocalUsers(allLocalUsers);
				}
			} else {
				const orm = UserORM.getInstance();
				const updatedUser: UserModel = {
					...user,
					role: newRole,
				};
				await orm.setUserById(user.id, updatedUser);
			}
			setSuccess(`Perfil de "${user.full_name}" alterado com sucesso`);
			await loadUsers();
		} catch (err) {
			console.error("Error updating role:", err);
			setError("Erro ao alterar perfil do usuário");
		}
	};

	const handleDeleteUser = async (user: UserModel) => {
		if (user.id === currentUser?.id) {
			setError("Você não pode excluir sua própria conta");
			return;
		}

		setError("");
		setSuccess("");

		try {
			if (useLocal) {
				const allLocalUsers = getLocalUsers().filter(u => u.id !== user.id);
				saveLocalUsers(allLocalUsers);
			} else {
				const orm = UserORM.getInstance();
				await orm.deleteUserById(user.id);
			}
			setSuccess(`Usuário "${user.full_name}" removido com sucesso`);
			await loadUsers();
		} catch (err) {
			console.error("Error deleting user:", err);
			setError("Erro ao excluir usuário");
		}
	};

	const hashPassword = async (password: string): Promise<string> => {
		const encoder = new TextEncoder();
		const data = encoder.encode(password);
		const hashBuffer = await crypto.subtle.digest("SHA-256", data);
		const hashArray = Array.from(new Uint8Array(hashBuffer));
		return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
	};

	const handleResetPassword = async (user: UserModel) => {
		setError("");
		setSuccess("");

		// Gerar senha temporária: PrimeiroNome + 123
		const firstName = user.full_name.split(" ")[0];
		const tempPassword = `${firstName}123`;

		try {
			const newPasswordHash = await hashPassword(tempPassword);

			if (useLocal) {
				const allLocalUsers = getLocalUsers();
				const idx = allLocalUsers.findIndex(u => u.id === user.id);
				if (idx !== -1) {
					allLocalUsers[idx] = { ...allLocalUsers[idx], password_hash: newPasswordHash };
					saveLocalUsers(allLocalUsers);
				}
			} else {
				const orm = UserORM.getInstance();
				const updatedUser: UserModel = {
					...user,
					password_hash: newPasswordHash,
				};
				await orm.setUserById(user.id, updatedUser);
			}

			// Mostrar a nova senha ao administrador
			setSuccess(
				`Senha de "${user.full_name}" resetada com sucesso!\n` +
				`Nova senha temporária: ${tempPassword}\n` +
				`Informe esta senha ao usuário e peça para alterá-la no primeiro login.`
			);

			// Copiar senha para clipboard
			try {
				await navigator.clipboard.writeText(tempPassword);
				setTimeout(() => {
					setSuccess(prev => prev + "\n(Senha copiada para a area de transferencia)");
				}, 100);
			} catch (clipErr) {
				console.log("Clipboard not available:", clipErr);
			}
		} catch (err) {
			console.error("Error resetting password:", err);
			setError("Erro ao resetar senha do usuário");
		}
	};

	const filteredUsers = users.filter(user =>
		user.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
		user.email.toLowerCase().includes(searchTerm.toLowerCase())
	);

	const adminUsers = filteredUsers.filter(u => u.role === UserRole.Admin);
	const regularUsers = filteredUsers.filter(u => u.role === UserRole.User);

	if (!isAdmin) {
		return (
			<div className="text-center py-12">
				<Alert variant="destructive">
					<AlertDescription>
						Apenas administradores podem acessar o gerenciamento de usuários.
					</AlertDescription>
				</Alert>
			</div>
		);
	}

	if (loading) {
		return <div className="text-center py-12">Carregando usuários...</div>;
	}

	const renderUserCard = (user: UserModel) => {
		const isCurrentUser = user.id === currentUser?.id;
		const isAdminUser = user.role === UserRole.Admin;

		return (
			<Card key={user.id} className="p-4">
				<div className="space-y-3">
					<div className="flex items-start justify-between gap-2">
						<div className="flex-1 min-w-0">
							<div className="flex items-center gap-2 flex-wrap">
								<h4 className="font-semibold text-sm">{user.full_name}</h4>
								{isCurrentUser && (
									<Badge variant="outline" className="text-xs">Você</Badge>
								)}
							</div>
							<p className="text-xs text-gray-600 truncate">{user.email}</p>
						</div>
						<div>
							{isAdminUser ? (
								<Badge className="bg-purple-600 text-xs">Admin</Badge>
							) : (
								<Badge variant="secondary" className="text-xs">Usuário</Badge>
							)}
						</div>
					</div>

					{user.create_time && (
						<p className="text-xs text-gray-500">
							Cadastrado em {new Date(parseInt(user.create_time) * 1000).toLocaleDateString("pt-BR")}
						</p>
					)}

					{!isCurrentUser && (
						<div className="flex flex-col gap-2 pt-2 border-t">
							<Select
								value={String(user.role)}
								onValueChange={(value) =>
									handleRoleChange(user, Number(value) as UserRole)
								}
							>
								<SelectTrigger className="w-full h-9 text-xs">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value={String(UserRole.Admin)}>Administrador</SelectItem>
									<SelectItem value={String(UserRole.User)}>Usuário</SelectItem>
								</SelectContent>
							</Select>

							<div className="flex gap-2">
								<AlertDialog>
									<AlertDialogTrigger asChild>
										<Button variant="outline" size="sm" className="flex-1 text-xs gap-1">
											<KeyRound className="h-3 w-3" />
											Resetar Senha
										</Button>
									</AlertDialogTrigger>
									<AlertDialogContent className="max-w-[90vw] sm:max-w-md">
										<AlertDialogHeader>
											<AlertDialogTitle className="text-base">Resetar Senha</AlertDialogTitle>
											<AlertDialogDescription className="text-sm">
												Tem certeza que deseja resetar a senha de "{user.full_name}"?
												Uma nova senha temporária será gerada automaticamente.
											</AlertDialogDescription>
										</AlertDialogHeader>
										<AlertDialogFooter className="flex-col sm:flex-row gap-2">
											<AlertDialogCancel className="m-0">Cancelar</AlertDialogCancel>
											<AlertDialogAction
												onClick={() => handleResetPassword(user)}
												className="bg-blue-600 text-white hover:bg-blue-700 m-0"
											>
												Resetar Senha
											</AlertDialogAction>
										</AlertDialogFooter>
									</AlertDialogContent>
								</AlertDialog>

								<AlertDialog>
									<AlertDialogTrigger asChild>
										<Button variant="destructive" size="sm" className="flex-1 text-xs gap-1">
											<Trash2 className="h-3 w-3" />
											Excluir
										</Button>
									</AlertDialogTrigger>
									<AlertDialogContent className="max-w-[90vw] sm:max-w-md">
										<AlertDialogHeader>
											<AlertDialogTitle className="text-base">Confirmar exclusão</AlertDialogTitle>
											<AlertDialogDescription className="text-sm">
												Tem certeza que deseja excluir o usuário "{user.full_name}" ({user.email})?
												Esta ação não pode ser desfeita.
											</AlertDialogDescription>
										</AlertDialogHeader>
										<AlertDialogFooter className="flex-col sm:flex-row gap-2">
											<AlertDialogCancel className="m-0">Cancelar</AlertDialogCancel>
											<AlertDialogAction
												onClick={() => handleDeleteUser(user)}
												className="bg-destructive text-white hover:bg-destructive/90 m-0"
											>
												Excluir
											</AlertDialogAction>
										</AlertDialogFooter>
									</AlertDialogContent>
								</AlertDialog>
							</div>
						</div>
					)}
				</div>
			</Card>
		);
	};

	const renderUserRow = (user: UserModel) => {
		const isCurrentUser = user.id === currentUser?.id;
		const isAdminUser = user.role === UserRole.Admin;

		return (
			<TableRow key={user.id}>
				<TableCell className="font-medium">
					<div className="flex items-center gap-2">
						{user.full_name}
						{isCurrentUser && (
							<Badge variant="outline" className="text-xs">Você</Badge>
						)}
					</div>
				</TableCell>
				<TableCell>{user.email}</TableCell>
				<TableCell>
					{isAdminUser ? (
						<Badge className="bg-purple-600">Administrador</Badge>
					) : (
						<Badge variant="secondary">Usuário</Badge>
					)}
				</TableCell>
				<TableCell>
					{user.create_time
						? new Date(parseInt(user.create_time) * 1000).toLocaleDateString("pt-BR")
						: "—"}
				</TableCell>
				<TableCell>
					<div className="flex items-center gap-2">
						{!isCurrentUser && (
							<>
								<Select
									value={String(user.role)}
									onValueChange={(value) =>
										handleRoleChange(user, Number(value) as UserRole)
									}
								>
									<SelectTrigger className="w-[160px] h-8 text-xs">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value={String(UserRole.Admin)}>Administrador</SelectItem>
										<SelectItem value={String(UserRole.User)}>Usuário</SelectItem>
									</SelectContent>
								</Select>

								<AlertDialog>
									<AlertDialogTrigger asChild>
										<Button variant="outline" size="icon" className="h-8 w-8" title="Resetar Senha">
											<KeyRound className="h-4 w-4" />
										</Button>
									</AlertDialogTrigger>
									<AlertDialogContent>
										<AlertDialogHeader>
											<AlertDialogTitle>Resetar Senha</AlertDialogTitle>
											<AlertDialogDescription>
												Tem certeza que deseja resetar a senha de "{user.full_name}"?
												Uma nova senha temporária será gerada automaticamente.
											</AlertDialogDescription>
										</AlertDialogHeader>
										<AlertDialogFooter>
											<AlertDialogCancel>Cancelar</AlertDialogCancel>
											<AlertDialogAction
												onClick={() => handleResetPassword(user)}
												className="bg-blue-600 text-white hover:bg-blue-700"
											>
												Resetar Senha
											</AlertDialogAction>
										</AlertDialogFooter>
									</AlertDialogContent>
								</AlertDialog>

								<AlertDialog>
									<AlertDialogTrigger asChild>
										<Button variant="destructive" size="icon" className="h-8 w-8">
											<Trash2 className="h-4 w-4" />
										</Button>
									</AlertDialogTrigger>
									<AlertDialogContent>
										<AlertDialogHeader>
											<AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
											<AlertDialogDescription>
												Tem certeza que deseja excluir o usuário "{user.full_name}" ({user.email})?
												Esta ação não pode ser desfeita.
											</AlertDialogDescription>
										</AlertDialogHeader>
										<AlertDialogFooter>
											<AlertDialogCancel>Cancelar</AlertDialogCancel>
											<AlertDialogAction
												onClick={() => handleDeleteUser(user)}
												className="bg-destructive text-white hover:bg-destructive/90"
											>
												Excluir
											</AlertDialogAction>
										</AlertDialogFooter>
									</AlertDialogContent>
								</AlertDialog>
							</>
						)}
					</div>
				</TableCell>
			</TableRow>
		);
	};

	return (
		<div className="space-y-4 md:space-y-6">
			<div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
				<div>
					<h1 className="text-2xl md:text-3xl font-bold text-gray-900">Gerenciamento de Usuários</h1>
					<p className="text-sm md:text-base text-gray-600 mt-1">Gerencie usuários e suas permissões no sistema</p>
				</div>
				<Button variant="outline" onClick={loadUsers} className="gap-2 self-start sm:self-auto">
					<RefreshCw className="h-4 w-4" />
					Atualizar
				</Button>
			</div>

			{error && (
				<Alert variant="destructive">
					<AlertDescription>{error}</AlertDescription>
				</Alert>
			)}

			{success && (
				<Alert className="bg-green-50 border-green-200 text-green-800">
					<AlertDescription className="whitespace-pre-line">{success}</AlertDescription>
				</Alert>
			)}

			<div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
				<Card className="bg-white shadow-md border-l-4 border-l-[#1e3a8a]">
					<CardContent className="pt-4 md:pt-6">
						<div className="text-xl md:text-2xl font-bold text-[#1e3a8a]">{users.length}</div>
						<p className="text-xs md:text-sm text-gray-600 mt-1">Total de Usuários</p>
					</CardContent>
				</Card>
				<Card className="bg-white shadow-md border-l-4 border-l-purple-500">
					<CardContent className="pt-4 md:pt-6">
						<div className="text-xl md:text-2xl font-bold text-purple-600">
							{users.filter(u => u.role === UserRole.Admin).length}
						</div>
						<p className="text-xs md:text-sm text-gray-600 mt-1">Administradores</p>
					</CardContent>
				</Card>
				<Card className="bg-white shadow-md border-l-4 border-l-blue-500">
					<CardContent className="pt-4 md:pt-6">
						<div className="text-xl md:text-2xl font-bold text-blue-600">
							{users.filter(u => u.role === UserRole.User).length}
						</div>
						<p className="text-xs md:text-sm text-gray-600 mt-1">Usuários Regulares</p>
					</CardContent>
				</Card>
			</div>

			<div className="flex gap-4">
				<div className="flex-1 relative">
					<Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
					<Input
						placeholder="Buscar por nome ou email..."
						value={searchTerm}
						onChange={(e) => setSearchTerm(e.target.value)}
						className="pl-10"
					/>
				</div>
			</div>

			{/* Administradores */}
			<Card className="bg-white shadow-lg">
				<CardHeader>
					<CardTitle className="text-lg md:text-xl flex items-center gap-2">
						<Shield className="h-4 w-4 md:h-5 md:w-5 text-purple-600" />
						Administradores
					</CardTitle>
					<CardDescription className="text-xs md:text-sm">{adminUsers.length} usuário(s) com perfil de administrador</CardDescription>
				</CardHeader>
				<CardContent>
					{adminUsers.length === 0 ? (
						<div className="text-center py-8 text-sm text-gray-500">
							Nenhum administrador encontrado
						</div>
					) : (
						<>
							{/* Mobile view - Cards */}
							<div className="md:hidden space-y-3">
								{adminUsers.map(renderUserCard)}
							</div>

							{/* Desktop view - Table */}
							<div className="hidden md:block rounded-md border overflow-x-auto">
								<Table>
									<TableHeader>
										<TableRow>
											<TableHead>Nome</TableHead>
											<TableHead>Email</TableHead>
											<TableHead>Perfil</TableHead>
											<TableHead>Data de Cadastro</TableHead>
											<TableHead>Ações</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{adminUsers.map(renderUserRow)}
									</TableBody>
								</Table>
							</div>
						</>
					)}
				</CardContent>
			</Card>

			{/* Usuários Regulares */}
			<Card className="bg-white shadow-lg">
				<CardHeader>
					<CardTitle className="text-lg md:text-xl flex items-center gap-2">
						<User className="h-4 w-4 md:h-5 md:w-5 text-blue-600" />
						Usuários Regulares
					</CardTitle>
					<CardDescription className="text-xs md:text-sm">{regularUsers.length} usuário(s) com perfil regular</CardDescription>
				</CardHeader>
				<CardContent>
					{regularUsers.length === 0 ? (
						<div className="text-center py-8 text-sm text-gray-500">
							Nenhum usuário regular encontrado
						</div>
					) : (
						<>
							{/* Mobile view - Cards */}
							<div className="md:hidden space-y-3">
								{regularUsers.map(renderUserCard)}
							</div>

							{/* Desktop view - Table */}
							<div className="hidden md:block rounded-md border overflow-x-auto">
								<Table>
									<TableHeader>
										<TableRow>
											<TableHead>Nome</TableHead>
											<TableHead>Email</TableHead>
											<TableHead>Perfil</TableHead>
											<TableHead>Data de Cadastro</TableHead>
											<TableHead>Ações</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{regularUsers.map(renderUserRow)}
									</TableBody>
								</Table>
							</div>
						</>
					)}
				</CardContent>
			</Card>
		</div>
	);
}
