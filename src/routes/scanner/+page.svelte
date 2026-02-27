<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { authService } from '$lib/services/authService';
	import { reservationService } from '$lib/services/reservationService';
	import Loading from '$lib/components/Loading.svelte';

	let code = '';
	let reservation: any = null;
	let loading = false;
	let error: string | null = null;
	let inputRef: HTMLInputElement;

	onMount(() => {
		if (!authService.isAuthenticated()) {
			goto('/login');
			return;
		}
		// Focus input on load
		if (inputRef) inputRef.focus();
	});

	async function handleScan(e?: Event) {
		e?.preventDefault();
		if (!code || code.length < 8) return;

		loading = true;
		error = null;
		reservation = null;

		try {
			reservation = await reservationService.getReservationByCode(code);
		} catch (err) {
			error = 'Rezervace nebyla nalezena.';
		} finally {
			loading = false;
		}
	}

	function reset() {
		code = '';
		reservation = null;
		error = null;
		if (inputRef) inputRef.focus();
	}
</script>

<div class="container mx-auto p-6 max-w-2xl">
	<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6 mb-6">
		<h1 class="text-xl font-semibold text-gray-200 mb-4 flex items-center gap-2">
			<svg class="w-6 h-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"></path></svg>
			Skener Jízdenek
		</h1>

		<form onsubmit={handleScan} class="flex gap-2">
			<input
				bind:this={inputRef}
				type="text"
				bind:value={code}
				placeholder="Zadejte kód jízdenky..."
				class="flex-1 bg-[#111] border border-[#333] text-white p-3 rounded text-lg font-mono uppercase tracking-widest focus:border-blue-500 focus:outline-none"
				maxlength="8"
			/>
			<button
				type="submit"
				disabled={loading || code.length < 8}
				class="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-6 py-2 rounded font-medium transition-colors"
			>
				Hledat
			</button>
		</form>
	</div>

	{#if loading}
		<div class="flex justify-center p-8">
			<Loading lines={3} label="Ověřování..." />
		</div>
	{:else if error}
		<div class="bg-red-900/30 border border-red-800 rounded-lg p-6 text-center">
			<div class="text-red-400 text-lg font-bold mb-2">❌ Chyba</div>
			<p class="text-red-300">{error}</p>
			<button onclick={reset} class="mt-4 text-red-400 hover:text-red-300 underline">Zkusit znovu</button>
		</div>
	{:else if reservation}
		<div class="bg-green-900/20 border border-green-800 rounded-lg p-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
			<div class="flex justify-between items-start mb-6 border-b border-green-800/50 pb-4">
				<div>
					<div class="text-green-400 text-sm font-bold uppercase tracking-wider mb-1">Status</div>
					<div class="text-2xl font-bold text-white flex items-center gap-2">
						✅ PLATNÁ JÍZDENKA
					</div>
					<div class="text-green-300 text-sm mt-1">
						{reservation.isPaid ? 'Zaplaceno' : 'Nezaplaceno (Platba při nástupu)'}
					</div>
				</div>
				<div class="text-right">
					<div class="text-green-400 text-sm font-bold uppercase tracking-wider mb-1">Celková Cena</div>
					<div class="text-2xl font-bold text-white">{reservation.totalPrice} Kč</div>
				</div>
			</div>

			<div class="grid md:grid-cols-2 gap-6 mb-6">
				<div>
					<h3 class="text-gray-400 text-xs font-bold uppercase mb-2">Spoj</h3>
					<div class="text-white text-lg font-medium">
						{reservation.trip.origin} → {reservation.trip.destination}
					</div>
					<div class="text-gray-400">
						{new Date(reservation.trip.departureTime).toLocaleString('cs-CZ')}
					</div>
					<div class="text-gray-500 text-sm mt-1">
						{reservation.trip.train}
					</div>
				</div>
				<div>
					<h3 class="text-gray-400 text-xs font-bold uppercase mb-2">Hlavní Cestující</h3>
					<div class="text-white text-lg font-medium">{reservation.passengerName}</div>
					<div class="text-gray-400">{reservation.passengerEmail}</div>
				</div>
			</div>

			<div>
				<h3 class="text-gray-400 text-xs font-bold uppercase mb-3">Položky rezervace</h3>
				<div class="bg-[#111] rounded border border-[#333] divide-y divide-[#222]">
					{#each reservation.items as item}
						<div class="p-3 flex justify-between items-center">
							<div>
								<div class="flex items-center gap-2">
									<span class="text-white font-bold text-lg">{item.ticketName}</span>
									<span class="text-xs bg-[#333] px-2 py-0.5 rounded text-gray-300">{item.price} Kč</span>
								</div>
								<div class="text-sm text-gray-400 mt-0.5">
									{#if item.wagonNumber}
										<span class="text-blue-400">Vagón {item.wagonNumber}</span> · Řada {item.seatRow} · Sedadlo {item.seatColumn}
									{:else}
										<span class="text-yellow-500">Bez místenky</span>
									{/if}
								</div>
							</div>
							<div class="text-right">
								<div class="w-8 h-8 rounded-full bg-green-500/20 text-green-400 flex items-center justify-center border border-green-500/50">
									✓
								</div>
							</div>
						</div>
					{/each}
				</div>
			</div>

			<div class="mt-6 pt-4 border-t border-green-800/50 flex justify-center">
				<button onclick={reset} class="bg-[#333] hover:bg-[#444] text-white px-8 py-3 rounded font-medium transition-colors">
					Skenovat další
				</button>
			</div>
		</div>
	{/if}
</div>
