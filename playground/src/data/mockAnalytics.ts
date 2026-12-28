import type { TableRowBase } from '../../../src'

/** One synthetic analytics row for the playground heatmap demo. */
export interface AnalyticsRow extends TableRowBase {
  team: string
  region: string
  sessions: number
  signups: number
  conversions: number
  bounces: number
  newVisitors: number
}

function percent(part: number, whole: number): number {
  return whole > 0 ? Math.round((part / whole) * 100) : 0
}

export function conversionShare(row: AnalyticsRow): number {
  return percent(row.conversions, row.sessions)
}

export function bounceShare(row: AnalyticsRow): number {
  return percent(row.bounces, row.sessions)
}

export function newVisitorShare(row: AnalyticsRow): number {
  return percent(row.newVisitors, row.sessions)
}

interface SeedRow {
  team: string
  region: string
  sessions: number
  signups: number
  conversionPct: number
  bouncePct: number
  newPct: number
}

const SEED_ROWS: readonly SeedRow[] = [
  { team: 'Team North', region: 'North', sessions: 420, signups: 38, conversionPct: 12, bouncePct: 78, newPct: 25 },
  { team: 'Team North', region: 'East', sessions: 380, signups: 24, conversionPct: 28, bouncePct: 64, newPct: 40 },
  { team: 'Team North', region: 'West', sessions: 510, signups: 52, conversionPct: 45, bouncePct: 52, newPct: 55 },
  { team: 'Team South', region: 'South', sessions: 470, signups: 45, conversionPct: 64, bouncePct: 41, newPct: 70 },
  { team: 'Team South', region: 'West', sessions: 330, signups: 21, conversionPct: 82, bouncePct: 22, newPct: 85 },
  { team: 'Team East', region: 'East', sessions: 290, signups: 19, conversionPct: 18, bouncePct: 88, newPct: 30 },
  { team: 'Team East', region: 'North', sessions: 610, signups: 67, conversionPct: 37, bouncePct: 73, newPct: 48 },
  { team: 'Team West', region: 'West', sessions: 540, signups: 58, conversionPct: 56, bouncePct: 59, newPct: 62 },
  { team: 'Team West', region: 'South', sessions: 360, signups: 30, conversionPct: 73, bouncePct: 34, newPct: 76 },
  { team: 'Team Cedar', region: 'North', sessions: 450, signups: 49, conversionPct: 91, bouncePct: 12, newPct: 91 },
  { team: 'Team Cedar', region: 'East', sessions: 410, signups: 35, conversionPct: 22, bouncePct: 84, newPct: 18 },
  { team: 'Team Maple', region: 'South', sessions: 390, signups: 28, conversionPct: 49, bouncePct: 47, newPct: 51 },
  { team: 'Team Maple', region: 'West', sessions: 520, signups: 61, conversionPct: 66, bouncePct: 39, newPct: 66 },
  { team: 'Team Harbor', region: 'North', sessions: 480, signups: 50, conversionPct: 33, bouncePct: 68, newPct: 37 },
  { team: 'Team Harbor', region: 'East', sessions: 350, signups: 26, conversionPct: 77, bouncePct: 28, newPct: 79 },
  { team: 'Team Summit', region: 'South', sessions: 560, signups: 64, conversionPct: 8, bouncePct: 92, newPct: 12 },
  { team: 'Team Summit', region: 'West', sessions: 430, signups: 39, conversionPct: 41, bouncePct: 57, newPct: 44 },
  { team: 'Team Grove', region: 'North', sessions: 400, signups: 33, conversionPct: 59, bouncePct: 44, newPct: 58 },
  { team: 'Team Grove', region: 'South', sessions: 370, signups: 27, conversionPct: 86, bouncePct: 18, newPct: 86 },
]

export const analyticsRows: readonly AnalyticsRow[] = SEED_ROWS.map(
  (seed, index) => ({
    key: `analytics-${String(index + 1).padStart(2, '0')}`,
    team: seed.team,
    region: seed.region,
    sessions: seed.sessions,
    signups: seed.signups,
    conversions: Math.round((seed.sessions * seed.conversionPct) / 100),
    bounces: Math.round((seed.sessions * seed.bouncePct) / 100),
    newVisitors: Math.round((seed.sessions * seed.newPct) / 100),
  }),
)

/** Aggregates any subset of rows into a pinned summary row. */
export function analyticsTotal(rows: readonly AnalyticsRow[]): AnalyticsRow {
  const sum = (pick: (row: AnalyticsRow) => number): number =>
    rows.reduce((total, row) => total + pick(row), 0)

  return {
    key: 'analytics-total',
    isTotal: true,
    team: 'Total',
    region: 'All regions',
    sessions: sum((row) => row.sessions),
    signups: sum((row) => row.signups),
    conversions: sum((row) => row.conversions),
    bounces: sum((row) => row.bounces),
    newVisitors: sum((row) => row.newVisitors),
  }
}

export const analyticsInitialTotal: AnalyticsRow = analyticsTotal(analyticsRows)

export function blankAnalyticsRow(key: string): AnalyticsRow {
  return {
    key,
    team: '',
    region: '',
    sessions: 0,
    signups: 0,
    conversions: 0,
    bounces: 0,
    newVisitors: 0,
  }
}
