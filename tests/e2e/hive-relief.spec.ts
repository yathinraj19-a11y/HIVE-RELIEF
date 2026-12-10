import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('HIVE RELIEF End-to-End & Accessibility Suite', () => {
  test('landing page loads cleanly and passes axe accessibility checks', async ({ page }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: /Coordinate Disaster Relief at Swarm Speed/i })
    ).toBeVisible();
    await expect(page.getByRole('link', { name: /Open Command Center/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Citizen SOS Portal/i })).toBeVisible();

    const axeResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();
    const seriousOrCritical = axeResults.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical'
    );
    expect(seriousOrCritical).toEqual([]);
  });

  test('command center loads, toggles accessible table view, opens Explain drawer, and passes axe', async ({
    page,
  }) => {
    await page.goto('/command-center');
    await expect(page.getByTestId('agent-card-weather')).toBeVisible();
    await expect(page.getByTestId('agent-card-orchestrator')).toBeVisible();
    await expect(page.getByLabel(/Disaster Time-Machine timeline scrubber/i)).toBeVisible();

    // Toggle Table View alternative to map
    await page.getByRole('button', { name: /Table View/i }).click();
    await expect(
      page.getByText(/Accessible Sector Telemetry Table/i)
    ).toBeVisible();

    // Open Explainability Drawer
    await page.getByRole('button', { name: /Explain this/i }).first().click();
    await expect(
      page.getByRole('dialog', { name: /Agent Decision Explanation/i })
    ).toBeVisible();
    await page.getByRole('button', { name: /Close explanation drawer/i }).click();

    const axeResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .exclude('.leaflet-container')
      .analyze();
    const seriousOrCritical = axeResults.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical'
    );
    expect(seriousOrCritical).toEqual([]);
  });

  test('Run Demo executes scripted disaster story to completion', async ({ page }) => {
    await page.goto('/command-center');
    await page.getByRole('button', { name: /Run Demo/i }).first().click();

    await expect(page.getByText(/AUTO-DEMO: 1\/6/i)).toBeVisible({ timeout: 5000 });
    // Wait for step 6 completion (banner disappears after 11.8s)
    await expect(page.getByText(/AUTO-DEMO:/i)).toBeHidden({ timeout: 18000 });
  });

  test('Citizen SOS submission appears in the Command Center dashboard', async ({ page }) => {
    await page.goto('/sos');

    await page.getByLabel(/Your Name/i).fill('E2E Priya Nair');
    await page.getByLabel(/Phone Number/i).fill('+91 98450 55667');
    await page.getByLabel(/Situation Details/i).fill('Terrace rescue required immediately');
    await page.getByRole('button', { name: /SEND EMERGENCY SOS/i }).click();

    const status = page.getByRole('status').filter({ hasText: /SOS-\d+ submitted/i });
    await expect(status).toBeVisible();
    const statusText = await status.textContent();
    const match = statusText?.match(/SOS-\d+/);
    expect(match).toBeTruthy();
    const sosId = match ? match[0] : '';

    // Navigate via navbar link (client-side routing preserves Zustand state)
    await page.getByRole('link', { name: 'Command', exact: true }).click();
    await expect(page).toHaveURL(/\/command-center/);
    await expect(page.getByText(new RegExp(sosId)).first()).toBeVisible();
  });

  test('mobile viewport (375px) has no horizontal scroll across all 8 pages', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    const routes = [
      '/',
      '/command-center',
      '/sos',
      '/inventory',
      '/fleet',
      '/analytics',
      '/simulator',
      '/agents',
    ];

    for (const route of routes) {
      await page.goto(route);
      await page.waitForLoadState('domcontentloaded');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow, `Horizontal overflow detected on ${route} at 375px`).toBe(false);
    }

    // Verify Command Center mobile bottom-sheet tabs work cleanly at 375px
    await page.goto('/command-center');
    await page.getByRole('button', { name: 'agents', exact: true }).click();
    await expect(page.getByTestId('agent-card-weather')).toBeVisible();
  });
});

