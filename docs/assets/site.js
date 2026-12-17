const $ = selector => document.querySelector(selector)
const root = document.documentElement
$('#theme').onclick = () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
  try { localStorage.theme = root.dataset.theme } catch {}
}
function showNav(open) {
  $('#menu').setAttribute('aria-expanded',open)
  $('#nav').classList.toggle('open',open)
}
$('#menu').onclick = () => showNav(!$('#nav').classList.contains('open'))
document.addEventListener('click', e => { if(!e.target.closest('header')) showNav(false) })
const dialog = $('dialog')
const input = $('dialog input')
function search() {
  const terms = input.value.trim().toLowerCase().split(/\s+/)
  const links = window.posts.filter(p => {
    const haystack = [p.title,p.category,...p.tags,p.text].join(' ').toLowerCase()
    return terms.every(t => haystack.includes(t))
  }).map(p => {
    const link = document.createElement('a')
    link.href = p.href
    link.textContent = p.title
    return link
  })
  $('#results').replaceChildren(...links)
  if(!links.length) $('#results').textContent='没有找到相关文章，换个关键词试试。'
}
$('#find').onclick = () => {
  showNav(false)
  dialog.showModal()
  input.select()
  search()
}
dialog.onclick = e => { if(e.target === dialog) dialog.close() }
input.oninput = search
$('dialog form').onsubmit = e => {
  if(e.submitter) return
  e.preventDefault()
  $('#results a')?.click()
}
input.onkeydown = e => {
  if(e.key === 'Enter' && !e.isComposing) {
    e.preventDefault()
    $('#results a')?.click()
  }
}
document.addEventListener('keydown', e => {
  if(e.key === 'Escape') showNav(false)
  if(e.key === '/' && !dialog.open && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault()
    $('#find').click()
  }
})
const filters = document.querySelectorAll('.filters button')
filters.forEach(btn => btn.onclick = () => {
  filters.forEach(item=>item.setAttribute('aria-pressed',item===btn))
  document.querySelectorAll('.grid article').forEach(article => {
    article.hidden = !!btn.dataset.category && btn.dataset.category!==article.dataset.category
  })
})
