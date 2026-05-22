<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { tripService } from '$lib/services/tripService';
	import { authService } from '$lib/services/authService';
	import Loading from '$lib/components/Loading.svelte';
	import { formatDateTimeRange } from '$lib/utils/time';

	let selectedDate = new Date().toISOString().split('T')[0];
	let trips: any[] = [];
	let loading = true;
	let error: string | null = null;
	let showAll = false;
	// let isAdmin = false;

	onMount(async () => {
		if (!authService.isAuthenticated()) {
			goto('/login');
			return;
		}
		// isAdmin = authService.isAdmin();
	});

	async function loadTrips() {
		loading = true;
		error = null;
		try {
			trips = await (showAll ? tripService.getTrips() : tripService.getTrips(selectedDate));
			console.log('Trips loaded:', trips.length);
		} catch (err) {
			const message = err instanceof Error ? err.message : String(err);
			error = message;
			if (message.includes('401')) {
				goto('/login');
			}
		} finally {
			loading = false;
		}
	}
	$: selectedDate && loadTrips();
	$: showAll && loadTrips();
</script>

<div class="container mx-auto p-6">
	<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6">
		<div class="flex justify-between items-center mb-6 gap-4">
			<h2 class="text-lg font-semibold text-gray-200">Spoje</h2>

			{#if !showAll}
				<input
					type="date"
					bind:value={selectedDate}
					class="px-3 py-2 bg-[#2a2a2a] border border-[#3a3a3a] rounded text-gray-200"
				/>
			{/if}

			<button
				on:click={() => (showAll = !showAll)}
				class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors {showAll
					? 'bg-blue-600'
					: 'bg-gray-600'}"
			>
				<span
					class="inline-block h-4 w-4 transform rounded-full bg-white transition-transform {showAll
						? 'translate-x-6'
						: 'translate-x-1'}"
				/>
			</button>

			<a
				href="/trips/create"
				class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm font-medium transition-colors ml-auto"
			>
				Nový Spoj
			</a>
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
						href="/trips/{trip.id}"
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
