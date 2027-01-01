/**
 * GitHub Wrapped 2026 — Application Entry Point
 */

import { initGalaxy } from './galaxy.js';
import { initGlassSheen } from './glass.js';
import { buildRoasts } from './roasts.js';
import { renderAllCharts } from './charts/render-charts.js';
import { escapeHtml, fmtCompact, fmtDateFull, fmtDateShort, fmtHour, fmtNum } from './utils/formatters.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getLevel(count, maxCount) {
  if (!count || count <= 0) return 0;
  if (maxCount <= 4) return Math.min(4, count);
  const ratio = count / maxCount;
  if (ratio <= 0.18) return 1;
  if (ratio <= 0.42) return 2;
  if (ratio <= 0.72) return 3;
  return 4;
}

function getDayNote(day, avgActive) {
  if (day.count === 0) return 'Silent day — zero recorded contributions.';
  if (day.count >= Math.max(12, avgActive * 2.5)) return 'Heavy surge day. Serious shipping energy.';
  if (day.count >= Math.max(5, avgActive * 1.25)) return 'Above-average output day.';
  return 'Kept the graph alive.';
}

function renderHeroAndProfile(data) {
  const { profile, totals, archetype, meta } = data;
  const privatePct = totals.contributions > 0
    ? Math.round((totals.restrictedContributions / totals.contributions) * 100)
    : 0;

  document.getElementById('hero-eyebrow-text').textContent = `Annual Activity Archive / ${meta.year} / ${meta.timezone}`;
  document.getElementById('hero-lead').textContent =
    `${fmtNum(totals.contributions)} contributions across ${totals.activeDays} active days for @${profile.login}. ` +
    `${totals.silentDays} silent days, ${fmtNum(data.loc.additions)} lines added, and ${fmtNum(data.loc.deletions)} removed. ` +
    `Private repository totals are included with private identities anonymized.`;

  const avatar = document.getElementById('profile-avatar');
  if (avatar && profile.avatarUrl) avatar.src = profile.avatarUrl;
  document.getElementById('profile-name').textContent = profile.name || profile.login;
  document.getElementById('profile-handle').textContent = `@${profile.login}`;

  document.getElementById('archetype-tag').textContent = archetype.tag;
  document.getElementById('archetype-title').textContent = archetype.title;
  document.getElementById('archetype-desc').textContent = archetype.description;

  document.getElementById('stat-followers').textContent = fmtNum(profile.followers);
  document.getElementById('stat-repos-active').textContent = fmtNum(totals.activeRepos2026);
  document.getElementById('stat-private-share').textContent = `${privatePct}%`;

  const generatedDate = meta.generatedAt ? meta.generatedAt.slice(0, 10) : '2026';
  document.getElementById('meta-updated').textContent = `Snapshot ${generatedDate}`;
  document.getElementById('footer-generated').textContent =
    `Source: GitHub GraphQL API via gh CLI | Generated ${generatedDate} | ${meta.timezone}`;
}

function renderKPIs(data) {
  const { totals, streaks, extremes, loc } = data;
  const grid = document.getElementById('kpi-grid');
  if (!grid) return;

  const kpis = [
    {
      label: 'Total Contributions',
      icon: 'activity',
      value: fmtNum(totals.contributions),
      accent: 'accent-emerald',
      sub: `${fmtNum(totals.restrictedContributions)} private + ${fmtNum(totals.contributions - totals.restrictedContributions)} public`,
    },
    {
      label: 'Active vs. Silent Days',
      icon: 'calendar-check',
      value: `${totals.activeDays} / ${totals.silentDays}`,
      accent: 'accent-blue',
      sub: `${totals.activeRate}% active across ${totals.totalDays} days`,
    },
    {
      label: 'Longest Streak',
      icon: 'flame',
      value: `${streaks.longestStreak.length} days`,
      accent: 'accent-emerald',
      sub: `${fmtDateShort(streaks.longestStreak.start)} - ${fmtDateShort(streaks.longestStreak.end)}`,
    },
    {
      label: 'Highest Single Day',
      icon: 'trending-up',
      value: fmtNum(extremes.peakDay.count),
      accent: 'accent-amber',
      sub: `${fmtDateShort(extremes.peakDay.date)} (${extremes.peakDay.commits || 0} parsed commits)`,
    },
    {
      label: 'Lines Added',
      icon: 'plus-square',
      value: `+${fmtCompact(loc.additions)}`,
      accent: 'accent-emerald',
      sub: `${fmtNum(loc.additions)} exact lines across default branches`,
    },
    {
      label: 'Lines Deleted',
      icon: 'minus-square',
      value: `-${fmtCompact(loc.deletions)}`,
      accent: 'accent-rose',
      sub: `Net ${loc.net >= 0 ? '+' : ''}${fmtNum(loc.net)} lines (ratio ${loc.deletionRatio})`,
    },
    {
      label: 'Pull Requests & Issues',
      icon: 'git-pull-request',
      value: `${fmtNum(totals.pullRequests)} / ${fmtNum(totals.issues)}`,
      accent: '',
      sub: `${fmtNum(totals.reviews)} code reviews, ${fmtNum(totals.repositoriesCreated)} repos created`,
    },
    {
      label: 'Longest Silent Gap',
      icon: 'moon',
      value: `${streaks.longestSilentGap.length} days`,
      accent: 'accent-rose',
      sub: `${fmtDateShort(streaks.longestSilentGap.start)} - ${fmtDateShort(streaks.longestSilentGap.end)}`,
    },
  ];

  grid.innerHTML = kpis
    .map(
      (k) => `
      <div class="glass-card kpi-card">
        <div class="kpi-head">
          <span>${escapeHtml(k.label)}</span>
          <i data-lucide="${k.icon}" class="kpi-icon"></i>
        </div>
        <div class="kpi-value ${k.accent}">${escapeHtml(k.value)}</div>
        <div class="kpi-sub">${escapeHtml(k.sub)}</div>
      </div>`
    )
    .join('');
}

function renderHeatmap(data) {
  const monthsEl = document.getElementById('heatmap-months');
  const gridEl = document.getElementById('heatmap-grid');
  const inspectorEl = document.getElementById('day-inspector');
  const summaryEl = document.getElementById('heatmap-summary');
  const tooltipEl = document.getElementById('heat-tooltip');
  if (!gridEl || !monthsEl || !inspectorEl) return;

  const days = data.daily;
  const maxCount = Math.max(1, ...days.map((d) => d.count));
  const avgActive = data.totals.avgPerActiveDay || 1;
  const heavyThreshold = Math.max(8, Math.round(avgActive * 1.5));

  summaryEl.textContent = `${data.totals.activeDays} active days / ${data.totals.silentDays} silent days / avg ${avgActive} per active day`;

  // Pad leading weekdays so Jan 1 lands on its real weekday row (0 = Sun ... 6 = Sat)
  const firstWeekday = days[0].weekday;
  const padded = [];
  for (let i = 0; i < firstWeekday; i++) padded.push(null);
  for (const d of days) padded.push(d);

  // Month label columns
  const totalCols = Math.ceil(padded.length / 7);
  const monthLabels = Array(totalCols).fill('');
  let prevMonth = -1;
  for (let col = 0; col < totalCols; col++) {
    const sample = padded.slice(col * 7, col * 7 + 7).find((d) => d !== null);
    if (sample && sample.month !== prevMonth) {
      monthLabels[col] = MONTHS[sample.month];
      prevMonth = sample.month;
    }
  }
  monthsEl.style.gridTemplateColumns = `repeat(${totalCols}, 14px)`;
  monthsEl.innerHTML = monthLabels.map((lbl) => `<span>${lbl}</span>`).join('');

  let selectedDate = data.extremes.peakDay.date;

  function renderInspector(day) {
    if (!day) return;
    inspectorEl.innerHTML = `
      <div>
        <div class="inspector-date">${escapeHtml(fmtDateFull(day.date))}</div>
        <div class="inspector-note">${escapeHtml(getDayNote(day, avgActive))}</div>
      </div>
      <div class="inspector-stats">
        <div class="inspector-metric">
          <span class="inspector-metric-label">Contributions</span>
          <span class="inspector-metric-value" style="color: ${day.count > 0 ? '#57cc70' : 'var(--text-secondary)'};">${fmtNum(day.count)}</span>
        </div>
        <div class="inspector-metric">
          <span class="inspector-metric-label">Parsed Commits</span>
          <span class="inspector-metric-value">${fmtNum(day.commits)}</span>
        </div>
        <div class="inspector-metric">
          <span class="inspector-metric-label">Lines Added</span>
          <span class="inspector-metric-value loc-add">+${fmtNum(day.additions)}</span>
        </div>
        <div class="inspector-metric">
          <span class="inspector-metric-label">Lines Deleted</span>
          <span class="inspector-metric-value loc-del">-${fmtNum(day.deletions)}</span>
        </div>
      </div>
    `;
  }

  function renderCells(filter = 'all') {
    gridEl.innerHTML = padded
      .map((d) => {
        if (!d) return '<div class="heat-cell empty" aria-hidden="true"></div>';
        const level = getLevel(d.count, maxCount);
        let dimmed = false;
        if (filter === 'active') dimmed = d.count === 0;
        else if (filter === 'silent') dimmed = d.count > 0;
        else if (filter === 'heavy') dimmed = d.count < heavyThreshold;

        const cls = ['heat-cell'];
        if (d.date === selectedDate) cls.push('selected');
        return `<button type="button" class="${cls.join(' ')}" data-date="${d.date}" data-level="${level}" style="${dimmed ? 'opacity: 0.14;' : ''}" aria-label="${d.date}: ${d.count} contributions"></button>`;
      })
      .join('');
  }

  renderCells('all');
  renderInspector(days.find((d) => d.date === selectedDate) || days[0]);

  gridEl.addEventListener('click', (e) => {
    const cell = e.target.closest('.heat-cell[data-date]');
    if (!cell) return;
    selectedDate = cell.dataset.date;
    gridEl.querySelectorAll('.heat-cell.selected').forEach((c) => c.classList.remove('selected'));
    cell.classList.add('selected');
    const day = days.find((d) => d.date === selectedDate);
    renderInspector(day);
  });

  gridEl.addEventListener('pointerover', (e) => {
    const cell = e.target.closest('.heat-cell[data-date]');
    if (!cell || !tooltipEl) return;
    const day = days.find((d) => d.date === cell.dataset.date);
    if (!day) return;
    tooltipEl.textContent = `${day.date}  |  ${day.count} contrib  |  +${day.additions} / -${day.deletions}`;
    tooltipEl.classList.add('visible');
  });

  gridEl.addEventListener('pointermove', (e) => {
    if (!tooltipEl || !tooltipEl.classList.contains('visible')) return;
    const tipWidth = tooltipEl.offsetWidth || 240;
    const x = Math.max(12, Math.min(window.innerWidth - tipWidth - 16, e.clientX + 14));
    const y = Math.max(12, e.clientY - 38);
    tooltipEl.style.left = `${x}px`;
    tooltipEl.style.top = `${y}px`;
  });

  gridEl.addEventListener('pointerleave', () => {
    if (tooltipEl) tooltipEl.classList.remove('visible');
  });

  document.querySelectorAll('[data-cal-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-cal-filter]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderCells(btn.dataset.calFilter);
    });
  });
}

function plural(n, word) {
  return `${fmtNum(n)} ${word}${n === 1 ? '' : 's'}`;
}

function renderStreaksAndHighlights(data) {
  const { extremes, streaks } = data;

  document.getElementById('highlight-strip').innerHTML = `
    <div class="glass-card highlight-card">
      <div class="highlight-label">Busiest Month</div>
      <div class="highlight-value">${escapeHtml(extremes.busiestMonth.label)}</div>
      <div class="highlight-meta">${plural(extremes.busiestMonth.contributions, 'contribution')} across ${plural(extremes.busiestMonth.activeDays, 'active day')}</div>
    </div>
    <div class="glass-card highlight-card">
      <div class="highlight-label">Quietest Month</div>
      <div class="highlight-value">${escapeHtml(extremes.quietestMonth.label)}</div>
      <div class="highlight-meta">${plural(extremes.quietestMonth.contributions, 'contribution')} (${plural(extremes.quietestMonth.silentDays, 'silent day')})</div>
    </div>
    <div class="glass-card highlight-card">
      <div class="highlight-label">Peak Hour (IST)</div>
      <div class="highlight-value">${escapeHtml(fmtHour(extremes.peakHour.hour))}</div>
      <div class="highlight-meta">${plural(extremes.peakHour.commits, 'parsed commit')} during this hour</div>
    </div>
  `;

  document.getElementById('active-streaks-list').innerHTML = streaks.topStreaks
    .map(
      (s) => `
      <div class="streak-item">
        <div>
          <div class="streak-dates">${fmtDateShort(s.start)} — ${fmtDateShort(s.end)}</div>
          <div class="streak-meta">${fmtNum(s.totalContributions)} contributions during streak</div>
        </div>
        <div class="streak-len active">${s.length}d</div>
      </div>`
    )
    .join('');

  document.getElementById('silent-gaps-list').innerHTML = streaks.topSilentGaps
    .map(
      (g) => `
      <div class="streak-item">
        <div>
          <div class="streak-dates">${fmtDateShort(g.start)} — ${fmtDateShort(g.end)}</div>
          <div class="streak-meta">Zero recorded contributions</div>
        </div>
        <div class="streak-len silent">${g.length}d</div>
      </div>`
    )
    .join('');

  document.getElementById('top-days-list').innerHTML = extremes.topDays
    .map(
      (d, idx) => `
      <div class="streak-item">
        <div>
          <div class="streak-dates">#${idx + 1}  ${escapeHtml(fmtDateFull(d.date))}</div>
          <div class="streak-meta">${fmtNum(d.commits)} parsed commits | +${fmtNum(d.additions)} / -${fmtNum(d.deletions)} lines</div>
        </div>
        <div class="streak-len active">${fmtNum(d.count)}</div>
      </div>`
    )
    .join('');
}

function renderReposAndLanguages(data) {
  document.getElementById('late-night-pill').textContent = `Night share ${data.timeOfDay.lateNightShare}%`;
  document.getElementById('weekend-share-pill').textContent = `Weekend ${data.extremes.weekendShare}%`;
  document.getElementById('loc-ratio-pill').textContent = `Churn ratio ${data.loc.deletionRatio}`;
  document.getElementById('loc-avg-pill').textContent = `Avg ${fmtNum(data.loc.avgPerCommit)} lines/commit`;
  document.getElementById('msg-len-pill').textContent = `Avg ${data.commitHabits.avgMessageLength} chars`;

  const repoListEl = document.getElementById('repo-list');
  function drawRepos(filter = 'all') {
    const filtered = data.repos.filter((r) => {
      if (filter === 'public') return !r.isPrivate;
      if (filter === 'private') return r.isPrivate;
      return true;
    });
    if (!filtered.length) {
      repoListEl.innerHTML = '<div class="panel-subtitle">No repositories match this filter.</div>';
      return;
    }
    repoListEl.innerHTML = filtered
      .slice(0, 12)
      .map((r) => {
        const nameEl = r.url
          ? `<a href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer" class="repo-name">${escapeHtml(r.name)}</a>`
          : `<span class="repo-name">${escapeHtml(r.name)}</span>`;
        const badge = r.isPrivate ? '<span class="repo-badge">Private</span>' : (r.isFork ? '<span class="repo-badge">Fork</span>' : '');
        return `
          <div class="repo-row">
            <div style="min-width: 0;">
              <div class="repo-name-line">
                <span class="repo-lang-dot" style="background: ${escapeHtml(r.languageColor)};"></span>
                ${nameEl}
                ${badge}
              </div>
              <div class="repo-desc">${escapeHtml(r.description || r.language)}</div>
            </div>
            <div class="repo-loc">
              <span class="loc-add">+${fmtCompact(r.additions)}</span> / <span class="loc-del">-${fmtCompact(r.deletions)}</span>
            </div>
            <div class="repo-commits">${fmtNum(r.commits)} commits</div>
          </div>`;
      })
      .join('');
  }
  drawRepos('all');

  document.querySelectorAll('[data-repo-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-repo-filter]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      drawRepos(btn.dataset.repoFilter);
    });
  });

  // Languages
  const stripEl = document.getElementById('lang-strip');
  const langListEl = document.getElementById('lang-list');
  stripEl.innerHTML = data.languages
    .slice(0, 8)
    .map((l) => `<div class="lang-strip-seg" style="width: ${Math.max(2, l.share)}%; background: ${escapeHtml(l.color)};" title="${escapeHtml(l.name)}: ${l.share}%"></div>`)
    .join('');

  langListEl.innerHTML = data.languages
    .slice(0, 8)
    .map(
      (l) => `
      <div class="lang-item">
        <div class="lang-left">
          <span class="repo-lang-dot" style="background: ${escapeHtml(l.color)};"></span>
          <span>${escapeHtml(l.name)}</span>
        </div>
        <div class="lang-right">${l.share}% (${l.repos} repos)</div>
      </div>`
    )
    .join('');

  // Organizations
  const orgGrid = document.getElementById('org-grid');
  const orgPill = document.getElementById('orgs-count-pill');
  const orgs = data.organizations || [];
  if (orgPill) orgPill.textContent = `${orgs.length} ${orgs.length === 1 ? 'org' : 'orgs'}`;
  if (orgGrid) {
    if (!orgs.length) {
      orgGrid.innerHTML = '<div class="panel-subtitle">No organizations found for this account.</div>';
    } else {
      orgGrid.innerHTML = orgs
        .map((o) => {
          const topLinks = (o.topPublicRepos || [])
            .map((r) => `<a href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer" class="org-repo-link">${escapeHtml(r.name)}</a>`)
            .join('');
          const langs = (o.topLanguages || []).join(' / ') || 'Mixed';
          return `
            <article class="org-card">
              <div class="org-top">
                <img src="${escapeHtml(o.avatarUrl)}" alt="${escapeHtml(o.login)} logo" class="org-avatar">
                <div style="min-width: 0;">
                  <a href="${escapeHtml(o.url)}" target="_blank" rel="noopener noreferrer" class="org-name">${escapeHtml(o.name)}</a>
                  <div class="org-handle">@${escapeHtml(o.login)}</div>
                </div>
              </div>
              <p class="org-desc">${escapeHtml(o.description || 'GitHub organization.')}</p>
              <div class="org-stats">
                <div>
                  <div class="org-stat-val">${fmtNum(o.stars)}</div>
                  <div class="org-stat-lbl">Stars</div>
                </div>
                <div>
                  <div class="org-stat-val">${fmtNum(o.activeRepos2026)}/${fmtNum(o.totalRepos)}</div>
                  <div class="org-stat-lbl">2026 Repos</div>
                </div>
                <div>
                  <div class="org-stat-val">${fmtNum(o.commits)}</div>
                  <div class="org-stat-lbl">Commits</div>
                </div>
              </div>
              <div class="org-loc-row">
                <span>${escapeHtml(langs)}</span>
                <span><span class="loc-add">+${fmtCompact(o.additions)}</span> / <span class="loc-del">-${fmtCompact(o.deletions)}</span></span>
              </div>
              ${topLinks ? `<div class="org-repos">${topLinks}</div>` : ''}
            </article>`;
        })
        .join('');
    }
  }

  // Commit Vocabulary
  const wordCloud = document.getElementById('word-cloud');
  if (data.commitHabits.topWords?.length) {
    wordCloud.innerHTML = data.commitHabits.topWords
      .map((w) => `<span class="word-pill">${escapeHtml(w.word)}<span>${w.count}</span></span>`)
      .join('');
  } else {
    wordCloud.innerHTML = '<div class="panel-subtitle">Not enough public commit headlines to summarize.</div>';
  }

  // Shortest & Most Repeated Public Headlines
  const habitsEl = document.getElementById('headline-habits');
  const rows = [];
  for (const h of (data.commitHabits.topHeadlines || []).slice(0, 3)) {
    rows.push({ title: h.text, meta: 'Repeated public headline', badge: `${h.count}x` });
  }
  for (const s of (data.commitHabits.shortestPublicCommits || []).slice(0, 3)) {
    rows.push({ title: s, meta: 'Shortest public headline', badge: `${s.length} ch` });
  }
  habitsEl.innerHTML = rows.length
    ? rows
        .map(
          (r) => `
          <div class="streak-item">
            <div style="min-width: 0;">
              <div class="streak-dates" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">"${escapeHtml(r.title)}"</div>
              <div class="streak-meta">${escapeHtml(r.meta)}</div>
            </div>
            <div class="mono" style="font-size: 12px; color: var(--text-secondary); white-space: nowrap;">${escapeHtml(r.badge)}</div>
          </div>`
        )
        .join('')
    : '<div class="panel-subtitle">No public commit headlines available.</div>';
}

function renderRoasts(data) {
  const { headline, cards } = buildRoasts(data);
  document.getElementById('roast-headline').textContent = headline;
  document.getElementById('roast-grid').innerHTML = cards
    .map(
      (c) => `
      <article class="glass-card roast-card">
        <div class="roast-kicker">
          <span>${escapeHtml(c.category)}</span>
          <span class="roast-stat">${escapeHtml(c.stat)}</span>
        </div>
        <h3 class="roast-title">${escapeHtml(c.title)}</h3>
        <p class="roast-body">${escapeHtml(c.body)}</p>
      </article>`
    )
    .join('');
}

function initNavigationAndReveal() {
  const toggle = document.querySelector('.mobile-nav-toggle');
  const drawer = document.querySelector('.mobile-nav-drawer');
  if (toggle && drawer) {
    toggle.addEventListener('click', () => {
      const open = drawer.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    drawer.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => {
        drawer.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Reveal sections smoothly on scroll
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const revObs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
            revObs.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08 }
    );
    reveals.forEach((el) => revObs.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('in-view'));
  }

  // Deterministic ScrollSpy active nav highlight (works on fast scroll, tall sections, and anchor jumps)
  const sections = [...document.querySelectorAll('main section[id].chapter')];
  const navLinks = [...document.querySelectorAll('.side-nav .nav-link, .mobile-nav-link')];

  function setActiveNav(id) {
    navLinks.forEach((link) => {
      link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
    });
  }

  function updateScrollSpy() {
    if (!sections.length) return;
    const scrollY = window.scrollY;
    const viewHeight = window.innerHeight;
    const docHeight = document.documentElement.scrollHeight;

    // Guarantee last chapter activates at the very bottom
    if (scrollY + viewHeight >= docHeight - 24) {
      setActiveNav(sections[sections.length - 1].id);
      return;
    }

    const marker = scrollY + viewHeight * 0.34;
    let activeId = sections[0].id;
    for (const sec of sections) {
      const top = sec.getBoundingClientRect().top + scrollY;
      if (marker >= top) {
        activeId = sec.id;
      } else {
        break;
      }
    }
    setActiveNav(activeId);
  }

  let spyRaf = null;
  function scheduleSpy() {
    if (spyRaf) return;
    spyRaf = requestAnimationFrame(() => {
      updateScrollSpy();
      spyRaf = null;
    });
  }

  // Immediately highlight clicked nav links too
  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      const href = link.getAttribute('href') || '';
      if (href.startsWith('#')) setActiveNav(href.slice(1));
    });
  });

  window.addEventListener('scroll', scheduleSpy, { passive: true });
  window.addEventListener('resize', scheduleSpy, { passive: true });
  window.addEventListener('hashchange', updateScrollSpy, { passive: true });
  updateScrollSpy();
}

async function boot() {
  initGalaxy();
  initGlassSheen();
  initNavigationAndReveal();

  try {
    const res = await fetch('data/wrapped-2026.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    renderHeroAndProfile(data);
    renderKPIs(data);
    renderHeatmap(data);
    renderStreaksAndHighlights(data);
    renderReposAndLanguages(data);
    renderRoasts(data);
    renderAllCharts(data);

    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  } catch (err) {
    console.error('Failed to load wrapped-2026.json:', err);
    document.getElementById('hero-lead').textContent =
      'Unable to load data/wrapped-2026.json. Run this site over a local HTTP server (e.g., npx serve .) and verify the dataset exists.';
  }
}

document.addEventListener('DOMContentLoaded', boot);
