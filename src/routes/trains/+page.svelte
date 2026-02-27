<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { adminService } from '$lib/services/adminService';
	import { authService } from '$lib/services/authService';
	import Loading from '$lib/components/Loading.svelte';

	let trains: any[] = $state([]);
	let loading = $state(true);
	let error: string | null = $state(null);
	let showDeleteConfirm = $state(false);
	let trainToDelete: any = $state(null);

	onMount(async () => {
		if (!authService.isAuthenticated()) {
			goto('/login');
			return;
		}
		await loadTrains();
	});

	async function loadTrains() {
		loading = true;
		try {
			trains = (await adminService.getTrains()) || [];
		} catch (err) {
			error = err instanceof Error ? err.message : String(err);
		} finally {
			loading = false;
		}
	}

	function openDeleteConfirm(train: any) {
		trainToDelete = train;
		showDeleteConfirm = true;
	}

	async function confirmDelete() {
		if (!trainToDelete) return;
		try {
			await adminService.deleteTrain(trainToDelete.id);
			showDeleteConfirm = false;
			trainToDelete = null;
			await loadTrains();
		} catch (err) {
			alert('Chyba: ' + (err instanceof Error ? err.message : String(err)));
		}
	}
</script>

<div class="container mx-auto p-6">
	<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6">
		<div class="flex justify-between items-center mb-4">
			<h2 class="text-lg font-semibold text-gray-200">Vlaky</h2>
			<a
				href="/trains/create"
				class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm font-medium transition-colors"
				>Nový Vlak</a
			>
		</div>

		{#if loading}
			<Loading lines={4} label="Načítání vlaků..." />
		{:else if error}
			<div class="bg-red-900/30 border border-red-800 rounded p-3 text-red-400 text-sm">
				Chyba: {error}
			</div>
		{:else if trains.length === 0}
			<p class="text-gray-500 text-sm py-8 text-center">Žádné vlaky.</p>
		{:else}
			<div class="divide-y divide-[#2a2a2a]">
				{#each trains as train}
					<div class="py-4 flex justify-between items-start -mx-4 px-4">
						<div>
							<div class="font-medium text-sm text-gray-200">
								{train.trainNumber} – {train.name}
							</div>
							<div class="text-xs text-gray-500 mt-0.5">
								{#if train.wagons && train.wagons.length > 0}
									{train.wagons.length} vagón{train.wagons.length === 1
										? ''
										: train.wagons.length < 5
											? 'y'
											: 'ů'} ·
									{train.wagons.reduce((s: number, w: any) => s + (w.seatCount || 0), 0)} sedadel
								{:else}
									Žádné vagóny
								{/if}
							</div>
						</div>
						<div class="flex gap-3">
							<a
								href="/trains/{train.id}/edit"
								class="text-blue-400 hover:text-blue-300 text-xs font-medium">Upravit</a
							>
							<button
								onclick={() => openDeleteConfirm(train)}
								class="text-red-400 hover:text-red-300 text-xs font-medium">Smazat</button
							>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</div>
</div>

{#if showDeleteConfirm && trainToDelete}
	<div class="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
		<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6 max-w-sm w-full">
			<h2 class="text-lg font-semibold mb-2 text-gray-200">Smazat vlak?</h2>
			<p class="text-sm text-gray-400 mb-4">
				Opravdu chcete smazat vlak <strong class="text-gray-300"
					>{trainToDelete.trainNumber} – {trainToDelete.name}</strong
				>?
			</p>
			<div class="flex gap-2">
				<button
					onclick={confirmDelete}
					class="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded text-sm font-medium transition-colors"
					>Ano, smazat</button
				>
				<button
					onclick={() => {
						showDeleteConfirm = false;
						trainToDelete = null;
					}}
					class="flex-1 border border-[#333] text-gray-300 px-4 py-2 rounded text-sm font-medium hover:bg-[#222] transition-colors"
					>Ne</button
				>
			</div>
		</div>
	</div>
{/if}
