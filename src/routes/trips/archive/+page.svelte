<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { tripService } from '$lib/services/tripService';
	import { authService } from '$lib/services/authService';
	import Loading from '$lib/components/Loading.svelte';
	import { formatDateTimeRange } from '$lib/utils/time';

	let selectedDate = new Date(new Date().setDate(new Date().getDate() - 1))
		.toISOString()
		.split('T')[0];
	let trips: any[] = [];
	let loading = true;
	let error: string | null = null;
	// let isAdmin = false;

	onMount(async () => {
		if (!authService.isAuthenticated()) {
			goto('/login');
			return;
		}
		await tripService.loadStations();
		await loadTrips();
	});

	async function loadTrips() {
		loading = true;
		error = null;
		try {
			const raw = await tripService.getArchivedTrips(selectedDate);
			console.log(JSON.stringify(raw[0], null, 2));
			trips = raw;
			console.log('Trips loaded:', trips.length);
		} catch (err) {
			// ...
		} finally {
			loading = false;
		}
	}

	$: (selectedDate, (async () => await loadTrips())());
</script>

<div class="container mx-auto p-6">
	<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6">
		<div class="flex justify-between items-center mb-4">
			<h2 class="text-lg font-semibold mb-4 text-gray-200">Archivované Spoje</h2>

			<input type="date" bind:value={selectedDate} />
		</div>

		{#if loading}
			<Loading lines={5} label="Načítání spojů..." />
		{:else if error}
			<div class="bg-red-900/30 border border-red-800 rounded p-3 text-red-400 text-sm">
				Chyba: {error}
			</div>
		{:else if trips.length === 0}
			<p class="text-gray-500 text-sm py-8 text-center">Žádné spoje nejsou k dispozici.</p>
		{:else}
			<div class="divide-y divide-[#2a2a2a]">
				{#each trips as trip}
					<!-- {#each trips as trip} -->
					<a
						href="/trips/archive/{trip.id}"
						class="block py-4 hover:bg-[#222] -mx-4 px-4 transition-colors rounded"
					>
						<div class="flex justify-between items-start">
							<div>
								<div class="font-medium text-gray-200">
									{trip.departureStation || '?'} → {trip.arrivalStation || '?'}
								</div>
								<div class="text-sm text-gray-500 mt-1">
									{trip.trainNumber ? trip.trainNumber + ' ' : ''}{trip.trainName || 'Vlak'} ·
									{formatDateTimeRange(trip.departureTime, trip.arrivalTime)}
								</div>
							</div>
							{#if trip.price != null}
								<div class="text-sm font-medium text-gray-300">od {trip.price} Kč</div>
							{/if}
						</div>
					</a>
				{/each}
			</div>
		{/if}
	</div>
</div>

<style>
	:global(body) {
		margin: 0;
	}
</style>
