import painting0 from "../assets/paintings/impression-sunrise-1920.webp.asset.json";
import painting1 from "../assets/paintings/water-lilies-1920.webp.asset.json";
import painting2 from "../assets/paintings/woman-with-parasol-1920.webp.asset.json";
import painting3 from "../assets/paintings/poppy-field-1920.webp.asset.json";
import painting4 from "../assets/paintings/parliament-sunset-1920.webp.asset.json";
import painting5 from "../assets/paintings/boating-party-1920.webp.asset.json";
import painting6 from "../assets/paintings/moulin-galette-1920.webp.asset.json";
import painting7 from "../assets/paintings/paris-rainy-day-1920.webp.asset.json";
import painting8 from "../assets/paintings/boulevard-montmartre-1920.webp.asset.json";
import painting9 from "../assets/paintings/the-cradle-1920.webp.asset.json";
import painting10 from "../assets/paintings/starry-night-1920.webp.asset.json";
import painting11 from "../assets/paintings/wheatfield-cypresses-1920.webp.asset.json";
import painting12 from "../assets/paintings/fighting-temeraire-1920.webp.asset.json";
import painting13 from "../assets/paintings/rain-steam-speed-1920.webp.asset.json";
import painting14 from "../assets/paintings/wanderer-fog-1920.webp.asset.json";
import painting15 from "../assets/paintings/moonrise-sea-1920.webp.asset.json";
import painting16 from "../assets/paintings/hay-wain-1920.webp.asset.json";
import painting17 from "../assets/paintings/among-sierra-1920.webp.asset.json";
import painting18 from "../assets/paintings/great-wave-1920.webp.asset.json";
import painting19 from "../assets/paintings/ohashi-shower-1920.webp.asset.json";
import painting20 from "../assets/paintings/haystacks-1920.webp.asset.json";
import shadowCover from "../assets/novels/shadow-slave-lord-of-shadows.webp.asset.json";
import shadowForgottenShore from "../assets/novels/shadow-slave-forgotten-shore.webp.asset.json";
import shadowSunny from "../assets/novels/shadow-slave-sunny.webp.asset.json";
import mysteriesCover from "../assets/novels/lord-of-the-mysteries-apotheosis.webp.asset.json";
import mysteriesFool from "../assets/novels/lord-of-the-mysteries-fool.webp.asset.json";
import vagabondCover from "../assets/novels/vagabond-coast.webp.asset.json";
import vagabondCliff from "../assets/novels/vagabond-cliff.webp.asset.json";
import climberCover from "../assets/novels/the-climber-night.webp.asset.json";

export type Painting = {
  title: string;
  artist: string;
  year: string;
  file: string;
  url: string;
};

export const paintingUrl = (p: Painting) => p.url;

export const paintings: Painting[] = [
  { title: "Lord of Shadows", artist: "Shadow Slave", year: "Cover artwork", file: "shadow-slave-lord-of-shadows", url: shadowCover.url },
  { title: "Forgotten Shore", artist: "Shadow Slave", year: "Artwork", file: "shadow-slave-forgotten-shore", url: shadowForgottenShore.url },
  { title: "Sunny", artist: "Shadow Slave", year: "Character artwork", file: "shadow-slave-sunny", url: shadowSunny.url },
  { title: "Apotheosis", artist: "Lord of the Mysteries", year: "Cover artwork", file: "lord-of-the-mysteries-apotheosis", url: mysteriesCover.url },
  { title: "The Fool", artist: "Lord of the Mysteries", year: "Artwork", file: "lord-of-the-mysteries-fool", url: mysteriesFool.url },
  { title: "Vagabond", artist: "Takehiko Inoue", year: "Artwork", file: "vagabond-coast", url: vagabondCover.url },
  { title: "Musashi by the Cliff", artist: "Vagabond", year: "Artwork", file: "vagabond-cliff", url: vagabondCliff.url },
  { title: "The Climber", artist: "Shinichi Sakamoto", year: "Cover artwork", file: "the-climber-night", url: climberCover.url },
  { title: "Impression, Sunrise", artist: "Claude Monet", year: "1872", file: "Monet_-_Impression,_Sunrise.jpg", url: painting0.url },
  { title: "Water Lilies", artist: "Claude Monet", year: "1906", file: "Claude_Monet_-_Water_Lilies_-_1906,_Ryerson.jpg", url: painting1.url },
  { title: "Woman with a Parasol", artist: "Claude Monet", year: "1875", file: "Claude_Monet_-_Woman_with_a_Parasol_-_Madame_Monet_and_Her_Son_-_Google_Art_Project.jpg", url: painting2.url },
  { title: "The Poppy Field", artist: "Claude Monet", year: "1873", file: "Claude_Monet_-_Poppy_Field_-_Google_Art_Project.jpg", url: painting3.url },
  { title: "Houses of Parliament, Sunset", artist: "Claude Monet", year: "1903", file: "Claude_Monet_-_The_Houses_of_Parliament,_Sunset.jpg", url: painting4.url },
  { title: "Luncheon of the Boating Party", artist: "Pierre-Auguste Renoir", year: "1881", file: "Pierre-Auguste_Renoir_-_Luncheon_of_the_Boating_Party_-_Google_Art_Project.jpg", url: painting5.url },
  { title: "Bal du moulin de la Galette", artist: "Pierre-Auguste Renoir", year: "1876", file: "Pierre-Auguste_Renoir,_Le_Moulin_de_la_Galette.jpg", url: painting6.url },
  { title: "Paris Street; Rainy Day", artist: "Gustave Caillebotte", year: "1877", file: "Gustave_Caillebotte_-_Paris_Street%3B_Rainy_Day_-_Google_Art_Project.jpg", url: painting7.url },
  { title: "Boulevard Montmartre", artist: "Camille Pissarro", year: "1897", file: "Camille_Pissarro_-_Boulevard_Montmartre_-_Eremitage.jpg", url: painting8.url },
  { title: "The Cradle", artist: "Berthe Morisot", year: "1872", file: "Berthe_Morisot_-_The_Cradle_-_Google_Art_Project.jpg", url: painting9.url },
  { title: "The Starry Night", artist: "Vincent van Gogh", year: "1889", file: "starry-night", url: painting10.url },
  { title: "Wheat Field with Cypresses", artist: "Vincent van Gogh", year: "1889", file: "wheatfield-cypresses", url: painting11.url },
  { title: "The Fighting Temeraire", artist: "J. M. W. Turner", year: "1839", file: "fighting-temeraire", url: painting12.url },
  { title: "Rain, Steam and Speed", artist: "J. M. W. Turner", year: "1844", file: "rain-steam-speed", url: painting13.url },
  { title: "Wanderer above the Sea of Fog", artist: "Caspar David Friedrich", year: "1818", file: "wanderer-fog", url: painting14.url },
  { title: "Moonrise over the Sea", artist: "Caspar David Friedrich", year: "1822", file: "moonrise-sea", url: painting15.url },
  { title: "The Hay Wain", artist: "John Constable", year: "1821", file: "hay-wain", url: painting16.url },
  { title: "Among the Sierra Nevada, California", artist: "Albert Bierstadt", year: "1868", file: "among-sierra", url: painting17.url },
  { title: "The Great Wave off Kanagawa", artist: "Katsushika Hokusai", year: "1831", file: "great-wave", url: painting18.url },
  { title: "Sudden Shower over Shin-Ōhashi Bridge", artist: "Utagawa Hiroshige", year: "1857", file: "ohashi-shower", url: painting19.url },
  { title: "Haystacks, End of Summer", artist: "Claude Monet", year: "1891", file: "haystacks", url: painting20.url },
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
