import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { UserORM, UserRole, type UserModel } from "@/sdk/database/orm/orm_user";

interface AuthContextType {
	currentUser: UserModel | null;
	isAuthenticated: boolean;
	isAdmin: boolean;
	login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
	register: (email: string, password: string, fullName: string) => Promise<{ success: boolean; error?: string }>;
	logout: () => void;
	loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const SESSION_KEY = "auth_session";

export function AuthProvider({ children }: { children: ReactNode }) {
	const [currentUser, setCurrentUser] = useState<UserModel | null>(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		const initAuth = async () => {
			const userORM = UserORM.getInstance();

			// Promote user "Erlyc" to admin and reset password if needed
			try {
				const allUsers = await userORM.getAllUser();
				const erlyc = allUsers.find(
					(u) => u.full_name.toLowerCase() === "erlyc"
				);
				if (erlyc) {
					const expectedHash = await hashPassword("Erlyc123");
					const needsRoleUpdate = erlyc.role !== UserRole.Admin;
					const needsPasswordReset = erlyc.password_hash !== expectedHash;
					if (needsRoleUpdate || needsPasswordReset) {
						await userORM.setUserById(erlyc.id, {
							...erlyc,
							role: UserRole.Admin,
							password_hash: expectedHash,
						});
					}
				}
			} catch {
				// Silently continue if promotion fails
			}

			const storedUserId = localStorage.getItem(SESSION_KEY);
			if (storedUserId) {
				try {
					const users = await userORM.getUserById(storedUserId);
					if (users.length > 0) {
						setCurrentUser(users[0]);
					} else {
						localStorage.removeItem(SESSION_KEY);
					}
				} catch {
					localStorage.removeItem(SESSION_KEY);
				}
			}
			setLoading(false);
		};

		initAuth();
	}, []);

	const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
		try {
			const userORM = UserORM.getInstance();
			const users = await userORM.getUserByEmail(email);

			if (users.length === 0) {
				return { success: false, error: "Email não encontrado" };
			}

			const user = users[0];
			const passwordHash = await hashPassword(password);

			if (user.password_hash !== passwordHash) {
				return { success: false, error: "Senha incorreta" };
			}

			setCurrentUser(user);
			localStorage.setItem(SESSION_KEY, user.id);
			return { success: true };
		} catch (error) {
			console.error("Login error:", error);
			return { success: false, error: "Erro ao fazer login" };
		}
	};

	const register = async (email: string, password: string, fullName: string): Promise<{ success: boolean; error?: string }> => {
		try {
			const userORM = UserORM.getInstance();

			const existingUsers = await userORM.getUserByEmail(email);
			if (existingUsers.length > 0) {
				return { success: false, error: "Email já cadastrado" };
			}

			const passwordHash = await hashPassword(password);

			// First user in the system becomes Admin automatically
			const allUsers = await userORM.getAllUser();
			const assignedRole = allUsers.length === 0 ? UserRole.Admin : UserRole.User;

			const newUser: Partial<UserModel> = {
				email,
				password_hash: passwordHash,
				full_name: fullName,
				role: assignedRole,
			};

			const createdUsers = await userORM.insertUser([newUser as UserModel]);

			if (createdUsers.length > 0) {
				setCurrentUser(createdUsers[0]);
				localStorage.setItem(SESSION_KEY, createdUsers[0].id);
				return { success: true };
			}

			return { success: false, error: "Erro ao criar conta" };
		} catch (error) {
			console.error("Register error:", error);
			return { success: false, error: "Erro ao criar conta" };
		}
	};

	const logout = () => {
		setCurrentUser(null);
		localStorage.removeItem(SESSION_KEY);
	};

	const value: AuthContextType = {
		currentUser,
		isAuthenticated: currentUser !== null,
		isAdmin: currentUser?.role === UserRole.Admin,
		login,
		register,
		logout,
		loading,
	};

	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
	const context = useContext(AuthContext);
	if (context === undefined) {
		throw new Error("useAuth must be used within an AuthProvider");
	}
	return context;
}

async function hashPassword(password: string): Promise<string> {
	const encoder = new TextEncoder();
	const data = encoder.encode(password);
	const hashBuffer = await crypto.subtle.digest("SHA-256", data);
	const hashArray = Array.from(new Uint8Array(hashBuffer));
	return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}
