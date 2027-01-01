import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const OUT_PATH = join(ROOT, 'data', 'wrapped-2026.json');

const YEAR = 2026;
const FROM = `${YEAR}-01-01T00:00:00Z`;
const TO = `${YEAR}-12-31T23:59:59Z`;
const TZ_OFFSET_MINUTES = 330; // IST (UTC+05:30)
const TZ_LABEL = 'IST (UTC+05:30)';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'into', 'your', 'are', 'was',
  'were', 'have', 'has', 'had', 'not', 'but', 'all', 'can', 'will', 'use', 'using',
  'used', 'add', 'added', 'update', 'updated', 'fix', 'fixed', 'feat', 'chore', 'docs',
  'style', 'refactor', 'test', 'perf', 'build', 'ci', 'new', 'file', 'files', 'code',
  'via', 'more', 'less', 'also', 'some', 'when', 'where', 'what', 'which', 'out', 'off',
  'now', 'set', 'get', 'run', 'api', 'app', 'src', 'com', 'http', 'https', 'true', 'false'
]);

function ghGraphQL(query, variables = {}) {
  const args = ['api', 'graphql', '--input', '-'];
  const payload = JSON.stringify({ query, variables });
  const raw = execFileSync('gh', args, {
    input: payload,
    encoding: 'utf8',
    maxBuffer: 25 * 1024 * 1024,
  });
  const json = JSON.parse(raw);
  if (json.errors && !json.data) {
    throw new Error(json.errors.map((e) => e.message).join('; '));
  }
  return json.data;
}

function toLocalDateParts(isoString) {
  const dt = new Date(isoString);
  const shifted = new Date(dt.getTime() + TZ_OFFSET_MINUTES * 60 * 1000);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth(); // 0-11
  const day = shifted.getUTCDate();
  const weekday = shifted.getUTCDay(); // 0-6 (Sun-Sat)
  const hour = shifted.getUTCHours(); // 0-23
  const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return { year, month, day, weekday, hour, dateStr };
}

function getAllDatesOfYear(year) {
  const dates = [];
  const d = new Date(Date.UTC(year, 0, 1));
  while (d.getUTCFullYear() === year) {
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    dates.push(`${year}-${m}-${day}`);
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return dates;
}

function main() {
  console.log('Fetching GitHub profile and 2026 contribution calendar...');

  const summaryQuery = `
    query($from: DateTime!, $to: DateTime!) {
      viewer {
        id
        login
        name
        bio
        avatarUrl
        url
        createdAt
        followers { totalCount }
        following { totalCount }
        organizations(first: 50) {
          totalCount
          nodes {
            login
            name
            description
            url
            avatarUrl
            repositories(first: 100, orderBy: { field: PUSHED_AT, direction: DESC }) {
              totalCount
              nodes {
                nameWithOwner
                name
                description
                isPrivate
                isFork
                url
                pushedAt
                stargazerCount
                forkCount
                primaryLanguage { name color }
                languages(first: 8, orderBy: { field: SIZE, direction: DESC }) {
                  edges {
                    size
                    node { name color }
                  }
                }
                defaultBranchRef { name }
              }
            }
          }
        }
        repositories(first: 100, ownerAffiliations: [OWNER, COLLABORATOR], orderBy: { field: PUSHED_AT, direction: DESC }) {
          totalCount
          nodes {
            nameWithOwner
            name
            description
            isPrivate
            isFork
            url
            pushedAt
            stargazerCount
            forkCount
            primaryLanguage { name color }
            languages(first: 8, orderBy: { field: SIZE, direction: DESC }) {
              edges {
                size
                node { name color }
              }
            }
            defaultBranchRef { name }
          }
        }
        contributionsCollection(from: $from, to: $to) {
          totalCommitContributions
          totalIssueContributions
          totalPullRequestContributions
          totalPullRequestReviewContributions
          totalRepositoryContributions
          restrictedContributionsCount
          hasAnyRestrictedContributions
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
                weekday
              }
            }
          }
          commitContributionsByRepository(maxRepositories: 100) {
            contributions { totalCount }
            repository {
              nameWithOwner
              name
              description
              isPrivate
              isFork
              url
              pushedAt
              stargazerCount
              forkCount
              primaryLanguage { name color }
              languages(first: 8, orderBy: { field: SIZE, direction: DESC }) {
                edges {
                  size
                  node { name color }
                }
              }
              defaultBranchRef { name }
            }
          }
        }
      }
    }
  `;

  const data = ghGraphQL(summaryQuery, { from: FROM, to: TO });
  const viewer = data.viewer;
  const col = viewer.contributionsCollection;

  // Merge repos contributed to in 2026 + repos pushed in 2026
  const repoMap = new Map();
  const addRepo = (repo, contribCount = 0) => {
    if (!repo || !repo.nameWithOwner) return;
    const existing = repoMap.get(repo.nameWithOwner);
    if (!existing) {
      repoMap.set(repo.nameWithOwner, {
        ...repo,
        graphqlContributions: contribCount,
      });
    } else if (contribCount > existing.graphqlContributions) {
      existing.graphqlContributions = contribCount;
    }
  };

  for (const item of col.commitContributionsByRepository || []) {
    addRepo(item.repository, item.contributions?.totalCount || 0);
  }
  for (const repo of viewer.repositories?.nodes || []) {
    const pushedYear = repo.pushedAt ? new Date(repo.pushedAt).getUTCFullYear() : 0;
    if (pushedYear >= YEAR) {
      addRepo(repo, 0);
    }
  }
  const orgNodes = viewer.organizations?.nodes || [];
  const orgIndex = new Map();
  for (const org of orgNodes) {
    orgIndex.set(org.login.toLowerCase(), {
      login: org.login,
      name: org.name || org.login,
      description: (org.description || '').trim(),
      url: org.url,
      avatarUrl: org.avatarUrl,
      totalRepos: org.repositories?.totalCount || 0,
      publicRepos: 0,
      privateRepos: 0,
      activeRepos2026: 0,
      stars: 0,
      forks: 0,
      commits: 0,
      additions: 0,
      deletions: 0,
      languages: new Map(),
      topPublicRepos: [],
    });
    for (const repo of org.repositories?.nodes || []) {
      const entry = orgIndex.get(org.login.toLowerCase());
      if (repo.isPrivate) entry.privateRepos += 1;
      else {
        entry.publicRepos += 1;
        entry.stars += repo.stargazerCount || 0;
        entry.forks += repo.forkCount || 0;
      }
      if (repo.primaryLanguage?.name) {
        entry.languages.set(
          repo.primaryLanguage.name,
          (entry.languages.get(repo.primaryLanguage.name) || 0) + 1
        );
      }
      const pushedYear = repo.pushedAt ? new Date(repo.pushedAt).getUTCFullYear() : 0;
      if (pushedYear >= YEAR) {
        addRepo(repo, 0);
      }
    }
  }

  console.log(`Found ${repoMap.size} candidate repositories active in ${YEAR}. Fetching commit stats...`);

  const commitQuery = `
    query($owner: String!, $name: String!, $since: GitTimestamp!, $until: GitTimestamp!, $authorId: ID!, $after: String) {
      repository(owner: $owner, name: $name) {
        defaultBranchRef {
          target {
            ... on Commit {
              history(first: 100, since: $since, until: $until, author: { id: $authorId }, after: $after) {
                pageInfo { hasNextPage endCursor }
                nodes {
                  oid
                  committedDate
                  additions
                  deletions
                  changedFilesIfAvailable
                  messageHeadline
                  parents(first: 2) { totalCount }
                }
              }
            }
          }
        }
      }
    }
  `;

  const seenOids = new Set();
  const allCommits = []; // aggregated metadata (no private messages!)
  const publicHeadlines = [];
  const languageBytes = new Map(); // name -> { bytes, color, repos: Set }
  const repoStats = [];

  let privateIndex = 0;

  for (const repo of repoMap.values()) {
    const [owner, name] = repo.nameWithOwner.split('/');
    const displayLabel = repo.isPrivate
      ? `Private Repository ${String(++privateIndex).padStart(2, '0')}`
      : repo.name;

    let commits = [];
    if (repo.defaultBranchRef?.name) {
      let after = null;
      let page = 0;
      const maxPages = 10; // up to 1000 commits per repo
      while (page < maxPages) {
        try {
          const res = ghGraphQL(commitQuery, {
            owner,
            name,
            since: FROM,
            until: TO,
            authorId: viewer.id,
            after,
          });
          const hist = res?.repository?.defaultBranchRef?.target?.history;
          if (!hist || !hist.nodes?.length) break;
          commits.push(...hist.nodes);
          if (!hist.pageInfo?.hasNextPage) break;
          after = hist.pageInfo.endCursor;
          page++;
        } catch (err) {
          console.warn(`  Skipping ${displayLabel} (${err.message.split('\n')[0]})`);
          break;
        }
      }
    }

    let repoAdditions = 0;
    let repoDeletions = 0;
    let repoFilesChanged = 0;
    let repoNonMergeCommits = 0;
    const repoDailySet = new Set();

    for (const c of commits) {
      if (!c || seenOids.has(c.oid)) continue;
      seenOids.add(c.oid);

      const isMerge = (c.parents?.totalCount || 0) > 1;
      const additions = isMerge ? 0 : (c.additions || 0);
      const deletions = isMerge ? 0 : (c.deletions || 0);
      const filesChanged = isMerge ? 0 : (c.changedFilesIfAvailable || 0);
      const local = toLocalDateParts(c.committedDate);

      if (local.year === YEAR) {
        repoDailySet.add(local.dateStr);
      }

      repoAdditions += additions;
      repoDeletions += deletions;
      repoFilesChanged += filesChanged;
      if (!isMerge) repoNonMergeCommits++;

      const headline = (c.messageHeadline || '').trim();
      allCommits.push({
        date: local.dateStr,
        month: local.month,
        weekday: local.weekday,
        hour: local.hour,
        year: local.year,
        additions,
        deletions,
        filesChanged,
        isMerge,
        isPrivate: repo.isPrivate,
        messageLength: headline.length,
      });

      if (!repo.isPrivate && !isMerge && headline) {
        publicHeadlines.push(headline);
      }
    }

    // Track languages for repos with activity in 2026
    const hasActivity = repoNonMergeCommits > 0 || repo.graphqlContributions > 0;
    if (hasActivity && repo.languages?.edges?.length) {
      for (const edge of repo.languages.edges) {
        const langName = edge.node?.name;
        const langColor = edge.node?.color || '#8b949e';
        const size = edge.size || 0;
        if (!langName || size <= 0) continue;
        if (!languageBytes.has(langName)) {
          languageBytes.set(langName, { name: langName, color: langColor, bytes: 0, repos: 0 });
        }
        const entry = languageBytes.get(langName);
        entry.bytes += size;
        entry.repos += 1;
      }
    }

    if (hasActivity) {
      const ownerKey = (owner || '').toLowerCase();
      if (orgIndex.has(ownerKey)) {
        const orgEntry = orgIndex.get(ownerKey);
        orgEntry.activeRepos2026 += 1;
        orgEntry.commits += repoNonMergeCommits || repo.graphqlContributions;
        orgEntry.additions += repoAdditions;
        orgEntry.deletions += repoDeletions;
        if (!repo.isPrivate) {
          orgEntry.topPublicRepos.push({
            name: repo.name,
            url: repo.url,
            stars: repo.stargazerCount || 0,
            commits: repoNonMergeCommits || repo.graphqlContributions,
            language: repo.primaryLanguage?.name || 'Other',
            languageColor: repo.primaryLanguage?.color || '#6e7681',
          });
        }
      }
      repoStats.push({
        name: displayLabel,
        fullName: repo.isPrivate ? displayLabel : repo.nameWithOwner,
        url: repo.isPrivate ? null : repo.url,
        description: repo.isPrivate ? 'Private repository (details anonymized for public view).' : (repo.description || ''),
        isPrivate: repo.isPrivate,
        isFork: Boolean(repo.isFork),
        language: repo.primaryLanguage?.name || 'Other',
        languageColor: repo.primaryLanguage?.color || '#6e7681',
        stars: repo.isPrivate ? 0 : (repo.stargazerCount || 0),
        forks: repo.isPrivate ? 0 : (repo.forkCount || 0),
        commits: repoNonMergeCommits || repo.graphqlContributions,
        graphqlContributions: repo.graphqlContributions,
        additions: repoAdditions,
        deletions: repoDeletions,
        net: repoAdditions - repoDeletions,
        filesChanged: repoFilesChanged,
        activeDays: repoDailySet.size,
      });
    }
  }

  // Filter commits strictly to 2026 in local timezone for hourly/weekday/LOC views
  const commits2026 = allCommits.filter((c) => c.year === YEAR && !c.isMerge);

  // Build daily 365-day array from GraphQL contributionCalendar
  const calendarMap = new Map();
  for (const week of col.contributionCalendar?.weeks || []) {
    for (const day of week.contributionDays || []) {
      calendarMap.set(day.date, day.contributionCount);
    }
  }

  const dailyLocMap = new Map();
  for (const c of commits2026) {
    if (!dailyLocMap.has(c.date)) {
      dailyLocMap.set(c.date, { additions: 0, deletions: 0, commits: 0 });
    }
    const entry = dailyLocMap.get(c.date);
    entry.additions += c.additions;
    entry.deletions += c.deletions;
    entry.commits += 1;
  }

  const allDates = getAllDatesOfYear(YEAR);
  const daily = allDates.map((dateStr, idx) => {
    const dt = new Date(`${dateStr}T12:00:00Z`);
    const weekday = dt.getUTCDay();
    const month = dt.getUTCMonth();
    const count = calendarMap.get(dateStr) || 0;
    const loc = dailyLocMap.get(dateStr) || { additions: 0, deletions: 0, commits: 0 };
    return {
      date: dateStr,
      dayOfYear: idx + 1,
      month,
      weekday,
      count,
      commits: loc.commits,
      additions: loc.additions,
      deletions: loc.deletions,
    };
  });

  // Streaks & Silent Gaps
  const activeStreaks = [];
  const silentGaps = [];
  let curActive = null;
  let curSilent = null;

  for (const d of daily) {
    if (d.count > 0) {
      if (curSilent) {
        silentGaps.push(curSilent);
        curSilent = null;
      }
      if (!curActive) {
        curActive = { start: d.date, end: d.date, length: 1, totalContributions: d.count };
      } else {
        curActive.end = d.date;
        curActive.length++;
        curActive.totalContributions += d.count;
      }
    } else {
      if (curActive) {
        activeStreaks.push(curActive);
        curActive = null;
      }
      if (!curSilent) {
        curSilent = { start: d.date, end: d.date, length: 1 };
      } else {
        curSilent.end = d.date;
        curSilent.length++;
      }
    }
  }
  if (curActive) activeStreaks.push(curActive);
  if (curSilent) silentGaps.push(curSilent);

  activeStreaks.sort((a, b) => b.length - a.length || b.totalContributions - a.totalContributions);
  silentGaps.sort((a, b) => b.length - a.length);

  // Current streak (ending on Dec 31 or Dec 30)
  let currentStreak = 0;
  for (let i = daily.length - 1; i >= 0; i--) {
    if (daily[i].count > 0) currentStreak++;
    else if (i === daily.length - 1) continue;
    else break;
  }

  // Monthly & Quarterly rollups
  const monthly = MONTHS.map((label, m) => {
    const days = daily.filter((d) => d.month === m);
    const contributions = days.reduce((s, d) => s + d.count, 0);
    const activeDays = days.filter((d) => d.count > 0).length;
    const silentDays = days.length - activeDays;
    const additions = days.reduce((s, d) => s + d.additions, 0);
    const deletions = days.reduce((s, d) => s + d.deletions, 0);
    const commits = days.reduce((s, d) => s + d.commits, 0);
    const peak = days.reduce((best, d) => (d.count > best.count ? d : best), days[0]);
    return {
      index: m,
      label,
      days: days.length,
      contributions,
      activeDays,
      silentDays,
      commits,
      additions,
      deletions,
      net: additions - deletions,
      peakDay: peak ? { date: peak.date, count: peak.count } : null,
    };
  });

  const quarterly = [0, 1, 2, 3].map((q) => {
    const slice = monthly.slice(q * 3, q * 3 + 3);
    return {
      label: `Q${q + 1}`,
      contributions: slice.reduce((s, m) => s + m.contributions, 0),
      activeDays: slice.reduce((s, m) => s + m.activeDays, 0),
      silentDays: slice.reduce((s, m) => s + m.silentDays, 0),
      additions: slice.reduce((s, m) => s + m.additions, 0),
      deletions: slice.reduce((s, m) => s + m.deletions, 0),
    };
  });

  // Weekday & Hourly & Punchcard (7x24)
  const weekdays = WEEKDAYS.map((label, idx) => {
    const days = daily.filter((d) => d.weekday === idx);
    const contributions = days.reduce((s, d) => s + d.count, 0);
    const activeDays = days.filter((d) => d.count > 0).length;
    return {
      index: idx,
      label,
      short: WEEKDAYS_SHORT[idx],
      contributions,
      avgContributions: days.length ? Number((contributions / days.length).toFixed(2)) : 0,
      activeDays,
      totalDays: days.length,
    };
  });

  const hourly = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: `${String(hour).padStart(2, '0')}:00`,
    commits: 0,
    additions: 0,
    deletions: 0,
  }));

  const punchcard = Array.from({ length: 7 }, () => Array(24).fill(0));
  for (const c of commits2026) {
    hourly[c.hour].commits += 1;
    hourly[c.hour].additions += c.additions;
    hourly[c.hour].deletions += c.deletions;
    punchcard[c.weekday][c.hour] += 1;
  }

  const totalTimedCommits = commits2026.length;
  const lateNightCommits = commits2026.filter((c) => c.hour >= 22 || c.hour < 4).length;
  const earlyBirdCommits = commits2026.filter((c) => c.hour >= 5 && c.hour < 9).length;
  const workdayCommits = commits2026.filter((c) => c.hour >= 9 && c.hour < 18).length;
  const eveningCommits = commits2026.filter((c) => c.hour >= 18 && c.hour < 22).length;

  const weekdayContrib = daily.filter((d) => d.weekday >= 1 && d.weekday <= 5).reduce((s, d) => s + d.count, 0);
  const weekendContrib = daily.filter((d) => d.weekday === 0 || d.weekday === 6).reduce((s, d) => s + d.count, 0);

  // Extremes
  const totalContributions = col.contributionCalendar?.totalContributions || daily.reduce((s, d) => s + d.count, 0);
  const activeDaysCount = daily.filter((d) => d.count > 0).length;
  const silentDaysCount = daily.length - activeDaysCount;
  const peakDay = [...daily].sort((a, b) => b.count - a.count)[0];
  const topDays = [...daily].filter((d) => d.count > 0).sort((a, b) => b.count - a.count).slice(0, 5);
  const busiestMonth = [...monthly].sort((a, b) => b.contributions - a.contributions)[0];
  const quietestMonth = [...monthly].sort((a, b) => a.contributions - b.contributions)[0];
  const busiestWeekday = [...weekdays].sort((a, b) => b.contributions - a.contributions)[0];
  const quietestWeekday = [...weekdays].sort((a, b) => a.contributions - b.contributions)[0];
  const peakHour = [...hourly].sort((a, b) => b.commits - a.commits)[0];

  // LOC stats
  const totalAdditions = commits2026.reduce((s, c) => s + c.additions, 0);
  const totalDeletions = commits2026.reduce((s, c) => s + c.deletions, 0);
  const totalFilesChanged = commits2026.reduce((s, c) => s + c.filesChanged, 0);
  const netLines = totalAdditions - totalDeletions;
  const churnRatio = totalAdditions > 0 ? Number((totalDeletions / totalAdditions).toFixed(2)) : 0;

  const sizeBuckets = {
    tiny: 0,    // <= 10 lines
    small: 0,   // 11-50
    medium: 0,  // 51-200
    large: 0,   // 201-1000
    massive: 0, // > 1000
  };
  let largestCommit = { date: null, additions: 0, deletions: 0, total: 0, filesChanged: 0 };

  for (const c of commits2026) {
    const total = c.additions + c.deletions;
    if (total <= 10) sizeBuckets.tiny++;
    else if (total <= 50) sizeBuckets.small++;
    else if (total <= 200) sizeBuckets.medium++;
    else if (total <= 1000) sizeBuckets.large++;
    else sizeBuckets.massive++;

    if (total > largestCommit.total) {
      largestCommit = {
        date: c.date,
        additions: c.additions,
        deletions: c.deletions,
        total,
        filesChanged: c.filesChanged,
      };
    }
  }

  // Commit message habits (lengths from all commits, verbatim text ONLY from public repos)
  const msgLengths = commits2026.map((c) => c.messageLength).filter((n) => n > 0).sort((a, b) => a - b);
  const avgMsgLen = msgLengths.length
    ? Number((msgLengths.reduce((s, n) => s + n, 0) / msgLengths.length).toFixed(1))
    : 0;
  const medianMsgLen = msgLengths.length ? msgLengths[Math.floor(msgLengths.length / 2)] : 0;

  const headlineCounts = new Map();
  const wordCounts = new Map();
  for (const raw of publicHeadlines) {
    const normalized = raw.toLowerCase().trim();
    headlineCounts.set(normalized, (headlineCounts.get(normalized) || 0) + 1);
    const words = normalized
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !STOP_WORDS.has(w) && !/^\d+$/.test(w));
    for (const w of words) {
      wordCounts.set(w, (wordCounts.get(w) || 0) + 1);
    }
  }

  const topHeadlines = [...headlineCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([text, count]) => ({ text, count }));

  const shortestPublicCommits = [...new Set(publicHeadlines)]
    .filter((h) => h.length > 0 && h.length <= 24)
    .sort((a, b) => a.length - b.length)
    .slice(0, 6);

  const topWords = [...wordCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 18)
    .map(([word, count]) => ({ word, count }));

  const totalLangBytes = [...languageBytes.values()].reduce((s, l) => s + l.bytes, 0);
  const languages = [...languageBytes.values()]
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, 10)
    .map((l) => ({
      name: l.name,
      color: l.color,
      bytes: l.bytes,
      repos: l.repos,
      share: totalLangBytes > 0 ? Number(((l.bytes / totalLangBytes) * 100).toFixed(1)) : 0,
    }));

  const sortedRepos = [...repoStats].sort((a, b) => (b.commits + b.graphqlContributions) - (a.commits + a.graphqlContributions));
  const publicRepoCount = repoStats.filter((r) => !r.isPrivate).length;
  const privateRepoCount = repoStats.filter((r) => r.isPrivate).length;

  // Compute Archetype
  const lateNightPct = totalTimedCommits ? Math.round((lateNightCommits / totalTimedCommits) * 100) : 0;
  const weekendPct = totalContributions ? Math.round((weekendContrib / totalContributions) * 100) : 0;
  let archetype = { title: 'Steady Builder', tag: 'CONSISTENCY', description: 'Balanced shipping cadence across the year with deliberate bursts.' };
  if (lateNightPct >= 30) {
    archetype = {
      title: 'Midnight Operator',
      tag: 'NOCTURNAL',
      description: `${lateNightPct}% of timed commits landed between 22:00 and 04:00 ${TZ_LABEL}. Daylight is optional.`,
    };
  } else if ((activeStreaks[0]?.length || 0) >= 45) {
    archetype = {
      title: 'Streak Architect',
      tag: 'RELENTLESS',
      description: `Locked in a ${activeStreaks[0].length}-day unbroken run in ${YEAR}. Missed days were personal offenses.`,
    };
  } else if (weekendPct >= 32) {
    archetype = {
      title: 'Weekend Tactician',
      tag: 'OFF-HOURS',
      description: `${weekendPct}% of contributions happened on Saturdays and Sundays while normal people rested.`,
    };
  } else if (churnRatio >= 0.65) {
    archetype = {
      title: 'Refactor Surgeon',
      tag: 'PRUNING',
      description: `Deleted ${totalDeletions.toLocaleString()} lines against ${totalAdditions.toLocaleString()} added. Writing less code is still winning.`,
    };
  } else if (activeDaysCount >= 220) {
    archetype = {
      title: 'Daily Shipper',
      tag: 'HIGH CADENCE',
      description: `Active on ${activeDaysCount} out of ${daily.length} days. Almost treated the contribution graph like a pulse monitor.`,
    };
  }

  const output = {
    meta: {
      year: YEAR,
      generatedAt: new Date().toISOString(),
      timezone: TZ_LABEL,
      includesPrivateStats: true,
      privateReposAnonymized: true,
    },
    profile: {
      login: viewer.login,
      name: viewer.name || viewer.login,
      bio: viewer.bio || '',
      avatarUrl: viewer.avatarUrl,
      url: viewer.url,
      createdAt: viewer.createdAt,
      followers: viewer.followers?.totalCount || 0,
      following: viewer.following?.totalCount || 0,
      totalOwnedRepos: viewer.repositories?.totalCount || 0,
    },
    totals: {
      contributions: totalContributions,
      commits: col.totalCommitContributions || 0,
      timedCommitsParsed: totalTimedCommits,
      pullRequests: col.totalPullRequestContributions || 0,
      issues: col.totalIssueContributions || 0,
      reviews: col.totalPullRequestReviewContributions || 0,
      repositoriesCreated: col.totalRepositoryContributions || 0,
      restrictedContributions: col.restrictedContributionsCount || 0,
      activeDays: activeDaysCount,
      silentDays: silentDaysCount,
      totalDays: daily.length,
      activeRate: Number(((activeDaysCount / daily.length) * 100).toFixed(1)),
      avgPerActiveDay: activeDaysCount ? Number((totalContributions / activeDaysCount).toFixed(1)) : 0,
      avgPerCalendarDay: Number((totalContributions / daily.length).toFixed(1)),
      activeRepos2026: repoStats.length,
      publicReposActive: publicRepoCount,
      privateReposActive: privateRepoCount,
      organizationsCount: orgIndex.size,
    },
    archetype,
    streaks: {
      longestStreak: activeStreaks[0] || { start: null, end: null, length: 0, totalContributions: 0 },
      currentStreak,
      topStreaks: activeStreaks.slice(0, 4),
      longestSilentGap: silentGaps[0] || { start: null, end: null, length: 0 },
      topSilentGaps: silentGaps.slice(0, 4),
    },
    extremes: {
      peakDay,
      topDays,
      busiestMonth,
      quietestMonth,
      busiestWeekday,
      quietestWeekday,
      peakHour,
      weekdayContributions: weekdayContrib,
      weekendContributions: weekendContrib,
      weekendShare: weekendPct,
    },
    loc: {
      additions: totalAdditions,
      deletions: totalDeletions,
      net: netLines,
      totalChurn: totalAdditions + totalDeletions,
      deletionRatio: churnRatio,
      filesChanged: totalFilesChanged,
      avgPerCommit: totalTimedCommits ? Math.round((totalAdditions + totalDeletions) / totalTimedCommits) : 0,
      largestCommit,
      sizeBuckets,
    },
    timeOfDay: {
      lateNightCommits,
      lateNightShare: lateNightPct,
      earlyBirdCommits,
      workdayCommits,
      eveningCommits,
      hourly,
      weekdays,
      punchcard,
    },
    commitHabits: {
      publicMessagesAnalyzed: publicHeadlines.length,
      avgMessageLength: avgMsgLen,
      medianMessageLength: medianMsgLen,
      topHeadlines,
      shortestPublicCommits,
      topWords,
    },
    monthly,
    quarterly,
    languages,
    organizations: [...orgIndex.values()]
      .map((o) => ({
        login: o.login,
        name: o.name,
        description: o.description,
        url: o.url,
        avatarUrl: o.avatarUrl,
        totalRepos: o.totalRepos,
        publicRepos: o.publicRepos,
        privateRepos: o.privateRepos,
        activeRepos2026: o.activeRepos2026,
        stars: o.stars,
        forks: o.forks,
        commits: o.commits,
        additions: o.additions,
        deletions: o.deletions,
        topLanguages: [...o.languages.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([name]) => name),
        topPublicRepos: o.topPublicRepos
          .sort((a, b) => b.stars - a.stars || b.commits - a.commits)
          .slice(0, 3),
      }))
      .sort((a, b) => b.stars - a.stars || b.commits - a.commits),
    repos: sortedRepos.slice(0, 18),
    daily,
  };

  mkdirSync(dirname(OUT_PATH), { recursive: true });
  writeFileSync(OUT_PATH, JSON.stringify(output, null, 2), 'utf8');

  console.log(`\nSaved ${OUT_PATH}`);
  console.log(`  Total contributions : ${totalContributions}`);
  console.log(`  Private (restricted): ${col.restrictedContributionsCount}`);
  console.log(`  Active / Silent days: ${activeDaysCount} / ${silentDaysCount}`);
  console.log(`  Longest streak      : ${output.streaks.longestStreak.length} days`);
  console.log(`  Longest silent gap  : ${output.streaks.longestSilentGap.length} days`);
  console.log(`  Peak day            : ${peakDay.date} (${peakDay.count})`);
  console.log(`  Parsed commits      : ${totalTimedCommits}`);
  console.log(`  LOC (+ / - / net)   : +${totalAdditions} / -${totalDeletions} / ${netLines}`);
  console.log(`  Active repos (2026) : ${repoStats.length} (${publicRepoCount} public, ${privateRepoCount} private anonymized)`);
}

main();
