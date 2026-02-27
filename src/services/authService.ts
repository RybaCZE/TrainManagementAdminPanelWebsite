import { apiClient } from './api';

export interface LoginDto {
	email: string;
	password: string;
}

export interface RegisterDto {
	email: string;
	password: string;
	name?: string;
}

// Deprecated — use $lib/services/authService instead
export { authService } from '$lib/services/authService';
export type { LoginDto, RegisterDto } from '$lib/services/authService';

export const authService = {
	login: async (credentials: LoginDto) => {
		const response = await apiClient.post('/Auth/login', credentials);
		if (response.token) {
			localStorage.setItem('authToken', response.token);
		}
		return response;
	},

	register: async (userData: RegisterDto) => {
		return await apiClient.post('/Auth/register', userData);
	},

	logout: () => {
		localStorage.removeItem('authToken');
	}
};
