<script lang="ts">
	let { lines = 4, label = '' }: { lines?: number; label?: string } = $props();
</script>

<div>
	<div class="loading-bar"></div>
	{#if label}
		<p class="text-xs text-gray-500 mb-3">{label}</p>
	{/if}
	<div class="space-y-3 py-4">
		{#each Array(lines) as _, i}
			<div class="skeleton h-4" style="width: {85 - i * 12}%; opacity: {1 - i * 0.15}"></div>
		{/each}
	</div>
</div>
