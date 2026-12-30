# Summa

**Open lessons where the answers of a class come back.**

In many classroom tools an activity ends with a score or a chart, and the answers stay there. In Summa they come back: in a later lesson each student finds their own answer, and the class sees what has changed.

> **Status: early prototype.** It shows the idea working from start to end, with two short sample courses. It has been tried with simulated students only, never in a real class.

**[Watch the demo video](https://matteopalu.github.io/summa-lessons/)** (under three minutes, English captions, no sound)

![Lesson 2. On the class screen, the figures the class pointed at in lesson 1 next to the ones it points at now. The student's device says to look at the class screen](docs/lesson-2.png)

## The name

*Summa* is Latin for the sum of the parts, and for the main point of a matter. Here each student adds something, and the class takes stock of it together, lesson after lesson. The project has no connection with other products or organisations of the same name.

## An example

In lesson 1 the class looks at a painting by Caravaggio. Which of these men is Matthew? Everyone marks a figure and writes the clue that convinced them.

In lesson 2, after studying light and gestures, each student finds their own point and their own words again. They answer once more, and the class compares its two pictures. Scholars disagree about this painting too, so there is no answer to copy.

## Who sees what

- **The class screen** shows what everyone looks at together: slides, charts, the image with all the points.
- **The student's device** (a computer, a tablet or a phone, in the browser) is for answering, and for finding one's own answers again. The rest of the time it says to look at the class screen. Those who cannot see that screen can choose to have everything on their device.
- **The teacher's console** moves the lesson forward and shows who has answered.

## Writing a lesson

Teachers write lessons in the browser. In the console, **Courses** lists their courses. A new one starts from a title, or from a copy of a sample.

1. **Add a lesson** to the course.
2. **Add an activity**: explain something, ask something, or show the answers.
3. Fill in its short form. A preview shows what students will see, and anything still missing is pointed out.
4. **Use it with a class**.

![The form of an activity, with its preview on the right](docs/lesson-form.png)

An activity can show answers collected earlier, in the same lesson or in a previous one. Once a class has answered a question, its words can still change, but its options and its image cannot: old and new answers would no longer mean the same thing.

## Each lesson is saved as a text file

Nobody has to open it, but anyone can read it, copy it, translate it and share it:

```yaml
title: First look

activities:
  - mark: Which one is Matthew?
    id: first-look
    image: calling-of-saint-matthew.jpg
    alt: Five men at a table, two standing on the right
    comment: Which clue made you choose him?

  - picture: Where we looked
    data: first-look
```

In the next lesson, another file uses the same answers:

```yaml
  - picture: Before and after
    data: [first-look, second-look]
```

Files written by hand are checked too. A mistake appears before the lesson, with the file and the line:

```
2-light-and-hands.yaml, line 7: "What you thought last time" uses the data "first-look", but no earlier activity collects it.
```

Both sample courses are in [courses](courses).

## Try it

You need Node 22.9 or later.

```
git clone https://github.com/matteopalu/summa-lessons.git
cd summa-lessons
npm install
npm run build
CONSOLE_PASSWORD=choose-one npm start
```

1. Open `http://localhost:4001/console` and create a class, one student name per line.
2. Open the link of the class in another browser and pick a name.
3. Run lesson 1, end it, then start lesson 2.

Without a class at hand, 18 simulated students can follow the two lessons while the server is running:

```
CONSOLE_PASSWORD=choose-one npm run simulate
```

`npm run check` checks the lessons, `npm test` runs the tests.

## What works and what is missing

| Works in this prototype | Missing |
|---|---|
| Answers kept from one lesson to the next, in one file per class | An open, versioned specification of the answers, so that other modules and other tools can read them |
| Eight basic activities: slide, choice, number, point on an image, chart, comparison, picture of the class, own answers | New interactive modules for many subjects, chosen with teachers: for example map, text, timeline |
| A form for teachers to write courses, with a preview | H5P format for the student's part of the new modules, after a [first small test](experiments/h5p) |
| Joining with a link and a name from the teacher's list, no account | A personal code: today a student is recognised by the browser, which is not enough on shared computers |
| A first check of the lessons, in the form and in the files | Separate access for each teacher; a form that keeps the comments of a file written by hand |
| Coming back after a lost connection or a server restart | Hiding results from groups too small to be anonymous |
| Written comments shown to the teacher only, without names | Export of the data, an expiry date |
| No requests to outside services while it runs | Accessibility testing, other languages |
| | A test on a school network, a simple installation, a trial with real classes |

## Where it comes from

The live part (joining, reconnecting, saving) is adapted from Future Compass, a workshop tool by the same author. The lesson format, the form, the check and the data that lasts between lessons are new.

**Use of AI.** This prototype, including its code, sample courses and documentation, was largely written by Claude (Anthropic) under the direction of Matteo Palù, before any funding. If the project is funded by NLnet, new code, design and documentation will be written by people, with AI used only to review, as [NLnet's policy](https://nlnet.nl/foundation/policies/generativeAI/) requires. Contributors will be asked to do the same.

## Licence

Code: [AGPL-3.0-or-later](LICENSE), with one [additional term](NOTICE) under section 7(b): copies and modified versions keep the attribution "Created by Matteo Palù" in the notice file and in the page about the program. The H5P test in `experiments/h5p`: [GPL-3.0-or-later](experiments/h5p/LICENSE). Lessons in `courses/`: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The photograph of the painting is CC0, [from Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Caravaggio_%E2%80%94_The_Calling_of_Saint_Matthew.jpg).

© 2026 Matteo Palù
