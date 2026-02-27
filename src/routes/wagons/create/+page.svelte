<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { adminService, type SeatCell } from '$lib/services/adminService';
	import { authService } from '$lib/services/authService';

	let wagonNumber = $state(1);
	let wagonName = $state('');
	let gridRows = $state(10);
	let gridColumns = $state(4);
	let layout: SeatCell[][] = $state([]);
	let activeTool: 'seat' | 'empty' | 'rotate' = $state('seat');
	let isDrawing = $state(false);

	onMount(() => {
		if (!authService.isAuthenticated()) {
			goto('/login');
			return;
		}
		rebuildLayout();
	});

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
		for (let r = 0; r < gridRows; r++)
			for (let c = 0; c < gridColumns; c++) layout[r][c] = { type: 1, rotation: 0 };
	}

	function clearAll() {
		for (let r = 0; r < gridRows; r++)
			for (let c = 0; c < gridColumns; c++) layout[r][c] = { type: 0, rotation: 0 };
	}

	function getSeatCount(): number {
		return layout.reduce(
			(sum, row) => sum + row.reduce((s, cell) => s + (cell.type === 1 ? 1 : 0), 0),
			0
		);
	}

	async function handleSubmit() {
		if (getSeatCount() === 0) {
			alert('Vagón musí mít alespoň jedno sedadlo.');
			return;
		}
		try {
			await adminService.createWagon({
				number: wagonNumber,
				name: wagonName,
				gridRows,
				gridColumns,
				seatLayout: layout
			});
			goto('/wagons');
		} catch (error) {
			alert('Chyba: ' + (error instanceof Error ? error.message : String(error)));
		}
	}
</script>

<svelte:window onpointerup={onPointerUp} />

<div class="container mx-auto p-6 max-w-[90rem]">
	<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6">
		<h2 class="text-lg font-semibold mb-4 text-gray-200">Vytvořit Vagón</h2>

		<form onsubmit={handleSubmit} class="space-y-5">
			<div class="grid grid-cols-4 gap-3">
				<div>
					<label for="w-number" class="block mb-1 text-sm font-medium text-gray-400">Číslo</label>
					<input
						id="w-number"
						type="number"
						bind:value={wagonNumber}
						min="1"
						class="border border-[#333] p-2 w-full rounded text-sm"
						required
					/>
				</div>
				<div>
					<label for="w-name" class="block mb-1 text-sm font-medium text-gray-400">Název</label>
					<input
						id="w-name"
						type="text"
						bind:value={wagonName}
						class="border border-[#333] p-2 w-full rounded text-sm"
						required
						placeholder="Název vagónu"
					/>
				</div>
				<div>
					<label for="g-rows" class="block mb-1 text-sm font-medium text-gray-400"
						>Řady (1–50)</label
					>
					<input
						id="g-rows"
						type="number"
						bind:value={gridRows}
						min="1"
						max="50"
						oninput={rebuildLayout}
						class="border border-[#333] p-2 w-full rounded text-sm"
						required
					/>
				</div>
				<div>
					<label for="g-cols" class="block mb-1 text-sm font-medium text-gray-400"
						>Sloupce (1–20)</label
					>
					<input
						id="g-cols"
						type="number"
						bind:value={gridColumns}
						min="1"
						max="20"
						oninput={rebuildLayout}
						class="border border-[#333] p-2 w-full rounded text-sm"
						required
					/>
				</div>
			</div>

			<div class="border-t border-[#2a2a2a] pt-4">
				<div class="flex flex-wrap items-center gap-2 mb-3">
					<span class="text-xs text-gray-500 mr-1">Nástroj:</span>
					<button
						type="button"
						onclick={() => (activeTool = 'seat')}
						class="text-xs px-3 py-1.5 rounded transition-colors {activeTool === 'seat'
							? 'bg-green-700 text-white'
							: 'border border-[#333] text-gray-400 hover:bg-[#222]'}"
					>
						Sedadlo
					</button>
					<button
						type="button"
						onclick={() => (activeTool = 'empty')}
						class="text-xs px-3 py-1.5 rounded transition-colors {activeTool === 'empty'
							? 'bg-red-700 text-white'
							: 'border border-[#333] text-gray-400 hover:bg-[#222]'}"
					>
						Prázdné
					</button>
					<button
						type="button"
						onclick={() => (activeTool = 'rotate')}
						class="text-xs px-3 py-1.5 rounded transition-colors {activeTool === 'rotate'
							? 'bg-blue-700 text-white'
							: 'border border-[#333] text-gray-400 hover:bg-[#222]'}"
					>
						Otočit
					</button>
					<span class="border-l border-[#333] h-5 mx-1"></span>
					<button
						type="button"
						onclick={fillAll}
						class="text-xs text-green-400 hover:text-green-300 border border-green-800 px-2 py-1 rounded"
						>Vše sedadla</button
					>
					<button
						type="button"
						onclick={clearAll}
						class="text-xs text-red-400 hover:text-red-300 border border-red-800 px-2 py-1 rounded"
						>Vše prázdné</button
					>
					<span class="ml-auto text-xs text-gray-500">{getSeatCount()} sedadel</span>
				</div>

				<p class="text-[10px] text-gray-600 mb-2">
					Klikněte nebo táhněte. Řady jdou zleva doprava (délka vagónu).
				</p>

				<div class="bg-[#111] rounded p-3 border border-[#2a2a2a] overflow-x-auto">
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
										class="w-11 h-11 rounded flex items-center justify-center transition-colors cursor-pointer {cell.type ===
										1
											? 'border border-green-700 bg-green-900/40 text-green-400 hover:bg-green-800/50'
											: 'border border-[#333] bg-[#1a1a1a] text-gray-700 hover:border-gray-500'}"
									>
										{#if cell.type === 1}
											<div class="seat-icon" style="transform:rotate({cell.rotation}deg);"></div>
										{/if}
									</button>
								{/each}
							</div>
						{/each}
					</div>
				</div>

				<div class="flex gap-4 mt-2 text-[10px] text-gray-500">
					<span class="flex items-center gap-1"
						><span class="w-3 h-3 rounded border border-green-700 bg-green-900/40 inline-block"
						></span> Sedadlo</span
					>
					<span class="flex items-center gap-1"
						><span class="w-3 h-3 rounded border border-[#333] bg-[#1a1a1a] inline-block"></span> Prázdné</span
					>
				</div>
			</div>

			<div class="flex gap-3 pt-2 border-t border-[#2a2a2a]">
				<button
					type="submit"
					class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm font-medium transition-colors"
					>Vytvořit Vagón</button
				>
				<a
					href="/wagons"
					class="border border-[#333] text-gray-300 px-4 py-2 rounded text-sm font-medium hover:bg-[#222] transition-colors"
					>Zrušit</a
				>
			</div>
		</form>
	</div>
</div>
