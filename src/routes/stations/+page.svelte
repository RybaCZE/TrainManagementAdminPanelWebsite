<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { adminService } from '$lib/services/adminService';
	import { authService } from '$lib/services/authService';
	import Loading from '$lib/components/Loading.svelte';

	let stations: any[] = [];
	let loading = true;
	let error: string | null = null;

	onMount(async () => {
		if (!authService.isAuthenticated()) {
			goto('/login');
			return;
		}

		try {
			stations = await adminService.getStations();
			console.log('Stations loaded:', stations);
		} catch (err) {
			const message = err instanceof Error ? err.message : String(err);
			console.error('Error loading stations:', message);
			error = message;
			if (message.includes('401')) {
				goto('/login');
			}
		} finally {
			loading = false;
		}
	});
</script>

<div class="container mx-auto p-6">
	<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6">
		<div class="flex justify-between items-center mb-4">
			<h2 class="text-lg font-semibold text-gray-200">Stanice</h2>
			<a
				href="/stations/create"
				class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm font-medium transition-colors"
			>
				Nová Stanice
			</a>
		</div>

		{#if loading}
			<Loading lines={3} label="Načítání stanic..." />
		{:else if error}
			<div class="bg-red-900/30 border border-red-800 rounded p-3 text-red-400 text-sm">
				Chyba: {error}
			</div>
		{:else if stations.length === 0}
			<p class="text-gray-500 text-sm py-8 text-center">Žádné stanice nejsou k dispozici.</p>
		{:else}
			<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
				{#each stations as station}
					<div class="border border-[#2a2a2a] bg-[#222] rounded p-3">
						<span class="font-medium text-sm text-gray-200">{station.name}</span>
					</div>
				{/each}
			</div>
		{/if}
	</div>
</div>
