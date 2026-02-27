<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import { adminService } from '$lib/services/adminService';
	import { authService } from '$lib/services/authService';
	import Loading from '$lib/components/Loading.svelte';

	let trainId = parseInt($page.params.id ?? '0');
	let loading = $state(true);
	let train: any = $state(null);
	let availableTemplates: any[] = $state([]);

	let editTrainNumber = $state('');
	let editTrainName = $state('');
	let isEditingInfo = $state(false);
	let saving = $state(false);

	let showAssignModal = $state(false);
	let selectedTemplateIds: number[] = $state([]);
	let showRemoveConfirm = $state(false);
	let wagonToRemove: any = $state(null);
	let showDeleteConfirm = $state(false);

	onMount(async () => {
		if (!authService.isAuthenticated()) {
			goto('/login');
			return;
		}
		await loadData();
	});

	async function loadData() {
		loading = true;
		try {
			const [trainData, templates] = await Promise.all([
				adminService.getTrainById(trainId),
				adminService.getWagons(true)
			]);

			train = trainData;
			availableTemplates = templates || [];

			if (!train) {
				alert('Vlak nenalezen');
				goto('/trains');
				return;
			}
			editTrainNumber = train.trainNumber || '';
			editTrainName = train.name || '';
		} catch (err) {
			console.error(err);
		} finally {
			loading = false;
		}
	}

	// ... (rest of functions) ...

	function openAssignModal() {
		selectedTemplateIds = [];
		showAssignModal = true;
	}

	function toggleTemplate(id: number) {
		if (selectedTemplateIds.includes(id)) {
			selectedTemplateIds = selectedTemplateIds.filter((w) => w !== id);
		} else {
			selectedTemplateIds = [...selectedTemplateIds, id];
		}
	}

	async function confirmAssign() {
		if (selectedTemplateIds.length === 0) return;
		try {
			await adminService.addWagons(trainId, selectedTemplateIds);
			showAssignModal = false;
			await loadData();
		} catch (e) {
			alert('Chyba: ' + (e instanceof Error ? e.message : String(e)));
		}
	}

	function openRemoveConfirm(wagon: any) {
		wagonToRemove = wagon;
		showRemoveConfirm = true;
	}

	async function confirmRemove() {
		if (!wagonToRemove) return;
		try {
			await adminService.removeWagonFromTrain(trainId, wagonToRemove.id);
			showRemoveConfirm = false;
			wagonToRemove = null;
			await loadData();
		} catch (e) {
			alert('Chyba: ' + (e instanceof Error ? e.message : String(e)));
		}
	}

	async function confirmDeleteTrain() {
		try {
			await adminService.deleteTrain(trainId);
			showDeleteConfirm = false;
			goto('/trains');
		} catch (e) {
			alert('Chyba: ' + (e instanceof Error ? e.message : String(e)));
		}
	}
</script>

<div class="container mx-auto p-6 max-w-3xl">
	{#if loading}
		<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6">
			<Loading lines={5} label="Načítání vlaku..." />
		</div>
	{:else if train}
		<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6 mb-4">
			<div class="flex justify-between items-start mb-4">
				<a href="/trains" class="text-blue-400 hover:text-blue-300 text-sm">← Zpět na vlaky</a>
				<button
					onclick={() => (showDeleteConfirm = true)}
					class="text-red-400 hover:text-red-300 text-xs font-medium">Smazat vlak</button
				>
			</div>

			{#if isEditingInfo}
				<div class="space-y-3">
					<div>
						<label for="edit-number" class="block text-xs text-gray-500 mb-1">Číslo vlaku</label>
						<input
							id="edit-number"
							type="text"
							bind:value={editTrainNumber}
							class="border border-[#333] p-2 w-full rounded text-sm"
							required
						/>
					</div>
					<div>
						<label for="edit-name" class="block text-xs text-gray-500 mb-1">Název</label>
						<input
							id="edit-name"
							type="text"
							bind:value={editTrainName}
							class="border border-[#333] p-2 w-full rounded text-sm"
							required
						/>
					</div>
					<div class="flex gap-2">
						<button
							onclick={saveInfo}
							disabled={saving}
							class="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-3 py-1.5 rounded text-xs font-medium transition-colors"
							>{saving ? 'Ukládání...' : 'Uložit'}</button
						>
						<button
							onclick={cancelEditInfo}
							class="border border-[#333] text-gray-300 px-3 py-1.5 rounded text-xs font-medium hover:bg-[#222]"
							>Zrušit</button
						>
					</div>
				</div>
			{:else}
				<div class="flex justify-between items-start">
					<div>
						<h2 class="text-lg font-semibold text-gray-200">{train.trainNumber} – {train.name}</h2>
					</div>
					<button
						onclick={startEditInfo}
						class="text-blue-400 hover:text-blue-300 text-xs font-medium">Upravit údaje</button
					>
				</div>
			{/if}
		</div>

		<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6">
			<div class="flex justify-between items-center mb-4">
				<h3 class="text-base font-semibold text-gray-200">Vagóny ({train.wagons?.length || 0})</h3>
				<button
					onclick={openAssignModal}
					class="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded text-xs font-medium transition-colors"
					>+ Přidat vagón</button
				>
			</div>

			{#if train.wagons && train.wagons.length > 0}
				<div class="divide-y divide-[#2a2a2a]">
					{#each train.wagons as wagon}
						<div class="py-3 flex justify-between items-center">
							<div>
								<div class="font-medium text-sm text-gray-200">
									#{wagon.number} – {wagon.name || '–'}
								</div>
								<div class="text-xs text-gray-500">
									{wagon.gridRows}×{wagon.gridColumns} mřížka · {wagon.seatCount} sedadel
								</div>
							</div>
							<div class="flex gap-3">
								<a
									href="/wagons/{wagon.id}/edit"
									class="text-blue-400 hover:text-blue-300 text-xs font-medium">Upravit</a
								>
								<button
									onclick={() => openRemoveConfirm(wagon)}
									class="text-red-400 hover:text-red-300 text-xs font-medium">Odebrat</button
								>
							</div>
						</div>
					{/each}
				</div>
			{:else}
				<p class="text-gray-500 text-sm py-4 text-center">
					Žádné vagóny. <button onclick={openAssignModal} class="text-blue-400">Přidat</button>
				</p>
			{/if}
		</div>
	{:else}
		<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6">
			<p class="text-red-400 text-sm">Vlak nebyl nalezen</p>
		</div>
	{/if}
</div>

{#if showDeleteConfirm}
	<div class="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
		<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6 max-w-sm w-full">
			<h2 class="text-lg font-semibold mb-2 text-gray-200">Smazat vlak?</h2>
			<p class="text-sm text-gray-400 mb-4">
				Opravdu chcete smazat vlak <strong class="text-gray-300"
					>{train?.trainNumber} – {train?.name}</strong
				>? Tato akce je nevratná.
			</p>
			<div class="flex gap-2">
				<button
					onclick={confirmDeleteTrain}
					class="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded text-sm font-medium transition-colors"
					>Ano, smazat</button
				>
				<button
					onclick={() => (showDeleteConfirm = false)}
					class="flex-1 border border-[#333] text-gray-300 px-4 py-2 rounded text-sm font-medium hover:bg-[#222] transition-colors"
					>Ne</button
				>
			</div>
		</div>
	</div>
{/if}

{#if showAssignModal}
	<div class="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
		<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6 max-w-md w-full">
			<h2 class="text-lg font-semibold mb-4 text-gray-200">Vybrat šablony vagónů</h2>
			<p class="text-xs text-gray-400 mb-4">Vybrané šablony budou zkopírovány a přidány k vlaku.</p>

			{#if availableTemplates.length === 0}
				<p class="text-gray-500 text-sm mb-4">
					Žádné šablony k dispozici. <a href="/wagons/create" class="text-blue-400">Vytvořit nový</a
					>
				</p>
			{:else}
				<div class="space-y-1 max-h-64 overflow-y-auto mb-4">
					{#each availableTemplates as template}
						<label
							class="flex items-center gap-2 p-2 rounded hover:bg-[#222] cursor-pointer text-sm text-gray-300"
						>
							<input
								type="checkbox"
								checked={selectedTemplateIds.includes(template.id)}
								onchange={() => toggleTemplate(template.id)}
								class="accent-blue-600"
							/>
							<div class="flex-1">
								<div class="font-medium">{template.name}</div>
								<div class="text-xs text-gray-500">
									{template.gridRows}×{template.gridColumns} • {template.seatCount} sedadel
								</div>
							</div>
						</label>
					{/each}
				</div>
			{/if}
			<div class="flex gap-2">
				<button
					onclick={confirmAssign}
					disabled={selectedTemplateIds.length === 0}
					class="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 py-2 rounded text-sm font-medium transition-colors"
					>Přidat ({selectedTemplateIds.length})</button
				>
				<button
					onclick={() => (showAssignModal = false)}
					class="flex-1 border border-[#333] text-gray-300 px-4 py-2 rounded text-sm font-medium hover:bg-[#222] transition-colors"
					>Zrušit</button
				>
			</div>
		</div>
	</div>
{/if}

{#if showRemoveConfirm && wagonToRemove}
	<div class="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
		<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6 max-w-sm w-full">
			<h2 class="text-lg font-semibold mb-2 text-gray-200">Odebrat vagón?</h2>
			<p class="text-sm text-gray-400 mb-4">
				#{wagonToRemove.number} – {wagonToRemove.name || '–'} bude odpojen od vlaku (nebude smazán).
			</p>
			<div class="flex gap-2">
				<button
					onclick={confirmRemove}
					class="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded text-sm font-medium"
					>Ano, odebrat</button
				>
				<button
					onclick={() => {
						showRemoveConfirm = false;
						wagonToRemove = null;
					}}
					class="flex-1 border border-[#333] text-gray-300 px-4 py-2 rounded text-sm font-medium hover:bg-[#222]"
					>Ne</button
				>
			</div>
		</div>
	</div>
{/if}
