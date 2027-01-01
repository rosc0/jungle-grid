import type { ButtonHTMLAttributes } from 'react';
import styles from './Button.module.css';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Makes this a toggle button, and says whether it's on */
  pressed?: boolean;
  tone?: 'plain' | 'mango' | 'hibiscus';
}

const Button = ({ pressed, tone = 'plain', className = '', ...props }: ButtonProps) => (
  <button
    type='button'
    aria-pressed={pressed}
    data-tone={tone}
    className={`${styles.button} ${className}`}
    {...props}
  />
);

export default Button;
