// The only script on the site: the copy-email button.
import '@fontsource-variable/inter/wght.css'
import '@fontsource/ibm-plex-mono/400.css'
import './styles.css'

document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach(b => {
  const label = b.querySelector('span')!, was = label.textContent
  b.addEventListener('click', () => navigator.clipboard.writeText(b.dataset.copy!).then(() => {
    label.textContent = 'Copied'
    setTimeout(() => { label.textContent = was }, 1600)
  }, () => {}))
})
