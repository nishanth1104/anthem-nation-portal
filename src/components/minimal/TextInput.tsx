interface TextInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
}

export function TextInput({ label, ...props }: TextInputProps) {
    return (
        <div className="w-full">
            {label && (
                <label className="block text-xs font-medium text-gray-500 mb-2 uppercase tracking-tight">
                    {label}
                </label>
            )}
            <input
                {...props}
                className={`w-full border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-black transition-all placeholder:text-gray-400 ${props.className || ''}`}
            />
        </div>
    );
}
