import { apiClient } from './api';

export interface SeatCell {
	type: number; // 0=empty, 1=seat
	rotation: number; // 0, 90, 180, 270
}

export interface CreateWagonDto {
	number: number;
	name: string;
	gridRows: number;
	gridColumns: number;
	seatLayout: SeatCell[][];
	inheritFromTemplate?: boolean;
}

export interface CreateTrainDto {
	trainNumber: string;
	name: string;
}

export interface AssignWagonsDto {
	wagonIds: number[];
}

export interface CloneAndAddWagonDto {
	wagonId: number;
}

export interface CreateStationDto {
	name: string;
	location?: string;
}

export interface CreateTripDto {
	trainId: number;
	tripDate: string;
	stops?: CreateStopDto[];
	tickets?: CreateTicketDto[];
	recurrenceType?: number;
	recurrenceIntervalDays?: number;
	recurrenceDays?: number[];
	recurrenceEndDate?: string;
}

export interface CreateStopDto {
	stationId: number;
	arrivalTime: string;
	departureTime: string;
	order: number;
}

export interface CreateTicketDto {
	name: string;
	price: number;
}

export interface CreateRouteTemplateDto {
	name: string;
	trainId: number;
	stops?: {
		stationId: number;
		arrivalOffsetMinutes: number;
		departureOffsetMinutes: number;
		order: number;
	}[];
	tickets?: CreateTicketDto[];
}

export interface CreateTripFromTemplateDto {
	routeTemplateId: number;
	departureTime: string;
	recurrenceType?: number;
	recurrenceIntervalDays?: number;
	recurrenceDays?: number[];
	recurrenceEndDate?: string;
}

export interface CreateUserDto {
	username: string;
	password: string;
	role: string;
}

export interface UpdateUserDto {
	username?: string;
	password?: string;
	role?: string;
}

export interface ChangeRoleDto {
	role: string;
}

export interface UpdateTrainDto {
	trainNumber?: string;
	name?: string;
}

export const adminService = {
	// Wagons
	createWagon: async (data: CreateWagonDto) => {
		return await apiClient.post('/Admin/wagons', data);
	},
	getWagons: async (unassigned?: boolean, trainId?: number) => {
		const params = new URLSearchParams();
		if (unassigned) params.append('unassigned', 'true');
		if (trainId) params.append('trainId', trainId.toString());
		
		const queryString = params.toString() ? `?${params.toString()}` : '';
		return await apiClient.get(`/Admin/wagons${queryString}`);
	},
	getWagonById: async (id: number) => {
		return await apiClient.get(`/Admin/wagons/${id}`);
	},
	updateWagon: async (id: number, data: CreateWagonDto) => {
		return await apiClient.put(`/Admin/wagons/${id}`, data);
	},
	deleteWagon: async (id: number) => {
		return await apiClient.delete(`/Admin/wagons/${id}`);
	},

	// Trains
	createTrain: async (data: CreateTrainDto) => {
		return await apiClient.post('/Admin/trains', data);
	},
	getTrains: async () => {
		return await apiClient.get('/Admin/trains');
	},
	getTrainById: async (id: number) => {
		return await apiClient.get(`/Admin/trains/${id}`);
	},
	updateTrain: async (id: number, data: UpdateTrainDto) => {
		return await apiClient.put(`/Admin/trains/${id}`, data);
	},
	deleteTrain: async (id: number) => {
		return await apiClient.delete(`/Admin/trains/${id}`);
	},
	// Replaced assignWagons with addWagons (cloning)
	addWagons: async (trainId: number, wagonIds: number[]) => {
		return await apiClient.post(`/Admin/trains/${trainId}/wagons`, { wagonIds });
	},
	removeWagonFromTrain: async (trainId: number, wagonId: number) => {
		return await apiClient.delete(`/Admin/trains/${trainId}/wagons/${wagonId}`);
	},

	// Stations
	createStation: async (data: CreateStationDto) => {
		return await apiClient.post('/Admin/stations', data);
	},
	getStations: async () => {
		return await apiClient.get('/Admin/stations');
	},

	// Trips
	createTrip: async (data: CreateTripDto) => {
		return await apiClient.post('/Admin/trips', data);
	},
	createTripFromTemplate: async (data: CreateTripFromTemplateDto) => {
		return await apiClient.post('/Admin/trips/from-template', data);
	},
	deleteTrip: async (id: number) => {
		return await apiClient.delete(`/Admin/trips/${id}`);
	},

	// Templates
	getTemplates: async () => {
		return await apiClient.get('/Admin/templates');
	},
	getTemplateById: async (id: number) => {
		return await apiClient.get(`/Admin/templates/${id}`);
	},
	createTemplate: async (data: CreateRouteTemplateDto) => {
		return await apiClient.post('/Admin/templates', data);
	},
	deleteTemplate: async (id: number) => {
		return await apiClient.delete(`/Admin/templates/${id}`);
	},

	// Users
	getUsers: async () => {
		return await apiClient.get('/Admin/users');
	},
	getUserById: async (id: number) => {
		return await apiClient.get(`/Admin/users/${id}`);
	},
	createUser: async (data: CreateUserDto) => {
		return await apiClient.post('/Admin/users', data);
	},
	updateUser: async (id: number, data: UpdateUserDto) => {
		return await apiClient.put(`/Admin/users/${id}`, data);
	},
	deleteUser: async (id: number) => {
		return await apiClient.delete(`/Admin/users/${id}`);
	},
	changeRole: async (id: number, data: ChangeRoleDto) => {
		return await apiClient.patch(`/Admin/users/${id}/role`, data);
	}
};
