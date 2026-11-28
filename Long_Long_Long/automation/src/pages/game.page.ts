import { expect, type Page } from '@playwright/test';
import { EventBus } from '../helpers/event-bus';
import { BasePage, type RelativePoint, type RelativeRect } from './base.page';

/** Canvas-relative positions measured on build 202611250907 (analysis shots, 2026-11-28). */
const POS = {
  start: { fx: 0.5, fy: 0.8 },
  spin: { fx: 0.5, fy: 0.899 },
  betMinus: { fx: 0.297, fy: 0.899 },
  betPlus: { fx: 0.703, fy: 0.899 },
  turbo: { fx: 0.134, fy: 0.884 },
  autoSpin: { fx: 0.866, fy: 0.884 },
  menu: { fx: 0.933, fy: 0.953 },
} satisfies Record<string, RelativePoint>;

const MENU_ITEMS = { sound: 0.166, rules: 0.334, history: 0.5, paytable: 0.666, close: 0.832 } as const;
/** Menu with the Exit entry (URL with exitButton=enable or returnURL). Shared framework layout, not yet seen on 7 Dragons. */
const MENU_ITEMS_WITH_EXIT = { exit: 0.1, sound: 0.259, rules: 0.42, history: 0.58, paytable: 0.741, close: 0.901 } as const;
const MENU_ITEMS_Y = 0.912;

/** Question popup buttons. Shared framework layout, not yet seen on 7 Dragons. */
const POPUP_BUTTONS = { single: { fx: 0.5, fy: 0.545 }, no: { fx: 0.324, fy: 0.545 }, yes: { fx: 0.676, fy: 0.545 } } as const;

/** Only `close` was tapped during exploration; the options follow the shared framework layout. */
const AUTO_OPTIONS = { '5': 0.114, '10': 0.242, '25': 0.369, '50': 0.5, '100': 0.628, infinite: 0.754, close: 0.882 } as const;
const AUTO_OPTIONS_Y = 0.92;

export const REGIONS = {
  fullScreen: { x: 0, y: 0, width: 1, height: 1 },
  popup: { x: 0.1, y: 0.35, width: 0.8, height: 0.3 },
  bottomPanel: { x: 0, y: 0.77, width: 1, height: 0.2 },
  /** Mini paytable and Total Win above the reels. */
  topBoard: { x: 0, y: 0.15, width: 1, height: 0.24 },
  reels: { x: 0, y: 0.4, width: 1, height: 0.27 },
} satisfies Record<string, RelativeRect>;

export type MenuItem = keyof typeof MENU_ITEMS;
export type MenuItemWithExit = keyof typeof MENU_ITEMS_WITH_EXIT;
export type PopupButton = keyof typeof POPUP_BUTTONS;
export type AutoSpinOption = keyof typeof AUTO_OPTIONS;

/** Page object of the Long Long Long canvas game. */
export class GamePage extends BasePage {
  readonly events: EventBus;
  private idleLuminance = 0;

  constructor(page: Page) {
    super(page);
    this.events = new EventBus(page);
  }

  async open(url: string): Promise<void> {
    await this.events.install();
    await this.page.goto(url);
    await expect(this.canvas, 'Game canvas must be rendered').toBeVisible({ timeout: 30_000 });
  }

  /**
   * Taps START until the main scene reacts to the Menu button, closes the Menu again, toggles Turbo
   * twice (this disables the "fast autospin" hint that otherwise appears after 10 spin taps) and
   * records the brightness of the idle Auto button.
   */
  async enterGame(options: { exitMenu?: boolean; timeout?: number } = {}): Promise<void> {
    await expect(async () => {
      await this.tap(POS.start);
      await this.page.waitForTimeout(1_500);
      await this.openMenuAndConfirm();
    }).toPass({ timeout: options.timeout ?? 90_000, intervals: [1_000, 2_000] });
    await this.closeMenu(options.exitMenu);
    await this.toggleTurbo();
    await this.page.waitForTimeout(500);
    await this.toggleTurbo();
    await expect.poll(() => this.isTurboOn(), { message: 'Turbo must end up off' }).toBe(false);
    await this.page.waitForTimeout(1_000);
    this.idleLuminance = await this.luminanceAt(POS.autoSpin);
  }

  async tapSpin(): Promise<void> {
    await this.tap(POS.spin);
  }

  /**
   * Taps Spin until a new spin request is observed. A tap while reels are still moving is a
   * quick stop, so retrying does not send extra requests.
   */
  async spin(spinRequestCount: () => number): Promise<void> {
    const before = spinRequestCount();
    await expect(async () => {
      await this.tapSpin();
      await expect.poll(spinRequestCount, { timeout: 1_500 }).toBeGreaterThan(before);
    }).toPass({ timeout: 30_000, intervals: [500, 1_000] });
  }

  /**
   * Waits until the side buttons are back: Turbo, -, + and Auto are HIDDEN while the reels spin and
   * during a win presentation. The centre of the Auto button is sampled (independent of the bet).
   * After a winning spin the game stays in the presentation until Spin is tapped (observation L1),
   * so use collectWin() there.
   */
  async waitUntilIdle(timeout = 60_000, stableMs = 2_000): Promise<void> {
    expect(this.idleLuminance, 'enterGame() must run before waitUntilIdle()').toBeGreaterThan(0);
    let shownSince = 0;
    await expect
      .poll(
        async () => {
          const shown = await this.sideButtonsShown();
          if (!shown) shownSince = 0;
          else if (!shownSince) shownSince = Date.now();
          return shown && Date.now() - shownSince >= stableMs;
        },
        { message: 'Side buttons must be shown again', timeout, intervals: [300] },
      )
      .toBe(true);
  }

  async sideButtonsShown(): Promise<boolean> {
    return Math.abs((await this.luminanceAt(POS.autoSpin)) - this.idleLuminance) <= this.idleLuminance * 0.2;
  }

  /** Ends a win presentation (the tap does not send a spin) and waits for the idle screen. */
  async collectWin(): Promise<void> {
    await this.tapSpin();
    await this.waitUntilIdle(30_000);
  }

  async increaseBet(times = 1): Promise<void> {
    for (let i = 0; i < times; i++) {
      await this.tap(POS.betPlus);
      await this.page.waitForTimeout(300);
    }
  }

  async decreaseBet(times = 1): Promise<void> {
    for (let i = 0; i < times; i++) {
      await this.tap(POS.betMinus);
      await this.page.waitForTimeout(300);
    }
  }

  async toggleTurbo(): Promise<void> {
    await this.tap(POS.turbo);
  }

  async isTurboOn(): Promise<boolean> {
    return this.page.evaluate(() => Boolean((globalThis as any).isTurbo));
  }

  async openAutoPanel(): Promise<void> {
    await this.tap(POS.autoSpin);
    await this.page.waitForTimeout(1_000);
  }

  async chooseAutoOption(option: AutoSpinOption): Promise<void> {
    await this.tap({ fx: AUTO_OPTIONS[option], fy: AUTO_OPTIONS_Y });
  }

  async startAutoSpin(option: AutoSpinOption): Promise<void> {
    await this.openAutoPanel();
    await this.chooseAutoOption(option);
  }

  /** While auto spin runs the spin button becomes the Stop button. */
  async stopAutoSpin(): Promise<void> {
    await this.tapSpin();
  }

  async tapMenuButton(): Promise<void> {
    await this.tap(POS.menu);
  }

  /** Opens the Menu and waits for the game to report it (bonusing icon disabled). */
  async openMenuAndConfirm(timeout = 3_000): Promise<void> {
    const before = (await this.events.iconStates()).length;
    await this.tapMenuButton();
    await expect
      .poll(async () => (await this.events.iconStates()).slice(before).includes(false), { timeout, message: 'Menu must open' })
      .toBe(true);
    await this.page.waitForTimeout(800);
  }

  async tapMenuItem(item: MenuItem): Promise<void> {
    await this.tap({ fx: MENU_ITEMS[item], fy: MENU_ITEMS_Y });
  }

  async tapExitMenuItem(item: MenuItemWithExit): Promise<void> {
    await this.tap({ fx: MENU_ITEMS_WITH_EXIT[item], fy: MENU_ITEMS_Y });
  }

  /** Opens the Menu and taps one item. The Menu stays open behind HTML pages. */
  async chooseMenuItem(item: MenuItem): Promise<void> {
    await this.openMenuAndConfirm();
    await this.tapMenuItem(item);
  }

  async closeMenu(exitMenu = false): Promise<void> {
    await (exitMenu ? this.tapExitMenuItem('close') : this.tapMenuItem('close'));
    await expect.poll(async () => (await this.events.iconStates()).at(-1), { message: 'Menu must close' }).toBe(true);
    await this.page.waitForTimeout(800);
  }

  async tapPopupButton(button: PopupButton): Promise<void> {
    await this.tap(POPUP_BUTTONS[button]);
  }

  /** Master volume of the Howler audio engine: 1 = sound on, 0 = muted by the Sound menu item. */
  async soundVolume(): Promise<number> {
    return this.page.evaluate(() => (window as any).Howler.volume());
  }

  async regionClip(region: keyof typeof REGIONS) {
    return this.clipOf(REGIONS[region]);
  }
}
