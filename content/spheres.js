// The spheres in the order they sit around the wheel (neighbours are related on purpose).
export default [
  ['math', 'математика'], ['physics', 'фізика'], ['chemistry', 'хімія'], ['materials', 'матеріалознавство'],
  ['engineering', 'інженерія'], ['architecture', 'архітектура'], ['art', 'живопис'], ['music', 'музика'],
  ['films', 'фільми'], ['books', 'книги'], ['memes', 'меми'], ['news', 'новини'], ['politics', 'політологія'],
  ['law', 'право'], ['economics', 'економіка'], ['history', 'історія'], ['philosophy', 'філософія'],
  ['psychology', 'психологія'], ['medicine', 'медицина'], ['biology', 'біологія'], ['survival', 'виживання'],
  ['geography', 'географія'], ['astronomy', 'астрономія'],
].map(([id, name]) => ({ id, name }));
