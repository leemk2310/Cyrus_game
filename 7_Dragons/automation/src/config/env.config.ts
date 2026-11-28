/**
 * Environment configuration. Values come from process env with safe QA defaults.
 * No credentials are needed: the QA build logs in a new guest test account on every load.
 */
export const envConfig = {
  gameUrl: process.env.GAME_URL ?? 'https://play-qa.hoyou.xyz/gen3/s7Dragons/202611190928/',
  /** WebSocket endpoint of the slot server. */
  wsUrlPattern: /wsslot[-a-z]*\.hoyou\.xyz\/s/,
  /** Real spins collected by the live payout test (TC data: N >= 150). */
  livePayoutSpins: Number(process.env.LIVE_PAYOUT_SPINS ?? 150),
  /** Max real spins used to hunt a live Free Games trigger. 0 = test skipped. */
  liveFeatureHuntSpins: Number(process.env.LIVE_FG_HUNT_SPINS ?? 0),
  gameCode: 's7Dragons',
  buildVersion: '202611190928',
};
