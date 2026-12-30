// © 2026 Matteo Palù. GPL-3.0-or-later.
// The student's part: choose words in a text. No right answer and no score: the answer leaves as an xAPI statement.
var H5P = window.H5P || {}

H5P.OpenWords = (function () {
  function OpenWords(params, id) {
    H5P.EventDispatcher.call(this)
    this.params = params
    this.contentId = id
    this.libraryInfo = { machineName: 'H5P.OpenWords', majorVersion: 1, minorVersion: 0 }
  }
  OpenWords.prototype = Object.create(H5P.EventDispatcher.prototype)

  OpenWords.prototype.attach = function ($container) {
    const self = this
    const root = $container[0]
    root.classList.add('open-words')
    const question = document.createElement('p')
    question.className = 'question'
    question.textContent = self.params.question
    const text = document.createElement('p')
    self.params.text.split(/\s+/).forEach((word, i) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'word'
      button.dataset.index = i
      button.textContent = word
      button.setAttribute('aria-pressed', 'false')
      button.onclick = () => button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'))
      text.append(button, ' ')
    })
    const send = document.createElement('button')
    send.type = 'button'
    send.className = 'send'
    send.textContent = 'Send'
    send.onclick = () => {
      const chosen = [...text.querySelectorAll('[aria-pressed=true]')].map((b) => Number(b.dataset.index))
      if (!chosen.length) return
      const event = new H5P.XAPIEvent()
      event.setVerb('answered')
      event.setObject(self)
      event.setContext(self)
      event.setActor()
      // "[,]" is the xAPI separator for several choices. The statement has no score and no "success".
      event.data.statement.result = { response: chosen.join('[,]'), completion: true }
      self.trigger(event)
      send.disabled = true
      send.textContent = 'Sent'
    }
    root.append(question, text, send)
  }
  return OpenWords
})()
