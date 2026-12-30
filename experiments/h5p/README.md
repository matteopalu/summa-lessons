# A small test with H5P

Can an H5P module collect answers for a class to discuss, and not only a score? This folder holds the two tests behind that question. It is not a part of Summa: the activities of the prototype are not H5P modules.

## 1. An existing module expects a right answer

[Mark the Words](https://h5p.org/mark-the-words) was given an open question, "Which word matters most?" (here in Italian), on the first line of a poem by Leopardi. It accepts the choices, but marks each one as wrong and gives no points.

![Mark the Words: the two words chosen are crossed out in red, with a score of 0 out of 1](mark-the-words.png)

## 2. Two modules written for the test

- **[Open words](modules/H5P.OpenWords-1.0):** the student chooses words in a text. There is no right answer and no score. The answer leaves the module as an xAPI statement, the way H5P modules already report results.
- **[Words of the class](modules/H5P.ClassWords-1.0):** receives the answers as its content and shows how many students chose each word.

| What a student sees | What the class sees |
|---|---|
| ![A line of a poem with two words chosen and a Send button](student.png) | ![The same line, with the number of students who chose each word](class.png) |

They run outside Moodle, with [h5p-standalone](https://github.com/tunapanda/h5p-standalone) and a small server that keeps the answers in memory.

```
npm install
npm start
```

Open `http://localhost:4020`, choose some words and send them. Reload the page to answer as another student, then open `http://localhost:4020/class`.

`npm run check` does the same with six simulated students in Chrome and checks the result.

## What this does not show

- The modules have not been opened in Moodle or WordPress.
- The form for teachers, module updates and many devices at once were not tried.
- Answers are not kept from one lesson to the next, as Summa does.

The text is from a poem by Emily Dickinson, in the public domain. Like the rest of the prototype, this test was largely written by Claude (Anthropic) under the direction of Matteo Palù, before any funding. Modules and server: [GPL-3.0-or-later](LICENSE).
