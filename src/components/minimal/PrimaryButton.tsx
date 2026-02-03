interface PrimaryButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    children: React.ReactNode;
}

export function PrimaryButton({ children, ...props }: PrimaryButtonProps) {
    return (
        <button
            {...props}
            className={`bg-black text-white text-sm px-6 py-3 font-medium transition-all hover:opacity-90 active:translate-y-0.5 disabled:opacity-50 ${props.className || ''}`}
        >
            {children}
        </button>
    );
}
