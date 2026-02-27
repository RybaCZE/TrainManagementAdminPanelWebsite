<script lang="ts">
	import { onMount } from 'svelte';
	import { adminService } from '$lib/services/adminService';
	import { authService } from '$lib/services/authService';
	import { goto } from '$app/navigation';

	let trainNumber = $state('');
	let name = $state('');
	let allWagons: any[] = $state([]);
	let selectedWagonIds: number[] = $state([]);

	onMount(async () => {
		if (!authService.isAuthenticated()) {
			goto('/login');
			return;
		}
		try {
			allWagons = (await adminService.getWagons(true)) || [];
		} catch (e) {
			/* ignore */
		}
	});

	function toggleWagon(id: number) {
		if (selectedWagonIds.includes(id)) {
			selectedWagonIds = selectedWagonIds.filter((w) => w !== id);
		} else {
			selectedWagonIds = [...selectedWagonIds, id];
		}
	}

	async function handleSubmit(event: Event) {
		event.preventDefault();
		try {
			const train = await adminService.createTrain({ trainNumber: trainNumber, name: name });
			if (selectedWagonIds.length > 0 && train?.id) {
				await adminService.addWagons(train.id, selectedWagonIds);
			}
			goto('/trains');
		} catch (error) {
			alert('Chyba: ' + (error instanceof Error ? error.message : String(error)));
		}
	}
</script>

<div class="container mx-auto p-6 max-w-lg">
	<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6">
		<h2 class="text-lg font-semibold mb-4 text-gray-200">Vytvořit Vlak</h2>

		<form onsubmit={handleSubmit} class="space-y-4">
			<div>
				<label for="train-number" class="block mb-1 text-sm font-medium text-gray-400"
					>Číslo vlaku</label
				>
				<input
					id="train-number"
					type="text"
					bind:value={trainNumber}
					class="border border-[#333] p-2 w-full rounded text-sm"
					required
					placeholder="např. T101"
				/>
			</div>
			<div>
				<label for="train-name" class="block mb-1 text-sm font-medium text-gray-400"
					>Název vlaku</label
				>
				<input
					id="train-name"
					type="text"
					bind:value={name}
					class="border border-[#333] p-2 w-full rounded text-sm"
					required
					placeholder="např. 101"
				/>
			</div>

			<div class="border-t border-[#2a2a2a] pt-4">
				<h3 class="text-sm font-semibold text-gray-300 mb-2">Přidat vagóny (volitelné)</h3>
				{#if allWagons.length === 0}
					<p class="text-xs text-gray-500">
						Žádné vagóny k dispozici. <a href="/wagons/create" class="text-blue-400"
							>Vytvořit vagón</a
						>
					</p>
				{:else}
					<div class="space-y-1 max-h-48 overflow-y-auto">
						{#each allWagons as wagon}
							<label
								class="flex items-center gap-2 p-2 rounded hover:bg-[#222] cursor-pointer text-sm text-gray-300"
							>
								<input
									type="checkbox"
									checked={selectedWagonIds.includes(wagon.id)}
									onchange={() => toggleWagon(wagon.id)}
									class="accent-blue-600"
								/>
								#{wagon.number} – {wagon.name} ({wagon.seatCount} sedadel)
							</label>
						{/each}
					</div>
				{/if}
			</div>

			<div class="flex gap-3 pt-2">
				<button
					type="submit"
					class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm font-medium transition-colors"
					>Vytvořit</button
				>
				<a
					href="/"
					class="border border-[#333] text-gray-300 px-4 py-2 rounded text-sm font-medium hover:bg-[#222] transition-colors"
					>Zrušit</a
				>
			</div>
		</form>
	</div>
</div>
