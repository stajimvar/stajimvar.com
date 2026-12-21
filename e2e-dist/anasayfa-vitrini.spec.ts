import { expect, test } from '@playwright/test';

/*
  MASAÜSTÜ ANA SAYFA VİTRİNİ (17 Aralık 2026, kullanıcı kararı)

  "/" geniş ekranda (lg+) mevsime ve akademik takvime göre değişen vitrin;
  telefonda ilan akışı olduğu gibi kalıyor. Derlenmiş sitede, gerçek
  (anonim) veriyle ölçülüyor. Ekran görüntüleri tasarım önizlemesi için
  `test-results/dist/onizleme/` altına yazılıyor ve CI'da yükleniyor.
*/

const ONIZLEME = 'test-results/dist/onizleme';

test('masaüstü: vitrin, Ana Sayfa sekmesi ve tıklanınca /staj-ilanlari', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const vitrin = page.getByTestId('anasayfa-vitrini');
  await expect(vitrin).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('#nav-tab-home')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('#nav-tab-internships')).not.toHaveAttribute('aria-current', 'page');
  await expect(vitrin.getByRole('heading', { name: 'Öne Çıkan İlanlar' })).toBeVisible();
  /* Hiçbir kartta "0 açık" yazmıyor: sıfır olan kategori çizilmiyor. */
  await expect(vitrin.getByText(/^0 açık$/)).toHaveCount(0);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${ONIZLEME}/masaustu-1440.png`, fullPage: true });

  await page.locator('#nav-tab-internships').click();
  await expect(page).toHaveURL(/\/staj-ilanlari$/);
  await expect(page.getByTestId('anasayfa-vitrini')).toHaveCount(0);

  /* Geri dönüş (17 Aralık 2026 hata): /staj-ilanlari'ndan "Ana Sayfa" tıklanınca adres / olmalı. */
  await page.locator('#nav-tab-home').click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId('anasayfa-vitrini')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('#nav-tab-home')).toHaveAttribute('aria-current', 'page');
});

/* 21 Aralık 2026 (kullanıcı isteği): vitrin telefonda da; tek sütun, yatay taşma yok; ilan akışı /staj-ilanlari'nda. */
test('telefon: ana sayfada vitrin tek sütunda, ilan akışı /staj-ilanlari', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const vitrin = page.getByTestId('anasayfa-vitrini');
  await expect(vitrin).toBeVisible({ timeout: 20_000 });
  await expect(vitrin.getByRole('heading', { name: 'Öne Çıkan İlanlar' })).toBeVisible();
  const tasma = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(tasma).toBeLessThanOrEqual(0);
  await page.screenshot({ path: `${ONIZLEME}/telefon-390.png`, fullPage: false });

  await page.goto('/staj-ilanlari');
  await page.waitForTimeout(2500);
  await expect(page.getByTestId('anasayfa-vitrini')).toHaveCount(0);
});
