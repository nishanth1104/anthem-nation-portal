import { ReactNode } from 'react';

interface ProfileCardProps {
    title: string;
    description?: string;
    children: ReactNode;
    className?: string;
}

export default function ProfileCard({ title, description, children, className = '' }: ProfileCardProps) {
    return (
        <div className={`bg-white border-2 border-black p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] ${className}`}>
            <div className="mb-6">
                <h2 className="text-lg font-black uppercase tracking-wide text-black">{title}</h2>
                {description && (
                    <p className="text-sm text-gray-500 mt-1">{description}</p>
                )}
            </div>
            <div className="space-y-4">
                {children}
            </div>
        </div>
    );
}
