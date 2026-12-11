import { ptBR } from '@clube/i18n';
import { expect, test } from '@playwright/test';

test('the home screen shows the student and teacher entrances, fitting the screen', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Clube da Harmonia');

  const student = page.getByRole('button', { name: ptBR.home.studentButton });
  const teacher = page.getByRole('button', { name: ptBR.home.teacherButton });
  await expect(student).toBeVisible();
  await expect(teacher).toBeVisible();

  // responsive: nothing scrolls sideways
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
