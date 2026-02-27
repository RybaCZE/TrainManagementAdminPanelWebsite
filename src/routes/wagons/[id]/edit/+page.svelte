<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import { adminService, type SeatCell } from '$lib/services/adminService';
	import { authService } from '$lib/services/authService';
	import Loading from '$lib/components/Loading.svelte';

	let wagonId = parseInt($page.params.id ?? '0');
	let wagonNumber = $state(1);
	let wagonName = $state('');
	let gridRows = $state(10);
	let gridColumns = $state(4);
	let layout: SeatCell[][] = $state([]);
	let activeTool: 'seat' | 'empty' | 'rotate' = $state('seat');
	let isDrawing = $state(false);
	let loading = $state(true);
	
	// Inheritance state
	let isClone = $state(false);
	let inheritFromTemplate = $state(false);
	let trainId: number | null = $state(null);

	onMount(async () => {
		if (!authService.isAuthenticated()) {
			goto('/login');
			return;
		}
		await loadWagonData();
	});

	async function loadWagonData() {
		loading = true;
		try {
			const wagon = await adminService.getWagonById(wagonId);
			wagonNumber = wagon.number;
			wagonName = wagon.name || '';
			gridRows = wagon.gridRows;
			gridColumns = wagon.gridColumns;
			trainId = wagon.trainId;
			isClone = !!wagon.trainId;
			// Check for both casings to be safe
			inheritFromTemplate = wagon.inheritFromTemplate ?? wagon.InheritFromTemplate ?? false;

			if (wagon.seatLayout) {
				const parsed =
					typeof wagon.seatLayout === 'string' ? JSON.parse(wagon.seatLayout) : wagon.seatLayout;
				layout = [];
				for (let r = 0; r < gridRows; r++) {
					const row: SeatCell[] = [];
					for (let c = 0; c < gridColumns; c++) {
						const cell = parsed[r]?.[c];
						if (cell && typeof cell === 'object') {
							row.push({ type: cell.type ?? 0, rotation: cell.rotation ?? 0 });
						} else {
							row.push({ type: 0, rotation: 0 });
						}
					}
					layout.push(row);
				}
			} else {
				rebuildLayout();
			}
		} catch (err) {
			console.error('Error loading wagon:', err);
			alert('Chyba při načítání vagónu');
			goto('/wagons');
		} finally {
			loading = false;
		}
	}

	async function handleInheritanceToggle(e: Event) {
		const target = e.target as HTMLInputElement;
		const newValue = target.checked;

		// If toggling ON (newValue is true)
		if (newValue) {
			if (!confirm('Zapnutím dědičnosti se rozložení resetuje podle šablony. Pokračovat?')) {
				// Revert checkbox if cancelled
				target.checked = false;
				inheritFromTemplate = false;
				return; 
			}
			inheritFromTemplate = true;
			await saveAndReload();
		} else {
			// User is turning it OFF
			inheritFromTemplate = false;
		}
	}

	async function saveAndReload() {
		try {
			await adminService.updateWagon(wagonId, {
				number: wagonNumber,
				name: wagonName,
				gridRows,
				gridColumns,
				seatLayout: layout,
				inheritFromTemplate
			});
			await loadWagonData(); // Reload to get the template layout
		} catch (error) {
			alert('Chyba: ' + (error instanceof Error ? error.message : String(error)));
			inheritFromTemplate = !inheritFromTemplate; // Revert on error
		}
	}

	function rebuildLayout() {
		const newLayout: SeatCell[][] = [];
		for (let r = 0; r < gridRows; r++) {
			const row: SeatCell[] = [];
			for (let c = 0; c < gridColumns; c++) {
				row.push(layout[r]?.[c] ?? { type: 0, rotation: 0 });
			}
			newLayout.push(row);
		}
		layout = newLayout;
	}

	function applyTool(r: number, c: number) {
		if (inheritFromTemplate) return; // Read-only
		if (activeTool === 'seat') {
			layout[r][c] = { type: 1, rotation: layout[r][c].rotation };
		} else if (activeTool === 'empty') {
			layout[r][c] = { type: 0, rotation: 0 };
		} else if (activeTool === 'rotate') {
			if (layout[r][c].type === 1) {
				layout[r][c] = { type: 1, rotation: (layout[r][c].rotation + 90) % 360 };
			}
		}
	}

	function onPointerDown(r: number, c: number) {
		if (inheritFromTemplate) return;
		isDrawing = true;
		applyTool(r, c);
	}
	function onPointerEnter(r: number, c: number) {
		if (isDrawing) applyTool(r, c);
	}
	function onPointerUp() {
		isDrawing = false;
	}

	function fillAll() {
		if (inheritFromTemplate) return;
		for (let r = 0; r < gridRows; r++)
			for (let c = 0; c < gridColumns; c++) layout[r][c] = { type: 1, rotation: 0 };
	}

	function clearAll() {
		if (inheritFromTemplate) return;
		for (let r = 0; r < gridRows; r++)
			for (let c = 0; c < gridColumns; c++) layout[r][c] = { type: 0, rotation: 0 };
	}

	function getSeatCount(): number {
		return layout.reduce(
			(sum, row) => sum + row.reduce((s, cell) => s + (cell.type === 1 ? 1 : 0), 0),
			0
		);
	}

	async function handleSubmit(e: Event) {
		e.preventDefault();
		if (getSeatCount() === 0) {
			alert('Vagón musí mít alespoň jedno sedadlo.');
			return;
		}
		try {
			await adminService.updateWagon(wagonId, {
				number: wagonNumber,
				name: wagonName,
				gridRows,
				gridColumns,
				seatLayout: layout,
				inheritFromTemplate
			});
			if (trainId) {
				goto(`/trains/${trainId}/edit`);
			} else {
				goto('/wagons');
			}
		} catch (error) {
			alert('Chyba: ' + (error instanceof Error ? error.message : String(error)));
		}
	}
</script>

<svelte:window onpointerup={onPointerUp} />

<div class="container mx-auto p-6 max-w-[90rem]">
	<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6">
		<div class="flex justify-between items-center mb-4">
			<h2 class="text-lg font-semibold text-gray-200">Upravit Vagón</h2>
			{#if isClone}
				<label class="flex items-center gap-2 cursor-pointer bg-[#222] px-3 py-1.5 rounded border border-[#333]">
					<input
						type="checkbox"
						checked={inheritFromTemplate}
						onchange={handleInheritanceToggle}
						class="accent-blue-600 w-4 h-4"
					/>
					<span class="text-sm text-gray-300">Dědit ze šablony</span>
				</label>
			{/if}
		</div>

		{#if loading}
			<Loading lines={5} label="Načítání vagónu..." />
		{:else}
			<form onsubmit={handleSubmit} class="space-y-5">
				<div class="grid grid-cols-4 gap-3">
					<div>
						<label for="w-number" class="block mb-1 text-sm font-medium text-gray-400">Číslo</label>
						<input
							id="w-number"
							type="number"
							bind:value={wagonNumber}
							min="1"
							class="border border-[#333] p-2 w-full rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed"
							required
						/>
					</div>
					<div>
						<label for="w-name" class="block mb-1 text-sm font-medium text-gray-400">Název</label>
						<input
							id="w-name"
							type="text"
							bind:value={wagonName}
							class="border border-[#333] p-2 w-full rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed"
							disabled={inheritFromTemplate}
							required
						/>
					</div>
					<div>
						<label for="g-rows" class="block mb-1 text-sm font-medium text-gray-400">Řady</label>
						<input
							id="g-rows"
							type="number"
							bind:value={gridRows}
							min="1"
							max="50"
							oninput={rebuildLayout}
							class="border border-[#333] p-2 w-full rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed"
							disabled={inheritFromTemplate}
							required
						/>
					</div>
					<div>
						<label for="g-cols" class="block mb-1 text-sm font-medium text-gray-400">Sloupce</label>
						<input
							id="g-cols"
							type="number"
							bind:value={gridColumns}
							min="1"
							max="20"
							oninput={rebuildLayout}
							class="border border-[#333] p-2 w-full rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed"
							disabled={inheritFromTemplate}
							required
						/>
					</div>
				</div>

				<div class="border-t border-[#2a2a2a] pt-4">
					{#if !inheritFromTemplate}
						<div class="flex flex-wrap items-center gap-2 mb-3">
							<span class="text-xs text-gray-500 mr-1">Nástroj:</span>
							<button
								type="button"
								onclick={() => (activeTool = 'seat')}
								class="text-xs px-3 py-1.5 rounded transition-colors {activeTool === 'seat'
									? 'bg-green-700 text-white'
									: 'border border-[#333] text-gray-400 hover:bg-[#222]'}">Sedadlo</button
							>
							<button
								type="button"
								onclick={() => (activeTool = 'empty')}
								class="text-xs px-3 py-1.5 rounded transition-colors {activeTool === 'empty'
									? 'bg-red-700 text-white'
									: 'border border-[#333] text-gray-400 hover:bg-[#222]'}">Prázdné</button
							>
							<button
								type="button"
								onclick={() => (activeTool = 'rotate')}
								class="text-xs px-3 py-1.5 rounded transition-colors {activeTool === 'rotate'
									? 'bg-blue-700 text-white'
									: 'border border-[#333] text-gray-400 hover:bg-[#222]'}">Otočit</button
							>
							<span class="border-l border-[#333] h-5 mx-1"></span>
							<button
								type="button"
								onclick={fillAll}
								class="text-xs text-green-400 border border-green-800 px-2 py-1 rounded"
								>Vše sedadla</button
							>
							<button
								type="button"
								onclick={clearAll}
								class="text-xs text-red-400 border border-red-800 px-2 py-1 rounded"
								>Vše prázdné</button
							>
							<span class="ml-auto text-xs text-gray-500">{getSeatCount()} sedadel</span>
						</div>
					{:else}
						<div class="mb-3 text-xs text-yellow-500 flex items-center gap-2">
							<span>🔒 Rozložení je zděděno ze šablony (pouze pro čtení).</span>
						</div>
					{/if}

					<div class="bg-[#111] rounded p-3 border border-[#2a2a2a] overflow-x-auto relative">
						{#if inheritFromTemplate}
							<div class="absolute inset-0 z-10 bg-black/5 cursor-not-allowed"></div>
						{/if}
						<div class="inline-block select-none" style="touch-action: none;">
							<div class="flex gap-1 mb-1">
								<span class="w-6"></span>
								{#each Array(gridRows) as _, r}
									<span class="w-11 text-center text-[9px] text-gray-600">{r + 1}</span>
								{/each}
							</div>
							{#each Array(gridColumns) as _, c}
								<div class="flex gap-1 mb-1">
									<span class="text-[9px] text-gray-600 w-6 text-right leading-[2.75rem]"
										>{c + 1}</span
									>
									{#each layout as row, r}
										{@const cell = row[c]}
										<button
											type="button"
											onpointerdown={() => onPointerDown(r, c)}
											onpointerenter={() => onPointerEnter(r, c)}
											class="w-11 h-11 rounded flex items-center justify-center transition-colors {inheritFromTemplate ? 'cursor-not-allowed' : 'cursor-pointer'} {cell.type ===
											1
												? 'border border-green-700 bg-green-900/40 text-green-400 hover:bg-green-800/50'
												: 'border border-[#333] bg-[#1a1a1a] text-gray-700 hover:border-gray-500'}"
										>
											{#if cell.type === 1}
												<div
													class="seat-icon"
													style="transform:rotate({cell.rotation}deg);width:24px;height:24px"
												></div>
											{/if}
										</button>
									{/each}
								</div>
							{/each}
						</div>
					</div>
				</div>

				<div class="flex gap-3 pt-2 border-t border-[#2a2a2a]">
					<button
						type="submit"
						class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm font-medium transition-colors"
						>Uložit</button
					>
					<button
						type="button"
						onclick={() => (trainId ? goto(`/trains/${trainId}/edit`) : goto('/wagons'))}
						class="border border-[#333] text-gray-300 px-4 py-2 rounded text-sm font-medium hover:bg-[#222] transition-colors"
						>Zrušit</button
					>
				</div>
			</form>
		{/if}
	</div>
</div>
