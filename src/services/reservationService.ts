import { apiClient } from './api';

export interface CreateReservationDto {
	tripId: number;
	tickets: CreateTicketDto[];
}

export interface CreateTicketDto {
	wagonNumber: number;
	seatNumber: number;
	passengerName: string;
}

// Deprecated — use $lib/services/reservationService instead
// export { reservationService } from '$lib/services/reservationService';
// export type { CreateReservationDto } from '$lib/services/reservationService';

export const reservationService = {
	createReservation: async (reservationData: CreateReservationDto) => {
		return await apiClient.post('/Reservations', reservationData);
	},

	getReservationById: async (id: number) => {
		return await apiClient.get(`/Reservations/${id}`);
	},

	deleteReservation: async (id: number) => {
		return await apiClient.delete(`/Reservations/${id}`);
	},

	getReservationByCode: async (code: string) => {
		return await apiClient.get(`/Reservations/code/${code}`);
	},

	getReservationsByTrip: async (tripId: number) => {
		return await apiClient.get(`/Reservations/trip/${tripId}`);
	}
};
