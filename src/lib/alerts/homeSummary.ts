type Input = {
  /** The bell's count (`useUnreadAlerts`): the server's total, null until loaded. */
  unreadAlerts: number | null;
  overview: { declining: number; stopped_logging: number } | null;
};

/**
 * The two numbers in the home page's hero. Both are server totals: the panels
 * under the hero show a few rows each, and counting those rows said "5 unread
 * alerts" while the bell and the Alerts page said 21.
 */
export function homeSummary({ unreadAlerts, overview }: Input): { attention: number | null; alerts: number | null; allClear: boolean } {
  const attention = overview === null ? null : overview.declining + overview.stopped_logging;
  return { attention, alerts: unreadAlerts, allClear: attention === 0 && unreadAlerts === 0 };
}
