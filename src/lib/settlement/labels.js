/**
 * Plain words for a payment's settlement state, for alerts and the roster.
 *
 * `direct` reads as the outcome rather than a state: the customer paid the
 * bank's paybill, so the money was in the bank from the first second.
 */
const LABELS = {
  direct: 'Paid straight into Equity',
  pending: 'Owed to the bank',
  queued: 'Queued',
  settling: 'On its way to the bank',
  settled: 'In the bank',
  failed: 'Failed, will retry',
  skipped: 'Skipped',
  na: 'Not applicable',
};

export function settlementLabel(state) {
  if (!state) return 'not started';
  return LABELS[state] || state;
}
