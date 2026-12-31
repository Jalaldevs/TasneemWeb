import { readdir, writeFile } from 'node:fs/promises'
import { join, relative, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

const origin = 'https://tasneem.store'
const excludedSegments = new Set(['login', 'cart', 'admin', 'api'])

function excluded(path) {
  return path.split('/').some(segment =>
    excludedSegments.has(segment.toLowerCase().replace(/\.html$/, '')))
}

function xmlEscape(value) {
  return value.replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'
  })[char])
}

function urlPath(file) {
  const withoutIndex = file.replace(/(^|\/)index\.html$/i, '$1')
  const path = withoutIndex === '' ? '/' : '/' + withoutIndex
  return path.split('/').map(segment => encodeURIComponent(segment)).join('/')
}

async function htmlPages(directory, root = directory) {
  const pages = []
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name)
    if (entry.isDirectory()) {
      pages.push(...await htmlPages(file, root))
    } else if (entry.isFile() && /\.html$/i.test(entry.name)) {
      const path = relative(root, file).split(sep).join('/')
      if (!excluded(path)) pages.push(urlPath(path))
    }
  }
  return pages
}

export async function generateSitemap(outputDirectory = resolve('dist')) {
  const pages = [...new Set(await htmlPages(outputDirectory))].sort()
  const urls = pages.map(path => `  <url><loc>${xmlEscape(origin + path)}</loc></url>`).join('\n')
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
  await writeFile(join(outputDirectory, 'sitemap.xml'), xml, 'utf8')
  return pages
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await generateSitemap()
}
