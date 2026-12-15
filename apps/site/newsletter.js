import { copy, h, send } from './config.js'

let subscribed = false
export function newsletter(container, { compact = false, header = true } = {}) {
  if (subscribed) return
  container.innerHTML = `<section class="newsletter ${compact ? 'compact' : ''}">
    ${
      header
        ? `<div class="newsletter-title"><h2>${h(compact ? 'newsletter.short' : 'newsletter.title')}</h2>
      <a href="feed.php">${h('newsletter.rss')}</a></div>`
        : ''
    }
    ${compact ? '' : '<p>' + h('newsletter.intro') + '</p>'}
    <form id="signup">
      <div class="row"><input aria-label="${h('newsletter.label')}" autocomplete="email" required type="email" id="email" maxlength="254" placeholder="${h('newsletter.placeholder')}"><button class="btn primary">${h('newsletter.send')}</button></div>
    </form><p id="result" role="status"></p></section>`
  const form = container.querySelector('form')
  form.onsubmit = async (e) => {
    e.preventDefault()
    const submit = form.querySelector('button')
    const result = container.querySelector('#result')
    submit.disabled = true
    try {
      if (!(await send('subscribe', { email: form.querySelector('#email').value, consent: true })).ok)
        throw Error()
      subscribed = true
      result.textContent = copy('newsletter.success')
      form.remove()
    } catch {
      result.textContent = copy('newsletter.failure')
      submit.disabled = false
    }
  }
}
