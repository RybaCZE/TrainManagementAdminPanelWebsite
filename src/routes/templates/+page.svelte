<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { adminService } from '$lib/services/adminService';
	import { authService } from '$lib/services/authService';
	import Loading from '$lib/components/Loading.svelte';

	let templates: any[] = [];
	let loading = true;
	let error: string | null = null;
	let showDeleteConfirm = false;
	let templateToDelete: any = null;

	onMount(async () => {
		if (!authService.isAuthenticated()) {
			goto('/login');
			return;
		}
		await loadTemplates();
	});

	async function loadTemplates() {
		loading = true;
		try {
			templates = (await adminService.getTemplates()) || [];
		} catch (err) {
			const message = err instanceof Error ? err.message : String(err);
			error = message;
			if (message.includes('401')) goto('/login');
		} finally {
			loading = false;
		}
	}

	function openDeleteConfirm(tmpl: any) {
		templateToDelete = tmpl;
		showDeleteConfirm = true;
	}

	async function confirmDelete() {
		if (!templateToDelete) return;
		try {
			await adminService.deleteTemplate(templateToDelete.id);
			showDeleteConfirm = false;
			templateToDelete = null;
			await loadTemplates();
		} catch (err) {
			alert('Chyba: ' + (err instanceof Error ? err.message : String(err)));
		}
	}
</script>

<div class="container mx-auto p-6">
	<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6">
		<div class="flex justify-between items-center mb-4">
			<h2 class="text-lg font-semibold text-gray-200">Šablony Tras</h2>
			<a
				href="/templates/create"
				class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm font-medium transition-colors"
			>
				Nová Šablona
			</a>
		</div>

		{#if loading}
			<Loading lines={3} label="Načítání šablon..." />
		{:else if error}
			<div class="bg-red-900/30 border border-red-800 rounded p-3 text-red-400 text-sm">
				Chyba: {error}
			</div>
		{:else if templates.length === 0}
			<p class="text-gray-500 text-sm py-8 text-center">Žádné šablony.</p>
		{:else}
			<div class="divide-y divide-[#2a2a2a]">
				{#each templates as tmpl}
					<div class="py-3 flex justify-between items-center">
						<div>
							<div class="font-medium text-sm text-gray-200">{tmpl.name}</div>
							<div class="text-xs text-gray-500">Vlak: {tmpl.train?.name || tmpl.trainId}</div>
						</div>
						<button
							onclick={() => openDeleteConfirm(tmpl)}
							class="text-red-400 hover:text-red-300 text-xs font-medium">Smazat</button
						>
					</div>
				{/each}
			</div>
		{/if}
	</div>
</div>

{#if showDeleteConfirm && templateToDelete}
	<div class="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
		<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6 max-w-sm w-full">
			<h2 class="text-lg font-semibold mb-2 text-gray-200">Smazat šablonu?</h2>
			<p class="text-sm text-gray-400 mb-4">
				Opravdu chcete smazat šablonu <strong class="text-gray-300">{templateToDelete.name}</strong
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
						templateToDelete = null;
					}}
					class="flex-1 border border-[#333] text-gray-300 px-4 py-2 rounded text-sm font-medium hover:bg-[#222] transition-colors"
					>Ne, ponechat</button
				>
			</div>
		</div>
	</div>
{/if}
