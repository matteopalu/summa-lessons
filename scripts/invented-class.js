// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
// Eighteen invented students and their invented answers to "Who is Matthew?".
// Used by the simulation and by the demo video. Points are fractions of the painting.

const BEARDED = [0.318, 0.46]
const YOUNG = [0.232, 0.53]
const GLASSES = [0.222, 0.44]
const FEATHER = [0.463, 0.465]
const SWORD = [0.615, 0.535]

// name, first point, its reason, how sure, second point, its reason, how sure
const ROWS = [
  ['Ada', BEARDED, 'He points at himself', 'Very sure', BEARDED, 'He looks surprised: me?', 'Very sure'],
  ['Bruno', FEATHER, 'His face has the most light', 'Quite sure', BEARDED, 'The light goes to him too, and he looks up', 'Quite sure'],
  ['Carla', BEARDED, 'He looks the most important', 'Quite sure', YOUNG, 'Everybody points at him', 'Just guessing'],
  ['Dario', YOUNG, 'He is counting the money', 'Just guessing', YOUNG, 'He has not noticed yet', 'Quite sure'],
  ['Elsa', BEARDED, 'He is looking at Christ', 'Very sure', BEARDED, 'His finger is on his chest', 'Very sure'],
  ['Fabio', GLASSES, 'He is the oldest', 'Just guessing', YOUNG, 'The bearded man points past himself', 'Quite sure'],
  ['Gaia', SWORD, 'He is the closest to Christ', 'Just guessing', BEARDED, 'He answers the gesture', 'Quite sure'],
  ['Hugo', BEARDED, 'He seems to say: who, me?', 'Quite sure', YOUNG, 'The finger is pointing at the young man', 'Just guessing'],
  ['Irene', FEATHER, 'He is in the middle', 'Just guessing', BEARDED, 'The three hands lead to him', 'Quite sure'],
  ['Jacopo', BEARDED, 'He points at himself', 'Quite sure', BEARDED, 'He is dressed like a tax collector', 'Very sure'],
  ['Katia', YOUNG, 'He holds the coins', 'Quite sure', YOUNG, 'He is the only one still counting', 'Very sure'],
  ['Luca', SWORD, 'He is turning towards him', 'Just guessing', YOUNG, 'All the others have already looked up', 'Quite sure'],
  ['Marta', BEARDED, 'His face', 'Just guessing', BEARDED, 'Light on his face, hand on his chest', 'Quite sure'],
  ['Nico', GLASSES, 'He looks after the money', 'Just guessing', GLASSES, 'He is still the one with the glasses', 'Just guessing'],
  ['Olga', FEATHER, 'He is the best dressed', 'Quite sure', YOUNG, 'The hands all point left, to the end of the table', 'Just guessing'],
  ['Pietro', BEARDED, 'The light hits him', 'Quite sure', BEARDED, 'He is the only one who reacts', 'Very sure'],
  ['Rita', YOUNG, 'He is hiding', 'Just guessing', YOUNG, 'He is about to look up', 'Quite sure'],
  ['Sara', FEATHER, 'He is the first one I noticed', 'Just guessing', YOUNG, 'All the hands point his way', 'Quite sure'],
]

export const COURSE = 'who-is-matthew'
export const STUDENTS = ROWS.map(([name, p1, c1, s1, p2, c2, s2], i) => {
  // Nobody touches exactly the same spot: a small shift, always the same for the same student.
  const near = ([x, y], k) => ({ x: x + (((i * 7 + k) % 9) - 4) * 0.007, y: y + (((i * 5 + k) % 7) - 3) * 0.013 })
  return {
    name,
    answers: {
      'first-look': { ...near(p1, 0), comment: c1 },
      'sure-before': s1,
      'second-look': { ...near(p2, 3), comment: c2 },
      'sure-after': s2,
    },
  }
})
