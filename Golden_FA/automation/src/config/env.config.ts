/**
 * Environment configuration. Values come from process env with safe QA defaults.
 * No credentials are needed: the QA build logs in a guest test account automatically.
 */
export const envConfig = {
  gameUrl: process.env.GAME_URL ?? 'https://play-qa.hoyou.xyz/gen3/sGoldenFa/202611160824/',
  /** WebSocket endpoint of the slot server (from central-config.json). */
  wsUrlPattern: /wsslot[-a-z]*\.hoyou\.xyz\/s/,
  livePayoutSpins: Number(process.env.LIVE_PAYOUT_SPINS ?? 30),
  freeRoundLaunchUrl: process.env.FREEROUND_LAUNCH_URL ?? '',
  gameCode: 'sGoldenFa',
  buildVersion: '202611160824',
};
