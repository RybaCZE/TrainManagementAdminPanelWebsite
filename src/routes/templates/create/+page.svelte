<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { adminService } from '$lib/services/adminService';
	import { authService } from '$lib/services/authService';
	import Loading from '$lib/components/Loading.svelte';

	let stations: any[] = [];
	let trains: any[] = [];
	let pageLoading = true;

	let formData = {
		name: '',
		trainId: 0,
		stops: [] as {
			stationId: number;
			arrivalOffsetMinutes: number;
			departureOffsetMinutes: number;
			order: number;
			hasSeparateDeparture: boolean;
		}[],
		tickets: [{ name: 'Dospělý', price: 100 }]
	};

	onMount(async () => {
		if (!authService.isAuthenticated()) {
			goto('/login');
			return;
		}
		try {
			const [s, t] = await Promise.all([adminService.getStations(), adminService.getTrains()]);
			stations = s || [];
			trains = t || [];
			if (trains.length > 0) formData.trainId = trains[0].id;
			if (stations.length >= 2) {
				addStop();
				addStop();
			}
		} catch (error: any) {
			if (error.message?.includes('401')) goto('/login');
		} finally {
			pageLoading = false;
		}
	});

	function addStop() {
		formData.stops = [
			...formData.stops,
			{
				stationId: stations.length > 0 ? stations[0].id : 0,
				arrivalOffsetMinutes: formData.stops.length * 30,
				departureOffsetMinutes: formData.stops.length * 30,
				order: formData.stops.length,
				hasSeparateDeparture: false
			}
		];
	}

	function removeStop(index: number) {
		formData.stops = formData.stops
			.filter((_, i) => i !== index)
			.map((s, i) => ({ ...s, order: i }));
	}

	function addTicket() {
		formData.tickets = [...formData.tickets, { name: '', price: 0 }];
	}

	function removeTicket(index: number) {
		formData.tickets = formData.tickets.filter((_, i) => i !== index);
	}

	async function handleSubmit() {
		if (formData.stops.length < 2) {
			alert('Šablona musí mít alespoň 2 zastávky');
			return;
		}
		try {
			await adminService.createTemplate({
				name: formData.name,
				trainId: formData.trainId,
				stops: formData.stops.map((s) => ({
					stationId: s.stationId,
					arrivalOffsetMinutes: s.arrivalOffsetMinutes,
					departureOffsetMinutes: s.hasSeparateDeparture
						? s.departureOffsetMinutes
						: s.arrivalOffsetMinutes,
					order: s.order
				})),
				tickets: formData.tickets
			});
			goto('/templates');
		} catch (error) {
			alert('Chyba: ' + (error instanceof Error ? error.message : String(error)));
		}
	}
</script>

<div class="container mx-auto p-6 max-w-2xl">
	<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6">
		<h2 class="text-lg font-semibold mb-4 text-gray-200">Vytvořit Šablonu Trasy</h2>

		{#if pageLoading}
			<Loading lines={4} label="Načítání dat..." />
		{:else}
			<form onsubmit={handleSubmit} class="space-y-5">
				<div>
					<label for="tmpl-name" class="block mb-1 text-sm font-medium text-gray-400"
						>Název šablony</label
					>
					<input
						id="tmpl-name"
						type="text"
						bind:value={formData.name}
						class="border border-[#333] p-2 w-full rounded text-sm"
						required
					/>
				</div>

				<div>
					<label for="tmpl-train" class="block mb-1 text-sm font-medium text-gray-400">Vlak</label>
					<select
						id="tmpl-train"
						bind:value={formData.trainId}
						class="border border-[#333] p-2 w-full rounded text-sm"
						required
					>
						{#each trains as train}
							<option value={train.id}>{train.trainNumber} – {train.name}</option>
						{/each}
					</select>
				</div>

				<div class="border-t border-[#2a2a2a] pt-4">
					<div class="flex justify-between items-center mb-3">
						<h3 class="text-sm font-semibold text-gray-300">Zastávky (offset v minutách)</h3>
						<button
							type="button"
							onclick={addStop}
							class="text-blue-400 hover:text-blue-300 text-xs font-medium">+ Přidat</button
						>
					</div>

					{#each formData.stops as stop, i}
						<div class="border border-[#2a2a2a] rounded p-3 mb-2 bg-[#222]">
							<div class="flex justify-between items-center mb-2">
								<span class="text-xs font-semibold text-gray-400">
									{#if i === 0}Výchozí{:else if i === formData.stops.length - 1}Cílová{:else}Zastávka
										{i + 1}{/if}
								</span>
								{#if formData.stops.length > 2}
									<button type="button" onclick={() => removeStop(i)} class="text-red-400 text-xs"
										>Odstranit</button
									>
								{/if}
							</div>
							<select
								bind:value={stop.stationId}
								class="border border-[#333] p-2 w-full rounded text-sm mb-2"
								required
							>
								{#each stations as station}
									<option value={station.id}>{station.name}</option>
								{/each}
							</select>
							<div class="flex items-center gap-2">
								<div class="flex-1">
									<label for="tmpl-arr-{i}" class="block text-xs text-gray-500 mb-1"
										>{stop.hasSeparateDeparture ? 'Příjezd (min)' : 'Offset (min)'}</label
									>
									<input
										id="tmpl-arr-{i}"
										type="number"
										bind:value={stop.arrivalOffsetMinutes}
										min="0"
										class="border border-[#333] p-2 w-full rounded text-sm"
										required
									/>
								</div>
								{#if stop.hasSeparateDeparture}
									<div class="flex-1">
										<label for="tmpl-dep-{i}" class="block text-xs text-gray-500 mb-1"
											>Odjezd (min)</label
										>
										<input
											id="tmpl-dep-{i}"
											type="number"
											bind:value={stop.departureOffsetMinutes}
											min="0"
											class="border border-[#333] p-2 w-full rounded text-sm"
											required
										/>
									</div>
								{/if}
								<button
									type="button"
									onclick={() => (stop.hasSeparateDeparture = !stop.hasSeparateDeparture)}
									class="mt-4 text-gray-500 hover:text-gray-300 text-sm transition-colors"
									title={stop.hasSeparateDeparture ? 'Skrýt odjezd' : 'Přidat jiný odjezd'}
								>
									{stop.hasSeparateDeparture ? '‹' : '›'}
								</button>
							</div>
						</div>
					{/each}
				</div>

				<div class="border-t border-[#2a2a2a] pt-4">
					<div class="flex justify-between items-center mb-3">
						<h3 class="text-sm font-semibold text-gray-300">Typy jízdenek</h3>
						<button
							type="button"
							onclick={addTicket}
							class="text-blue-400 hover:text-blue-300 text-xs font-medium">+ Přidat</button
						>
					</div>
					{#each formData.tickets as ticket, i}
						<div class="border border-[#2a2a2a] rounded p-3 mb-2 bg-[#222] flex items-center gap-3">
							<div class="flex-1">
								<input
									type="text"
									bind:value={ticket.name}
									class="border border-[#333] p-2 w-full rounded text-sm"
									required
									placeholder="Dospělý, Dítě..."
								/>
							</div>
							<div class="w-28">
								<input
									type="number"
									bind:value={ticket.price}
									min="0.01"
									step="0.01"
									class="border border-[#333] p-2 w-full rounded text-sm"
									required
									placeholder="Kč"
								/>
							</div>
							{#if formData.tickets.length > 1}
								<button type="button" onclick={() => removeTicket(i)} class="text-red-400 text-xs"
									>Odstranit</button
								>
							{/if}
						</div>
					{/each}
				</div>

				<div class="flex gap-3 pt-2 border-t border-[#2a2a2a]">
					<button
						type="submit"
						class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm font-medium transition-colors"
						>Vytvořit Šablonu</button
					>
					<a
						href="/templates"
						class="border border-[#333] text-gray-300 px-4 py-2 rounded text-sm font-medium hover:bg-[#222] transition-colors"
						>Zrušit</a
					>
				</div>
			</form>
		{/if}
	</div>
</div>
