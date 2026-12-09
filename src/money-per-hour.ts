// Automatic money/hour tracker. The game feeds `wallet`, `bank` and `job` to the userapp;
// each stretch of time on one job becomes a session, grouped per job into last / avg / max $/hour.
// ponytail: counts every change of wallet + bank, so purchases and transfers during a job lower its rate.
type Session = { name: string; money: number; minutes: number };
type Current = { name: string; startMoney: number; startTime: number; money: number; time: number };

const MIN_MINUTES = 1; // shorter sessions (quick job switches) are dropped as noise

const perHour = (money: number, minutes: number) => (minutes > 0 ? (money / minutes) * 60 : 0);
const fmt = (n: number) => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString();

const load = <T>(key: string, fallback: T): T => {
    try {
        return JSON.parse(localStorage.getItem(key) ?? '') ?? fallback;
    } catch {
        return fallback;
    }
};

const sessions: Session[] = load('moneyPerHourSessions', []);
let current: Current | null = load('moneyPerHourCurrent', null);
// Jobs unchecked for the panel; new jobs show by default.
const hiddenJobs = new Set<string>(load('moneyPerHourHiddenJobs', []));
const live: { wallet?: number; bank?: number; job?: string } = {};

function save() {
    localStorage.setItem('moneyPerHourSessions', JSON.stringify(sessions));
    localStorage.setItem('moneyPerHourCurrent', JSON.stringify(current));
    localStorage.setItem('moneyPerHourHiddenJobs', JSON.stringify([...hiddenJobs]));
}

// Ends at the last moment money data was seen, so a closed game or reload doesn't add idle time.
function finishCurrent() {
    if (!current) return;
    const minutes = (current.time - current.startTime) / 60000;
    if (minutes >= MIN_MINUTES) {
        sessions.push({ name: current.name, money: current.money - current.startMoney, minutes });
    }
    current = null;
}

function onGameData(data: Record<string, any>) {
    if (typeof data.wallet === 'number') live.wallet = data.wallet;
    if (typeof data.bank === 'number') live.bank = data.bank;
    if (typeof data.job === 'string') live.job = data.job;
    if (live.wallet === undefined || live.bank === undefined || !live.job) return;

    const money = live.wallet + live.bank;
    const now = Date.now();
    if (current?.name !== live.job) {
        finishCurrent();
        current = { name: live.job, startMoney: money, startTime: now, money, time: now };
    } else {
        const changed = current.money !== money;
        current.money = money;
        current.time = now;
        save();
        if (changed) render();
        return;
    }
    save();
    render();
}

function row(label: string, value: string, before?: HTMLElement, after?: HTMLElement) {
    const el = document.createElement('div');
    el.className = 'route-info-row';
    const l = document.createElement('span');
    l.className = 'route-info-label';
    l.textContent = label;
    const v = document.createElement('span');
    v.className = 'route-info-value profit';
    v.textContent = value;
    el.append(...[before, l, v, after].filter((x): x is HTMLElement => !!x));
    return el;
}

type JobStats = { name: string; count: number; now?: number; last?: number; avg?: number; max?: number };

function getStats(): JobStats[] {
    const jobs = new Map<string, Session[]>();
    for (const s of sessions) jobs.set(s.name, [...(jobs.get(s.name) ?? []), s]);
    if (current && !jobs.has(current.name)) jobs.set(current.name, []);

    return [...jobs].map(([name, list]) => {
        const stats: JobStats = { name, count: list.length };
        if (current?.name === name) {
            stats.now = perHour(current.money - current.startMoney, (Date.now() - current.startTime) / 60000);
        }
        if (list.length) {
            const last = list[list.length - 1];
            stats.last = perHour(last.money, last.minutes);
            // Time-weighted (total money / total time), so long sessions count more than short ones.
            stats.avg = perHour(
                list.reduce((sum, s) => sum + s.money, 0),
                list.reduce((sum, s) => sum + s.minutes, 0)
            );
            stats.max = Math.max(...list.map((s) => perHour(s.money, s.minutes)));
        }
        return stats;
    });
}

const describe = (job: JobStats) =>
    [
        job.now !== undefined && `now ${fmt(job.now)}`,
        job.last !== undefined && `last ${fmt(job.last)}`,
        job.avg !== undefined && `avg ${fmt(job.avg)}`,
        job.max !== undefined && `max ${fmt(job.max)}`
    ]
        .filter(Boolean)
        .join(' · ') + ' /h';

function render() {
    const list = document.getElementById('job-list');
    const panel = document.getElementById('mph-panel');
    const panelContent = document.getElementById('mph-panel-content');
    if (!list || !panel || !panelContent) return;

    const stats = getStats().sort((a, b) => (b.avg ?? b.now ?? 0) - (a.avg ?? a.now ?? 0));
    list.innerHTML = '';
    panelContent.innerHTML = '';

    if (!stats.length) {
        list.appendChild(row('Waiting for game data…', ''));
        panelContent.appendChild(row('Waiting for game data…', ''));
    }

    for (const job of stats) {
        const label = `${job.name}${current?.name === job.name ? ' (now)' : ''} (${job.count}x)`;

        const toggle = document.createElement('input');
        toggle.type = 'checkbox';
        toggle.title = 'Show this job in the Money per Hour panel';
        toggle.checked = !hiddenJobs.has(job.name);
        toggle.onchange = () => {
            if (toggle.checked) hiddenJobs.delete(job.name);
            else hiddenJobs.add(job.name);
            save();
            render();
        };

        const remove = document.createElement('button');
        remove.textContent = '✕';
        remove.title = 'Delete all sessions of this job';
        remove.onclick = () => {
            sessions.splice(0, sessions.length, ...sessions.filter((s) => s.name !== job.name));
            save();
            render();
        };

        list.appendChild(row(label, describe(job), toggle, remove));
        if (!hiddenJobs.has(job.name)) panelContent.appendChild(row(label, describe(job)));
    }

    panel.classList.toggle(
        'hidden',
        !(document.getElementById('showMoneyPerHourPinned') as HTMLInputElement).checked
    );
}

function makeDraggable(panel: HTMLElement) {
    const header = panel.querySelector('.panel-header') as HTMLElement;
    const saved = load<{ x: number; y: number } | null>('moneyPerHourPanelPosition', null);
    const place = (x: number, y: number) => {
        panel.style.left = x + 'px';
        panel.style.top = y + 'px';
        panel.style.right = panel.style.bottom = 'auto';
    };
    if (saved) place(saved.x, saved.y);

    let offset: { x: number; y: number } | null = null;
    header.addEventListener('mousedown', (e) => {
        const { left, top } = panel.getBoundingClientRect();
        offset = { x: e.clientX - left, y: e.clientY - top };
        e.preventDefault();
    });
    document.addEventListener('mousemove', (e) => {
        if (offset) place(e.clientX - offset.x, e.clientY - offset.y);
    });
    document.addEventListener('mouseup', () => {
        if (!offset) return;
        offset = null;
        const { left, top } = panel.getBoundingClientRect();
        localStorage.setItem('moneyPerHourPanelPosition', JSON.stringify({ x: left, y: top }));
    });
}

// A session saved before a reload is closed off; a new one starts with the next game data.
finishCurrent();
save();

window.addEventListener('message', ({ data }) => {
    if (data?.data) onGameData(data.data);
});

document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.getElementById('showMoneyPerHourPinned') as HTMLInputElement;
    toggle.checked = localStorage.getItem('showMoneyPerHourPinned') === 'true';
    toggle.addEventListener('change', () => {
        localStorage.setItem('showMoneyPerHourPinned', String(toggle.checked));
        render();
    });
    makeDraggable(document.getElementById('mph-panel')!);
    render();
    window.parent.postMessage({ type: 'getNamedData', keys: ['wallet', 'bank', 'job'] }, '*');
    setInterval(render, 60000);
});
