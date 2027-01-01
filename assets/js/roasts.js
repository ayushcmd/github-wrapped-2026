/**
 * Fun Bro Roast Engine
 * Generates grounded, witty, friendly roasts from ayushcmd's actual 2026 numbers.
 * Zero emojis, zero cringe filler.
 */

import { fmtDateShort, fmtHour, fmtNum } from './utils/formatters.js';

export function buildRoasts(data) {
  const t = data.totals;
  const s = data.streaks;
  const ex = data.extremes;
  const loc = data.loc;
  const tod = data.timeOfDay;
  const hab = data.commitHabits;

  const silentPct = Math.round((t.silentDays / Math.max(t.totalDays, 1)) * 100);
  const privatePct = t.contributions > 0 ? Math.round((t.restrictedContributions / t.contributions) * 100) : 0;
  const avgOnActive = t.avgPerActiveDay || 0;
  const topHeadline = hab.topHeadlines?.[0];
  const shortestCommit = hab.shortestPublicCommits?.[0];

  const headline =
    t.activeRate >= 65
      ? `${fmtNum(t.contributions)} contributions across ${t.activeDays} days — bro treated the green graph like a heartbeat monitor, yet still disappeared for ${s.longestSilentGap.length} days straight.`
      : `${fmtNum(t.contributions)} contributions in 2026, with ${t.silentDays} silent days (${silentPct}% of the year). When you show up you actually cook — we just have to wait for the sequel.`;

  const peakWeekday = new Date(`${ex.peakDay.date}T12:00:00Z`).toLocaleDateString('en-US', {
    weekday: 'long',
    timeZone: 'UTC',
  });

  const cards = [
    {
      category: 'Silent Days',
      stat: `${t.silentDays} days`,
      title: t.silentDays > 150 ? 'Part-time resident on GitHub' : 'Respectable disappearance act',
      body: `You had ${t.silentDays} zero-contribution days out of ${t.totalDays}. Your longest ghosting arc ran ${s.longestSilentGap.length} days (${fmtDateShort(s.longestSilentGap.start)} to ${fmtDateShort(s.longestSilentGap.end)}). We hope you at least drank water and went outside.`,
    },
    {
      category: 'Peak Day Spike',
      stat: `${ex.peakDay.count} in 1 day`,
      title: `Suspiciously caffeinated ${peakWeekday} energy`,
      body: `On ${fmtDateShort(ex.peakDay.date)} (${peakWeekday}) you dropped ${ex.peakDay.count} contributions in 24 hours — ${(ex.peakDay.count / Math.max(avgOnActive, 1)).toFixed(1)}x your average active day (${avgOnActive}). Either you unlocked flow state or you spammed fixes until prod stopped crying.`,
    },
    {
      category: 'Longest Streak',
      stat: `${s.longestStreak.length} days`,
      title: s.longestStreak.length >= 21 ? 'Locked in, briefly unstoppable' : 'Sprint merchant',
      body: `Your best unbroken run lasted ${s.longestStreak.length} days (${fmtDateShort(s.longestStreak.start)} to ${fmtDateShort(s.longestStreak.end)}) with ${fmtNum(s.longestStreak.totalContributions)} contributions. Proof you can commit daily when something actually annoys you enough to build it.`,
    },
    {
      category: 'Lines of Code',
      stat: `${fmtNum(loc.deletions)} deleted`,
      title: loc.deletionRatio >= 0.5 ? 'Strong delete-key conviction' : 'Write-only optimism',
      body:
        loc.deletionRatio >= 0.5
          ? `You added ${fmtNum(loc.additions)} lines and wiped out ${fmtNum(loc.deletions)} (ratio ${loc.deletionRatio}). Respect — deleting your own code is the fastest way to become a better engineer.`
          : `You added ${fmtNum(loc.additions)} lines and only deleted ${fmtNum(loc.deletions)} (ratio ${loc.deletionRatio}). Bro never saw an abstraction he didn't want to keep forever just in case.`,
    },
    {
      category: 'Clock Habits',
      stat: `${tod.lateNightShare}% late night`,
      title: tod.lateNightShare >= 25 ? 'Allergic to normal business hours' : `Peak hour: ${fmtHour(ex.peakHour.hour)}`,
      body:
        tod.lateNightShare >= 25
          ? `${tod.lateNightShare}% of your parsed commits landed between 22:00 and 04:00 IST. Peak chaos hour was ${fmtHour(ex.peakHour.hour)} with ${fmtNum(ex.peakHour.commits)} commits. Your sleep schedule is definitely undocumented.`
          : `Peak commit hour was ${fmtHour(ex.peakHour.hour)} IST (${fmtNum(ex.peakHour.commits)} commits), with ${tod.lateNightShare}% late-night pushes. Surprisingly civilized — your future self thanks you.`,
    },
    {
      category: 'Commit Messages',
      stat: `avg ${hab.avgMessageLength} chars`,
      title: shortestCommit ? `Minimalist poetry: "${shortestCommit}"` : 'Short and mysterious',
      body: topHeadline
        ? `Your most repeated public headline was "${topHeadline.text}" (${topHeadline.count}x). Average message length sits at ${hab.avgMessageLength} characters. Git blame is going to have a fun time reading your diary.`
        : `Average commit headline length sits at ${hab.avgMessageLength} characters across parsed commits. Concise enough to keep future archaeologists guessing.`,
    },
    {
      category: 'Private Mode',
      stat: `${privatePct}% private`,
      title: privatePct >= 40 ? 'Moving in silence' : 'Mostly open book',
      body: `${fmtNum(t.restrictedContributions)} of your ${fmtNum(t.contributions)} contributions (${privatePct}%) were in private repos. All counted here, none snitched on — your secret side quests stay locked down.`,
    },
    {
      category: 'Weekend Check',
      stat: `${ex.weekendShare}% weekend`,
      title: ex.weekendShare >= 28 ? 'Zero respect for Saturday' : 'Protected the weekend',
      body: `You logged ${fmtNum(ex.weekendContributions)} contributions on weekends vs. ${fmtNum(ex.weekdayContributions)} on weekdays. Busiest day overall was ${ex.busiestWeekday.label}; quietest was ${ex.quietestWeekday.label}.`,
    },
    {
      category: 'Reviews & PRs',
      stat: `${t.pullRequests} PRs / ${t.reviews} rev`,
      title: t.reviews < 5 ? 'Solo queue developer' : 'Team player status confirmed',
      body: `${t.pullRequests} pull requests, ${t.issues} issues, and ${t.reviews} code reviews in 2026. ${t.reviews < 5 ? 'Pushing straight to main builds character, I guess.' : 'Nice to see you actually reading other people’s diffs too.'}`,
    },
  ];

  return { headline, cards };
}
