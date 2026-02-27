<script lang="ts">
	import { authService } from '$lib/services/authService';
	import { goto } from '$app/navigation';

	let username = '';
	let password = '';
	let error = '';

	async function handleSubmit() {
		error = '';
		try {
			await authService.login({ username, password });
			goto('/');
		} catch (err) {
			console.error('Auth error:', err);
			error = 'Přihlášení se nezdařilo. Zkontrolujte své údaje.';
		}
	}
</script>

<div class="min-h-screen flex items-center justify-center p-4">
	<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-8 w-full max-w-sm">
		<h1 class="text-xl font-semibold text-center mb-6 text-gray-200">Přihlášení</h1>

		<form onsubmit={handleSubmit}>
			<div class="space-y-4">
				<div>
					<label for="login-username" class="block mb-1 text-sm font-medium text-gray-400"
						>Uživatelské jméno</label
					>
					<input
						id="login-username"
						type="text"
						bind:value={username}
						class="border border-[#333] p-2 w-full rounded text-sm"
						required
						placeholder="Zadejte uživatelské jméno"
					/>
				</div>

				<div>
					<label for="login-password" class="block mb-1 text-sm font-medium text-gray-400"
						>Heslo</label
					>
					<input
						id="login-password"
						type="password"
						bind:value={password}
						class="border border-[#333] p-2 w-full rounded text-sm"
						required
						minlength="6"
						placeholder="Zadejte heslo"
					/>
				</div>

				{#if error}
					<div class="bg-red-900/30 border border-red-800 rounded p-2 text-red-400 text-sm">
						{error}
					</div>
				{/if}

				<button
					type="submit"
					class="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm font-medium transition-colors"
				>
					Přihlásit se
				</button>
			</div>
		</form>
	</div>
</div>
