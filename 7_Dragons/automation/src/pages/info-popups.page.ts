import type { Locator, Page } from '@playwright/test';

/** Rules ("GAME RULES") popup — HTML overlay injected into #game-overlay. */
export class RulesPopup {
  readonly root: Locator;
  readonly title: Locator;
  readonly closeButton: Locator;

  constructor(page: Page) {
    this.root = page.locator('#rules');
    this.title = this.root.locator('.header-title');
    this.closeButton = this.root.locator('.close-button');
  }

  section(title: string): Locator {
    return this.root.locator('.content-title', { hasText: title });
  }

  async close(): Promise<void> {
    await this.closeButton.click();
  }
}

/** Paytable popup — values are rendered as money for the current total bet. */
export class PaytablePopup {
  readonly root: Locator;
  readonly title: Locator;
  readonly closeButton: Locator;
  readonly notes: Locator;

  constructor(page: Page) {
    this.root = page.locator('#paytable');
    this.title = this.root.locator('.header-title');
    this.closeButton = this.root.locator('.close-button');
    this.notes = this.root.locator('ul.content-text li');
  }

  payout(symbol: 'red' | 'blue' | 'green' | 'any'): Locator {
    return this.root.locator(`.symbol-container[data-symbol-name="${symbol}"]`);
  }

  async close(): Promise<void> {
    await this.closeButton.click();
  }
}

/** Bet History popup. */
export class BetHistoryPopup {
  readonly root: Locator;
  readonly title: Locator;
  readonly dateInput: Locator;
  readonly rows: Locator;
  readonly closeButton: Locator;

  constructor(page: Page) {
    this.root = page.locator('#betHistory');
    this.title = this.root.locator('header .header-title');
    this.dateInput = this.root.locator('#betDate');
    this.rows = this.root.locator('#transactionList table tbody tr');
    this.closeButton = this.root.locator('header .close-button');
  }

  columnHeader(name: string): Locator {
    return this.root.getByRole('columnheader', { name });
  }

  rowWithTicket(ticket: number | string): Locator {
    return this.rows.filter({ hasText: String(ticket) });
  }

  async close(): Promise<void> {
    await this.closeButton.click();
  }
}
