export function formatTimeRange(start: string | Date, end: string | Date): string {
	const s = new Date(start);
	const e = new Date(end);
	const sStr = s.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' });
	const eStr = e.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' });
	return sStr === eStr ? sStr : `${sStr} – ${eStr}`;
}

export function formatDateTimeRange(start: string | Date, end: string | Date): string {
	const s = new Date(start);
	const e = new Date(end);
	const sDate = s.toLocaleDateString('cs-CZ');
	const eDate = e.toLocaleDateString('cs-CZ');
	const sTime = s.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' });
	const eTime = e.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' });

	if (s.getTime() === e.getTime()) {
		return `${sDate} ${sTime}`;
	}
	if (sDate === eDate) {
		return `${sDate} ${sTime} – ${eTime}`;
	}
	return `${sDate} ${sTime} – ${eDate} ${eTime}`;
}
