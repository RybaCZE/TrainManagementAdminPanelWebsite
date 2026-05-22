<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { adminService } from '$lib/services/adminService';
	import { authService } from '$lib/services/authService';
	import Loading from '$lib/components/Loading.svelte';

	let users: any[] = [];
	let loading = true;
	let error: string | null = null;

	// New user form
	let showCreateForm = false;
	let newUsername = '';
	let newPassword = '';
	let newRole = 'Cashier';

	// Edit user
	let showEditModal = false;
	let editUser: any = null;
	let editUsername = '';
	let editPassword = '';

	// Change role
	let showRoleModal = false;
	let roleUser: any = null;
	let selectedRole = '';

	// Delete confirm
	let showDeleteConfirm = false;
	let userToDelete: any = null;

	const roles = ['Admin', 'Cashier', 'Conductor'];

	onMount(async () => {
		if (!authService.isAuthenticated()) {
			await goto('/login');
			return;
		}

		if (!authService.isAdmin()) {
			await goto('/');
			return;
		}

		await loadUsers();
	});

	async function loadUsers() {
		loading = true;
		error = null;
		try {
			users = await adminService.getUsers();
		} catch (err: any) {
			console.error('Chyba při načítání uživatelů:', err);
			if (err.message?.includes('401')) {
				goto('/login');
			} else if (err.message?.includes('403')) {
				error = 'Nemáte oprávnění pro správu účtů. Vyžadována role Admin.';
			} else {
				error = err.message;
			}
		} finally {
			loading = false;
		}
	}

	async function handleCreateUser() {
		try {
			await adminService.createUser({
				username: newUsername,
				password: newPassword,
				role: newRole
			});
			newUsername = '';
			newPassword = '';
			newRole = 'Cashier';
			showCreateForm = false;
			await loadUsers();
		} catch (err: any) {
			alert('Chyba: ' + err.message);
		}
	}

	function openEditModal(user: any) {
		editUser = user;
		editUsername = user.username;
		editPassword = '';
		showEditModal = true;
	}

	async function handleUpdateUser() {
		if (!editUser) return;
		try {
			const data: any = {};
			if (editUsername && editUsername !== editUser.username) data.username = editUsername;
			if (editPassword) data.password = editPassword;
			await adminService.updateUser(editUser.id, data);
			showEditModal = false;
			editUser = null;
			await loadUsers();
		} catch (err: any) {
			alert('Chyba: ' + err.message);
		}
	}

	function openRoleModal(user: any) {
		roleUser = user;
		selectedRole = user.role;
		showRoleModal = true;
	}

	async function handleChangeRole() {
		if (!roleUser) return;
		try {
			await adminService.changeRole(roleUser.id, { role: selectedRole });
			showRoleModal = false;
			roleUser = null;
			await loadUsers();
		} catch (err: any) {
			alert('Chyba: ' + err.message);
		}
	}

	function openDeleteConfirm(user: any) {
		userToDelete = user;
		showDeleteConfirm = true;
	}

	async function confirmDeleteUser() {
		if (!userToDelete) return;
		try {
			await adminService.deleteUser(userToDelete.id);
			showDeleteConfirm = false;
			userToDelete = null;
			await loadUsers();
		} catch (err: any) {
			alert('Chyba: ' + err.message);
		}
	}
</script>

<div class="container mx-auto p-6">
	<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6">
		<div class="flex justify-between items-center mb-4">
			<h2 class="text-lg font-semibold text-gray-200">Správa Účtů</h2>
			<button
				onclick={() => (showCreateForm = !showCreateForm)}
				class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm font-medium transition-colors"
			>
				{showCreateForm ? 'Zavřít' : 'Nový Účet'}
			</button>
		</div>

		{#if showCreateForm}
			<form onsubmit={handleCreateUser} class="border border-[#2a2a2a] rounded p-4 mb-4 bg-[#222]">
				<h3 class="text-sm font-semibold mb-3 text-gray-300">Nový uživatel</h3>
				<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
					<div>
						<label for="new-username" class="block text-xs text-gray-500 mb-1"
							>Uživatelské jméno</label
						>
						<input
							id="new-username"
							type="text"
							bind:value={newUsername}
							class="border border-[#333] p-2 w-full rounded text-sm"
							required
						/>
					</div>
					<div>
						<label for="new-password" class="block text-xs text-gray-500 mb-1"
							>Heslo (min. 6 znaků)</label
						>
						<input
							id="new-password"
							type="password"
							bind:value={newPassword}
							class="border border-[#333] p-2 w-full rounded text-sm"
							required
							minlength="6"
						/>
					</div>
					<div>
						<label for="new-role" class="block text-xs text-gray-500 mb-1">Role</label>
						<select
							id="new-role"
							bind:value={newRole}
							class="border border-[#333] p-2 w-full rounded text-sm"
							required
						>
							{#each roles as role}
								<option value={role}>{role}</option>
							{/each}
						</select>
					</div>
				</div>
				<div class="mt-3">
					<button
						type="submit"
						class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm font-medium transition-colors"
						>Vytvořit</button
					>
				</div>
			</form>
		{/if}

		{#if loading}
			<Loading lines={4} label="Načítání uživatelů..." />
		{:else if error}
			<div class="bg-red-900/30 border border-red-800 rounded p-3 text-red-400 text-sm">
				Chyba: {error}
			</div>
		{:else if users.length === 0}
			<p class="text-gray-500 text-sm py-8 text-center">Žádní uživatelé.</p>
		{:else}
			<div class="overflow-x-auto">
				<table class="w-full text-sm">
					<thead>
						<tr class="border-b border-[#2a2a2a] text-left text-gray-400">
							<th class="pb-2 font-medium">Uživatelské jméno</th>
							<th class="pb-2 font-medium">Role</th>
							<th class="pb-2 font-medium">Akce</th>
						</tr>
					</thead>
					<tbody>
						{#each users as user}
							<tr class="border-b border-[#222] hover:bg-[#222]">
								<td class="py-2 text-gray-300">{user.username}</td>
								<td class="py-2">
									<span
										class="inline-block px-2 py-0.5 rounded text-xs font-medium
										{user.role === 'Admin' ? 'bg-red-900/40 text-red-400' : ''}
										{user.role === 'Cashier' ? 'bg-blue-900/40 text-blue-400' : ''}
										{user.role === 'Conductor' ? 'bg-green-900/40 text-green-400' : ''}
									"
									>
										{user.role}
									</span>
								</td>
								<td class="py-2">
									<div class="flex gap-3">
										<button
											onclick={() => openEditModal(user)}
											class="text-blue-400 hover:text-blue-300 text-xs font-medium">Upravit</button
										>
										<button
											onclick={() => openRoleModal(user)}
											class="text-blue-400 hover:text-blue-300 text-xs font-medium"
											>Změnit roli</button
										>
										<button
											onclick={() => openDeleteConfirm(user)}
											class="text-red-400 hover:text-red-300 text-xs font-medium">Smazat</button
										>
									</div>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</div>
</div>

{#if showEditModal && editUser}
	<div class="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
		<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6 max-w-sm w-full">
			<h2 class="text-lg font-semibold mb-4 text-gray-200">Upravit uživatele</h2>
			<form onsubmit={handleUpdateUser} class="space-y-3">
				<div>
					<label for="edit-username" class="block text-xs text-gray-500 mb-1"
						>Uživatelské jméno</label
					>
					<input
						id="edit-username"
						type="text"
						bind:value={editUsername}
						class="border border-[#333] p-2 w-full rounded text-sm"
					/>
				</div>
				<div>
					<label for="edit-password" class="block text-xs text-gray-500 mb-1"
						>Nové heslo (prázdné = beze změny)</label
					>
					<input
						id="edit-password"
						type="password"
						bind:value={editPassword}
						class="border border-[#333] p-2 w-full rounded text-sm"
						placeholder="Ponechte prázdné"
						minlength="6"
					/>
				</div>
				<div class="flex gap-2 pt-2">
					<button
						type="submit"
						class="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm font-medium transition-colors"
						>Uložit</button
					>
					<button
						type="button"
						onclick={() => {
							showEditModal = false;
							editUser = null;
						}}
						class="flex-1 border border-[#333] text-gray-300 px-4 py-2 rounded text-sm font-medium hover:bg-[#222] transition-colors"
						>Zrušit</button
					>
				</div>
			</form>
		</div>
	</div>
{/if}

{#if showRoleModal && roleUser}
	<div class="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
		<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6 max-w-sm w-full">
			<h2 class="text-lg font-semibold mb-2 text-gray-200">Změnit roli</h2>
			<p class="text-sm text-gray-400 mb-4">
				Uživatel: <strong class="text-gray-300">{roleUser.username}</strong>
			</p>
			<form onsubmit={handleChangeRole}>
				<div class="mb-4">
					<select
						bind:value={selectedRole}
						class="border border-[#333] p-2 w-full rounded text-sm"
						required
					>
						{#each roles as role}
							<option value={role}>{role}</option>
						{/each}
					</select>
				</div>
				<div class="flex gap-2">
					<button
						type="submit"
						class="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm font-medium transition-colors"
						>Uložit</button
					>
					<button
						type="button"
						onclick={() => {
							showRoleModal = false;
							roleUser = null;
						}}
						class="flex-1 border border-[#333] text-gray-300 px-4 py-2 rounded text-sm font-medium hover:bg-[#222] transition-colors"
						>Zrušit</button
					>
				</div>
			</form>
		</div>
	</div>
{/if}

{#if showDeleteConfirm && userToDelete}
	<div class="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
		<div class="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-6 max-w-sm w-full">
			<h2 class="text-lg font-semibold mb-2 text-gray-200">Smazat účet?</h2>
			<p class="text-sm text-gray-400 mb-4">
				Opravdu chcete smazat uživatele <strong class="text-gray-300"
					>{userToDelete.username}</strong
				>?
			</p>
			<div class="flex gap-2">
				<button
					onclick={confirmDeleteUser}
					class="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded text-sm font-medium transition-colors"
					>Ano, smazat</button
				>
				<button
					onclick={() => {
						showDeleteConfirm = false;
						userToDelete = null;
					}}
					class="flex-1 border border-[#333] text-gray-300 px-4 py-2 rounded text-sm font-medium hover:bg-[#222] transition-colors"
					>Ne, ponechat</button
				>
			</div>
		</div>
	</div>
{/if}
