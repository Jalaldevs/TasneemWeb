import { defineConfig } from 'vite'
import { languages } from './js/languages.js'

const input = languages.flatMap(([lang]) => {
  const prefix = lang === 'en' ? '' : 'lang/' + lang + '/'
  return ['index.html','terms/index.html','privacy/index.html'].map(path => prefix + path)
})
export default defineConfig({build:{rollupOptions:{input}}})
