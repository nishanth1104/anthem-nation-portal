import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [emailSent, setEmailSent] = useState(false);
    const { signInWithOtp, signInWithPassword } = useAuth();
    const { toast } = useToast();
    const navigate = useNavigate();

    const ADMIN_EMAILS = ['moncrieffe90@gmail.com', 'info@theagsm.com'];
    const isAdminEmail = ADMIN_EMAILS.includes(email.toLowerCase());

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            if (isAdminEmail) {
                if (!password) {
                    toast({ title: 'Password Required', description: 'This account requires a password.', variant: 'destructive' });
                    setLoading(false);
                    return;
                }
                await signInWithPassword(email, password);
                navigate('/admin');
            } else {
                await signInWithOtp(email);
                setEmailSent(true);
                toast({
                    title: 'Check your email',
                    description: 'We sent you a magic link to sign in.',
                });
            }
        } catch (error: any) {
            console.error('Login error:', error);
            toast({
                title: 'Error',
                description: error.message || 'Failed to send magic link',
                variant: 'destructive',
            });
        } finally {
            setLoading(false);
        }
    };

    if (emailSent) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-white">
                <Card className="w-full max-w-md border-2 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
                    <CardHeader>
                        <CardTitle className="text-2xl font-black uppercase tracking-wider">
                            Check Your Email
                        </CardTitle>
                        <CardDescription className="text-sm">
                            We sent a magic link to <strong>{email}</strong>. Open it in the same browser you’re using now.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button
                            variant="outline"
                            className="w-full border-2 border-black font-bold uppercase tracking-wider"
                            onClick={() => setEmailSent(false)}
                        >
                            Try Another Email
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="flex items-center justify-center min-h-screen bg-white">
            <Card className="w-full max-w-md border-2 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
                <CardHeader>
                    <CardTitle className="text-2xl font-black uppercase tracking-wider font-brand">
                        Anthem Agency
                    </CardTitle>
                    <CardDescription className="text-sm">
                        Enter your email to receive a magic link
                    </CardDescription>
                </CardHeader>
                <form onSubmit={handleLogin}>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="email" className="font-bold uppercase text-xs tracking-wider">
                                Email
                            </Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="you@example.com"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="border-2 border-black rounded-none h-12"
                            />
                        </div>

                        {isAdminEmail && (
                            <div className="space-y-2">
                                <Label htmlFor="password" title="password" className="font-bold uppercase text-xs tracking-wider">
                                    Password
                                </Label>
                                <Input
                                    id="password"
                                    type="password"
                                    placeholder="••••••••"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="border-2 border-black rounded-none h-12"
                                />
                            </div>
                        )}

                        <Button
                            type="submit"
                            className="w-full bg-black text-white hover:bg-gray-800 rounded-none h-12 font-black uppercase tracking-widest"
                            disabled={loading}
                        >
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {isAdminEmail ? 'Sign In (Admin)' : 'Send Magic Link'}
                        </Button>
                    </CardContent>
                </form>
            </Card>
        </div>
    );
}
