<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import { authService } from '$lib/services/authService';
	import favicon from '$lib/assets/favicon.svg';

	let { children } = $props();
	let ready = $state(false);
	let isAdmin = false;

	onMount(() => {
		const isLoginPage = $page.url.pathname === '/login';

		if (!authService.isAuthenticated() && !isLoginPage) {
			goto('/login');
			return;
		}
		isAdmin = authService.isAdmin();

		ready = true;
	});

	$effect(() => {
		const isLoginPage = $page.url.pathname === '/login';
		if (isLoginPage) {
			ready = true;
		}
	});

	function handleLogout() {
		authService.logout();
		ready = false;
		goto('/login');
	}

	function getNavClass(path: string) {
		const current = $page.url.pathname;
		const isActive = path === '/' ? current === '/' : current.startsWith(path);
		const base = 'px-4 py-2 rounded text-sm font-medium transition-colors';

		if (isActive) {
			return `bg-blue-600 text-white ${base}`;
		}
		return `bg-[#2a2a2a] hover:bg-[#333] text-gray-200 ${base}`;
	}
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{#if ready}
	{#if $page.url.pathname !== '/login'}
		<nav class="bg-[#1a1a1a] border-b border-[#2a2a2a]">
			<div class="container mx-auto flex justify-between items-center px-6 py-3">
				<a href="/" class="text-lg font-semibold text-gray-200">Správa Vlaků</a>
				<button
					onclick={handleLogout}
					class="text-sm text-gray-400 hover:text-red-400 transition-colors"
				>
					Odhlásit se
				</button>
			</div>
		</nav>
		<nav>
			<div class="flex flex-wrap gap-3 mb-6 container mx-auto px-6 py-4">
				<a href="/trips/create" class={getNavClass('/trips/create')}> Nový Spoj </a>
				<a href="/trains" class={getNavClass('/trains')}> Vlaky </a>
				<a href="/wagons" class={getNavClass('/wagons')}> Vagóny </a>
				<a href="/stations" class={getNavClass('/stations')}> Stanice </a>
								<a
									href="/templates"
									class={getNavClass('/templates')}
								>
									Šablony Tras
								</a>
								<a
									href="/scanner"
									class={getNavClass('/scanner')}
								>
									Skener
								</a>
								{#if isAdmin}
					<a href="/users" class={getNavClass('/users')}> Správa Účtů </a>
				{/if}
			</div>
		</nav>
	{/if}

	<div class="min-h-screen">
		{@render children()}
	</div>
{/if}
