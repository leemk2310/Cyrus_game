import { expect, type Page } from '@playwright/test';
import { BasePage, type RelativePoint, type RelativeRect } from './base.page';

/** Canvas-relative positions measured on build 202611160824 (mobile 374x664 and desktop 608x1080). */
const POS = {
  start: { fx: 0.5, fy: 0.881 },
  spin: { fx: 0.5, fy: 0.896 },
  betMinus: { fx: 0.297, fy: 0.899 },
  betPlus: { fx: 0.703, fy: 0.899 },
  turbo: { fx: 0.134, fy: 0.884 },
  autoSpin: { fx: 0.866, fy: 0.884 },
  menu: { fx: 0.933, fy: 0.953 },
  // Gap between balance text and bet icon: fx 0.5 hit the digits of a long balance (499,999,999.97) on live.
  infoBar: { fx: 0.62, fy: 0.798 },
  popupConfirmShort: { fx: 0.5, fy: 0.553 },
  popupConfirmTall: { fx: 0.5, fy: 0.648 },
} satisfies Record<string, RelativePoint>;

const MENU_ITEMS = { sound: 0.166, rules: 0.334, history: 0.5, paytable: 0.668, close: 0.834 } as const;
/** With exitButton=enable or returnURL the menu gets an Exit item first and 6 slots. */
const MENU_ITEMS_WITH_EXIT = { exit: 0.1, sound: 0.259, rules: 0.42, history: 0.58, paytable: 0.741, close: 0.901 } as const;
const MENU_ITEMS_Y = 0.911;

/** Question popup (Quit, Connection Error): one centred button, or No (left) + Yes (right). */
const POPUP_BUTTONS = { single: { fx: 0.5, fy: 0.545 }, no: { fx: 0.324, fy: 0.545 }, yes: { fx: 0.676, fy: 0.545 } } as const;

const AUTO_OPTIONS = { '5': 0.114, '10': 0.242, '25': 0.369, '50': 0.5, '100': 0.628, infinite: 0.754, close: 0.882 } as const;
const AUTO_OPTIONS_Y = 0.92;

/** Visual regions for screenshot assertions. */
export const REGIONS = {
  shortPopup: { x: 0.1, y: 0.4, width: 0.8, height: 0.2 },
  tallPopup: { x: 0.1, y: 0.3, width: 0.8, height: 0.4 },
  infoBar: { x: 0.02, y: 0.775, width: 0.96, height: 0.045 },
} satisfies Record<string, RelativeRect>;

export type MenuItem = keyof typeof MENU_ITEMS;
export type MenuItemWithExit = keyof typeof MENU_ITEMS_WITH_EXIT;
export type PopupButton = keyof typeof POPUP_BUTTONS;
export type AutoSpinOption = keyof typeof AUTO_OPTIONS;
export type PopupSize = 'short' | 'tall';

/** Page object of the Golden Fa canvas game (splash + main scene). */
export class GamePage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  async open(url: string): Promise<void> {
    await this.page.goto(url);
    await expect(this.canvas, 'Game canvas must be rendered').toBeVisible({ timeout: 30_000 });
  }

  /** The info bar (balance / bet) is a dark strip that only exists in the main scene. */
  async isInMainScene(): Promise<boolean> {
    return (await this.luminanceAt(POS.infoBar)) < 40;
  }

  /** Taps START until the main scene is shown (START is only active once loading finished). */
  async enterGame(): Promise<void> {
    await expect(async () => {
      if (!(await this.isInMainScene())) await this.tap(POS.start);
      expect(await this.isInMainScene(), 'Main scene must be shown after START').toBe(true);
    }).toPass({ timeout: 60_000, intervals: [1_000, 2_000] });
  }

  async tapSpin(): Promise<void> {
    await this.tap(POS.spin);
  }

  /**
   * Taps Spin until a new spin request is observed. A tap while reels are still moving is a
   * quick stop, so retrying is safe and does not send extra requests.
   */
  async spin(spinRequestCount: () => number): Promise<void> {
    const before = spinRequestCount();
    await expect(async () => {
      await this.tapSpin();
      await expect.poll(spinRequestCount, { timeout: 1_500 }).toBeGreaterThan(before);
    }).toPass({ timeout: 30_000, intervals: [500, 1_000] });
  }

  /**
   * Waits until the round is over: −/+ are dimmed (~140) while reels spin and the active one is bright (~190–217).
   * At min or max bet one of them stays dimmed, so the brighter of the two is used.
   */
  async waitUntilIdle(timeout = 60_000, stableMs = 2_000): Promise<void> {
    // Must stay enabled for stableMs: on the live server the buttons are still bright for a moment
    // after the spin request, before the reels start, and a tap in that moment is ignored.
    let enabledSince = 0;
    await expect
      .poll(
        async () => {
          // Measured: enabled 189–217 (button glow varies), disabled/spinning 139–147 → threshold in between.
          const bright = Math.max(await this.luminanceAt(POS.betPlus), await this.luminanceAt(POS.betMinus)) > 165;
          if (!bright) enabledSince = 0;
          else if (!enabledSince) enabledSince = Date.now();
          return bright && Date.now() - enabledSince >= stableMs;
        },
        { message: 'Bet buttons must be enabled again after the spin', timeout, intervals: [300] },
      )
      .toBe(true);
  }

  async increaseBet(times = 1): Promise<void> {
    for (let i = 0; i < times; i++) await this.tap(POS.betPlus);
  }

  async decreaseBet(times = 1): Promise<void> {
    for (let i = 0; i < times; i++) await this.tap(POS.betMinus);
  }

  async toggleTurbo(): Promise<void> {
    await this.tap(POS.turbo);
  }

  async isTurboOn(): Promise<boolean> {
    return this.page.evaluate(() => Boolean((globalThis as any).isTurbo));
  }

  async startAutoSpin(option: AutoSpinOption): Promise<void> {
    await this.tap(POS.autoSpin);
    await this.tap({ fx: AUTO_OPTIONS[option], fy: AUTO_OPTIONS_Y });
  }

  /** While auto spin runs the spin button becomes the Stop button. */
  async stopAutoSpin(): Promise<void> {
    await this.tapSpin();
  }

  async openMenu(): Promise<void> {
    await this.tap(POS.menu);
  }

  async chooseMenuItem(item: MenuItem): Promise<void> {
    await this.openMenu();
    await this.tap({ fx: MENU_ITEMS[item], fy: MENU_ITEMS_Y });
  }

  /** Menu item when the menu has the Exit entry (URL with exitButton=enable or returnURL). */
  async chooseMenuItemWithExit(item: MenuItemWithExit): Promise<void> {
    await this.openMenu();
    await this.tap({ fx: MENU_ITEMS_WITH_EXIT[item], fy: MENU_ITEMS_Y });
  }

  async tapPopupButton(button: PopupButton): Promise<void> {
    await this.tap(POPUP_BUTTONS[button]);
  }

  /** The primary (Yes) button of the question popup is solid orange (~243,105,10). */
  async isOrangeButtonAt(button: PopupButton): Promise<boolean> {
    const { r, g, b } = await this.colorAt(POPUP_BUTTONS[button]);
    return r > 200 && g > 70 && g < 150 && b < 60;
  }

  /** Master volume of the Howler audio engine: 1 = sound on, 0 = muted by the Sound menu item. */
  async soundVolume(): Promise<number> {
    return this.page.evaluate(() => (window as any).Howler.volume());
  }

  async confirmPopup(size: PopupSize): Promise<void> {
    await this.tap(size === 'short' ? POS.popupConfirmShort : POS.popupConfirmTall);
  }

  async popupClip(size: PopupSize) {
    return this.clipOf(size === 'short' ? REGIONS.shortPopup : REGIONS.tallPopup);
  }

  async infoBarClip() {
    return this.clipOf(REGIONS.infoBar);
  }
}
