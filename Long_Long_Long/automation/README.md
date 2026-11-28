# Long Long Long — Automation (Playwright + TypeScript)

TC: [../TC_LONGLONGLONG.md](../TC_LONGLONGLONG.md). Cùng cấu trúc với `7_Dragons/automation` (xem README ở đó).

```bash
npm ci
npx playwright install chromium
npm run typecheck
npm test            # @mock
npm run test:live   # @live: server QA thật
npm run progress    # theo dõi lượt đang chạy (log ghi vào ../evidence/runs/)
```

Lưu ý riêng: sau ván thắng game đứng ở màn chiếu thắng tới khi bấm Spin (quan sát L1), nên test dùng `collectWin()`.
Nhận biết hết ván dựa vào việc các nút phụ hiện lại (`waitUntilIdle`).
