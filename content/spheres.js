// The 18 spheres in the order they sit around the wheel (neighbours are related on purpose).
export default [
  ['math', 'математика'], ['physics', 'фізика'], ['astronomy', 'астрономія'], ['engineering', 'інженерія'],
  ['architecture', 'архітектура'], ['art', 'живопис'], ['music', 'музика'], ['films', 'фільми'],
  ['books', 'книги'], ['memes', 'меми'], ['news', 'новини'], ['economics', 'економіка'],
  ['law', 'право'], ['philosophy', 'філософія'], ['psychology', 'психологія'], ['medicine', 'медицина'],
  ['biology', 'біологія'], ['survival', 'виживання'],
].map(([id, name]) => ({ id, name }));
