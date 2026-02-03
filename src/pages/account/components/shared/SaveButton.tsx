import { Button } from '@/components/ui/button';
import { Loader2, Check } from 'lucide-react';

interface SaveButtonProps {
    loading?: boolean;
    disabled?: boolean;
    success?: boolean;
    onClick?: () => void;
    children?: string;
}

export default function SaveButton({
    loading = false,
    disabled = false,
    success = false,
    onClick,
    children = 'Save Changes'
}: SaveButtonProps) {
    return (
        <Button
            onClick={onClick}
            disabled={disabled || loading}
            className="bg-black text-white hover:bg-gray-800 disabled:bg-gray-300 rounded-none h-12 px-8 font-black uppercase tracking-widest text-[10px] shadow-[4px_4px_0px_0px_rgba(0,0,0,0.2)] hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all"
        >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {success && !loading && <Check className="mr-2 h-4 w-4" />}
            {children}
        </Button>
    );
}
