import { ReactNode } from 'react';

interface GradientTextProps {
  children: ReactNode;
  className?: string;
}

export const GradientText = ({ children, className = '' }: GradientTextProps) => {
  return (
    <span className={`bg-brand bg-clip-text text-transparent ${className}`}>
      {children}
    </span>
  );
};
