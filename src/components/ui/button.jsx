import React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BF8F31] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
  { variants: {
      variant: {
        default: 'bg-[#2B2116] text-white hover:bg-[#443019]',
        gold: 'bg-[#C99839] text-[#20170B] font-bold hover:bg-[#DFB254]',
        outline: 'border border-[#D8C29D] bg-white hover:bg-[#F9F1DF] text-[#2A1C10]',
        ghost: 'text-[#604C31] hover:bg-[#EFE3C9]'
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-9 rounded-md px-3',
        lg: 'h-12 rounded-lg px-6',
        icon: 'h-10 w-10'
      }
    },
    defaultVariants: { variant: 'default', size: 'default' }
  }
);

const Button = React.forwardRef(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Component = asChild ? Slot : 'button';
  return <Component className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
});
Button.displayName = 'Button';
export { Button, buttonVariants };
