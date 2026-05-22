<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import { tripService } from '$lib/services/tripService';
	import { reservationService } from '$lib/services/reservationService';
	import { adminService } from '$lib/services/adminService';
	import Loading from '$lib/components/Loading.svelte';
	import { formatTimeRange, formatDateTimeRange } from '$lib/utils/time';

	let tripId = parseInt($page.params.id ?? '0');
	let trip: any = $state(null);
	let rawTrip: any = $state(null);
	let wagonGrids: any[] = $state([]);
	let reservations: any[] = $state([]);
	let loading = $state(true);
	let showDeleteConfirm = $state(false);
	let showCancelReservationConfirm = $state(false);
	let reservationToCancel: any = $state(null);

	onMount(async () => {
		await loadTrip();
	});

	async function loadTrip() {
		loading = true;
		try {
			rawTrip = await tripService.getArchivedRawTrip(tripId);
			console.log('[TripDetail] rawTrip:', JSON.stringify(rawTrip)?.substring(0, 2000));
			console.log('[TripDetail] train:', rawTrip?.train);
			console.log('[TripDetail] wagons:', rawTrip?.train?.wagons);
			console.log('[TripDetail] reservations:', rawTrip?.reservations);
			if (rawTrip?.train?.wagons?.[0]) {
				console.log(
					'[TripDetail] wagon[0].seatLayout type:',
					typeof rawTrip.train.wagons[0].seatLayout
				);
				console.log(
					'[TripDetail] wagon[0].seatLayout:',
					rawTrip.train.wagons[0].seatLayout?.substring?.(0, 200)
				);
			}

			trip = tripService.normalize(rawTrip);

			// Reservations come from the trip object itself
			reservations = rawTrip?.reservations || [];

			// Also try separate endpoint as fallback
			if (reservations.length === 0) {
				try {
					reservations = (await reservationService.getReservationsByTrip(tripId)) || [];
				} catch {
					/* ignore */
				}
			}

			// The trip's nested train.wagons may not include seatLayout.
			// Fetch each wagon individually to get the full data with seatLayout.
			const wagonStubs = rawTrip?.train?.wagons || [];
			const fullWagons = await Promise.all(
				wagonStubs.map(async (w: any) => {
					// If seatLayout is already present and non-empty, use it
					if (w.seatLayout) return w;
					// Otherwise fetch the full wagon
					try {
						return await adminService.getWagonById(w.id);
					} catch {
						return w;
					}
				})
			);

			wagonGrids = buildWagonGrids(fullWagons, reservations);
		} catch (error) {
			console.error('Error:', error);
		} finally {
			loading = false;
		}
	}

	function buildWagonGrids(wagons: any[], res: any[]) {
		return wagons.map((wagon: any) => {
			// Parse seatLayout — it's a JSON string from the backend
			let layoutData: any[][] | null = null;
			if (wagon.seatLayout) {
				try {
					const parsed =
						typeof wagon.seatLayout === 'string' ? JSON.parse(wagon.seatLayout) : wagon.seatLayout;
					if (Array.isArray(parsed)) {
						layoutData = parsed;
					}
				} catch (e) {
					console.warn('[SeatMap] parse error for wagon', wagon.number, e);
				}
			}

			const gridRows = wagon.gridRows || layoutData?.length || 0;
			const gridColumns = wagon.gridColumns || (layoutData?.[0]?.length ?? 0);
			const wagonNumber = wagon.number ?? 0;
			const wagonRes = res.filter((r: any) => r.wagonNumber === wagonNumber);

			console.log(
				`[SeatMap] Wagon ${wagonNumber}: gridRows=${gridRows}, gridColumns=${gridColumns}, layoutRows=${layoutData?.length}, res=${wagonRes.length}`
			);

			// Build layout array exactly like the wagon editor does
			const layout: any[][] = [];
			if (layoutData && gridRows > 0 && gridColumns > 0) {
				for (let r = 0; r < gridRows; r++) {
					const row: any[] = [];
					for (let c = 0; c < gridColumns; c++) {
						const cell = layoutData[r]?.[c];
						let type = 0;
						let rotation = 0;

						if (cell != null) {
							if (typeof cell === 'object') {
								type = cell.type ?? cell.Type ?? 0;
								rotation = cell.rotation ?? cell.Rotation ?? 0;
							} else if (typeof cell === 'number') {
								type = cell === 1 ? 1 : 0;
							}
						}

						if (type === 1) {
							// seatRow/Column in DB are 1-based
							const found = wagonRes.find(
								(rv: any) => rv.seatRow === r + 1 && rv.seatColumn === c + 1
							);
							row.push({
								type: 1,
								rotation,
								isReserved: !!found,
								passengerName: found?.passengerName || null
							});
						} else {
							row.push({ type: 0, rotation: 0, isReserved: false, passengerName: null });
						}
					}
					layout.push(row);
				}
			}

			return { wagonNumber, name: wagon.name || '', gridRows, gridColumns, layout };
		});
	}

	function openDeleteConfirm() {
		showDeleteConfirm = true;
	}
	function closeDeleteConfirm() {
		showDeleteConfirm = false;
	}
	async function confirmDeleteTrip() {
		try {
			await adminService.deleteTrip(tripId);
			showDeleteConfirm = false;
			goto('/');
		} catch (e) {
			alert('Chyba: ' + (e instanceof Error ? e.message : String(e)));
		}
	}
	function openCancelReservationConfirm(res: any) {
		reservationToCancel = res;
		showCancelReservationConfirm = true;
	}
	function closeCancelReservationConfirm() {
		showCancelReservationConfirm = false;
		reservationToCancel = null;
	}
	async function confirmCancelReservation() {
		if (!reservationToCancel) return;
		try {
			await reservationService.deleteReservation(reservationToCancel.id);
			await loadTrip();
			showCancelReservationConfirm = false;
			reservationToCancel = null;
		} catch (e) {
			alert('Chyba: ' + (e instanceof Error ? e.message : String(e)));
		}
	}
</script>

<div class="container mx-auto p-6">
	{#if loading}
		<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6">
			<Loading lines={6} label="Načítání spoje..." />
		</div>
	{:else if trip}
		<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6 mb-4">
			<a href="/trips/archive" class="text-blue-400 hover:text-blue-300 text-sm mb-4 inline-block"
				>← Zpět</a
			>
			<div class="flex justify-between items-start mb-4">
				<div>
					<h1 class="text-xl font-semibold mb-1 text-gray-200">
						{trip.departureStation || '?'} → {trip.arrivalStation || '?'}
					</h1>
					<div class="text-sm text-gray-500 space-y-0.5">
						<div>Vlak: {trip.trainNumber ? trip.trainNumber + ' ' : ''}{trip.trainName || '–'}</div>
						{#if trip.price != null}
							<div>Cena od: {trip.price} Kč</div>
						{/if}
						{#if trip.tickets && trip.tickets.length > 0}
							<div class="flex gap-2 flex-wrap mt-1">
								{#each trip.tickets as ticket}
									<span
										class="text-xs bg-[#2a2a2a] border border-[#333] rounded px-2 py-0.5 text-gray-300"
										>{ticket.name}: {ticket.price} Kč</span
									>
								{/each}
							</div>
						{/if}
						<div>
							{formatDateTimeRange(trip.departureTime, trip.arrivalTime)}
						</div>
					</div>
				</div>
				<button
					onclick={openDeleteConfirm}
					class="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded text-sm font-medium transition-colors"
					>Zrušit Spoj</button
				>
			</div>
			{#if trip.stops && trip.stops.length > 0}
				<div class="border border-[#2a2a2a] bg-[#222] rounded p-3 mt-4">
					<h3 class="text-sm font-semibold mb-2 text-gray-300">Zastávky</h3>
					<div class="space-y-1">
						{#each trip.stops as stop}
							<div class="text-sm text-gray-400">
								<span class="text-gray-300 font-medium">{stop.station || '?'}</span> – {formatTimeRange(
									stop.arrivalTime,
									stop.departureTime
								)}
							</div>
						{/each}
					</div>
				</div>
			{/if}
		</div>

		<!-- Seat map: same grid as wagon editor, but read-only with reservation colors -->
		<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6 mb-4">
			<h2 class="text-lg font-semibold mb-4 text-gray-200">Mapa Sedadel</h2>

			{#if wagonGrids.length > 0}
				{#each wagonGrids as wagon}
					<div class="mb-4 border border-[#2a2a2a] bg-[#222] rounded p-4">
						<h3 class="text-sm font-semibold mb-3 text-gray-300">
							Vagón {wagon.wagonNumber}{wagon.name ? ` – ${wagon.name}` : ''}
						</h3>

						{#if wagon.layout.length > 0 && wagon.layout.some( (r: any[]) => r.some((c: any) => c.type === 1) )}
							<div class="bg-[#111] rounded p-3 border border-[#2a2a2a] overflow-x-auto">
								<div class="inline-block select-none">
									<!-- Same horizontal layout as wagon editor: rows left-to-right, columns top-to-bottom -->
									<div class="flex gap-1 mb-1">
										<span class="w-6"></span>
										{#each Array(wagon.gridRows) as _, r}
											<span class="w-11 text-center text-[9px] text-gray-600">{r + 1}</span>
										{/each}
									</div>
									{#each Array(wagon.gridColumns) as _, c}
										<div class="flex gap-1 mb-1">
											<span class="text-[9px] text-gray-600 w-6 text-right leading-[2.75rem]"
												>{c + 1}</span
											>
											{#each wagon.layout as row, r}
												{@const cell = row[c]}
												{#if cell.type === 1}
													<div
														class="w-11 h-11 rounded flex items-center justify-center {cell.isReserved
															? 'border border-red-700 bg-red-900/40 text-red-400'
															: 'border border-green-700 bg-green-900/40 text-green-400'}"
														title={cell.isReserved
															? `R${r + 1}:S${c + 1} – ${cell.passengerName || 'Rezervováno'}`
															: `R${r + 1}:S${c + 1} – Volné`}
													>
														<div
															class="seat-icon"
															style="transform:rotate({cell.rotation}deg);width:24px;height:24px"
														></div>
													</div>
												{:else}
													<div class="w-11 h-11 rounded"></div>
												{/if}
											{/each}
										</div>
									{/each}
								</div>
							</div>

							<div class="flex gap-4 mt-2 text-[10px] text-gray-500">
								<span class="flex items-center gap-1">
									<span
										class="w-5 h-5 rounded border border-green-700 bg-green-900/40 text-green-400 inline-flex items-center justify-center"
										><span class="seat-icon" style="width:12px;height:12px"></span></span
									> Volné
								</span>
								<span class="flex items-center gap-1">
									<span
										class="w-5 h-5 rounded border border-red-700 bg-red-900/40 text-red-400 inline-flex items-center justify-center"
										><span class="seat-icon" style="width:12px;height:12px"></span></span
									> Rezervované
								</span>
								<span class="flex items-center gap-1"
									><span class="w-5 h-5 rounded inline-block"></span> Bez sedadla</span
								>
							</div>
						{:else}
							<p class="text-gray-500 text-sm">Vagón nemá definované rozložení sedadel</p>
						{/if}
					</div>
				{/each}
			{:else}
				<p class="text-gray-500 text-sm">Žádné vagóny</p>
			{/if}
		</div>

		<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6">
			<h2 class="text-lg font-semibold mb-4 text-gray-200">Rezervace ({reservations.length})</h2>
			{#if reservations.length > 0}
				<div class="overflow-x-auto">
					<table class="w-full text-sm">
						<thead>
							<tr class="border-b border-[#2a2a2a] text-left text-gray-400">
								<th class="pb-2 font-medium">Kód</th>
								<th class="pb-2 font-medium">Cestující</th>
								<th class="pb-2 font-medium">Vagón</th>
								<th class="pb-2 font-medium">Řada</th>
								<th class="pb-2 font-medium">Sedadlo</th>
								<th class="pb-2 font-medium">Akce</th>
							</tr>
						</thead>
						<tbody>
							{#each reservations as res}
								<tr class="border-b border-[#222] hover:bg-[#222]">
									<td class="py-2 font-mono text-xs text-gray-300">{res.reservationCode || '–'}</td>
									<td class="py-2 text-gray-300">{res.passengerName || '–'}</td>
									<td class="py-2 text-gray-300">{res.wagonNumber ?? '–'}</td>
									<td class="py-2 text-gray-300">{res.seatRow != null ? res.seatRow : '–'}</td>
									<td class="py-2 text-gray-300">{res.seatColumn != null ? res.seatColumn : '–'}</td
									>
									<td class="py-2">
										<button
											onclick={() => openCancelReservationConfirm(res)}
											class="text-red-400 hover:text-red-300 text-xs font-medium">Zrušit</button
										>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{:else}
				<p class="text-gray-500 text-sm">Zatím žádné rezervace</p>
			{/if}
		</div>
	{:else}
		<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6">
			<p class="text-red-400 text-sm">Spoj nebyl nalezen</p>
		</div>
	{/if}
</div>

{#if showDeleteConfirm}
	<div class="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
		<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6 max-w-sm w-full">
			<h2 class="text-lg font-semibold mb-2 text-gray-200">Zrušit spoj?</h2>
			<p class="text-sm text-gray-400 mb-4">Tato akce je nevratná.</p>
			<div class="flex gap-2">
				<button
					onclick={confirmDeleteTrip}
					class="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded text-sm font-medium"
					>Ano, zrušit</button
				>
				<button
					onclick={closeDeleteConfirm}
					class="flex-1 border border-[#333] text-gray-300 px-4 py-2 rounded text-sm font-medium hover:bg-[#222]"
					>Ne</button
				>
			</div>
		</div>
	</div>
{/if}

{#if showCancelReservationConfirm && reservationToCancel}
	<div class="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
		<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6 max-w-sm w-full">
			<h2 class="text-lg font-semibold mb-2 text-gray-200">Zrušit rezervaci?</h2>
			<div class="bg-[#222] border border-[#2a2a2a] rounded p-2 mb-4 text-sm text-gray-400">
				<div>
					<strong class="text-gray-300">Kód:</strong>
					{reservationToCancel.reservationCode || '–'}
				</div>
				<div>
					<strong class="text-gray-300">Cestující:</strong>
					{reservationToCancel.passengerName || '–'}
				</div>
			</div>
			<div class="flex gap-2">
				<button
					onclick={confirmCancelReservation}
					class="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded text-sm font-medium"
					>Ano, zrušit</button
				>
				<button
					onclick={closeCancelReservationConfirm}
					class="flex-1 border border-[#333] text-gray-300 px-4 py-2 rounded text-sm font-medium hover:bg-[#222]"
					>Ne</button
				>
			</div>
		</div>
	</div>
{/if}
