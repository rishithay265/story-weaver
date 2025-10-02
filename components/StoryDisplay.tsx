import React, { useState, useEffect } from 'react';
import type { StoryContent } from '../types';

interface StoryDisplayProps {
  content: StoryContent;
  onRegenerateImage: (index: number, prompt: string) => void;
  regeneratingIndex: number | null;
}

export const StoryDisplay: React.FC<StoryDisplayProps> = ({ content, onRegenerateImage, regeneratingIndex }) => {
  const [regenerationPrompts, setRegenerationPrompts] = useState<string[]>([]);

  useEffect(() => {
    setRegenerationPrompts(Array(content.storyParts.length).fill(''));
  }, [content.storyParts.length]);

  const handlePromptChange = (index: number, value: string) => {
    const newPrompts = [...regenerationPrompts];
    newPrompts[index] = value;
    setRegenerationPrompts(newPrompts);
  };

  return (
    <div className="space-y-12">
      <h2 className="text-4xl md:text-5xl font-bold text-center bg-white p-4 border-4 border-black shadow-[8px_8px_0_#000] inline-block -rotate-1">
        {content.title}
      </h2>
      {content.storyParts.map((part, index) => {
        const isRegenerating = regeneratingIndex === index;
        return (
          <div 
            key={index} 
            className="grid md:grid-cols-2 gap-6 md:gap-8 items-center bg-white border-4 border-black shadow-[8px_8px_0_#000] p-6 md:p-8"
          >
            <div className={`relative ${index % 2 === 1 ? 'md:order-2' : ''}`}>
              <img 
                src={part.image} 
                alt={`Scene ${index + 1} for the story`} 
                className={`w-full h-auto object-cover border-4 border-black transition-opacity duration-300 ${isRegenerating ? 'opacity-50' : 'opacity-100'}`}
              />
              {isRegenerating && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                    <div className="animate-spin w-10 h-10 border-4 border-white border-t-[#00F5D4] rounded-full"></div>
                </div>
              )}
            </div>
            <div className="space-y-4">
              <div className="text-lg md:text-xl leading-relaxed">
                <p>{part.text}</p>
              </div>
              <div className="space-y-2">
                <label htmlFor={`regen-prompt-${index}`} className="font-bold text-sm text-black/80">Regeneration Guidance (Optional):</label>
                 <input
                  id={`regen-prompt-${index}`}
                  type="text"
                  placeholder="e.g., 'make the robot look happier'"
                  value={regenerationPrompts[index] || ''}
                  onChange={(e) => handlePromptChange(index, e.target.value)}
                  disabled={regeneratingIndex !== null}
                  className="w-full p-2 text-base bg-white border-2 border-black focus:outline-none focus:ring-2 focus:ring-[#FF3B77] transition disabled:bg-gray-200"
                />
                <button
                  onClick={() => onRegenerateImage(index, regenerationPrompts[index])}
                  disabled={regeneratingIndex !== null}
                  className="font-bold py-2 px-4 border-4 border-black bg-[#00F5D4] transition-all duration-150 ease-in-out shadow-[4px_4px_0_#000] hover:shadow-[2px_2px_0_#000] active:shadow-none active:translate-x-1 active:translate-y-1 disabled:bg-gray-400 disabled:shadow-none disabled:translate-x-0 disabled:translate-y-0 disabled:cursor-not-allowed"
                >
                  {isRegenerating ? 'Regenerating...' : '✨ Regenerate Image'}
                </button>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  );
};