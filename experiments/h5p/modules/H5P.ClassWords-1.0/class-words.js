// © 2026 Matteo Palù. GPL-3.0-or-later.
// What the class sees: the same text, with how many students chose each word.
var H5P = window.H5P || {}

H5P.ClassWords = (function () {
  function ClassWords(params) {
    H5P.EventDispatcher.call(this)
    this.params = params
  }
  ClassWords.prototype = Object.create(H5P.EventDispatcher.prototype)

  ClassWords.prototype.attach = function ($container) {
    const root = $container[0]
    const answers = this.params.answers || []
    const counts = {}
    for (const answer of answers) for (const i of answer.split('[,]')) counts[i] = (counts[i] || 0) + 1
    const most = Math.max(1, ...Object.values(counts))
    root.classList.add('class-words')
    const question = document.createElement('p')
    question.className = 'question'
    question.textContent = this.params.question
    const text = document.createElement('p')
    text.className = 'words'
    this.params.text.split(/\s+/).forEach((word, i) => {
      const span = document.createElement('span')
      span.textContent = word
      if (counts[i]) {
        span.className = 'chosen'
        span.dataset.count = counts[i]
        span.style.background = `rgb(31 45 156 / ${0.12 + 0.4 * (counts[i] / most)})`
        const number = document.createElement('sup')
        number.textContent = counts[i]
        span.append(number)
      }
      text.append(span, ' ')
    })
    const total = document.createElement('p')
    total.className = 'total'
    total.textContent = `${answers.length} answers`
    root.append(question, text, total)
  }
  return ClassWords
})()
