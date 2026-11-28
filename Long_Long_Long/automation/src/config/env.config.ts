/**
 * Environment configuration. Values come from process env with safe QA defaults.
 * No credentials are needed: the QA build logs in a new guest test account on every load.
 */
export const envConfig = {
  gameUrl: process.env.GAME_URL ?? 'https://play-qa.hoyou.xyz/gen3/sLongX3/202611250907/',
  /** WebSocket endpoint of the slot server. */
  wsUrlPattern: /wsslot[-a-z]*\.hoyou\.xyz\/s/,
  /** Real spins collected by the live payout test (TC data: N >= 150). */
  livePayoutSpins: Number(process.env.LIVE_PAYOUT_SPINS ?? 150),
  gameCode: 'sLongX3',
  buildVersion: '202611250907',
};
