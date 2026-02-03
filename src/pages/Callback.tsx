import { useHandleSignInCallback } from '@logto/react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

export default function Callback() {
    const navigate = useNavigate();
    const { isLoading } = useHandleSignInCallback(() => {
        // Redirect to dashboard on success
        navigate('/dashboard');
    });

    return (
        <div className="min-h-screen bg-white flex items-center justify-center p-8 font-helvetica">
            <div className="text-center">
                <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-black" />
                <h1 className="text-2xl font-black uppercase italic tracking-tighter">
                    Authenticating...
                </h1>
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mt-2">
                    Completing secure handshake
                </p>
            </div>
        </div>
    );
}
