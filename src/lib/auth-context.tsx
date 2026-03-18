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
const LOCAL_USERS_KEY = "local_users_store";

// ---------------------------------------------------------------------------
// Local (localStorage) user storage – used as fallback when DataStore is
// unreachable (e.g. standalone Vercel deployment without Creao platform token)
// ---------------------------------------------------------------------------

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

function localGetUserByEmail(email: string): UserModel | undefined {
	return getLocalUsers().find(u => u.email.toLowerCase() === email.toLowerCase());
}

function localGetUserById(id: string): UserModel | undefined {
	return getLocalUsers().find(u => u.id === id);
}

function localInsertUser(user: Omit<UserModel, "id" | "data_creator" | "data_updater" | "create_time" | "update_time">): UserModel {
	const now = String(Math.floor(Date.now() / 1000));
	const newUser: UserModel = {
		id: crypto.randomUUID(),
		data_creator: "",
		data_updater: "",
		create_time: now,
		update_time: now,
		email: user.email,
		password_hash: user.password_hash,
		full_name: user.full_name,
		role: user.role,
	};
	const users = getLocalUsers();
	users.push(newUser);
	saveLocalUsers(users);
	return newUser;
}

function localUpdateUser(id: string, data: Partial<UserModel>) {
	const users = getLocalUsers();
	const idx = users.findIndex(u => u.id === id);
	if (idx !== -1) {
		users[idx] = { ...users[idx], ...data, update_time: String(Math.floor(Date.now() / 1000)) };
		saveLocalUsers(users);
	}
}

// ---------------------------------------------------------------------------
// Detect whether DataStore is reachable by trying a lightweight call.
// If it fails (no Creao token / network error), we fall back to localStorage.
// ---------------------------------------------------------------------------

async function isDataStoreAvailable(): Promise<boolean> {
	try {
		const userORM = UserORM.getInstance();
		await userORM.getAllUser();
		return true;
	} catch {
		return false;
	}
}

export function AuthProvider({ children }: { children: ReactNode }) {
	const [currentUser, setCurrentUser] = useState<UserModel | null>(null);
	const [loading, setLoading] = useState(true);
	const [useLocal, setUseLocal] = useState(false);

	useEffect(() => {
		const initAuth = async () => {
			const dataStoreOk = await isDataStoreAvailable();
			const localMode = !dataStoreOk;
			setUseLocal(localMode);

			if (!localMode) {
				// ---------- DataStore available (Creao platform) ----------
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
			} else {
				// ---------- Local mode (Vercel standalone) ----------
				// Ensure default admin "Erlyc" exists
				const localUsers = getLocalUsers();
				const erlyc = localUsers.find(u => u.full_name.toLowerCase() === "erlyc");
				if (erlyc) {
					const expectedHash = await hashPassword("Erlyc123");
					if (erlyc.role !== UserRole.Admin || erlyc.password_hash !== expectedHash) {
						localUpdateUser(erlyc.id, { role: UserRole.Admin, password_hash: expectedHash });
					}
				}

				const storedUserId = localStorage.getItem(SESSION_KEY);
				if (storedUserId) {
					const user = localGetUserById(storedUserId);
					if (user) {
						setCurrentUser(user);
					} else {
						localStorage.removeItem(SESSION_KEY);
					}
				}
			}

			setLoading(false);
		};

		initAuth();
	}, []);

	const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
		try {
			const passwordHash = await hashPassword(password);

			if (useLocal) {
				// --- Local mode ---
				const user = localGetUserByEmail(email);
				if (!user) {
					return { success: false, error: "Email não encontrado" };
				}
				if (user.password_hash !== passwordHash) {
					return { success: false, error: "Senha incorreta" };
				}
				setCurrentUser(user);
				localStorage.setItem(SESSION_KEY, user.id);
				return { success: true };
			}

			// --- DataStore mode ---
			const userORM = UserORM.getInstance();
			const users = await userORM.getUserByEmail(email);

			if (users.length === 0) {
				return { success: false, error: "Email não encontrado" };
			}

			const user = users[0];

			if (user.password_hash !== passwordHash) {
				return { success: false, error: "Senha incorreta" };
			}

			setCurrentUser(user);
			localStorage.setItem(SESSION_KEY, user.id);
			return { success: true };
		} catch (error) {
			console.error("Login error:", error);
			return { success: false, error: "Erro ao fazer login. Verifique sua conexão." };
		}
	};

	const register = async (email: string, password: string, fullName: string): Promise<{ success: boolean; error?: string }> => {
		try {
			const passwordHash = await hashPassword(password);

			if (useLocal) {
				// --- Local mode ---
				const existing = localGetUserByEmail(email);
				if (existing) {
					return { success: false, error: "Email já cadastrado" };
				}

				const allUsers = getLocalUsers();
				const assignedRole = allUsers.length === 0 ? UserRole.Admin : UserRole.User;

				const newUser = localInsertUser({
					email,
					password_hash: passwordHash,
					full_name: fullName,
					role: assignedRole,
				});

				setCurrentUser(newUser);
				localStorage.setItem(SESSION_KEY, newUser.id);
				return { success: true };
			}

			// --- DataStore mode ---
			const userORM = UserORM.getInstance();

			const existingUsers = await userORM.getUserByEmail(email);
			if (existingUsers.length > 0) {
				return { success: false, error: "Email já cadastrado" };
			}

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
			return { success: false, error: "Erro ao criar conta. Verifique sua conexão." };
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
