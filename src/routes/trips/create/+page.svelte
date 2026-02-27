<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { adminService } from '$lib/services/adminService';
	import { authService } from '$lib/services/authService';
	import Loading from '$lib/components/Loading.svelte';

	let stations: any[] = $state([]);
	let trains: any[] = $state([]);
	let templates: any[] = $state([]);
	let pageLoading = $state(true);
	let createMode: 'manual' | 'template' = $state('template');

	// Template mode
	let selectedTemplateId = $state(0);
	let departureTime = $state('');

	// Manual mode
	let selectedTrainId = $state(0);
	let tripDate = $state('');
	let stops: {
		stationId: number;
		arrivalTime: string;
		departureTime: string;
		order: number;
		hasSeparateDeparture: boolean;
	}[] = $state([]);
	let tickets: { name: string; price: number }[] = $state([{ name: 'Dospělý', price: 100 }]);

	// Recurrence
	let recurrenceType = $state(0);
	let recurrenceIntervalDays = $state(1);
	let recurrenceDays: number[] = $state([]);
	let recurrenceEndDate = $state('');

	onMount(async () => {
		if (!authService.isAuthenticated()) {
			goto('/login');
			return;
		}
		try {
			const [s, t, tmpl] = await Promise.all([
				adminService.getStations(),
				adminService.getTrains(),
				adminService.getTemplates()
			]);
			stations = s || [];
			trains = t || [];
			templates = tmpl || [];
			if (trains.length > 0) selectedTrainId = trains[0].id;
			if (templates.length > 0) selectedTemplateId = templates[0].id;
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
		stops = [
			...stops,
			{
				stationId: stations.length > 0 ? stations[0].id : 0,
				arrivalTime: '',
				departureTime: '',
				order: stops.length,
				hasSeparateDeparture: false
			}
		];
	}

	function removeStop(index: number) {
		stops = stops.filter((_, i) => i !== index).map((s, i) => ({ ...s, order: i }));
	}

	function addTicket() {
		tickets = [...tickets, { name: '', price: 0 }];
	}

	function removeTicket(index: number) {
		tickets = tickets.filter((_, i) => i !== index);
	}

	function toggleDay(day: number) {
		if (recurrenceDays.includes(day)) {
			recurrenceDays = recurrenceDays.filter((d) => d !== day);
		} else {
			recurrenceDays = [...recurrenceDays, day];
		}
	}

	async function handleSubmitTemplate() {
		if (!selectedTemplateId || !departureTime) {
			alert('Vyplňte všechna pole');
			return;
		}
		try {
			const data: any = {
				routeTemplateId: selectedTemplateId,
				departureTime: new Date(departureTime).toISOString(),
				recurrenceType
			};
			if (recurrenceType === 1) data.recurrenceIntervalDays = recurrenceIntervalDays;
			if (recurrenceType === 2) data.recurrenceDays = recurrenceDays;
			if (recurrenceType !== 0 && recurrenceEndDate)
				data.recurrenceEndDate = new Date(recurrenceEndDate).toISOString();
			await adminService.createTripFromTemplate(data);
			goto('/');
		} catch (error) {
			alert('Chyba: ' + (error instanceof Error ? error.message : String(error)));
		}
	}

	async function handleSubmitManual() {
		if (stops.length < 2) {
			alert('Spoj musí mít alespoň 2 zastávky');
			return;
		}
		try {
			const data: any = {
				trainId: selectedTrainId,
				tripDate: new Date(tripDate || stops[0].arrivalTime).toISOString(),
				stops: stops.map((s) => ({
					stationId: s.stationId,
					arrivalTime: new Date(s.arrivalTime).toISOString(),
					departureTime: new Date(
						s.hasSeparateDeparture && s.departureTime ? s.departureTime : s.arrivalTime
					).toISOString(),
					order: s.order
				})),
				tickets,
				recurrenceType
			};
			if (recurrenceType === 1) data.recurrenceIntervalDays = recurrenceIntervalDays;
			if (recurrenceType === 2) data.recurrenceDays = recurrenceDays;
			if (recurrenceType !== 0 && recurrenceEndDate)
				data.recurrenceEndDate = new Date(recurrenceEndDate).toISOString();
			await adminService.createTrip(data);
			goto('/');
		} catch (error) {
			alert('Chyba: ' + (error instanceof Error ? error.message : String(error)));
		}
	}

	const dayNames = ['Ne', 'Po', 'Út', 'St', 'Čt', 'Pá', 'So'];
</script>

<div class="container mx-auto p-6 max-w-2xl">
	<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6">
		<h2 class="text-lg font-semibold mb-4 text-gray-200">Vytvořit Spoj</h2>

		{#if pageLoading}
			<Loading lines={4} label="Načítání dat..." />
		{:else}
			<div class="flex gap-2 mb-4">
				<button
					onclick={() => (createMode = 'template')}
					class="text-xs px-3 py-1.5 rounded transition-colors {createMode === 'template'
						? 'bg-blue-600 text-white'
						: 'border border-[#333] text-gray-400 hover:bg-[#222]'}">Ze šablony</button
				>
				<button
					onclick={() => (createMode = 'manual')}
					class="text-xs px-3 py-1.5 rounded transition-colors {createMode === 'manual'
						? 'bg-blue-600 text-white'
						: 'border border-[#333] text-gray-400 hover:bg-[#222]'}">Manuálně</button
				>
			</div>

			{#if createMode === 'template'}
				<form onsubmit={handleSubmitTemplate} class="space-y-4">
					<div>
						<label for="tmpl-select" class="block mb-1 text-sm font-medium text-gray-400"
							>Šablona</label
						>
						<select
							id="tmpl-select"
							bind:value={selectedTemplateId}
							class="border border-[#333] p-2 w-full rounded text-sm"
							required
						>
							{#each templates as tmpl}
								<option value={tmpl.id}>{tmpl.name}</option>
							{/each}
						</select>
					</div>
					<div>
						<label for="dep-time" class="block mb-1 text-sm font-medium text-gray-400"
							>Čas odjezdu</label
						>
						<input
							id="dep-time"
							type="datetime-local"
							bind:value={departureTime}
							class="border border-[#333] p-2 w-full rounded text-sm"
							required
						/>
					</div>

					{@render recurrenceFields()}

					<div class="flex gap-3 pt-2 border-t border-[#2a2a2a]">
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
			{:else}
				<form onsubmit={handleSubmitManual} class="space-y-4">
					<div>
						<label for="manual-train" class="block mb-1 text-sm font-medium text-gray-400"
							>Vlak</label
						>
						<select
							id="manual-train"
							bind:value={selectedTrainId}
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
							<h3 class="text-sm font-semibold text-gray-300">Zastávky</h3>
							<button
								type="button"
								onclick={addStop}
								class="text-blue-400 hover:text-blue-300 text-xs font-medium">+ Přidat</button
							>
						</div>

						{#each stops as stop, i}
							<div class="border border-[#2a2a2a] rounded p-3 mb-2 bg-[#222]">
								<div class="flex justify-between items-center mb-2">
									<span class="text-xs font-semibold text-gray-400">
										{#if i === 0}Výchozí{:else if i === stops.length - 1}Cílová{:else}Zastávka {i +
												1}{/if}
									</span>
									{#if stops.length > 2}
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
										<label for="stop-time-{i}" class="block text-xs text-gray-500 mb-1"
											>{stop.hasSeparateDeparture ? 'Příjezd' : 'Čas'}</label
										>
										<input
											id="stop-time-{i}"
											type="datetime-local"
											bind:value={stop.arrivalTime}
											class="border border-[#333] p-2 w-full rounded text-sm"
											required
										/>
									</div>
									{#if stop.hasSeparateDeparture}
										<div class="flex-1">
											<label for="stop-dep-{i}" class="block text-xs text-gray-500 mb-1"
												>Odjezd</label
											>
											<input
												id="stop-dep-{i}"
												type="datetime-local"
												bind:value={stop.departureTime}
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
							<h3 class="text-sm font-semibold text-gray-300">Jízdenky</h3>
							<button
								type="button"
								onclick={addTicket}
								class="text-blue-400 hover:text-blue-300 text-xs font-medium">+ Přidat</button
							>
						</div>
						{#each tickets as ticket, i}
							<div
								class="border border-[#2a2a2a] rounded p-3 mb-2 bg-[#222] flex items-center gap-3"
							>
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
								{#if tickets.length > 1}
									<button type="button" onclick={() => removeTicket(i)} class="text-red-400 text-xs"
										>Odstranit</button
									>
								{/if}
							</div>
						{/each}
					</div>

					{@render recurrenceFields()}

					<div class="flex gap-3 pt-2 border-t border-[#2a2a2a]">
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
			{/if}
		{/if}
	</div>
</div>

{#snippet recurrenceFields()}
	<div class="border-t border-[#2a2a2a] pt-4">
		<h3 class="text-sm font-semibold text-gray-300 mb-3">Opakování</h3>
		<select
			bind:value={recurrenceType}
			class="border border-[#333] p-2 w-full rounded text-sm mb-3"
		>
			<option value={0}>Žádné</option>
			<option value={1}>Každých N dní</option>
			<option value={2}>Vybrané dny v týdnu</option>
		</select>

		{#if recurrenceType === 1}
			<div class="mb-3">
				<label for="rec-interval" class="block text-xs text-gray-500 mb-1">Interval (dny)</label>
				<input
					id="rec-interval"
					type="number"
					bind:value={recurrenceIntervalDays}
					min="1"
					max="365"
					class="border border-[#333] p-2 w-full rounded text-sm"
				/>
			</div>
		{/if}

		{#if recurrenceType === 2}
			<div class="flex gap-1 mb-3">
				{#each dayNames as name, d}
					<button
						type="button"
						onclick={() => toggleDay(d)}
						class="w-9 h-9 rounded text-xs font-medium transition-colors {recurrenceDays.includes(d)
							? 'bg-blue-600 text-white'
							: 'border border-[#333] text-gray-400 hover:bg-[#222]'}">{name}</button
					>
				{/each}
			</div>
		{/if}

		{#if recurrenceType !== 0}
			<div>
				<label for="rec-end" class="block text-xs text-gray-500 mb-1">Konec opakování</label>
				<input
					id="rec-end"
					type="datetime-local"
					bind:value={recurrenceEndDate}
					class="border border-[#333] p-2 w-full rounded text-sm"
				/>
			</div>
		{/if}
	</div>
{/snippet}
