
import { CheckCircle2, Clock, Circle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TimelineStep {
    id: string;
    label: string;
    timestamp?: string;
    status: 'completed' | 'current' | 'upcoming';
}

const steps: TimelineStep[] = [
    { id: '1', label: 'Ingestion received', timestamp: 'Mon 9:00 AM', status: 'completed' },
    { id: '2', label: 'Editing in progress', timestamp: 'Tue 2:00 PM', status: 'current' },
    { id: '3', label: 'Finalizing', status: 'upcoming' },
    { id: '4', label: 'Delivery to Drive', status: 'upcoming' },
    { id: '5', label: 'Distribution', status: 'upcoming' },
];

export function StatusTimeline() {
    return (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-6">
            <h3 className="font-bold text-lg mb-6">This Week's Pipeline</h3>
            <div className="relative">
                {/* Vertical Line */}
                <div className="absolute left-3 top-2 bottom-2 w-0.5 bg-gray-100" />

                <div className="space-y-8 relative">
                    {steps.map((step) => (
                        <div key={step.id} className="flex gap-4">
                            <div className="relative z-10 bg-white">
                                {step.status === 'completed' && <CheckCircle2 className="w-6 h-6 text-teal-600" />}
                                {step.status === 'current' && <Clock className="w-6 h-6 text-blue-600 animate-pulse" />}
                                {step.status === 'upcoming' && <Circle className="w-6 h-6 text-gray-200" />}
                            </div>
                            <div>
                                <h4 className={cn(
                                    "font-medium text-sm",
                                    step.status === 'upcoming' ? "text-gray-400" : "text-gray-900"
                                )}>
                                    {step.label}
                                </h4>
                                {step.timestamp && (
                                    <p className="text-xs text-gray-400 mt-1">{step.timestamp}</p>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
