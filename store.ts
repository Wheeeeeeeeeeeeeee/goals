import { createClient } from '@supabase/supabase-js';

const URL_ = 'https://ifvzdzyyrrlchsecqdop.supabase.co';
// Publishable key, same as the original site. Data is protected by sign-in.
const KEY = 'sb_publishable_i4X_ezNlqGg1IkXESbw5JQ_vDyP4A7f';
export const sb = createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });

export type Row = { id: string; title: string; category: string; status: string; xp: number; created_at: string; completed_at: string | null; due_at: string | null; created_by: string | null; todo_meta: any };

export async function signIn(id: string, password: string) {
    if (id.includes('@')) return (await sb.auth.signInWithPassword({ email: id, password })).error;
    try {
        const r = await fetch(URL_ + '/functions/v1/username-login', { method: 'POST', headers: { 'content-type': 'application/json', apikey: KEY }, body: JSON.stringify({ username: id, password }) });
        if (!r.ok) return new Error('Invalid login credentials');
        const s = await r.json();
        return (await sb.auth.setSession({ access_token: s.access_token, refresh_token: s.refresh_token })).error;
    } catch (e) { return e as Error; }
}

export async function loadRows(): Promise<Row[]> {
    const all: Row[] = [];
    for (let from = 0; ; from += 1000) {
        const { data, error } = await sb.from('quests').select('*').order('created_at', { ascending: true }).order('id').range(from, from + 999);
        if (error) throw error;
        all.push(...(data as Row[]));
        if (data.length < 1000) return all;
    }
}

// Merge into the latest saved copy so edits made elsewhere are not overwritten.
export async function patchRow(id: string, columns: Record<string, unknown>, meta?: Record<string, unknown>) {
    const patch: Record<string, unknown> = { ...columns };
    if (meta) {
        const { data, error } = await sb.from('quests').select('todo_meta').eq('id', id).single();
        if (error) throw error;
        patch.todo_meta = { ...(data.todo_meta || {}), ...meta };
    }
    const { data, error } = await sb.from('quests').update(patch).eq('id', id).select().single();
    if (error) throw error;
    return data as Row;
}

export async function insertRow(row: Record<string, unknown>) {
    const { data: { user } } = await sb.auth.getUser();
    if (!user) throw new Error('Please sign in again.');
    const { data, error } = await sb.from('quests').insert({ ...row, created_by: user.id }).select().single();
    if (error) throw error;
    return data as Row;
}

export async function deleteRow(id: string) {
    const { data, error } = await sb.from('quests').delete().eq('id', id).select('id');
    if (error) throw error;
    if (!data.length) throw new Error('This account cannot delete that task.');
}
