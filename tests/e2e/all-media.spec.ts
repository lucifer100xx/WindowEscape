import { test } from '@playwright/test';
import { verifyAllMedia } from './fixtures/verify-all-media';
test('desktop decoder: all 28 scene video variants decode and seek',async({page})=>{
 test.setTimeout(360000); await verifyAllMedia(page);
});
