
import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  className?: string;
  variant?: 'primary' | 'secondary';
}

export const Button: React.FC<ButtonProps> = ({ children, className = '', variant = 'primary', ...props }) => {
  const baseClasses = "w-full font-bold py-3 px-6 border-4 border-black transition-all duration-150 ease-in-out text-lg";
  const shadowClasses = "shadow-[4px_4px_0_#000] hover:shadow-[2px_2px_0_#000] active:shadow-none active:translate-x-1 active:translate-y-1";

  const variantClasses = {
    primary: 'bg-[#00F5D4] text-black hover:bg-[#00e0c0]',
    secondary: 'bg-[#FF3B77] text-white hover:bg-[#fa1e64]',
  };

  return (
    <button
      className={`${baseClasses} ${shadowClasses} ${variantClasses[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};
