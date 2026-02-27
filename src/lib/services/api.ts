const API_BASE_URL = '/api';

const getAuthHeaders = (): HeadersInit => {
	const token = localStorage.getItem('authToken');
	return {
		'Content-Type': 'application/json',
		...(token && { Authorization: `Bearer ${token}` })
	};
};

export const apiClient = {
	get: async (endpoint: string) => {
		const response = await fetch(`${API_BASE_URL}${endpoint}`, {
			headers: getAuthHeaders()
		});
		if (!response.ok) {
			const errorText = await response.text();
			console.error(`API Error: ${response.status}`, errorText);
			throw new Error(`HTTP error! status: ${response.status}`);
		}
		const text = await response.text();
		return text ? JSON.parse(text) : null;
	},

	post: async (endpoint: string, data: unknown) => {
		const response = await fetch(`${API_BASE_URL}${endpoint}`, {
			method: 'POST',
			headers: getAuthHeaders(),
			body: JSON.stringify(data)
		});
		if (!response.ok) {
			const errorText = await response.text();
			console.error(`API Error: ${response.status}`, errorText);
			throw new Error(`HTTP error! status: ${response.status} - ${errorText}`);
		}
		const text = await response.text();
		return text ? JSON.parse(text) : null;
	},

	put: async (endpoint: string, data: unknown) => {
		const response = await fetch(`${API_BASE_URL}${endpoint}`, {
			method: 'PUT',
			headers: getAuthHeaders(),
			body: JSON.stringify(data)
		});
		if (!response.ok) {
			const errorText = await response.text();
			console.error(`API Error: ${response.status}`, errorText);
			throw new Error(`HTTP error! status: ${response.status} - ${errorText}`);
		}
		const text = await response.text();
		return text ? JSON.parse(text) : null;
	},

	patch: async (endpoint: string, data: unknown) => {
		const response = await fetch(`${API_BASE_URL}${endpoint}`, {
			method: 'PATCH',
			headers: getAuthHeaders(),
			body: JSON.stringify(data)
		});
		if (!response.ok) {
			const errorText = await response.text();
			console.error(`API Error: ${response.status}`, errorText);
			throw new Error(`HTTP error! status: ${response.status} - ${errorText}`);
		}
		const text = await response.text();
		return text ? JSON.parse(text) : null;
	},

	delete: async (endpoint: string) => {
		const response = await fetch(`${API_BASE_URL}${endpoint}`, {
			method: 'DELETE',
			headers: getAuthHeaders()
		});
		if (!response.ok) {
			const errorText = await response.text();
			console.error(`API Error: ${response.status}`, errorText);
			throw new Error(`HTTP error! status: ${response.status}`);
		}
		const text = await response.text();
		return text ? JSON.parse(text) : null;
	}
};
