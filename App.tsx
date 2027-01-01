import React, { useEffect, useRef, useState } from 'react';
import { sb, signIn, loadRows, patchRow, insertRow, deleteRow, Row } from './store';

type Task = { id: string; title: string; cat: string; date: string; time: string; other: string; notes: string; links: string[]; tags: string; done: boolean; completedAt: string | null; urgent: boolean; xp: number; order: number };

const ICONS: Record<string, string> = {
    'Inbox / Unsorted': 'M4 13l2-8h12l2 8v6H4z M4 13h5l1 2h4l1-2h5',
    'Movies & Shows': 'M4 5h16v14H4z M10 9l5 3-5 3z',
    Gaming: 'M7 8h10a5 5 0 014 8c-1 2-3 2-5-1H8c-2 3-4 3-5 1a5 5 0 014-8z M8 10v4 M6 12h4 M16 12h.01',
    Electronics: 'M7 7h10v10H7z M10 3v4 M14 3v4 M10 17v4 M14 17v4 M3 10h4 M3 14h4 M17 10h4 M17 14h4',
    'Book / Writing': 'M12 6c-2-2-5-2-8-1v14c3-1 6-1 8 1 2-2 5-2 8-1V5c-3-1-6-1-8 1z M12 6v14',
    Instagram: 'M8 4h8a4 4 0 014 4v8a4 4 0 01-4 4H8a4 4 0 01-4-4V8a4 4 0 014-4z M12 15.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7z M16.5 7.5h.01',
    Shopping: 'M6 8h12l1 12H5z M9 8V7a3 3 0 016 0v1',
    'Things to Look Into': 'M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13z M15.5 15.5L20 20',
    Homework: 'M2 9l10-5 10 5-10 5z M6 11v5c3 3 9 3 12 0v-5 M22 9v6',
    Extras: 'M6 12h.01 M12 12h.01 M18 12h.01 M12 21a9 9 0 100-18 9 9 0 000 18z',
};
const BUILT_IN = Object.keys(ICONS);
const INBOX = 'Inbox / Unsorted';
const PICKS: Record<string, string> = {
    Star: 'M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1-5.4-3-5.4 3 1.1-6.1-4.5-4.3 6.1-.8z',
    Heart: 'M12 20s-8-5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 9c0 6-8 11-8 11z',
    Home: 'M4 11l8-7 8 7 M6 10v10h12V10',
    Music: 'M9 18V5l11-2v13 M9 18a3 3 0 11-6 0 3 3 0 016 0z M20 16a3 3 0 11-6 0 3 3 0 016 0z',
    Camera: 'M4 8h3l2-3h6l2 3h3v11H4z M12 16.500a3.500 3.500 0 100-7 3.500 3.500 0 000 7z',
    Gift: 'M4 10h16v10H4z M3 7h18v3H3z M12 7v13 M12 7C9 7 7 6 7 4.500S10 3 12 7c2-4 5-4 5-2.500S15 7 12 7z',
    Car: 'M4 16v-4l2-5h12l2 5v4z M4 12h16 M7 16v3 M17 16v3',
    Fitness: 'M3 10v4 M6 7v10 M18 7v10 M21 10v4 M6 12h12',
    Tools: 'M14 6a4 4 0 015-1l-3 3 1 2 2 1 3-3a4 4 0 01-6 5l-8 8-3-3 8-8a4 4 0 011-4z',
    Art: 'M4 20c4 0 6-1 6-4a3 3 0 00-6 1z M9 13L19 3l2 2-10 10',
    Phone: 'M7 3h10v18H7z M11 18h2',
    Bolt: 'M13 3L5 14h6l-1 7 9-12h-6z',
};

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const shift = (days: number) => { const d = new Date(); d.setDate(d.getDate() + days); return iso(d); };
const dateOf = (t: Task) => t.date || t.other;
const valid = (v: string) => v === '' || /^20\d\d-\d\d-\d\d$/.test(v);
function dayLabel(v: string) {
    if (v === shift(0)) return 'Today';
    if (v === shift(1)) return 'Tomorrow';
    if (v === shift(-1)) return 'Yesterday';
    const d = new Date(v + 'T12:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) });
}
const TABS = ['Today', 'All', 'Lists', 'Done'];
const GEAR = 'M12 15a3 3 0 100-6 3 3 0 000 6z M19.4 15a1.6 1.6 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.6 1.6 0 00-1.8-.3 1.6 1.6 0 00-1 1.5v.2a2 2 0 11-4 0v-.1a1.6 1.6 0 00-1-1.5 1.6 1.6 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.6 1.6 0 00.3-1.8 1.6 1.6 0 00-1.5-1H3a2 2 0 110-4h.1a1.6 1.6 0 001.5-1 1.6 1.6 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.6 1.6 0 001.8.3H9a1.6 1.6 0 001-1.5V3a2 2 0 114 0v.1a1.6 1.6 0 001 1.5 1.6 1.6 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.6 1.6 0 00-.3 1.8V9a1.6 1.6 0 001.5 1h.2a2 2 0 110 4h-.1a1.6 1.6 0 00-1.5 1z';
const DEFAULTS = { theme: 'Light', start: 'Today', counts: true, listNames: true, comingUp: true };

const COLORS: Record<string, string> = { 'Inbox / Unsorted': '#8e8e93', 'Movies & Shows': '#ff2d55', Gaming: '#af52de', Electronics: '#007aff', 'Book / Writing': '#a2845e', Instagram: '#d6349c', Shopping: '#ff9500', 'Things to Look Into': '#32ade6', Homework: '#5856d6', Extras: '#34c759' };
const CUSTOM = ['#34c759', '#5856d6', '#ff3b30', '#32ade6', '#ffb000', '#a2845e'];
const tint = (c: string) => ({ '--c': c }) as React.CSSProperties;
type Ask = { title: string; message: string; run: () => void };

// Multi-step goals: one saved row holding its steps in order.
type Step = { name: string; info?: string; pay?: string; need?: number; have?: number; unit?: string; done?: boolean };
const SEED = 'shamrck-tiers';
const TIERS = {
    title: 'Get to Tier 4',
    about: 'Shamrck has four tiers and Tier 4 is the max. You are starting from Tier 1 ($20 per project, 2 to 4 hours).',
    steps: [
        { name: 'Reach Tier 2', pay: '$80 per project, 5 to 8 hours', need: 3, have: 0, unit: 'credits', info: 'A Tier 1 project rated 9.5 or higher is 1 credit. Every 5 AI Challenge points is also 1 credit, up to 2, so you need at least one 9.5+ project. AI Challenges start Monday, Jan 4, and a parent has to agree first at shamrck.com/parents.' },
        { name: 'Reach Tier 3', pay: '$400 per project, 20 to 30 hours', need: 5, have: 0, unit: 'Tier 2 projects rated 9.5+', info: 'Get 5 Tier 2 projects rated 9.5 or higher. You also need a badge awarded by a project manager.' },
        { name: 'Reach Tier 4', pay: '$800 per project, 40 to 60 hours', need: 10, have: 0, unit: 'Tier 3 projects rated 9.5+', info: 'The max tier. Get 10 Tier 3 projects rated 9.5 or higher, plus a project manager badge and a project manager recommendation.' },
    ] as Step[],
};
type Draft = { key: number; name: string; info: string; need: string; from?: number };
let draftKey = 0;
const blank = (): Draft => ({ key: ++draftKey, name: '', info: '', need: '' });
const toDraft = (s: Step, from: number): Draft => ({ key: ++draftKey, name: s.name, info: s.info || '', need: s.need ? String(s.need) : '', from });
function toStep(d: Draft, old?: Step): Step {
    const s: Step = { ...old, name: d.name.trim(), info: d.info.trim() || undefined };
    const need = Number(d.need) || 0;
    if (need) { s.need = need; s.have = Math.min(old?.have || 0, need); }
    else { delete s.need; delete s.have; delete s.unit; }
    return s;
}
const share = (s: Step) => s.done ? 1 : s.need ? Math.min(1, (s.have || 0) / s.need) : 0;

function Icon({ d }: { d: string }) {
    return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
}


const clock = (v: string) => { if (!/^\d\d:\d\d/.test(v)) return v; const [h, m] = v.split(':').map(Number); return `${(h + 11) % 12 + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
function doneLabel(t: Task) {
    if (!t.completedAt) return 'Completion time not recorded';
    const d = new Date(t.completedAt);
    return 'Completed ' + dayLabel(iso(d)) + ', ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}
const metaOf = (r: Row) => r.todo_meta || {};
const toTask = (r: Row): Task => {
    const m = metaOf(r);
    return {
        id: r.id, title: r.title, cat: m.category || INBOX, date: m.dueDate || '', time: m.dueTime || '', other: m.eventDate || m.plannedDate || '',
        notes: m.notes || '', links: (m.links || []).filter((l: string) => /^https?:\/\//.test(l)), tags: [m.subcategory, m.holiday, m.mediaType].filter(Boolean).join(' · '),
        done: r.status === 'done', completedAt: r.completed_at, urgent: !!m.urgent, xp: r.xp, order: m.order ?? 1e9,
    };
};
function useStored<T>(key: string, initial: T) {
    const [value, set] = useState<T>(() => { try { return { ...initial, ...JSON.parse(localStorage.getItem(key) || '{}') }; } catch { return initial; } });
    useEffect(() => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ } }, [key, value]);
    return [value, set] as const;
}

function Login() {
    const [id, setId] = useState('');
    const [pw, setPw] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    return <main className="gd-app">
        <header className="gd-head"><div><h1>Goals</h1></div></header>
        <form className="gd-card gd-form" onSubmit={async e => { e.preventDefault(); setBusy(true); setError(''); const x = await signIn(id.trim(), pw); if (x) setError(x.message); setBusy(false); }}>
            <input name="username" value={id} onChange={e => setId(e.target.value)} placeholder="Username or email" aria-label="Username or email" autoComplete="username" autoCapitalize="none" />
            <input name="password" type="password" value={pw} onChange={e => setPw(e.target.value)} placeholder="Password" aria-label="Password" autoComplete="current-password" />
            <button type="submit" className="gd-primary" disabled={busy || !id || !pw}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
        {error && <p className="gd-hint is-late">{error}</p>}
    </main>;
}

export function App() {
    const [session, setSession] = useState<boolean | null>(null);
    const [prefs] = useStored('goals.settings.v1', DEFAULTS);
    useEffect(() => {
        document.documentElement.dataset.gdTheme = prefs.theme.toLowerCase();
        sb.auth.getSession().then(({ data }) => setSession(!!data.session));
        const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(!!s));
        return () => data.subscription.unsubscribe();
    }, []);
    if (session === null) return null;
    return session ? <Goals /> : <Login />;
}

function Goals() {
    const [rows, setRows] = useState<Row[] | null>(null);
    const [problem, setProblem] = useState('');
    const [prefs, setPrefs] = useStored('goals.settings.v1', DEFAULTS);
    const [query, setQuery] = useState('');
    const queue = useRef<Promise<unknown>>(Promise.resolve());
    const [picked, setTab] = useState<string | null>(null);
    const [settings, setSettings] = useState(false);
    const tab = picked ?? prefs.start;
    const [list, setList] = useState<string | null>(null);
    const [open, setOpen] = useState<string | null>(null);
    const [newList, setNewList] = useState(false);
    const [listName, setListName] = useState('');
    const [listIcon, setListIcon] = useState('Star');
    const [urgent, setUrgent] = useState(false);
    const [ask, setAsk] = useState<Ask | null>(null);
    const [dismissing, setDismissing] = useState(false);
    const dialog = useRef<HTMLDialogElement>(null);
    const [shutting, setShutting] = useState<string | null>(null);
    const [dir, setDir] = useState('up');
    const rowTimer = useRef(0);
    const [checking, setChecking] = useState<string[]>([]);
    const [adding, setAdding] = useState(false);
    const [multi, setMulti] = useState(false);
    const [drafts, setDrafts] = useState<Draft[]>(() => [blank(), blank()]);
    const focusStep = useRef<number | null>(null);
    const [editing, setEditing] = useState<{ id: string; title: string; drafts: Draft[] } | null>(null);
    const [goalOpen, setGoalOpen] = useState<string | null>(null);
    const [stepOpen, setStepOpen] = useState<string | null>(null);
    const [title, setTitle] = useState('');
    const [cat, setCat] = useState(INBOX);
    const [date, setDate] = useState(() => shift(0));
    const [note, setNote] = useState('');
    const pending = useRef<Record<string, number[]>>({});
    const [leaving, setLeaving] = useState<string[]>([]);
    const [closing, setClosing] = useState(false);
    const [spin, setSpin] = useState(false);
    const [back, setBack] = useState(false);
    const formTimer = useRef(0);
    const formOpen = adding && !closing;

    function showForm(show: boolean) {
        window.clearTimeout(formTimer.current);
        if (show) { setClosing(false); setAdding(true); return; }
        setClosing(true);
        formTimer.current = window.setTimeout(() => { setAdding(false); setClosing(false); }, 180);
    }

    function leave(id: string, then: () => void) {
        setLeaving(l => [...l, id]);
        window.setTimeout(() => { then(); setLeaving(l => l.filter(i => i !== id)); }, 220);
    }

    useEffect(() => { if (ask && dialog.current && !dialog.current.open) dialog.current.showModal(); }, [ask]);

    function dismiss(run?: () => void) {
        setDismissing(true);
        window.setTimeout(() => { dialog.current?.close(); setAsk(null); setDismissing(false); run?.(); }, 160);
    }

    function openRow(id: string) {
        window.clearTimeout(rowTimer.current);
        setShutting(open);
        setOpen(open === id ? null : id);
        rowTimer.current = window.setTimeout(() => setShutting(null), 220);
    }

    function showList(name: string | null) {
        setDir(name ? 'right' : 'left');
        setList(name);
    }

    function showTab(name: string) {
        setDir(TABS.indexOf(name) >= TABS.indexOf(tab) ? 'right' : 'left');
        setTab(name); setList(null); setNewList(false);
    }

    useEffect(() => { document.documentElement.dataset.gdTheme = prefs.theme.toLowerCase(); const dark = prefs.theme === 'Dark' || (prefs.theme === 'Auto' && matchMedia('(prefers-color-scheme: dark)').matches); document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#000000' : '#f2f2f7'); }, [prefs.theme]);

    // Adds the Shamrck tier goal once. The flag keeps it from coming back after a delete.
    const seeding = useRef(false);
    async function seed(all: Row[]) {
        const pref = all.find(r => metaOf(r).version === 2 && metaOf(r).kind === 'preferences');
        if (seeding.current || (pref && metaOf(pref).seededTiers)) return all;
        seeding.current = true;
        try {
            let next = all;
            if (!all.some(r => metaOf(r).seed === SEED)) {
                next = [...next, await insertRow({ title: TIERS.title, category: 'reminder', status: 'open', xp: 0, todo_meta: { version: 2, kind: 'multistep', seed: SEED, about: TIERS.about, steps: TIERS.steps } })];
            }
            const flag = pref ? await patchRow(pref.id, {}, { seededTiers: true }) : await insertRow({ title: 'To-do preferences', category: 'reminder', xp: 0, status: 'open', todo_meta: { version: 2, kind: 'preferences', seededTiers: true } });
            return [...next.filter(r => r.id !== flag.id), flag];
        } finally { seeding.current = false; }
    }

    async function refresh() {
        try { const all = await loadRows(); setRows(all); setProblem(''); setRows(await seed(all)); }
        catch (e) { setProblem('Could not load your tasks: ' + (e as Error).message); }
    }
    useEffect(() => {
        refresh();
        const back_ = () => { if (!document.hidden) queue.current.then(refresh); };
        document.addEventListener('visibilitychange', back_);
        return () => document.removeEventListener('visibilitychange', back_);
    }, []);

    // Saves run one at a time, in the order they were made.
    function save(job: () => Promise<unknown>) {
        queue.current = queue.current.then(job).then(() => setProblem(''), async e => {
            await refresh();
            setProblem('Not saved: ' + (e as Error).message);
        });
        return queue.current;
    }
    const putRow = (row: Row) => setRows(all => all && (all.some(r => r.id === row.id) ? all.map(r => r.id === row.id ? row : r) : [...all, row]));
    const localRow = (id: string, columns: Partial<Row>, m: Record<string, unknown> = {}) => setRows(all => all && all.map(r => r.id === id ? { ...r, ...columns, todo_meta: { ...metaOf(r), ...m } } : r));

    function set(change: Partial<typeof DEFAULTS>) {
        setPrefs(p => ({ ...p, ...change }));
    }

    function choices(label: string, options: string[], value: string, pick: (v: string) => void) {
        return <div className="gd-seg" role="group" aria-label={label} style={{ '--i': options.indexOf(value), '--n': options.length } as React.CSSProperties}>
            {options.map(o => <button type="button" key={o} aria-pressed={value === o} onClick={() => pick(o)}>{o}</button>)}
        </div>;
    }

    function toggleRow(label: string, key: 'counts' | 'listNames' | 'comingUp') {
        return <label className="gd-setting"><span>{label}</span><input type="checkbox" role="switch" className="gd-switch" checked={prefs[key]} onChange={e => set({ [key]: e.target.checked })} /></label>;
    }

    const taskRows = (rows || []).filter(r => metaOf(r).version === 2 && metaOf(r).kind === 'task');
    // Homework is kept as history only: open homework is not shown here.
    const tasks = taskRows.map(toTask).filter(t => t.cat !== 'Homework' || t.done).sort((a, b) => a.order - b.order);
    const todo = tasks.filter(t => !t.done);
    const done = tasks.filter(t => t.done).sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''));
    const prefRow = (rows || []).find(r => metaOf(r).version === 2 && metaOf(r).kind === 'preferences');
    const mine: { name: string; icon: string }[] = prefRow ? metaOf(prefRow).lists || [] : [];
    const goals = (rows || []).filter(r => metaOf(r).version === 2 && metaOf(r).kind === 'multistep');
    const liveGoals = goals.filter(r => r.status !== 'done');
    const doneGoals = goals.filter(r => r.status === 'done');
    const previous = (rows || []).filter(r => !metaOf(r).version && !r.category.startsWith('sidequest') && !(r.category === 'homework' && r.status !== 'done'));

    function toggle(t: Task) {
        if (t.cat === 'Homework') return;
        const write = (isDone: boolean) => {
            const columns = { status: isDone ? 'done' : 'open', completed_at: isDone ? new Date().toISOString() : null };
            save(async () => { await patchRow(t.id, columns); });
            return columns;
        };
        if (pending.current[t.id]) {
            pending.current[t.id].forEach(n => window.clearTimeout(n));
            delete pending.current[t.id];
            setChecking(c => c.filter(i => i !== t.id));
            setLeaving(l => l.filter(i => i !== t.id));
            write(false);
            return;
        }
        if (t.done) {
            if (leaving.includes(t.id)) return;
            const columns = write(false);
            leave(t.id, () => localRow(t.id, columns));
            return;
        }
        const columns = write(true);
        setChecking(c => [...c, t.id]);
        pending.current[t.id] = [window.setTimeout(() => setLeaving(l => [...l, t.id]), 680), window.setTimeout(() => {
            delete pending.current[t.id];
            localRow(t.id, columns);
            setChecking(c => c.filter(i => i !== t.id));
            setLeaving(l => l.filter(i => i !== t.id));
        }, 900)];
    }

    function remove(t: Task) {
        setAsk({ title: 'Delete Task?', message: t.title, run: () => {
            (pending.current[t.id] || []).forEach(n => window.clearTimeout(n));
            delete pending.current[t.id];
            setChecking(c => c.filter(i => i !== t.id));
            leave(t.id, () => {
                setOpen(null);
                // A finished task with XP stays as a hidden XP record, as on the original site.
                if (t.done && t.xp) {
                    const m = { kind: 'xp-ledger', deleted_at: new Date().toISOString() };
                    localRow(t.id, {}, m);
                    save(async () => { await patchRow(t.id, {}, m); });
                } else {
                    setRows(all => all && all.filter(r => r.id !== t.id));
                    save(() => deleteRow(t.id));
                }
            });
        } });
    }

    const CATS = [...BUILT_IN, ...mine.map(l => l.name)];
    const iconFor = (name: string) => ICONS[name] || PICKS[mine.find(l => l.name === name)?.icon || 'Star'];
    const colorFor = (name: string) => COLORS[name] || CUSTOM[Math.max(0, mine.findIndex(l => l.name === name)) % CUSTOM.length];
    const PICKABLE = CATS.filter(c => c !== 'Homework');
    const taken = CATS.some(c => c.toLowerCase() === listName.trim().toLowerCase());

    function savePrefRow(m: Record<string, unknown>) {
        save(async () => {
            const row = prefRow ? await patchRow(prefRow.id, {}, m) : await insertRow({ title: 'To-do preferences', category: 'reminder', xp: 0, status: 'open', todo_meta: { version: 2, kind: 'preferences', ...m } });
            putRow(row);
        });
    }

    function createList() {
        const name = listName.trim();
        if (!name || taken) return;
        savePrefRow({ lists: [...mine, { name, icon: listIcon }] });
        setListName(''); setListIcon('Star'); setNewList(false);
    }

    function deleteList(name: string) {
        setAsk({ title: 'Delete "' + name + '"?', message: 'Its tasks move to Inbox.', run: () => {
            taskRows.filter(r => metaOf(r).category === name).forEach(r => {
                localRow(r.id, {}, { category: INBOX });
                save(async () => { await patchRow(r.id, {}, { category: INBOX }); });
            });
            savePrefRow({ lists: mine.filter(l => l.name !== name) });
            if (cat === name) setCat(INBOX);
            showList(null);
        } });
    }

    function flag(t: Task) {
        localRow(t.id, {}, { urgent: !t.urgent });
        save(async () => { await patchRow(t.id, {}, { urgent: !t.urgent }); });
    }

    // Text fields save shortly after typing stops.
    const typing = useRef<Record<string, number>>({});
    function type(key: string, job: () => Promise<unknown>) {
        window.clearTimeout(typing.current[key]);
        typing.current[key] = window.setTimeout(() => { save(job); }, 600);
    }

    function setNotes(t: Task, notes: string) {
        localRow(t.id, {}, { notes });
        type('n' + t.id, () => patchRow(t.id, {}, { notes }));
    }

    function move(t: Task, category: string) {
        localRow(t.id, {}, { category });
        save(async () => { await patchRow(t.id, {}, { category }); });
    }

    function rename(t: Task, name: string) {
        localRow(t.id, { title: name });
        if (name.trim()) type('t' + t.id, () => patchRow(t.id, { title: name.trim() }));
        else window.clearTimeout(typing.current['t' + t.id]);
    }

    // Same due_at and reminder reset rules as the original site.
    function schedule(t: Task, date: string, time: string) {
        const due = date && time ? new Date(date + 'T' + time).toISOString() : null;
        const columns: Record<string, unknown> = { due_at: due, reminder_sent_at: null, reminder_failed_at: null, reminder_attempts: 0 };
        const m = { dueDate: date, dueTime: date ? time : '' };
        localRow(t.id, { due_at: due }, m);
        save(async () => { await patchRow(t.id, columns, m); });
    }

    function dateRows(value: string, pick: (v: string) => void, key: string) {
        return <>
            <label><span>Date</span><input type="checkbox" role="switch" aria-label="Has a date" className="gd-switch" checked={!!value} onChange={e => pick(e.target.checked ? shift(0) : '')} /></label>
            {!!value && <div className="gd-expand"><div><label><span>Due</span><input key={key} type="date" className="gd-date" aria-label="Due date" defaultValue={value} onChange={e => { if (e.target.value && valid(e.target.value)) pick(e.target.value); }} /></label></div></div>}
        </>;
    }

    // Builder for a multi-step goal: one card per step, in order.
    const unnamed = (list: Draft[]) => list.some(d => !d.name.trim() && (d.info.trim() || d.need));
    const complete = (list: Draft[]) => !unnamed(list) && list.some(d => d.name.trim());

    function stepBuilder(drafts: Draft[], setDrafts: (change: (all: Draft[]) => Draft[]) => void) {
        const editDraft = (key: number, c: Partial<Draft>) => setDrafts(all => all.map(d => d.key === key ? { ...d, ...c } : d));
        function addStep(after = drafts.length - 1) {
            const next = blank();
            focusStep.current = next.key;
            setDrafts(all => [...all.slice(0, after + 1), next, ...all.slice(after + 1)]);
        }
        const moveUp = (i: number) => setDrafts(all => { const next = [...all]; [next[i - 1], next[i]] = [next[i], next[i - 1]]; return next; });
        return <div className="gd-build">
            <ol>
                {drafts.map((d, i) => <li key={d.key}>
                    <div className="gd-build-top">
                        <span className="gd-dot">{i + 1}</span>
                        <input className="gd-build-name" value={d.name} placeholder={'Step ' + (i + 1)} aria-label={'Step ' + (i + 1) + ' name'} enterKeyHint="next"
                            ref={el => { if (el && focusStep.current === d.key) { focusStep.current = null; el.focus(); } }}
                            onChange={e => editDraft(d.key, { name: e.target.value })} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addStep(i); } }} />
                        {i > 0 && <button type="button" aria-label={'Move step ' + (i + 1) + ' up'} onClick={() => moveUp(i)}><Icon d="M12 19V5 M6 11l6-6 6 6" /></button>}
                        {drafts.length > 1 && <button type="button" aria-label={'Remove step ' + (i + 1)} onClick={() => setDrafts(all => all.filter(x => x.key !== d.key))}><Icon d="M6 6l12 12 M18 6L6 18" /></button>}
                    </div>
                    <div className="gd-build-more">
                        <textarea value={d.info} rows={1} ref={el => { if (el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; } }} placeholder="Details (optional)" aria-label={'Step ' + (i + 1) + ' details'} onChange={e => editDraft(d.key, { info: e.target.value })} />
                        <input className="gd-build-need" value={d.need} placeholder="Count" inputMode="numeric" aria-label={'Step ' + (i + 1) + ' count, optional'} onChange={e => editDraft(d.key, { need: e.target.value.replace(/\D/g, '').slice(0, 3) })} />
                    </div>
                </li>)}
            </ol>
            <button type="button" className="gd-build-add" onClick={() => addStep()}><Icon d="M12 5v14 M5 12h14" /> Add step</button>
            <p className="gd-hint">Count is for steps you do more than once, like 3 credits.</p>
        </div>;
    }

    const adding_ = useRef(false);
    function add() {
        if (!title.trim() || adding_.current) return;
        const steps = drafts.filter(d => d.name.trim()).map(d => toStep(d));
        if (multi && (!steps.length || unnamed(drafts))) return;
        adding_.current = true;
        if (multi) {
            save(async () => {
                putRow(await insertRow({ title: title.trim(), category: 'reminder', status: 'open', xp: 0, todo_meta: { version: 2, kind: 'multistep', steps } }));
                setTitle(''); setDrafts([blank(), blank()]); setMulti(false); showForm(false);
            }).then(() => { adding_.current = false; });
            return;
        }
        const xp = prefRow ? metaOf(prefRow).defaults?.[cat] : undefined;
        const order = Math.max(0, ...taskRows.map(r => metaOf(r).order || 0)) + 1;
        save(async () => {
            putRow(await insertRow({ title: title.trim(), category: 'reminder', status: 'open', xp: xp ?? 0, todo_meta: { version: 2, kind: 'task', category: cat, subcategory: '', holiday: '', mediaType: '', notes: note.trim(), links: [], order, xp_pending: xp === undefined, urgent, dueDate: valid(date) ? date : '', dueTime: '' } }));
            setTitle(''); setNote(''); setDate(shift(0)); setUrgent(false); showForm(false);
        }).then(() => { adding_.current = false; });
    }

    function setSteps(r: Row, steps: Step[]) {
        const finished = steps.every(s => s.done);
        const columns = { status: finished ? 'done' : 'open', completed_at: finished ? r.completed_at || new Date().toISOString() : null };
        localRow(r.id, columns, { steps });
        save(async () => { await patchRow(r.id, columns, { steps }); });
    }
    const change = (r: Row, i: number, c: Partial<Step>) => setSteps(r, (metaOf(r).steps as Step[]).map((s, n) => n === i ? { ...s, ...c } : s));

    function startEdit(r: Row) {
        setEditing({ id: r.id, title: r.title, drafts: (metaOf(r).steps as Step[]).map(toDraft) });
    }
    const editSteps = (change: (all: Draft[]) => Draft[]) => setEditing(e => e && { ...e, drafts: change(e.drafts) });
    function saveEdit(r: Row) {
        if (!editing || !editing.title.trim() || !complete(editing.drafts)) return;
        const old: Step[] = metaOf(r).steps || [];
        const steps = editing.drafts.filter(d => d.name.trim()).map(d => toStep(d, d.from === undefined ? undefined : old[d.from]));
        const finished = steps.every(s => s.done);
        const columns = { title: editing.title.trim(), status: finished ? 'done' : 'open', completed_at: finished ? r.completed_at || new Date().toISOString() : null };
        localRow(r.id, columns, { steps });
        save(async () => { await patchRow(r.id, columns, { steps }); });
        setEditing(null); setStepOpen(null);
    }

    function removeGoal(r: Row) {
        setAsk({ title: 'Delete Goal?', message: r.title, run: () => {
            setRows(all => all && all.filter(x => x.id !== r.id));
            save(() => deleteRow(r.id));
        } });
    }

    // On Today the current step is the headline. Elsewhere the long-run goal is.
    function goalCard(r: Row, today: boolean) {
        const steps: Step[] = metaOf(r).steps || [];
        const at = steps.findIndex(s => !s.done);
        const now = steps[at];
        const shown = goalOpen === r.id;
        const count = (s: Step) => s.need ? `${s.have || 0} of ${s.need} ${s.unit || ''}` : '';
        if (editing?.id === r.id) return <div key={r.id} className="gd-card gd-goal gd-form">
            <input value={editing.title} placeholder="Goal name" aria-label="Goal name" onChange={e => { const title = e.target.value; setEditing(x => x && { ...x, title }); }} />
            {stepBuilder(editing.drafts, editSteps)}
            <button type="button" className="gd-primary" disabled={!editing.title.trim() || !complete(editing.drafts)} onClick={() => saveEdit(r)}>Save changes</button>
            <button type="button" className="gd-cancel" onClick={() => setEditing(null)}>Cancel</button>
        </div>;
        return <div key={r.id} className="gd-card gd-goal">
            <button type="button" className="gd-goal-top" aria-expanded={shown} onClick={() => { setGoalOpen(shown ? null : r.id); setStepOpen(shown || at < 0 ? null : r.id + at); }}>
                <span className="gd-goal-badge">Multi-step</span>
                <span className="gd-goal-title">{today && now ? now.name : r.title}</span>
                {now && <span className="gd-meta">{today ? 'Long run: ' + r.title : 'Now: ' + now.name}</span>}
                <span className="gd-bar" role="img" aria-label={`${steps.filter(s => s.done).length} of ${steps.length} steps done`}>
                    {steps.map((s, i) => <span key={i}><i style={{ width: share(s) * 100 + '%' }} /></span>)}
                </span>
                <span className="gd-meta gd-goal-foot"><span>{now ? [`Step ${at + 1} of ${steps.length}`, count(now)].filter(Boolean).join(' · ') : 'All steps done'}</span><span>{shown ? 'Hide steps' : 'See steps'}</span></span>
            </button>
            {shown && <div className="gd-expand"><div>
                {metaOf(r).about && <p className="gd-goal-about">{metaOf(r).about}</p>}
                <ol className="gd-steps">
                    {steps.map((s, i) => { const key = r.id + i; const on = stepOpen === key; return <li key={i} className={s.done ? 'is-done' : i === at ? 'is-now' : ''}>
                        <button type="button" className="gd-step" aria-expanded={on} onClick={() => setStepOpen(on ? null : key)}>
                            <span className="gd-dot">{s.done ? '✓' : i + 1}</span>
                            <span className="gd-step-name">{s.name}<span className="gd-meta">{s.done ? 'Done' : i === at ? 'Current step' : 'Later'}</span></span>
                            <span className="gd-chev"><Icon d={on ? 'M5 9l7 7 7-7' : 'M9 5l7 7-7 7'} /></span>
                        </button>
                        {on && <div className="gd-step-info">
                            {s.pay && <p><b>Pays:</b> {s.pay}</p>}
                            {s.info && <p>{s.info}</p>}
                            {!!s.need && <div className="gd-count-row">
                                <span>{count(s)}</span>
                                <button type="button" aria-label={'One less for ' + s.name} disabled={!s.have} onClick={() => change(r, i, { have: (s.have || 0) - 1 })}>−</button>
                                <button type="button" aria-label={'One more for ' + s.name} disabled={(s.have || 0) >= s.need} onClick={() => change(r, i, { have: (s.have || 0) + 1 })}>+</button>
                            </div>}
                            <button type="button" className="gd-mark" onClick={() => change(r, i, { done: !s.done })}>{s.done ? 'Mark not done' : 'Mark step done'}</button>
                        </div>}
                    </li>; })}
                </ol>
                <button type="button" className="gd-edit" onClick={() => startEdit(r)}>Edit goal</button>
                <button type="button" className="gd-delete" onClick={() => removeGoal(r)}>Delete goal</button>
            </div></div>}
        </div>;
    }

    function card(items: Task[], showCat: boolean, empty = 'Nothing here.') {
        if (!items.length) return <div className="gd-card gd-empty">{empty}</div>;
        return <ul className="gd-card">
            {[...items].sort((a, b) => Number(b.urgent && !b.done) - Number(a.urgent && !a.done)).map(t => {
                const checked = t.done || checking.includes(t.id);
                const due = dateOf(t);
                const late = !t.done && !!due && due < shift(0);
                const meta = [showCat && prefs.listNames ? t.cat : null, late ? 'Overdue' : null, t.done ? doneLabel(t) : due && dayLabel(due), t.done || !t.time ? null : clock(t.time), t.tags].filter(Boolean).join(' · ');
                return <li key={t.id} style={tint(colorFor(t.cat))} className={'gd-row' + (checked ? ' is-done' : '') + (t.urgent ? ' is-urgent' : '') + (leaving.includes(t.id) ? ' is-leaving' : '')}>
                    <div className="gd-line">
                    <button type="button" className="gd-check" aria-pressed={checked} disabled={t.cat === 'Homework'} aria-label={(checked ? 'Uncheck ' : 'Check off ') + t.title} onClick={() => toggle(t)}>
                        <span><i /></span>
                    </button>
                    <button type="button" className="gd-body" aria-expanded={open === t.id} onClick={() => openRow(t.id)}>
                        {t.urgent && <span className="gd-badge">! Urgent</span>}
                        <span className="gd-title">{t.title}</span>
                        {meta && <span className={late ? 'gd-meta is-late' : 'gd-meta'}>{meta}</span>}
                        {open !== t.id && t.notes && <span className="gd-preview">{t.notes}</span>}
                    </button>
                    </div>
                    {(open === t.id || shutting === t.id) && <div className={open === t.id ? 'gd-expand' : 'gd-expand is-closing'}><div><div className="gd-detail">
                        <div className="gd-fields">
                            <input className="gd-rename" aria-label="Task name" value={t.title} onChange={e => rename(t, e.target.value)} />
                            {t.cat !== 'Homework' && <label><span>List</span><select value={t.cat} onChange={e => move(t, e.target.value)}>{(PICKABLE.includes(t.cat) ? PICKABLE : [t.cat, ...PICKABLE]).map(c => <option key={c}>{c}</option>)}</select></label>}
                            {dateRows(t.date, v => schedule(t, v, t.time), t.id)}
                            {!!t.date && <label><span>Time</span><input type="time" className="gd-date" aria-label="Due time" defaultValue={t.time} onChange={e => schedule(t, t.date, e.target.value)} /></label>}
                            <textarea aria-label="Notes" placeholder="Notes" rows={3} value={t.notes} onChange={e => setNotes(t, e.target.value)} />
                            {t.links.map(l => <a key={l} className="gd-link" href={l} target="_blank" rel="noopener noreferrer">{l}</a>)}
                        </div>
                        <button type="button" className="gd-flag" aria-pressed={!!t.urgent} onClick={() => flag(t)}>{t.urgent ? 'Remove urgent' : 'Mark urgent'}</button>
                        <button type="button" className="gd-delete" onClick={() => remove(t)}>Delete task</button>
                    </div></div></div>}
                </li>;
            })}
        </ul>;
    }

    function section(label: string, items: Task[], showCat: boolean, empty?: string, color?: string) {
        return <section key={label}><h2 style={color ? { color } : undefined}>{label}</h2>{card(items, showCat, empty)}</section>;
    }

    const found = (items: Task[]) => { const q = query.trim().toLowerCase(); return q ? items.filter(t => [t.title, t.cat, t.notes, t.tags, ...t.links].join(' ').toLowerCase().includes(q)) : items; };
    const searchBox = <input type="search" className="gd-search" placeholder="Search" aria-label="Search tasks" value={query} onChange={e => setQuery(e.target.value)} />;
    const byDate = (a: Task, b: Task) => dateOf(a).localeCompare(dateOf(b));
    const todayItems = todo.filter(t => dateOf(t) && dateOf(t) <= shift(0)).sort(byDate);

    if (settings) return <main key="settings" className="gd-app gd-push">
        <button type="button" className="gd-back" onClick={() => { setSettings(false); setBack(true); setTab(null); setList(null); }}><Icon d="M15 5l-7 7 7 7" />Goals</button>
        <header className="gd-head"><div><h1>Settings</h1></div></header>
        <section>
            <h2 className="gd-label">Appearance</h2>
            <div className="gd-card gd-pad">{choices('Appearance', ['Light', 'Dark', 'Auto'], prefs.theme, theme => set({ theme }))}</div>
            <p className="gd-hint">Auto follows your phone's setting.</p>
        </section>
        <section>
            <h2 className="gd-label">Open to</h2>
            <div className="gd-card gd-pad">{choices('Open to', TABS, prefs.start, start => set({ start }))}</div>
            <p className="gd-hint">The view you see first.</p>
        </section>
        <section>
            <h2 className="gd-label">Display</h2>
            <div className="gd-card gd-group">
                {toggleRow('Task counts', 'counts')}
                {toggleRow('List names on tasks', 'listNames')}
                {toggleRow('Coming up on Today', 'comingUp')}
            </div>
        </section>
        {previous.length > 0 && <section>
            <h2 className="gd-label">Previous list</h2>
            <ul className="gd-card">{previous.map(r => <li key={r.id} className="gd-row gd-old"><span className="gd-title">{r.title}</span><span className="gd-meta">{r.status === 'done' ? 'Completed' : 'Not completed'}</span></li>)}</ul>
            <p className="gd-hint">Your older list, kept separate like on the original site.</p>
        </section>}
        <section>
            <div className="gd-card"><button type="button" className="gd-signout" onClick={() => sb.auth.signOut({ scope: 'local' })}>Sign out</button></div>
        </section>
    </main>;

    return <main key="home" className={back ? 'gd-app gd-pop' : 'gd-app'}>
        <header className="gd-head">
            <div>
                <p>{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
                <h1>Goals</h1>
            </div>
            <div className="gd-actions">
                <button type="button" className={spin ? 'gd-gear is-spin' : 'gd-gear'} aria-label="Settings" onClick={() => { setSpin(true); window.setTimeout(() => { setSettings(true); setAdding(false); setClosing(false); setSpin(false); }, 240); }}><Icon d={GEAR} /></button>
                <button type="button" className="gd-add" aria-expanded={formOpen} aria-label={formOpen ? 'Close new task' : 'New task'} onClick={() => { if (!formOpen && tab === 'Lists' && list && list !== 'Homework') setCat(list); showForm(!formOpen); }}>
                    <Icon d="M12 5v14 M5 12h14" />
                </button>
            </div>
        </header>

        <nav className="gd-tabs" aria-label="Views" style={{ '--i': TABS.indexOf(tab) } as React.CSSProperties}>
            {TABS.map(name => <button type="button" key={name} aria-pressed={tab === name} onClick={() => showTab(name)}>{name}</button>)}
        </nav>

        {problem && <p className="gd-problem" role="alert">{problem} <button type="button" onClick={refresh}>Reload</button></p>}
        {!rows && !problem && <p className="gd-summary">Loading…</p>}

        {adding && <div className={closing ? 'gd-expand is-closing' : 'gd-expand'}><div><div className="gd-card gd-form">
            <input autoFocus value={title} placeholder={multi ? 'Goal name' : 'New task'} aria-label={multi ? 'Goal name' : 'Task name'} onChange={e => setTitle(e.target.value)} onKeyDown={e => { if (e.key !== 'Enter') return; if (multi) (e.currentTarget.parentElement?.querySelector('.gd-build-name') as HTMLInputElement | null)?.focus(); else add(); }} />
            <label><span>Multi-step goal</span><input type="checkbox" role="switch" className="gd-switch" checked={multi} onChange={e => setMulti(e.target.checked)} /></label>
            {multi ? stepBuilder(drafts, setDrafts) : <>
            <label><span>List</span><select value={cat} onChange={e => setCat(e.target.value)}>{PICKABLE.map(c => <option key={c}>{c}</option>)}</select></label>
            {dateRows(date, setDate, 'new')}
            <textarea aria-label="Notes" placeholder="Notes" rows={2} maxLength={500} value={note} onChange={e => setNote(e.target.value)} />
            <label><span>Urgent</span><input type="checkbox" role="switch" className="gd-switch" checked={urgent} onChange={e => setUrgent(e.target.checked)} /></label>
            </>}
            <button type="button" className="gd-primary" disabled={!title.trim() || (multi && !complete(drafts))} onClick={add}>{multi ? 'Add goal' : 'Add task'}</button>
        </div></div></div>}

        {rows && <div className={'gd-view gd-from-' + dir} key={tab + (list || '')}>
        {tab === 'Today' && <>
            {liveGoals.map(r => goalCard(r, true))}
            {prefs.counts && <p className="gd-summary">{todayItems.length ? `${todayItems.length} left today` : 'All done for today'}</p>}
            {card(todayItems, true, 'Nothing due today.')}
            {prefs.comingUp && section('Coming up', todo.filter(t => dateOf(t) > shift(0)).sort(byDate), true, 'Nothing scheduled.')}
        </>}

        {tab === 'All' && <>
            {searchBox}
            {prefs.counts && <p className="gd-summary">{found(todo).length} open</p>}
            {liveGoals.filter(r => r.title.toLowerCase().includes(query.trim().toLowerCase())).map(r => goalCard(r, false))}
            {CATS.filter(c => found(todo).some(t => t.cat === c)).map(c => section(c, found(todo).filter(t => t.cat === c), false, undefined, colorFor(c)))}
        </>}

        {tab === 'Lists' && !list && <ul className="gd-card gd-lists">
            {CATS.map(c => <li key={c}><button type="button" onClick={() => showList(c)}>
                <span className="gd-icon" style={tint(colorFor(c))}><Icon d={iconFor(c)} /></span>
                <span className="gd-name">{c}</span>
                <span className="gd-count">{prefs.counts ? (c === 'Homework' ? done : todo).filter(t => t.cat === c).length : ''}</span>
                <span className="gd-chev"><Icon d="M9 5l7 7-7 7" /></span>
            </button></li>)}
        </ul>}

        {tab === 'Lists' && !list && !newList && <button type="button" className="gd-card gd-newlist" onClick={() => setNewList(true)}>+ New List</button>}

        {tab === 'Lists' && !list && newList && <div className="gd-expand"><div><div className="gd-card gd-form gd-listform">
            <input autoFocus value={listName} maxLength={24} placeholder="List name" aria-label="List name" onChange={e => setListName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') createList(); }} />
            {taken && <p className="gd-hint">You already have a list with that name.</p>}
            <div className="gd-picks" role="group" aria-label="Icon">
                {Object.keys(PICKS).map(n => <button type="button" key={n} aria-label={n + ' icon'} aria-pressed={listIcon === n} onClick={() => setListIcon(n)}><Icon d={PICKS[n]} /></button>)}
            </div>
            <button type="button" className="gd-primary" disabled={!listName.trim() || taken || mine.length >= 20} onClick={createList}>Create list</button>
            <button type="button" className="gd-cancel" onClick={() => { setNewList(false); setListName(''); }}>Cancel</button>
        </div></div></div>}

        {tab === 'Lists' && list && <>
            <button type="button" className="gd-back" onClick={() => showList(null)}><Icon d="M15 5l-7 7 7 7" />Lists</button>
            {list !== 'Homework' && section(list, todo.filter(t => t.cat === list), false, 'No open tasks in this list.', colorFor(list))}
            {done.some(t => t.cat === list) && section(list === 'Homework' ? 'Completed homework' : 'Completed', done.filter(t => t.cat === list), false)}
            {mine.some(l => l.name === list) && <div className="gd-listactions">
                <button type="button" className="gd-delete" onClick={() => deleteList(list)}>Delete list</button>
            </div>}
        </>}

        {tab === 'Done' && <>
            {searchBox}
            {prefs.counts && <p className="gd-summary">{found(done).length} completed</p>}
            {doneGoals.map(r => goalCard(r, false))}
            {card(found(done), true, 'Checked-off tasks show up here.')}
        </>}

        </div>}

        {ask && <dialog ref={dialog} className={dismissing ? 'gd-alert is-closing' : 'gd-alert'} aria-label={ask.title} onCancel={e => { e.preventDefault(); dismiss(); }}>
            <h3>{ask.title}</h3>
            <p>{ask.message}</p>
            <div>
                <button type="button" autoFocus onClick={() => dismiss()}>Cancel</button>
                <button type="button" className="gd-destroy" onClick={() => dismiss(ask.run)}>Delete</button>
            </div>
        </dialog>}

    </main>;
}


