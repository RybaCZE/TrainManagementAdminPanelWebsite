import { apiClient } from './api';

export interface CreateTrainDto {
	name: string;
	wagons: CreateWagonDto[];
}

export interface CreateWagonDto {
	wagonNumber: number;
	seatCount: number;
}

export interface CreateTripDto {
	trainId: number;
	departureStation: string;
	arrivalStation: string;
	departureTime: string;
	arrivalTime: string;
	price: number;
	stops?: CreateStopDto[];
}

export interface CreateStopDto {
	station: string;
	arrivalTime: string;
	departureTime: string;
}

// Deprecated — use $lib/services/adminService instead
export { adminService } from '$lib/services/adminService';
export type {
	CreateTrainDto,
	CreateWagonDto,
	CreateStationDto,
	CreateTripDto,
	CreateTripStopDto,
	CreateTicketDto
} from '$lib/services/adminService';
