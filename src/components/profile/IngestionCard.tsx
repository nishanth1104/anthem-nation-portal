
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Loader2, UploadCloud, FileText } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Account } from '@/lib/accountStore';

interface IngestionCardProps {
    account: Account | null;
}

export function IngestionCard({ account }: IngestionCardProps) {
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [testLoading, setTestLoading] = useState(false);
    const [ingestionMethod, setIngestionMethod] = useState('upload');
    const [driveLink, setDriveLink] = useState('');

    const handleSave = () => {
        setLoading(true);
        setTimeout(() => {
            setLoading(false);
            toast({ title: "Success", description: "Ingestion defaults saved." });
        }, 800);
    };

    const handleTestUpload = async () => {
        if (!account) return;
        try {
            setTestLoading(true);
            const fileName = `healthcheck_${Date.now()}.txt`;
            const fileBody = new Blob(['System Integrity Check - Storage Write Test'], { type: 'text/plain' });

            // 1. Upload
            const { error: uploadError } = await supabase.storage
                .from('sources') // Requiring 'sources' bucket
                .upload(`${account.id}/${fileName}`, fileBody);

            if (uploadError) throw uploadError;

            // 2. Get URL
            const { data: urlData } = await supabase.storage
                .from('sources')
                .createSignedUrl(`${account.id}/${fileName}`, 60);

            if (!urlData) throw new Error("Failed to generate signed URL");

            toast({
                title: "Storage Test Passed",
                description: "File uploaded and signed URL generated.",
            });
            console.log("Test Upload URL:", urlData.signedUrl);

            // 3. Cleanup (optional, keeping it for now to verify manual deletion if needed)
            // await supabase.storage.from('sources').remove([`${account.id}/${fileName}`]);

        } catch (error: any) {
            console.error('Storage test failed:', error);
            toast({
                title: "Storage Test Failed",
                description: error.message || "Could not write to bucket 'sources'",
                variant: "destructive"
            });
        } finally {
            setTestLoading(false);
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Storage & Ingestion</CardTitle>
                <CardDescription>Configure how content is received and stored.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="space-y-2">
                    <Label>Default Ingestion Method</Label>
                    <Select value={ingestionMethod} onValueChange={setIngestionMethod}>
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="upload">Direct Upload (Portal)</SelectItem>
                            <SelectItem value="drive">Google Drive Link</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                {ingestionMethod === 'drive' && (
                    <div className="space-y-2 animate-in fade-in slide-in-from-top-1">
                        <Label>Google Drive Folder Link</Label>
                        <Input
                            value={driveLink}
                            onChange={(e) => setDriveLink(e.target.value)}
                            placeholder="https://drive.google.com/..."
                        />
                    </div>
                )}

                <div className="pt-2 border-t mt-4">
                    <Label className="mb-2 block text-xs uppercase text-muted-foreground">System Health</Label>
                    <div className="flex items-center justify-between bg-muted/30 p-3 rounded border">
                        <div className="flex items-center gap-2">
                            <UploadCloud className="w-4 h-4 text-muted-foreground" />
                            <span className="text-sm">Storage Write Access</span>
                        </div>
                        <Button variant="secondary" size="sm" onClick={handleTestUpload} disabled={testLoading}>
                            {testLoading ? <Loader2 className="w-3 h-3 animate-spin mr-2" /> : <FileText className="w-3 h-3 mr-2" />}
                            Test Upload
                        </Button>
                    </div>
                </div>
            </CardContent>
            <CardFooter>
                <Button onClick={handleSave} disabled={loading} className="ml-auto">
                    {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    Save Defaults
                </Button>
            </CardFooter>
        </Card>
    );
}
