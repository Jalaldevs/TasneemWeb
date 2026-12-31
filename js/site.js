import './language-picker.js'

const $ = selector => document.querySelector(selector)

const download = $('#download-dialog')
$('#year').textContent = new Date().getFullYear()

for (const trigger of document.querySelectorAll('[data-download]')) {
  trigger.addEventListener('click', () => {
    const card = trigger.closest('.plan-card')
    $('#dialog-title').textContent = trigger.dataset.download
    const price = $('#dialog-price')
    price.hidden = !card
    price.textContent = card
      ? card.querySelector('.price').textContent + ' ' + card.querySelector('.interval').textContent + ' · ' + price.dataset.cancel
      : ''
    download.showModal()
  })
}

const preview = $('#screen-dialog')
for (const trigger of document.querySelectorAll('.app-screen')) {
  trigger.addEventListener('click', () => {
    const source = trigger.querySelector('img')
    const image = preview.querySelector('img')
    image.alt = source.alt
    image.src = source.src
    $('#screen-title').textContent = trigger.dataset.title
    preview.showModal()
    preview.scrollTop = 0
  })
}

for (const dialog of [download, preview]) {
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return
    const { left, right, top, bottom } = dialog.getBoundingClientRect()
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
      dialog.close()
    }
  })
}
