// Mock catalog. shortcut: swap for TMDB discover + watch-providers API when moving past prototype.
const t = (id, title, type, year, genres, platforms) => ({ id, title, type, year, genres, platforms });
const posters = require('./posters.json');
const withPoster = (m) => ({ ...m, poster: posters[m.id] });
module.exports = [
  t(1, 'The Matrix', 'movie', 1999, ['scifi', 'action'], ['max', 'netflix']),
  t(2, 'Inception', 'movie', 2010, ['scifi', 'thriller'], ['netflix', 'max']),
  t(3, 'Parasite', 'movie', 2019, ['thriller', 'drama'], ['hulu', 'max']),
  t(4, 'Spider-Verse', 'movie', 2018, ['animation', 'action'], ['netflix', 'disney']),
  t(5, 'Knives Out', 'movie', 2019, ['mystery', 'comedy'], ['netflix', 'prime']),
  t(6, 'Mad Max: Fury Road', 'movie', 2015, ['action', 'scifi'], ['max', 'prime']),
  t(7, 'Superbad', 'movie', 2007, ['comedy'], ['netflix', 'prime']),
  t(8, 'Get Out', 'movie', 2017, ['horror', 'thriller'], ['prime', 'hulu']),
  t(9, 'Coco', 'movie', 2017, ['animation', 'family'], ['disney']),
  t(10, 'La La Land', 'movie', 2016, ['romance', 'drama'], ['prime', 'hulu']),
  t(11, 'Breaking Bad', 'tv', 2008, ['crime', 'drama'], ['netflix']),
  t(12, 'Stranger Things', 'tv', 2016, ['scifi', 'horror'], ['netflix']),
  t(13, 'The Office', 'tv', 2005, ['comedy'], ['prime', 'netflix']),
  t(14, 'Severance', 'tv', 2022, ['scifi', 'thriller'], ['apple']),
  t(15, 'Ted Lasso', 'tv', 2020, ['comedy', 'drama'], ['apple']),
  t(16, 'The Mandalorian', 'tv', 2019, ['scifi', 'action'], ['disney']),
  t(17, 'Succession', 'tv', 2018, ['drama'], ['max']),
  t(18, 'The Bear', 'tv', 2022, ['drama', 'comedy'], ['hulu', 'disney']),
  t(19, 'Arcane', 'tv', 2021, ['animation', 'action'], ['netflix']),
  t(20, 'True Detective', 'tv', 2014, ['crime', 'mystery'], ['max']),
].map(withPoster);
