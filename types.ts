
export enum Genre {
  COMICS = 'Comics',
  KIDS = 'Kids Stories',
  ANIMALS = 'Animals',
}

export interface StoryContent {
  title: string;
  storyParts: { text: string; image: string }[];
  // Added properties to hold the base character data for regeneration
  baseCharacterImage: { data: string; mimeType: string };
  characterDescription: string;
}
