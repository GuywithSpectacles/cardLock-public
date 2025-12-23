import React from 'react';
import { type DynamicButtonProps } from './types';

const DynamicButton: React.FC<DynamicButtonProps> = ({
    label,
    onClick,
    variant,
    iconOnly = false,
    icon,
    disabled = false,
    className = '',
    size = 'md'
}) => {
    const baseClasses = 'inline-flex items-center justify-center font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';

    const variantClasses = {
        primary: 'bg-primary-500 hover:bg-[#003d75] text-white focus:ring-primary-500 border border-transparent',  // Using Tailwind extended colors
        secondary: 'bg-white hover:bg-secondary text-primary-500 border border-secondary focus:ring-primary-500'
    };

    const sizeClasses = {
        sm: iconOnly ? 'p-1.5 rounded-md' : 'px-3 py-1.5 text-sm rounded-md',
        md: iconOnly ? 'p-2 rounded-lg' : 'px-5 py-2 text-sm rounded-full',
        lg: iconOnly ? 'p-3 rounded-lg' : 'px-6 py-3 text-base rounded-full'
    };

    const classes = `${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`;

    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className={classes}
            aria-label={iconOnly ? label : undefined}
        >
            {icon && <span className={iconOnly ? '' : 'mr-2'}>{icon}</span>}
            {!iconOnly && <span>{label}</span>}
        </button>
    );
};

export default DynamicButton;