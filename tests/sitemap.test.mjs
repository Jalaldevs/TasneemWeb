import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { generateSitemap } from '../scripts/generate-sitemap.mjs'

test('sitemap discovers public HTML including new product pages and excludes private routes', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'tasneem-sitemap-'))
  try {
    for (const page of [
      'index.html', 'privacy/index.html', 'lang/es/index.html',
      'products/new & featured/index.html', 'login/index.html',
      'cart/checkout/index.html', 'admin/index.html', 'api/docs/index.html'
    ]) {
      const file = join(directory, page)
      await mkdir(join(file, '..'), { recursive: true })
      await writeFile(file, '<!doctype html>')
    }

    const pages = await generateSitemap(directory)
    const sitemap = await readFile(join(directory, 'sitemap.xml'), 'utf8')

    assert.deepEqual(pages, [
      '/', '/lang/es/', '/privacy/', '/products/new%20%26%20featured/'
    ])
    assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>/)
    assert.match(sitemap, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/)
    assert.match(sitemap, /<loc>https:\/\/tasneem\.store\/products\/new%20%26%20featured\/<\/loc>/)
    assert.doesNotMatch(sitemap, /\/(?:login|cart|admin|api)(?:\/|<)/)
    assert.match(sitemap, /<\/urlset>\n$/)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
