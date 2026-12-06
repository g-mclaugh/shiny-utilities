import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';

// The dex used to live at /dex-tracker/ as its own page; keep old bookmarks working.
export const load = () => { redirect(307, resolve('/dex', {})); };
