import React, { useState } from 'react';
import { Header } from './components/Header';
import { StoryGenerator } from './components/StoryGenerator';
import { StoryDisplay } from './components/StoryDisplay';
import { Loader } from './components/Loader';
import type { StoryContent } from './types';
import { regenerateSceneImage } from './services/geminiService';

function App() {
  const [storyContent, setStoryContent] = useState<StoryContent | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [regeneratingIndex, setRegeneratingIndex] = useState<number | null>(null);


  const handleRegenerateImage = async (sceneIndex: number, regenerationPrompt: string) => {
    if (!storyContent || regeneratingIndex !== null) return;

    setRegeneratingIndex(sceneIndex);
    setError(null);

    try {
        const { baseCharacterImage, characterDescription, storyParts } = storyContent;
        const sceneText = storyParts[sceneIndex].text;

        const newImageUrl = await regenerateSceneImage(
            baseCharacterImage, 
            characterDescription, 
            sceneText,
            regenerationPrompt
        );

        const updatedStoryParts = [...storyParts];
        updatedStoryParts[sceneIndex] = { ...updatedStoryParts[sceneIndex], image: newImageUrl };

        setStoryContent({ ...storyContent, storyParts: updatedStoryParts });

    } catch (err) {
        if (err instanceof Error) {
            setError(`Failed to regenerate image: ${err.message}`);
        } else {
            setError("An unknown error occurred during image regeneration.");
        }
    } finally {
        setRegeneratingIndex(null);
    }
  };


  return (
    <div className="min-h-screen text-black p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <Header />
        <main className="mt-8">
          <div className="bg-white border-4 border-black shadow-[8px_8px_0_#000] p-6 md:p-8">
            <StoryGenerator 
              setIsLoading={setIsLoading}
              setStoryContent={setStoryContent}
              setError={setError}
            />
          </div>

          {isLoading && <Loader />}

          {error && (
            <div className="mt-8 bg-[#FF3B77] text-white border-4 border-black shadow-[8px_8px_0_#000] p-6 md:p-8">
              <h2 className="text-2xl font-bold mb-2">An Error Occurred!</h2>
              <p>{error}</p>
            </div>
          )}

          {!isLoading && storyContent && (
             <div className="mt-8">
                <StoryDisplay 
                  content={storyContent}
                  onRegenerateImage={handleRegenerateImage}
                  regeneratingIndex={regeneratingIndex}
                />
             </div>
          )}
        </main>
      </div>
       <footer className="text-center py-8 font-bold text-sm text-black/60">
        <p>Crafted with AI by Story Weaver</p>
      </footer>
    </div>
  );
}

export default App;