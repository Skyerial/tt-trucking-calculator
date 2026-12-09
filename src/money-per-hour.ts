// Generic job comparison: each entry is one session (money earned over minutes spent).
// Sessions with the same job name are grouped into last / avg / max $/hour. Saved in localStorage.
type Session = { name: string; money: number; minutes: number };

const perHour = (money: number, minutes: number) => (money / minutes) * 60;
const fmt = (n: number) => '$' + Math.round(n).toLocaleString();

function loadSessions(): Session[] {
    try {
        return JSON.parse(localStorage.getItem('moneyPerHourJobs') ?? '[]');
    } catch {
        return [];
    }
}

function render(sessions: Session[]) {
    localStorage.setItem('moneyPerHourJobs', JSON.stringify(sessions));

    const jobs = new Map<string, Session[]>();
    for (const s of sessions) jobs.set(s.name, [...(jobs.get(s.name) ?? []), s]);

    // Avg is time-weighted (total money / total time), so long sessions count more than short ones.
    const stats = [...jobs].map(([name, list]) => ({
        name,
        count: list.length,
        last: perHour(list[list.length - 1].money, list[list.length - 1].minutes),
        avg: perHour(
            list.reduce((sum, s) => sum + s.money, 0),
            list.reduce((sum, s) => sum + s.minutes, 0)
        ),
        max: Math.max(...list.map((s) => perHour(s.money, s.minutes)))
    }));

    const datalist = document.getElementById('job-names')!;
    datalist.innerHTML = '';
    const list = document.getElementById('job-list')!;
    list.innerHTML = '';

    for (const job of stats.sort((a, b) => b.avg - a.avg)) {
        const option = document.createElement('option');
        option.value = job.name;
        datalist.appendChild(option);

        const row = document.createElement('div');
        row.className = 'route-info-row';
        const label = document.createElement('span');
        label.className = 'route-info-label';
        label.textContent = `${job.name} (${job.count}x)`;
        const value = document.createElement('span');
        value.className = 'route-info-value profit';
        value.textContent = `last ${fmt(job.last)} · avg ${fmt(job.avg)} · max ${fmt(job.max)} /h`;
        const remove = document.createElement('button');
        remove.textContent = '✕';
        remove.title = 'Delete all sessions of this job';
        remove.onclick = () => render(sessions.filter((s) => s.name !== job.name));
        row.append(label, value, remove);
        list.appendChild(row);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const sessions = loadSessions();
    render(sessions);
    document.getElementById('job-add')!.addEventListener('click', () => {
        const name = document.getElementById('job-name') as HTMLInputElement;
        const money = document.getElementById('job-money') as HTMLInputElement;
        const minutes = document.getElementById('job-minutes') as HTMLInputElement;
        const session = { name: name.value.trim() || 'Job', money: +money.value, minutes: +minutes.value };
        if (!(session.minutes > 0)) return;
        sessions.push(session);
        render(sessions);
        money.value = minutes.value = '';
    });
});
