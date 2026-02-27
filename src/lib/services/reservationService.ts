import { apiClient } from './api';

export interface CreateReservationDto {
	tripId: number;
	passengerName?: string;
	passengerEmail?: string;
	passengerPhone?: string;
	price: number;
	isPaid: boolean;
	wagonNumber?: number;
	seatRow?: number;
	seatColumn?: number;
}

export const reservationService = {
	createReservation: async (data: CreateReservationDto) => {
		return await apiClient.post('/Reservations', data);
	},

	getReservationById: async (id: number) => {
		return await apiClient.get(`/Reservations/${id}`);
	},

	getReservationByCode: async (code: string) => {
		return await apiClient.get(`/Reservations/code/${code}`);
	},

	getReservationsByTrip: async (tripId: number) => {
		return await apiClient.get(`/Reservations/trip/${tripId}`);
	},

	deleteReservation: async (id: number) => {
		return await apiClient.delete(`/Reservations/${id}`);
	}
};
