
import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Share2, Circle } from 'lucide-react'; // Replaced Link/Check with Lucide icons
import { getPlatformConnections, updatePlatformConnection, Platform, ConnectionStatus, Account } from '@/lib/accountStore';

interface PostingAccessCardProps {
    account: Account | null;
}

const PLATFORMS: { id: Platform; label: string }[] = [
    { id: 'tiktok', label: 'TikTok' },
    { id: 'instagram', label: 'Instagram' },
    { id: 'youtube', label: 'YouTube' },
    { id: 'x', label: 'X (Twitter)' },
];

export function PostingAccessCard({ account }: PostingAccessCardProps) {
    const { toast } = useToast();
    const [connections, setConnections] = useState<Record<string, ConnectionStatus>>({});
    const [loading, setLoading] = useState<Record<string, boolean>>({});

    useEffect(() => {
        if (account?.id) {
            loadConnections();
        }
    }, [account?.id]);

    const loadConnections = async () => {
        if (!account) return;
        try {
            const data = await getPlatformConnections(account.id);
            const statusMap: Record<string, ConnectionStatus> = {};
            data.forEach(c => statusMap[c.platform] = c.status);
            setConnections(statusMap);
        } catch (error) {
            console.error(error);
        }
    };

    const handleToggle = async (platform: Platform) => {
        if (!account) return;
        const currentStatus = connections[platform] || 'disconnected';
        const newStatus = currentStatus === 'connected' ? 'disconnected' : 'connected';

        try {
            setLoading(prev => ({ ...prev, [platform]: true }));
            await updatePlatformConnection(account.id, platform, newStatus);
            setConnections(prev => ({ ...prev, [platform]: newStatus }));
            toast({
                title: newStatus === 'connected' ? "Connected" : "Disconnected",
                description: `${platform} access updated.`
            });
        } catch (error) {
            console.error(error);
            toast({ title: "Error", description: "Failed to update connection", variant: "destructive" });
        } finally {
            setLoading(prev => ({ ...prev, [platform]: false }));
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Posting Access</CardTitle>
                <CardDescription>Manage distribution channels and OAuth connections.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {PLATFORMS.map((p) => {
                    const status = connections[p.id] || 'disconnected';
                    const isConnected = status === 'connected';
                    const isLoading = loading[p.id];

                    return (
                        <div key={p.id} className="flex items-center justify-between p-3 border rounded-lg">
                            <div className="flex items-center gap-3">
                                <div className={`p-2 rounded-full ${isConnected ? 'bg-green-100 text-green-700' : 'bg-muted text-muted-foreground'}`}>
                                    <Share2 className="w-4 h-4" />
                                </div>
                                <div>
                                    <div className="font-medium">{p.label}</div>
                                    <div className="text-xs text-muted-foreground capitalize">{status}</div>
                                </div>
                            </div>
                            <Button
                                variant={isConnected ? "outline" : "default"}
                                size="sm"
                                onClick={() => handleToggle(p.id)}
                                disabled={isLoading}
                            >
                                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> :
                                    isConnected ? 'Disconnect' : 'Connect'
                                }
                            </Button>
                        </div>
                    );
                })}
            </CardContent>
        </Card>
    );
}
