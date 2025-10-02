
import React from 'react';

const messages = [
  "Brewing up a fantastic tale...",
  "Teaching pixels to paint your story...",
  "Consulting with the character council...",
  "Polishing the plot twists...",
  "Generating brilliant illustrations...",
  "The AI is weaving its magic...",
];

export const Loader: React.FC = () => {
    const [message, setMessage] = React.useState(messages[0]);

    React.useEffect(() => {
        const intervalId = setInterval(() => {
            setMessage(prevMessage => {
                const currentIndex = messages.indexOf(prevMessage);
                const nextIndex = (currentIndex + 1) % messages.length;
                return messages[nextIndex];
            });
        }, 2500);

        return () => clearInterval(intervalId);
    }, []);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-[#F7F052] border-4 border-black shadow-[8px_8px_0_#000] p-8 text-center space-y-4 max-w-sm mx-4">
        <div className="animate-spin w-12 h-12 border-8 border-black border-t-[#00F5D4] rounded-full mx-auto"></div>
        <h2 className="text-2xl font-bold">Please Wait</h2>
        <p className="text-lg">{message}</p>
      </div>
    </div>
  );
};
