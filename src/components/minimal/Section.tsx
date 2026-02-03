interface SectionProps {
    title: string;
    children: React.ReactNode;
}

export function Section({ title, children }: SectionProps) {
    return (
        <section className="mt-12">
            <h2 className="text-sm font-medium uppercase tracking-wider text-gray-400 mb-6">
                {title}
            </h2>
            <div className="space-y-6">
                {children}
            </div>
        </section>
    );
}
