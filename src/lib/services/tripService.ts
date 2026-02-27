import { apiClient } from './api';

function getStationName(stop: any): string {
	if (!stop) return '';
	if (stop.station?.name) return stop.station.name;
	if (stop.stationName) return stop.stationName;
	if (typeof stop.station === 'string') return stop.station;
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
	getTrips: async () => {
		const trips = await apiClient.get('/Trips');
		return (trips || []).map(normalizeTrip);
	},

	getRawTrip: async (id: number) => {
		return await apiClient.get(`/Trips/${id}`);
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
