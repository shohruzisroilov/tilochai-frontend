import * as React from 'react';
import { cn } from '../../lib/utils';

/**
 * Yagona tugma (docs/DESIGN_SYSTEM.md). Global .btn-primary / .btn-secondary / .btn-ghost /
 * .btn-destructive klasslari bilan bir xil o'lcham, radius va qalinlik.
 *
 * `default` — asosiy harakat (brend). Ekranda odatda bitta. `destructive` — tugatish/o'chirish.
 */
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  size?: 'default' | 'sm' | 'lg' | 'icon';
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', ...props }, ref) => {
    const baseStyles =
      'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-[background-color,border-color,color,transform] duration-[120ms] ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:pointer-events-none disabled:opacity-45 active:scale-[0.98]';

    const variants = {
      default: 'bg-brand text-on-brand hover:bg-brand-hover active:bg-brand-active',
      destructive: 'bg-danger-soft text-danger-text border border-danger-border active:bg-danger active:text-on-brand',
      outline: 'border border-border-strong bg-transparent text-content hover:bg-surface-2',
      secondary: 'bg-surface-2 text-content border border-border hover:bg-surface-3',
      ghost: 'text-content-secondary hover:bg-surface-2 hover:text-content',
      link: 'text-primary underline-offset-4 hover:underline',
    };

    // lg 48px — asosiy CTA; default 44px — eng kichik qulay bosish maydoni; sm 36px — faqat katta
    // bosiladigan qator ichida.
    const sizes = {
      default: 'h-11 px-4 text-sm',
      sm: 'h-9 px-3 text-sm',
      lg: 'h-12 px-6 text-base',
      icon: 'h-11 w-11 p-0',
    };

    return (
      <button className={cn(baseStyles, variants[variant], sizes[size], className)} ref={ref} {...props} />
    );
  }
);
Button.displayName = 'Button';

export { Button };
