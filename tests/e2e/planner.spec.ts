import { test, expect } from '@playwright/test';

/**
 * E2E Flow 1:
 * Load the sample trip, verify Day 1 has stops, see travel-time chips.
 */
test('sample trip loads with stops and travel time chips', async ({ page }) => {
  await page.goto('/#/');

  // Load sample trip
  await page.getByRole('button', { name: /sample trip/i }).click();

  // The planner should show day columns
  await expect(page.getByText('Lisbon highlights')).toBeVisible();

  // Travel time chip should appear between stops (EstimateBadge)
  await expect(page.getByText(/estimated/i).first()).toBeVisible();
});

/**
 * E2E Flow 2:
 * Open a share link and confirm it shows read-only view (no drag handles).
 */
test('share link renders read-only view', async ({ page }) => {
  // First load the sample trip and generate a share link
  await page.goto('/#/');
  await page.getByRole('button', { name: /sample trip/i }).click();

  // Navigate to Export tab
  await page.getByRole('button', { name: /Export/i }).click();

  // Generate share link
  await page.getByRole('button', { name: /generate share link/i }).click();

  // Get the share URL from the input
  const shareInput = page.locator('input[aria-label="Share URL"]');
  await expect(shareInput).toBeVisible();
  const shareUrl = await shareInput.inputValue();

  expect(shareUrl).toContain('#/share/');

  // Navigate to the share URL
  await page.goto(shareUrl);

  // Should show read-only label
  await expect(page.getByText(/read-only/i).first()).toBeVisible();

  // Should NOT have drag handles
  const dragHandles = page.locator('button[aria-label^="Reorder"]');
  await expect(dragHandles).toHaveCount(0);

  // Should show Copy share link button
  await expect(page.getByRole('button', { name: /copy share link/i })).toBeVisible();
});

/**
 * E2E Flow 3:
 * Export JSON, then import it back and verify trip name is preserved.
 */
test('JSON export and import round-trip', async ({ page }) => {
  await page.goto('/#/');
  await page.getByRole('button', { name: /sample trip/i }).click();

  // Go to Export tab
  await page.getByRole('button', { name: /Export/i }).click();

  // Set up download listener
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /download json/i }).click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toMatch(/\.json$/);

  // Save to temp file and re-import
  const path = await download.path();
  expect(path).toBeTruthy();

  // Click import JSON label (which wraps the file input)
  const fileInput = page.locator('input[type="file"][accept*="json"]');
  await fileInput.setInputFiles(path!);

  // Import preview should appear
  await expect(page.getByText(/preview/i)).toBeVisible();
  await expect(page.getByText(/Portugal long weekend/i)).toBeVisible();

  // Confirm import
  await page.getByRole('button', { name: /confirm import/i }).click();

  // Trip name should still be visible in the header area
  await expect(page.getByText(/Portugal long weekend/i).first()).toBeVisible();
});
