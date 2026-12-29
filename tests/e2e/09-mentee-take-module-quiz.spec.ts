import { test, expect } from '@playwright/test';
import { uiLogin } from './helpers/auth';

test.describe('Mentee: take module quiz', () => {
    test.beforeEach(async ({ page }) => {
        await uiLogin(page, 'mentee');
    });

    test('mentee opens first quiz + submits first option', async ({ page }) => {
        await page.goto('/eaglet/assignments');
        const firstModule = page.getByRole('main').getByRole('link', { name: 'Take the quiz' }).or(page.locator('article a[href*="/quiz"]')).first();
        const has = await firstModule.isVisible({ timeout: 5_000 }).catch(() => false);
        test.skip(!has, 'No modules to take a quiz from');
        await firstModule.click();
        await expect(page.getByRole('button', { name: 'Send answers' })).toBeVisible({ timeout: 10_000 });

        // Pick first radio option per visible question
        const radios = page.locator('input[type="radio"]');
        const count = await radios.count();
        test.skip(count === 0, 'Quiz has no questions');
        const names = await radios.evaluateAll((all) => [...new Set(all.map((radio) => (radio as HTMLInputElement).name))]);
        for (const name of names) await page.locator(`input[name="${name}"]`).first().check();

        const submit = page.getByRole('button', { name: 'Send answers' }).first();
        await submit.click();
        await expect(page.getByText(/score|passed|failed|results/i).first()).toBeVisible({ timeout: 10_000 });
    });
});
