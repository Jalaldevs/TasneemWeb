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
      ? card.querySelector('.price').textContent + ' ' + card.querySelector('.interval').textContent + ' · Cancel anytime'
      : ''
    download.showModal()
  })
}

download.addEventListener('click', event => {
  if (event.target !== download) return
  const { left, right, top, bottom } = download.getBoundingClientRect()
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
    download.close()
  }
})
