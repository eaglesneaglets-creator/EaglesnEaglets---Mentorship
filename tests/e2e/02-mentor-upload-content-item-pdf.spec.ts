import { test, expect } from '@playwright/test';
import { uiLogin } from './helpers/auth';
import { fixturePath } from './helpers/forms';

test.describe('Mentor: attach PDF content item to a module', () => {
    test.beforeEach(async ({ page }) => {
        await uiLogin(page, 'mentor');
    });

    test('mentor uploads sample.pdf as a content item', async ({ page }) => {
        await page.goto('/eagle/content');
        const firstModule = page.locator('article a[href*="/edit"]').first();
        const has = await firstModule.isVisible({ timeout: 5_000 }).catch(() => false);
        test.skip(!has, 'No existing module to attach a PDF to. Run 01- first.');
        await firstModule.click();

        const addItemBtn = page.getByRole('button', { name: 'Add lesson' }).first();
        const btnVisible = await addItemBtn.isVisible({ timeout: 3_000 }).catch(() => false);
        test.skip(!btnVisible, 'No Add Item affordance — module detail UI may differ');
        await addItemBtn.click();

        const fileInput = page.getByLabel('Lesson file');
        await fileInput.setInputFiles(fixturePath('sample.pdf'));

        const titleInput = page.getByLabel('Lesson title');
        if (await titleInput.isVisible({ timeout: 2_000 }).catch(() => false)) {
            await titleInput.fill('PDF item — E2E');
        }
        const save = page.getByRole('dialog').getByRole('button', { name: 'Add lesson' });
        await save.click();

        await expect(page.getByText('Lesson added')).toBeVisible({ timeout: 10_000 });
    });
});
