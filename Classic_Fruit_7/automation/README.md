# Classic Fruit 7 — Automation (Playwright + TypeScript)

TC: [../TC_CLASSICFRUIT7.md](../TC_CLASSICFRUIT7.md). Cùng cấu trúc với `7_Dragons/automation`.

```bash
npm ci
npx playwright install chromium
npm run typecheck
npm test            # @mock
npm run test:live   # @live: server QA thật
npm run progress    # theo dõi lượt đang chạy
```

Sau ván thắng game đứng ở màn chiếu thắng tới khi bấm Spin (C5): test dùng `finishRound()` / `skipWin()`.
