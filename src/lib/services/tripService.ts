import { apiClient } from './api';

let stationsMap: { [key: number]: string } = {};

async function loadStations() {
	try {
		const stations = await apiClient.get('/Stations');
		stationsMap = Object.fromEntries(stations.map((s: any) => [s.id, s.name]));
	} catch (err) {
		console.error('Failed to load stations:', err);
	}
}

function getStationName(stop: any): string {
	if (!stop) return '';
	if (stop.station?.name) return stop.station.name;
	if (stop.stationName) return stop.stationName;
	if (typeof stop.station === 'string' && stop.station) return stop.station;
	if (stop.stationId) return stationsMap[stop.stationId] || '';
	return '';
}

function normalizeTrip(trip: any): any {
	if (!trip) return trip;

	const stops = (trip.stops || []).sort((a: any, b: any) => a.order - b.order);
	const firstStop = stops[0];
	const lastStop = stops[stops.length - 1];
	const tickets = trip.tickets || [];
	const cheapest = tickets.length > 0 ? Math.min(...tickets.map((t: any) => t.price)) : null;

	return {
		...trip,
		departureStation: getStationName(firstStop),
		arrivalStation: getStationName(lastStop),
		departureTime: firstStop?.departureTime || trip.tripDate,
		arrivalTime: lastStop?.arrivalTime || trip.tripDate,
		trainName: trip.train?.name || '',
		trainNumber: trip.train?.trainNumber || '',
		price: cheapest,
		stops: stops.map((s: any) => ({
			...s,
			station: getStationName(s)
		}))
	};
}

export const tripService = {
	loadStations,
	getTrips: async (date?: string) => {
		const params = new URLSearchParams();
		if (date) {
			params.append('date', new Date(date).toISOString());
		}
		const trips = await apiClient.get(`/Trips?${params}`);
		return (trips || []).map(normalizeTrip);
	},

	getArchivedTrips: async (date?: string) => {
		const params = new URLSearchParams();
		if (date) {
			const selectedDate = new Date(date).toISOString().split('T')[0];
			params.append('from', selectedDate);
			params.append('to', selectedDate);
		}
		const trips = await apiClient.get(`/Admin/trips/archive?${params}`);
		return (trips || []).map(normalizeTrip);
	},

	getRawTrip: async (id: number) => {
		return await apiClient.get(`/Trips/${id}`);
	},
	getArchivedRawTrip: async (id: number) => {
		return await apiClient.get(`/Admin/Trips/archive/${id}`);
	},

	getTripById: async (id: number) => {
		const trip = await apiClient.get(`/Trips/${id}`);
		return normalizeTrip(trip);
	},

	normalize: normalizeTrip,

	getTripSeats: async (tripId: number) => {
		return await apiClient.get(`/Trips/${tripId}/seats`);
	}
};
