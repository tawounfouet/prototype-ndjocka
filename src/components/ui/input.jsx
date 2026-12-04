import React from 'react';
import { cn } from '../../lib/utils';

const Input = React.forwardRef(({ className, type, ...props }, ref) => (
  <input
    type={type}
    className={cn(
      'flex h-11 w-full rounded-md border border-[#D8C29D] bg-white px-3 py-2 text-sm text-[#291E12] shadow-sm placeholder:text-[#998B77] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BF8F31] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    ref={ref}
    {...props}
  />
));
Input.displayName = 'Input';
export { Input };
