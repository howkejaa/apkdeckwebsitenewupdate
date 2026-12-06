import React, { useRef } from 'react';
import gsap from 'gsap';

interface MagneticPillProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

export const MagneticPill: React.FC<MagneticPillProps> = ({
  children,
  className = '',
  onClick,
  type = 'button',
  ...rest
}) => {
  const btnRef = useRef<HTMLButtonElement>(null);

  const handleEnter = () => {
    if (!btnRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.to(btnRef.current, { scale: 1.03, duration: 0.2, ease: 'power2.out' });
  };

  const handleLeave = () => {
    if (!btnRef.current) return;
    gsap.to(btnRef.current, { scale: 1, x: 0, y: 0, duration: 0.25, ease: 'power2.out' });
  };

  return (
    <button
      ref={btnRef}
      type={type}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      onClick={onClick}
      className={`inline-flex items-center justify-center rounded-full font-semibold transition-colors ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};
