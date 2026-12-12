export type Painting = {
  title: string;
  artist: string;
  year: string;
  file: string;
};

const base = "https://commons.wikimedia.org/wiki/Special:FilePath/";

export const paintingUrl = (p: Painting) => `${base}${p.file}?width=2000`;

export const paintings: Painting[] = [
  { title: "Impression, Sunrise", artist: "Claude Monet", year: "1872", file: "Monet_-_Impression,_Sunrise.jpg" },
  { title: "Water Lilies", artist: "Claude Monet", year: "1906", file: "Claude_Monet_-_Water_Lilies_-_1906,_Ryerson.jpg" },
  { title: "Woman with a Parasol", artist: "Claude Monet", year: "1875", file: "Claude_Monet_-_Woman_with_a_Parasol_-_Madame_Monet_and_Her_Son_-_Google_Art_Project.jpg" },
  { title: "The Poppy Field", artist: "Claude Monet", year: "1873", file: "Claude_Monet_-_Poppy_Field_-_Google_Art_Project.jpg" },
  { title: "Houses of Parliament, Sunset", artist: "Claude Monet", year: "1903", file: "Claude_Monet_-_The_Houses_of_Parliament,_Sunset.jpg" },
  { title: "Luncheon of the Boating Party", artist: "Pierre-Auguste Renoir", year: "1881", file: "Pierre-Auguste_Renoir_-_Luncheon_of_the_Boating_Party_-_Google_Art_Project.jpg" },
  { title: "Bal du moulin de la Galette", artist: "Pierre-Auguste Renoir", year: "1876", file: "Pierre-Auguste_Renoir,_Le_Moulin_de_la_Galette.jpg" },
  { title: "Paris Street; Rainy Day", artist: "Gustave Caillebotte", year: "1877", file: "Gustave_Caillebotte_-_Paris_Street%3B_Rainy_Day_-_Google_Art_Project.jpg" },
  { title: "Boulevard Montmartre", artist: "Camille Pissarro", year: "1897", file: "Camille_Pissarro_-_Boulevard_Montmartre_-_Eremitage.jpg" },
  { title: "The Cradle", artist: "Berthe Morisot", year: "1872", file: "Berthe_Morisot_-_The_Cradle_-_Google_Art_Project.jpg" },
];

/** Picks a random index that differs from `last` (when there is more than one choice). */
export function pickNext(count: number, last: number | null, rand: () => number = Math.random): number {
  if (count <= 1) return 0;
  let i = Math.floor(rand() * count);
  if (last !== null && i === last) i = (i + 1 + Math.floor(rand() * (count - 1))) % count;
  return i;
}

export const quotes: { text: string; by: string }[] = [
  { text: "I perhaps owe having become a painter to flowers.", by: "Claude Monet" },
  { text: "Art is not what you see, but what you make others see.", by: "Edgar Degas" },
  { text: "Color is my day-long obsession, joy and torment.", by: "Claude Monet" },
  { text: "Pain passes, but the beauty remains.", by: "Pierre-Auguste Renoir" },
  { text: "Blessed are they who see beautiful things in humble places.", by: "Camille Pissarro" },
  { text: "Every picture shows a spot with which the artist has fallen in love.", by: "Alfred Sisley" },
  { text: "Real painters understand with a brush in their hand.", by: "Berthe Morisot" },
];
