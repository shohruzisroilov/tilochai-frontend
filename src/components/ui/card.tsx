import * as React from 'react';
import { cn } from '../../lib/utils';

type CardProps = React.HTMLAttributes<HTMLElement> & {
  /**
   * Element to render. Pass `as="button"` when the whole card is a control — a
   * `<div onClick>` card is invisible to keyboard and switch users, which is how
   * the onboarding level and gender pickers ended up unusable without a pointer.
   */
  as?: 'div' | 'button';
  type?: 'button' | 'submit' | 'reset';
};

const Card = React.forwardRef<HTMLElement, CardProps>(
  ({ className, as: Component = 'div', ...props }, ref) => (
    <Component
      ref={ref as never}
      className={cn(
        'rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg)] backdrop-blur-xl text-[var(--text-primary)] shadow-[0_8px_32px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.12)] transition-all duration-200',
        Component === 'button' && 'w-full text-left block flex-shrink-0 hover:bg-[var(--surface-hover)] active:scale-[0.99]',
        className
      )}
      {...props}
    />
  )
);
Card.displayName = 'Card';

export { Card };
