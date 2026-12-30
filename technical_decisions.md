# Technical decisions

## Overview

Summa lets a teacher write lessons with a form, runs them with a class and keeps the answers of a class for a whole course, so a later lesson can use them. This prototype proves that one idea with two courses of two lessons. Everything that does not serve it was left out.

## Decisions

| Decision | Why | Set aside |
|---|---|---|
| **YAML for the lessons** | Readable without programming, allows comments, and its parser gives the line of a mistake | JSON (no comments, many symbols), a graph of activities (what slowed down FROG) |
| **An activity starts with its type and title** (`choice: How did you…`) | The file reads like the outline of a lesson | Separate `type` and `title` fields |
| **Data belongs to the class, by activity id** | `data: first-look` works from any later lesson, with no transfer step | Answers stored inside each lesson |
| **Lessons are checked together, in order** | A chart can only use what an earlier activity collects: the check has to know the whole course | Checking each file alone |
| **The text file is the format, the form is the tool for teachers** | A file can be shared, compared and checked. The form shows only the fields of the chosen activity | A spreadsheet to fill in and upload: slow for small changes, many empty cells, mistakes seen only afterwards |
| **The form offers only what can work** | An activity that shows answers can be added only after a question it can use; one sensible choice is already made | Listing every option and reporting mistakes later |
| **Drafts are saved even if incomplete** | A teacher can stop halfway. The course can be used with a class only when nothing is missing | Refusing to save |
| **One checker for the form and the files** | The same rules apply to both; each mistake has two wordings, one for each reader | Two sets of rules |
| **Answers already collected protect their question** | Words can change; options, unit, image and lesson cannot, or old and new answers would be mixed. To change them, copy the course | Warning and mixing |
| **Samples are read-only, own courses are in `data/`** | Updating Summa never touches what a teacher wrote | One folder for both |
| **Every save carries a revision number** | Two open windows cannot overwrite each other | Last one wins |
| **One activity for every kind of image** (`mark`) | Paintings, maps, photographs and diagrams all need the same thing: a point and a reason. A map is an image too | A navigable map: it needs an outside service or a lot of map data |
| **Points are fractions of the image** | The same point falls on the same figure on a small device and on the board | Pixels |
| **Two sets of points, two images side by side** | On one image they cover each other | Rings and dots on the same image |
| **Results on the class screen, answers on the students' devices** | The class looks at the same thing and talks about it; a second screen with the same chart takes eyes away from the room | Everything on both. It stays available as a choice for those who cannot see the class screen |
| **Written comments reach only the teacher's screen, without names** | Students write freely: the teacher decides what to read aloud | Showing them to the class at once |
| **Images are added by those who write the lesson, never by students** | Photos taken by minors are a risk the tool does not need | A photo activity |
| **One JSON file per class** | Deleting a class means deleting a file; easy to back up | A database |
| **Names from the teacher's list, tied to the browser** | Students find their answers again without an account. The teacher can free a name if the device changes | Accounts, personal codes |
| **Totals to everyone, own answers to each student only** | The server never sends one student's answer to another screen. The console sees who answered, not who said what | Sending all answers and hiding them in the page |
| **Node, Express, Socket.IO, React, Vite, plain CSS** | Same base as Future Compass; Socket.IO reconnects by itself and falls back to normal requests where WebSockets are blocked | |
| **AGPL with an attribution term (section 7(b))** | Modified versions, online ones too, must publish their code and keep the author's name. The term asks for text in the legal notices, not for a logo: whether a logo can be required is disputed | Plain AGPL: it protects copyright notices in the files, not a name in the interface |
| **No AI and no outside services** | The server makes no requests to other services, and the font is served locally | |

## From Future Compass

- **Adapted:** `server/store.js`, `server/sockets.js`, the connection in `client/lib/useSocket.js`, colours and controls.
- **New:** the lesson format and its check, the form for teachers, data across lessons, all activities, all screens.
- **Left out:** AI, Wikipedia, map, poster, fixed stages, timer.

## Structure

```
courses/<course>/         samples: lessons (.yaml, in alphabetical order) and their images
data/courses/<course>/    courses written with the form, same format
server/
  lessons.js              reads and checks the lesson files
  courses.js              samples and own courses: create, copy, save, delete, add an image
  classes.js              a class: answers, current activity, teacher's commands, what each screen may see
  sockets.js              real-time channel, names, reconnection
  store.js                one JSON file per class
  index.js, config.js, log.js
shared/activities.js      the types of activity and their fields
shared/about.js           name, author and address of the source code, shown on /about
shared/results.js         from answers to totals
client/
  activities/             Show (slide, bars, compare, mine, picture), Question (choice, number, mark), Picture
  editor/                 the courses and the form: CourseList, CourseEditor (Outline, ActivityForm, Preview), useCourse saves
  student/ teacher/ screen/   the three screens: student, console, class screen
  lib/ styles/
scripts/check.js          npm run check
scripts/simulate.js       npm run simulate: 18 students, two lessons (their answers are in invented-class.js)
test/                     npm test
experiments/h5p/          a separate test with H5P, not used by the program
```

## Known limits

- Files changed by hand are read when the server starts: after a change, restart it. Only the form protects answers already collected.
- The form rewrites the whole file: comments and unknown fields of a file written by hand are lost. In a copied sample, too.
- Images no longer used stay in the folder of the course.
- Lessons cannot be reordered, and a course cannot be downloaded or uploaded from the console.
- In a small class a total can reveal who answered.
- Data stays until the teacher deletes the class: there is no expiry date.
- One password for all teachers.
- A student is recognised by the browser: on a shared computer, or if the browser deletes its data, the teacher has to free the name.
- Anyone with the link of the class can read its list of names. Nicknames work too.
- A point can be placed with the arrow keys, but someone who cannot see the image has no equivalent yet.
