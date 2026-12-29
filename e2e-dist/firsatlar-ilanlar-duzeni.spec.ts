import { expect, test } from '@playwright/test';

/*
  FIRSATLAR İLANLAR DÜZENİNDE (29 Aralık 2026, kullanıcı isteği)

  1280 px ve üstünde /firsatlar: solda süzgeç, ortada kompakt kartlar, sağda
  seçili fırsat. Telefonda satır kartları olduğu gibi. Derlenmiş sitede,
  gerçek (anonim) veriyle ölçülüyor; ekran görüntüleri tasarım önizlemesi
  için `test-results/dist/onizleme/` altına yazılıyor ve CI'da yükleniyor.
*/

const ONIZLEME = 'test-results/dist/onizleme';

for (const kategori of ['burslar', 'programlar', 'yarismalar']) {
  test(`masaüstü: ${kategori} listede, seçili fırsat sağda`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/firsatlar?kategori=${kategori}`);
    const panel = page.locator('section[aria-label="Seçili fırsat"]');
    await expect(panel).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('list', { name: 'Bölge' })).toBeVisible();

    /* İkinci karta basınca adres değişmiyor, sağdaki kutu o fırsatı gösteriyor. */
    const kartlar = page.locator('[id^="internship-card-"] h3 a');
    if ((await kartlar.count()) > 1) {
      const ikinci = kartlar.nth(1);
      const baslik = (await ikinci.innerText()).trim();
      await ikinci.click();
      await expect(page).toHaveURL(new RegExp(`/firsatlar\\?kategori=${kategori}`));
      await expect(panel.getByRole('heading', { level: 2 })).toHaveText(baslik);
      await kartlar.first().click();
    }
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${ONIZLEME}/firsatlar-${kategori}-1440.png` });
  });
}

test('telefon: satır kartları, sağ kutu yok, yatay taşma yok', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/firsatlar?kategori=burslar');
  await expect(page.locator('article').first()).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('section[aria-label="Seçili fırsat"]')).toHaveCount(0);
  const tasma = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(tasma).toBeLessThanOrEqual(0);
  await page.screenshot({ path: `${ONIZLEME}/firsatlar-burslar-telefon-390.png` });
});
