import React, { useState } from 'react';
import { Genre } from '../types';
import type { StoryContent } from '../types';
import { generateStoryWithImages } from '../services/geminiService';
import { Button } from './Button';

interface StoryGeneratorProps {
  setIsLoading: (isLoading: boolean) => void;
  setStoryContent: (content: StoryContent | null) => void;
  setError: (error: string | null) => void;
}

const genreOptions = [Genre.KIDS, Genre.COMICS, Genre.ANIMALS];

export const StoryGenerator: React.FC<StoryGeneratorProps> = ({ setIsLoading, setStoryContent, setError }) => {
  const [idea, setIdea] = useState<string>('');
  const [selectedGenre, setSelectedGenre] = useState<Genre>(Genre.KIDS);
  const [customGenre, setCustomGenre] = useState<string>('');
  const [isCustom, setIsCustom] = useState<boolean>(false);
  const [sceneCount, setSceneCount] = useState<number>(3);
  const [characterImage, setCharacterImage] = useState<File | null>(null);
  const [characterImagePreview, setCharacterImagePreview] = useState<string | null>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setCharacterImage(file);
      setCharacterImagePreview(URL.createObjectURL(file));
    }
  };

  const clearImage = () => {
    setCharacterImage(null);
    if (characterImagePreview) {
        URL.revokeObjectURL(characterImagePreview);
    }
    setCharacterImagePreview(null);
    const fileInput = document.getElementById('character-image-upload') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalGenre = isCustom ? customGenre : selectedGenre;
    if (!idea.trim() || !finalGenre.trim() || sceneCount < 1) {
      setError("Please provide a story idea, a genre, and at least 1 scene.");
      return;
    }

    setIsLoading(true);
    setStoryContent(null);
    setError(null);

    try {
      let characterImageDetails: { data: string; mimeType: string } | null = null;
      if (characterImage) {
        const data = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
            reader.onerror = reject;
            reader.readAsDataURL(characterImage);
        });
        characterImageDetails = { data, mimeType: characterImage.type };
      }
      
      const result = await generateStoryWithImages(idea, finalGenre, sceneCount, characterImageDetails);
      setStoryContent(result);
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An unknown error occurred.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label htmlFor="idea" className="block text-2xl font-bold mb-2">1. Enter Your Story Idea</label>
        <p className="mb-3 text-black/80">Be descriptive! What's the story about? Who are the main characters?</p>
        <textarea
          id="idea"
          value={idea}
          onChange={(e) => setIdea(e.target.value)}
          placeholder="e.g., A curious robot who discovers a magical garden on a forgotten planet."
          className="w-full h-32 p-3 text-lg bg-white border-4 border-black focus:outline-none focus:ring-4 focus:ring-[#00F5D4] transition"
          required
        />
      </div>

      <div>
        <h2 className="text-2xl font-bold mb-2">2. Add a Character (Optional)</h2>
        <p className="mb-3 text-black/80">Upload an image of your character. The AI will keep them consistent in every scene!</p>
        <div className="flex items-center gap-4">
           <label htmlFor="character-image-upload" className="cursor-pointer font-bold py-3 px-6 border-4 border-black bg-white hover:bg-gray-100 transition shadow-[4px_4px_0_#000] hover:shadow-[2px_2px_0_#000] active:shadow-none active:translate-x-1 active:translate-y-1">
            Choose Image
          </label>
          <input id="character-image-upload" type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
          {characterImagePreview && (
            <div className="flex items-center gap-3">
              <img src={characterImagePreview} alt="Character preview" className="w-20 h-20 object-cover border-4 border-black" />
              <button type="button" onClick={clearImage} className="font-bold text-lg p-2 bg-[#FF3B77] text-white border-2 border-black hover:bg-[#fa1e64] transition">Remove</button>
            </div>
          )}
        </div>
      </div>

      <div>
        <h2 className="text-2xl font-bold mb-2">3. Choose a Genre</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {genreOptions.map((genre) => (
            <button
              type="button"
              key={genre}
              onClick={() => {
                setSelectedGenre(genre);
                setIsCustom(false);
              }}
              className={`p-4 font-bold text-lg border-4 border-black transition ${!isCustom && selectedGenre === genre ? 'bg-[#FF3B77] text-white shadow-[4px_4px_0_#000]' : 'bg-white hover:bg-gray-100'}`}
            >
              {genre}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setIsCustom(true)}
            className={`p-4 font-bold text-lg border-4 border-black transition ${isCustom ? 'bg-[#FF3B77] text-white shadow-[4px_4px_0_#000]' : 'bg-white hover:bg-gray-100'}`}
          >
            Custom...
          </button>
        </div>
        {isCustom && (
           <input
             type="text"
             value={customGenre}
             onChange={(e) => setCustomGenre(e.target.value)}
             placeholder="e.g., Sci-Fi Noir"
             className="w-full mt-4 p-3 text-lg bg-white border-4 border-black focus:outline-none focus:ring-4 focus:ring-[#00F5D4] transition"
             required
           />
        )}
      </div>

      <div>
        <label htmlFor="scenes" className="block text-2xl font-bold mb-2">4. Number of Scenes</label>
        <p className="mb-3 text-black/80">How many parts should your story have? Each part gets an image.</p>
        <input
            id="scenes"
            type="number"
            value={sceneCount}
            onChange={(e) => setSceneCount(Math.max(1, parseInt(e.target.value) || 1))}
            min="1"
            className="w-full p-3 text-lg bg-white border-4 border-black focus:outline-none focus:ring-4 focus:ring-[#00F5D4] transition"
            required
        />
      </div>

      <div className="pt-4">
        <Button type="submit" variant="primary">
          ✨ Weave My Story!
        </Button>
      </div>
    </form>
  );
};