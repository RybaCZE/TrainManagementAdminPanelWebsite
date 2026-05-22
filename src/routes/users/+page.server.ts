import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ cookies }) => {
	const token = cookies.get('auth_token');
	const role = cookies.get('user_role');

	if (!token || role !== 'Admin') {
		throw redirect(303, '/');
	}
};
