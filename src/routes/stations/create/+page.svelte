<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { adminService } from '$lib/services/adminService';
	import { authService } from '$lib/services/authService';

	let name = '';

	onMount(async () => {
		if (!authService.isAuthenticated()) {
			goto('/login');
			return;
		}
	});

	async function handleSubmit() {
		try {
			console.log('Creating station:', { name });
			const result = await adminService.createStation({ name });
			console.log('Station created:', result);
			alert('Stanice byla vytvořena!');
			goto('/stations');
		} catch (error) {
			console.error('Error creating station:', error);
			alert('Chyba: ' + error);
		}
	}
</script>

<div class="container mx-auto p-6 max-w-lg">
	<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6">
		<h2 class="text-lg font-semibold mb-4 text-gray-200">Vytvořit Stanici</h2>

		<form onsubmit={handleSubmit} class="space-y-4">
			<div>
				<label for="station-name" class="block mb-1 text-sm font-medium text-gray-400"
					>Název stanice</label
				>
				<input
					id="station-name"
					type="text"
					bind:value={name}
					class="border border-[#333] p-2 w-full rounded text-sm"
					required
					placeholder="např. Tanvald"
				/>
			</div>

			<div class="flex gap-3 pt-2">
				<button
					type="submit"
					class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm font-medium transition-colors"
					>Vytvořit</button
				>
				<a
					href="/stations"
					class="border border-[#333] text-gray-300 px-4 py-2 rounded text-sm font-medium hover:bg-[#222] transition-colors"
					>Zrušit</a
				>
			</div>
		</form>
	</div>
</div>
