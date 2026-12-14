import { test } from '@playwright/test';
import { dateAfterMonthsInJst } from '../utils';

// 「翌週」ボタンが見つからない原因を調べるための一時的な診断(Slackには投稿しない)
// リポジトリが公開のため、ログには日付とボタン周りのHTMLだけを出す(画面やページ全体は残さない)
const TOP_PAGE = 'https://www.shinjuku.eprs.jp/regasu/web/index.jsp';

test('翌週ボタンの診断', async ({ page }) => {
  test.setTimeout(5 * 60 * 1000);
  const log = (...a: unknown[]) => console.log('[diag]', ...a);
  log('limit(today+2m)=', dateAfterMonthsInJst(2));

  await page.goto(TOP_PAGE);
  await page.waitForTimeout(1000);
  await page.locator('#btn-login').click();
  await page.waitForTimeout(1000);
  await page.locator('#userId').fill(process.env.USER_ID as string);
  await page.locator('#password').fill(process.env.USER_PASSWORD as string);
  await page.locator('#btn-go').click();
  await page.waitForTimeout(1000);
  await page.locator('#bname').selectOption({ value: '1000_1030' });
  await page.locator('#purpose').selectOption({ value: '24_210' });
  const waitTable = async (prev: string | null) => {
    const t = Date.now();
    const ok = await page.waitForFunction(([sel, p]) => { const th = document.querySelector(sel); return !!th && th.textContent !== p; },
      ['#week-info thead th[scope="col"]', prev] as const, { timeout: 15000 }).then(() => true, () => false);
    log(`waitTable ok=${ok} ${Date.now() - t}ms`);
  };
  await page.locator('#btn-go').click();
  await waitTable(null);

  for (let week = 0; week < 11; week++) {
    const ths = page.locator('#week-info thead th[scope="col"]');
    const n = await ths.count();
    const texts: string[] = [];
    for (let i = 0; i < n; i++) texts.push((await ths.nth(i).innerText()).replace(/\s+/g, ' '));
    const immediate = await page.locator('#next-week').count();
    let waited = immediate;
    if (!immediate) {
      waited = await page.locator('#next-week').waitFor({ state: 'attached', timeout: 10000 }).then(() => 1, () => 0);
    }
    log(`week=${week} url=${page.url()} cols=${n} first=${texts[0]} last=${texts[n - 1]} nextWeekNow=${immediate} nextWeekAfter10s=${waited}`);
    if (!waited) {
      // ボタン周りのHTMLと画面を残す
      const related = await page.locator('xpath=//*[contains(normalize-space(.), "翌週") and not(.//*[contains(normalize-space(.), "翌週")])]').evaluateAll(els => els.map(e => (e.parentElement || e).outerHTML.slice(0, 800)));
      log('翌週-related:', JSON.stringify(related, null, 1));
      const alerts = await page.locator('.alert, .error, .message, #message, .err, [role="alert"]').allInnerTexts().catch(() => []);
      log('messages:', JSON.stringify(alerts));
      break;
    }
    const prev = n ? await ths.first().textContent() : null;
    await page.locator('#next-week').click();
    await waitTable(prev);
  }
});
