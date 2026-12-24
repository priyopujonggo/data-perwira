import { createHash, randomBytes } from 'node:crypto';
import { ambilEnv } from '../env';
import type { ProfilOauth } from './akun';

export type NamaPenyedia = 'google' | 'github';
type Ambil = typeof fetch;

interface Penyedia {
	label: string;
	urlOtorisasi: string;
	urlToken: string;
	scope: string;
	prefixEnv: string;
}

export const PENYEDIA: Record<NamaPenyedia, Penyedia> = {
	google: {
		label: 'Google',
		urlOtorisasi: 'https://accounts.google.com/o/oauth2/v2/auth',
		urlToken: 'https://oauth2.googleapis.com/token',
		scope: 'openid email profile',
		prefixEnv: 'GOOGLE'
	},
	github: {
		label: 'GitHub',
		urlOtorisasi: 'https://github.com/login/oauth/authorize',
		urlToken: 'https://github.com/login/oauth/access_token',
		scope: 'read:user user:email',
		prefixEnv: 'GITHUB'
	}
};

export const adalahPenyedia = (n: string): n is NamaPenyedia => n in PENYEDIA;

export function kunciPenyedia(n: NamaPenyedia) {
	const { prefixEnv } = PENYEDIA[n];
	const id = ambilEnv(`${prefixEnv}_CLIENT_ID`);
	const rahasia = ambilEnv(`${prefixEnv}_CLIENT_SECRET`);
	return id && rahasia ? { id, rahasia } : null;
}

/** Penyedia yang kuncinya sudah diisi di .env. */
export const penyediaAktif = (): NamaPenyedia[] =>
	(Object.keys(PENYEDIA) as NamaPenyedia[]).filter((n) => kunciPenyedia(n));

export const urlCallback = (n: NamaPenyedia, asal: string) => `${asal}/auth/${n}/callback`;

const b64url = (b: Buffer) => b.toString('base64url');

export function buatTantangan() {
	const state = b64url(randomBytes(24));
	const verifier = b64url(randomBytes(48));
	const challenge = b64url(createHash('sha256').update(verifier).digest());
	return { state, verifier, challenge };
}

export function urlMasuk(n: NamaPenyedia, asal: string, state: string, challenge: string): string {
	const k = kunciPenyedia(n);
	if (!k) throw new Error(`${n}: CLIENT_ID/SECRET belum diisi`);
	const p = PENYEDIA[n];
	const u = new URL(p.urlOtorisasi);
	u.search = new URLSearchParams({
		client_id: k.id,
		redirect_uri: urlCallback(n, asal),
		response_type: 'code',
		scope: p.scope,
		state,
		code_challenge: challenge,
		code_challenge_method: 'S256',
		...(n === 'google' ? { prompt: 'select_account' } : {})
	}).toString();
	return u.toString();
}

async function json<T>(r: Response, konteks: string): Promise<T> {
	if (!r.ok) throw new Error(`${konteks}: HTTP ${r.status}`);
	return (await r.json()) as T;
}

/** Tukar kode otorisasi dengan access token. */
export async function tukarKode(
	n: NamaPenyedia,
	asal: string,
	kode: string,
	verifier: string,
	ambil: Ambil = fetch
): Promise<string> {
	const k = kunciPenyedia(n);
	if (!k) throw new Error(`${n}: CLIENT_ID/SECRET belum diisi`);
	const r = await ambil(PENYEDIA[n].urlToken, {
		method: 'POST',
		headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
		body: new URLSearchParams({
			client_id: k.id,
			client_secret: k.rahasia,
			code: kode,
			redirect_uri: urlCallback(n, asal),
			grant_type: 'authorization_code',
			code_verifier: verifier
		})
	});
	const d = await json<{ access_token?: string; error?: string }>(r, `${n} token`);
	if (!d.access_token) throw new Error(`${n} token: ${d.error ?? 'tanpa access_token'}`);
	return d.access_token;
}

export async function ambilProfil(
	n: NamaPenyedia,
	token: string,
	ambil: Ambil = fetch
): Promise<ProfilOauth> {
	if (n === 'google') {
		const d = await json<{
			sub: string;
			email?: string;
			email_verified?: boolean;
			name?: string;
			picture?: string;
		}>(
			await ambil('https://openidconnect.googleapis.com/v1/userinfo', {
				headers: { authorization: `Bearer ${token}` }
			}),
			'google userinfo'
		);
		return {
			provider: n,
			idProvider: d.sub,
			email: d.email ?? null,
			emailTerverifikasi: d.email_verified === true,
			nama: d.name?.trim() || d.email?.split('@')[0] || 'Pengguna',
			avatar: d.picture ?? null
		};
	}

	const header = {
		authorization: `Bearer ${token}`,
		accept: 'application/vnd.github+json',
		'user-agent': 'data-purbalingga'
	};
	const u = await json<{ id: number; login: string; name?: string | null; avatar_url?: string }>(
		await ambil('https://api.github.com/user', { headers: header }),
		'github user'
	);
	// Email di /user bisa kosong atau tidak terverifikasi; ambil yang primer dan terverifikasi dari /user/emails
	const daftar = await json<{ email: string; primary: boolean; verified: boolean }[]>(
		await ambil('https://api.github.com/user/emails', { headers: header }),
		'github emails'
	);
	const pilih = daftar.find((e) => e.primary && e.verified) ?? daftar.find((e) => e.verified);
	return {
		provider: n,
		idProvider: String(u.id),
		email: pilih?.email ?? null,
		emailTerverifikasi: !!pilih,
		nama: u.name?.trim() || u.login,
		avatar: u.avatar_url ?? null
	};
}

/** Hanya path relatif di situs ini yang boleh jadi tujuan setelah login (cegah open redirect). */
export function amankanTujuan(next: string | null | undefined): string {
	if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\'))
		return '/akun';
	return next;
}
