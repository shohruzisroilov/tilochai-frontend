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

/**
 * Karta: tekis yuza + 1px chegara, radius lg (docs/DESIGN_SYSTEM.md). Ilgari shisha effekti,
 * qora soya va ichki yorug' chiziq bor edi — global .card dan farq qilardi.
 */
const Card = React.forwardRef<HTMLElement, CardProps>(
  ({ className, as: Component = 'div', ...props }, ref) => (
    <Component
      ref={ref as never}
      className={cn(
        'rounded-2xl border border-border bg-surface text-content transition-[background-color,border-color,transform] duration-200',
        Component === 'button' && 'w-full text-left block flex-shrink-0 hover:bg-surface-3 active:scale-[0.99]',
        className
      )}
      {...props}
    />
  )
);
Card.displayName = 'Card';

export { Card };
