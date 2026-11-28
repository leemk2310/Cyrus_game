import { envConfig } from '../config/env.config';
import { MockSlotServer, TRIGGER_BOARD, type MockServerOptions } from '../mocks/mock-slot-server';
import type { GamePage } from '../pages/game.page';
import type { Page } from '@playwright/test';

/** Opens the game on a fresh mock server and enters the main scene. */
export async function openMockGame(
  page: Page,
  game: GamePage,
  options: MockServerOptions = {},
  url: string = envConfig.gameUrl,
  exitMenu = false,
): Promise<MockSlotServer> {
  const server = new MockSlotServer(options);
  await server.attach(page);
  await game.open(url);
  await game.enterGame({ exitMenu });
  return server;
}

/** Spins the trigger board, which leaves the game on the dragon selection screen. */
export async function triggerFeature(game: GamePage, server: MockSlotServer): Promise<void> {
  server.queueBoards(TRIGGER_BOARD);
  await game.spin(() => server.spinRequests().length);
}

/** The game URL with extra query parameters. */
export function gameUrlWith(params: Record<string, string>): string {
  const url = new URL(envConfig.gameUrl);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  return url.toString();
}
