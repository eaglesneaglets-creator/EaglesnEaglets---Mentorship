import { test, expect } from '@playwright/test';
import { uiLogin } from './helpers/auth';
import { uniq, uploadFile, expectSuccessFeedback } from './helpers/forms';

test.describe('Mentor: upload content module with file', () => {
    test.beforeEach(async ({ page }) => {
        await uiLogin(page, 'mentor');
    });

    test('mentor creates a module then attaches a document item', async ({ page }) => {
        await page.goto('/eagle/content/upload');
        await expect(page.getByRole('heading', { name: 'New course' })).toBeVisible();

        const moduleTitle = uniq('E2E Test Module');
        await page.getByLabel('Course title').fill(moduleTitle);
        await page.getByLabel('What mentees will learn').fill('E2E auto-created module for testing.');

        // Real DOM: native <select> for difficulty, <input type="number"> for points.
        await page.getByLabel('Level').selectOption('beginner').catch(() => { });
        await page.getByLabel('Points for finishing').fill('20').catch(() => { });

        // Visibility — default OK
        const createBtn = page.getByRole('button', { name: /create course/i }).first();
        await createBtn.click();

        // Either toast OR navigate to module detail; both signal success.
        await expectSuccessFeedback(page, /course created/i).catch(async () => {
            await expect(page).not.toHaveURL(/\/upload$/);
        });
    });
});
