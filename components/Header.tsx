
import React from 'react';

export const Header: React.FC = () => {
  return (
    <header className="text-center -rotate-1">
      <h1 className="text-5xl md:text-7xl font-bold inline-block p-4 bg-white border-4 border-black shadow-[8px_8px_0_#000]">
        AI Story Weaver
      </h1>
      <p className="mt-4 text-lg font-bold bg-[#00F5D4] inline-block p-2 border-4 border-black rotate-2 shadow-[4px_4px_0_#000]">
        Your personal AI-powered storybook creator.
      </p>
    </header>
  );
};
