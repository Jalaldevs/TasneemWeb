import { languageFor } from './languages.js'

const picker = document.querySelector('#language')
const storageKey = 'tasneem.language'
const current = document.documentElement.lang

function navigate(code, replace = false) {
  const path = location.pathname.replace(/^\/lang\/[a-z]{2,3}(?=\/|$)/, '') || '/'
  const url = new URL(location.href)
  url.pathname = (code === 'en' ? '' : '/lang/' + code) + path
  if (code === 'en') url.searchParams.set('lang', 'en')
  else url.searchParams.delete('lang')
  if (replace) location.replace(url)
  else location.assign(url)
}

let saved
try { saved = localStorage.getItem(storageKey) } catch { /* Private browsing */ }

// A shared translated URL always takes priority over automatic detection.
if (current === 'en' && new URLSearchParams(location.search).get('lang') !== 'en') {
  const preferred = languageFor([saved, ...(navigator.languages || [navigator.language])])
  if (preferred !== current) navigate(preferred, true)
}
picker.addEventListener('change', () => {
  const code = picker.value
  try { localStorage.setItem(storageKey, code) } catch { /* The URL still selects the language. */ }
  navigate(code)
})
window.addEventListener('pageshow', () => { picker.value = current })
