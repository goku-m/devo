import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';

// Exercise the generated production HTML in a real browser, with a controlled clock.
const chrome = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
assert.ok(existsSync(chrome), 'Set CHROME_PATH to a Chrome or Chromium executable.');
mkdirSync('.astro', { recursive: true });
const artifacts = mkdtempSync(path.resolve('.astro/calendar-tests-'));
const futureDevotions = ['2027-01-01', '2027-01-02', '2027-01-31', '2027-02-01', '2027-12-31'].map((date) => ({
	date, title: `Test devotion ${date}`, description: 'Scheduled devotion',
	thumbnail: '/images/devotions/tb5.jpg', alt: 'A white dove surrounded by colorful light', id: date,
}));

const clock = (initialDate) => `<script>
(() => {
	const NativeDate = Date;
	let now = NativeDate.parse(${JSON.stringify(initialDate)});
	let nextId = 0;
	const timers = new Map();
	window.Date = class extends NativeDate {
		constructor(...args) { super(...(args.length ? args : [now])); }
		static now() { return now; }
	};
	// Hold long timers so the test can cross midnight without waiting a day.
	const nativeSetTimeout = window.setTimeout.bind(window);
	const nativeClearTimeout = window.clearTimeout.bind(window);
	window.setTimeout = (callback, delay, ...args) => {
		if (delay < 1000) return nativeSetTimeout(callback, delay, ...args);
		const id = --nextId;
		timers.set(id, { callback, delay });
		return id;
	};
	window.clearTimeout = (id) => { timers.delete(id); nativeClearTimeout(id); };
	window.testClock = {
		set(iso) { now = NativeDate.parse(iso); },
		midnight(iso) {
			if (timers.size !== 1) throw Error('Expected one midnight timer');
			const [id, timer] = timers.entries().next().value;
			timers.delete(id);
			now = NativeDate.parse(iso);
			timer.callback();
		},
		delay() { return timers.values().next().value?.delay; },
	};
})();
</script>`;

const checks = `
	const check = (condition, message) => { if (!condition) throw Error(message); };
	const heading = () => document.querySelector('[data-calendar-heading]').textContent;
	const today = () => document.querySelector('.day.today')?.textContent;
	const openDetail = () => document.querySelector('[data-week-detail]:not([hidden])');
	const checkDetailLinks = (href) => {
		const detail = openDetail();
		check(detail?.querySelector('[data-detail-thumbnail-link] img[data-detail-thumbnail]'), 'Thumbnail is not linked');
		check(detail?.querySelector('[data-detail-summary-link] [data-detail-title]') && detail?.querySelector('[data-detail-summary-link] [data-detail-description]'), 'Title or description is not linked');
		check(detail?.querySelector('[data-detail-link]')?.textContent === 'Read more', 'Read more link is missing');
		check([...detail.querySelectorAll('[data-detail-thumbnail-link], [data-detail-summary-link], [data-detail-link]')].every((link) => link.getAttribute('href') === href), 'Dropdown links point to different devotions');
	};
	const day = (number) => [...document.querySelectorAll('.day')].find((cell) => cell.textContent === String(number));
	check(months.length === 13 && months[0] === '2026-12' && months.slice(1).every((month) => month.startsWith('2027-')), 'December 2026 and all twelve 2027 months must be available');
	check(!months.includes('2026-11'), 'November 2026 must not be available');
	check(document.querySelector('[data-calendar-heading]').tagName === 'H2', 'Month heading should be plain text');
	document.querySelector('[data-calendar-heading]').click();
	check(!document.querySelector('[data-month-modal], [data-calendar-trigger], [role="dialog"]'), 'Month picker must be removed');
	if (scenario === 'december') {
		check(heading() === 'December 2026' && today() === '2', 'Testing month did not open by default');
		check(day(1).dataset.key === '2026-12-01' && day(2).dataset.key === '2026-12-02', 'First two December devotions are missing');
		check(day(3).tagName === 'SPAN' && day(3).classList.contains('future'), 'December test devotion unlocked early');
		check(openDetail()?.querySelector('[data-detail-link]').getAttribute('href') === '/devotions/a-gentle-answer', 'December 2 has the wrong devotion');
		checkDetailLinks('/devotions/a-gentle-answer');
		day(1).click();
		check(openDetail()?.querySelector('[data-detail-link]').getAttribute('href') === '/devotions/when-you-feel-small', 'December 1 has the wrong devotion');
		checkDetailLinks('/devotions/when-you-feel-small');
		check(document.querySelector('[data-month-step="-1"]').disabled, 'Testing month allows navigation to November');
		check(!document.querySelector('[data-month-step="1"]').disabled, 'January 2027 is unreachable from December');
		testClock.midnight('2026-12-03T00:00:00.050Z');
		check(today() === '3' && day(3).tagName === 'BUTTON', 'Next testing day did not unlock');
		check(openDetail()?.querySelector('[data-detail-link]').getAttribute('href') === '/devotions/the-gift-of-rest', 'December 3 has the wrong devotion');
		checkDetailLinks('/devotions/the-gift-of-rest');
		testClock.midnight('2026-12-04T00:00:00.050Z');
		check(today() === '4' && day(4).tagName === 'BUTTON', 'December 4 did not unlock');
		checkDetailLinks('/devotions/made-for-this-moment');
	} else if (scenario === 'prelaunch') {
		check(heading() === 'December 2026', 'Dates before testing or invalid month did not default to December 2026');
		check(!today() && !document.querySelector('[data-day-button]'), 'December test devotions unlocked before testing starts');
		check(document.querySelector('[data-month-step="-1"]').disabled, 'Navigation allows dates before December 2026');
		check(!document.querySelector('[data-month-step="1"]').disabled, 'January 2027 is not reachable');
		testClock.set('2026-12-31T23:59:59Z');
		window.dispatchEvent(new Event('focus'));
		check(heading() === 'December 2026' && today() === '31', 'December testing did not follow the current day');
		testClock.midnight('2027-01-01T00:00:00.050Z');
		check(today() === '1' && openDetail()?.dataset.activeKey === '2027-01-01', 'Launch-day devotion did not unlock');
	} else if (scenario === 'archive') {
		check(heading() === 'January 2027', 'Requested archive month not rendered');
		check(!today(), 'Current day should not be highlighted in the archive');
		day(2).click();
		check(openDetail()?.dataset.activeKey === '2027-01-02', 'Archive details do not open');
		testClock.set('2028-01-01T00:00:01Z');
		window.dispatchEvent(new Event('focus'));
		check(heading() === 'January 2027', 'Day refresh replaced requested archive month');
		check(!months.includes('2028-01'), 'Calendar escaped the launch year');
	} else {
		check(heading() === 'January 2027' && today() === '1', 'Browser did not replace the build date');
		check(day(2).tagName === 'SPAN' && day(2).classList.contains('future'), 'Tomorrow unlocked early');
		check(testClock.delay() === 1050, 'Timer is not scheduled for UTC midnight');
		testClock.midnight('2027-01-02T00:00:00.050Z');
		check(today() === '2' && day(2).tagName === 'BUTTON', 'Midnight did not unlock the next day');
		check(openDetail()?.dataset.activeKey === '2027-01-02', 'Today details did not update');
		day(1).click();
		check(openDetail()?.classList.contains('past'), 'Past-day detail styling was lost');
		window.dispatchEvent(new Event('focus'));
		check(openDetail()?.dataset.activeKey === '2027-01-01', 'Same-day focus reset the selected detail');
		day(1).click();
		check(!openDetail(), 'Day details no longer toggle closed');
		testClock.set('2027-01-31T23:59:59Z');
		window.dispatchEvent(new Event('focus'));
		check(today() === '31', 'Focus did not catch up after a suspended tab');
		testClock.midnight('2027-02-01T00:00:00.050Z');
		check(heading() === 'February 2027' && today() === '1', 'Month rollover did not update');
		check(openDetail()?.dataset.activeKey === '2027-02-01', 'New-month devotion did not unlock');
		check(months.includes('2027-12'), 'December 2027 is unavailable');
		testClock.set('2027-03-01T10:00:00Z');
		window.dispatchEvent(new Event('pageshow'));
		check(heading() === 'March 2027' && today() === '1', 'Restored page did not update');
		check(!openDetail(), 'Month without a devotion showed stale details');
		check(!document.querySelector('[data-month-step="-1"]').disabled, 'Empty current month blocked archive navigation');
		testClock.set('2027-03-02T10:00:00Z');
		Object.defineProperty(document, 'hidden', { configurable: true, value: true });
		document.dispatchEvent(new Event('visibilitychange'));
		check(today() === '1', 'Hidden tab should wait until visible');
		Object.defineProperty(document, 'hidden', { configurable: true, value: false });
		document.dispatchEvent(new Event('visibilitychange'));
		check(today() === '2', 'Returning to the tab did not update today');
		testClock.set('2027-12-31T23:59:59Z');
		window.dispatchEvent(new Event('focus'));
		check(heading() === 'December 2027' && today() === '31', 'Last day of launch year is incorrect');
		check(document.querySelector('[data-month-step="1"]').disabled, 'Navigation allows dates after 2027');
		testClock.midnight('2028-01-01T00:00:00.050Z');
		check(heading() === 'December 2027' && !today(), 'Year rollover escaped the 2027 calendar');
	}
`;

test('legacy calendar URL redirects to the homepage', () => {
	const redirect = readFileSync('dist/calendar/index.html', 'utf8');
	assert.match(redirect, /http-equiv="refresh" content="0;url=\/"/);
	assert.doesNotMatch(redirect, /data-calendar/);
});

for (const route of ['index.html']) {
	for (const scenario of ['today', 'archive', 'prelaunch', 'december']) {
		test(`${route}: ${scenario}`, () => {
			const html = readFileSync(path.join('dist', route), 'utf8');
			assert.match(html, /let todayKey = '';/, 'Production page contains no runtime calendar');
			const withFixtures = html.replace(/const devotionData = (\[[^\n]*\]);/, (match) => `${match}\ndevotionData.push(...${JSON.stringify(futureDevotions)});`);
			assert.notEqual(withFixtures, html, 'Scheduled devotion fixtures were not injected');
			const months = JSON.parse(html.match(/const calendarMonths = (\[[^\n]*\]);/)[1]);
			const runner = `<script>try { const months = ${JSON.stringify(months)}; const scenario = ${JSON.stringify(scenario)}; ${checks}; document.documentElement.dataset.testResult = 'PASS'; } catch (error) { document.documentElement.dataset.testResult = 'FAIL: ' + error.message; }</script>`;
			const initialDate = scenario === 'december' ? '2026-12-02T23:59:59.000Z' : scenario === 'prelaunch' ? '2026-11-30T23:59:59.000Z' : scenario === 'archive' ? '2027-02-01T10:00:00Z' : '2027-01-01T23:59:59.000Z';
			const fixture = withFixtures.replace('<head>', `<head>${clock(initialDate)}`).replace('</body>', `${runner}</body>`);
			const caseDirectory = path.join(artifacts, `home-${scenario}`);
			mkdirSync(caseDirectory);
			const fixturePath = path.join(caseDirectory, 'calendar.html');
			writeFileSync(fixturePath, fixture);
			const url = pathToFileURL(fixturePath);
			if (scenario === 'archive') url.searchParams.set('month', '2027-01');
			if (scenario === 'prelaunch') url.searchParams.set('month', '2026-11');
			const result = spawnSync(chrome, [
				'--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
				'--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND',
				`--user-data-dir=${path.join(caseDirectory, 'profile')}`,
				'--dump-dom', '--virtual-time-budget=1000', url.href,
			], { encoding: 'utf8', timeout: 20000, windowsHide: true, maxBuffer: 2 * 1024 * 1024 });
			assert.ifError(result.error);
			assert.equal(result.status, 0, result.stderr.slice(-1000));
			assert.equal(result.stdout.match(/data-test-result="([^"]*)"/)?.[1], 'PASS', 'Browser checks failed; inspect the fixture under .astro/calendar-tests-*');
		});
	}
}
