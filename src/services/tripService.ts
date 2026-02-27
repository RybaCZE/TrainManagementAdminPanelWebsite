import { apiClient } from './api';

export const tripService = {
	getTrips: async () => {
		return await apiClient.get('/Trips');
	},

	getTripById: async (id: number) => {
		return await apiClient.get(`/Trips/${id}`);
	},

	getTripSeats: async (id: number) => {
		return await apiClient.get(`/Trips/${id}/seats`);
	}
};
