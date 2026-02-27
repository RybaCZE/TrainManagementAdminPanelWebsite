import { apiClient } from './api';

export interface LoginDto {
	username: string;
	password: string;
}

export interface RegisterDto {
	username: string;
	password: string;
	role?: string;
}

function parseJwt(token: string): any {
	try {
		const base64Url = token.split('.')[1];
		const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
		return JSON.parse(atob(base64));
	} catch {
		return null;
	}
}

export const authService = {
	login: async (credentials: LoginDto) => {
		const response = await apiClient.post('/Auth/login', credentials);
		const token = response.token || response.accessToken;
		if (token) {
			localStorage.setItem('authToken', token);
		}
		return response;
	},

	register: async (userData: RegisterDto) => {
		return await apiClient.post('/Auth/register', userData);
	},

	logout: () => {
		localStorage.removeItem('authToken');
	},

	isAuthenticated: () => {
		const token = localStorage.getItem('authToken');
		if (!token) return false;
		const payload = parseJwt(token);
		if (!payload) return false;
		// Check if token is expired
		if (payload.exp && payload.exp * 1000 < Date.now()) {
			localStorage.removeItem('authToken');
			return false;
		}
		return true;
	},

	getRole: (): string | null => {
		const token = localStorage.getItem('authToken');
		if (!token) return null;
		const payload = parseJwt(token);
		if (!payload) return null;
		return (
			payload.role ||
			payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ||
			null
		);
	},

	isAdmin: (): boolean => {
		return authService.getRole() === 'Admin';
	}
};
