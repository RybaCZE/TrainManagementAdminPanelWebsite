const API_BASE_URL = 'http://localhost:5082/api';

export const getAuthHeaders = (): HeadersInit => {
	const token = localStorage.getItem('authToken');
	return {
		'Content-Type': 'application/json',
		...(token && { Authorization: `Bearer ${token}` })
	};
};

// Deprecated — use $lib/services/api instead
export { apiClient } from '$lib/services/api';
