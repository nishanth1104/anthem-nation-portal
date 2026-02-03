
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from '@/components/ui/sheet';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { useState } from 'react';

interface VideoSettingsPanelProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    videoData?: any;
}

export function VideoSettingsPanel({ open, onOpenChange }: VideoSettingsPanelProps) {
    const [distributionEnabled, setDistributionEnabled] = useState(false);

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent className="w-[400px] sm:w-[540px]">
                <SheetHeader>
                    <SheetTitle>Video Settings</SheetTitle>
                    <SheetDescription>
                        Configure distribution and display options for this clip.
                    </SheetDescription>
                </SheetHeader>

                <div className="py-6 space-y-6">
                    {/* Title & Type */}
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label>Video Title</Label>
                            <Input placeholder="E.g. Q1 Campaign Teaser" />
                        </div>
                        <div className="space-y-2">
                            <Label>Clip Type</Label>
                            <Select defaultValue="short">
                                <SelectTrigger>
                                    <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="short">Short (9:16)</SelectItem>
                                    <SelectItem value="montage">Montage (16:9)</SelectItem>
                                    <SelectItem value="long">Long Form</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {/* Distribution */}
                    <div className="space-y-4 pt-4 border-t border-gray-100">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="dist-mode" className="text-base font-medium">Enable Distribution</Label>
                            <Switch
                                id="dist-mode"
                                checked={distributionEnabled}
                                onCheckedChange={setDistributionEnabled}
                            />
                        </div>

                        {distributionEnabled && (
                            <div className="pl-4 space-y-3 animate-in fade-in slide-in-from-top-2">
                                <span className="text-xs text-gray-500 block mb-2">Select Platforms</span>
                                <div className="flex items-center space-x-2">
                                    <Checkbox id="tiktok" />
                                    <Label htmlFor="tiktok" className="text-sm font-normal">TikTok</Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <Checkbox id="ig" />
                                    <Label htmlFor="ig" className="text-sm font-normal">Instagram Reels</Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <Checkbox id="yt" />
                                    <Label htmlFor="yt" className="text-sm font-normal">YouTube Shorts</Label>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Caption Style */}
                    <div className="space-y-4 pt-4 border-t border-gray-100">
                        <Label>Caption Style</Label>
                        <Select defaultValue="basic">
                            <SelectTrigger>
                                <SelectValue placeholder="Select style" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="basic">Basic (White Text)</SelectItem>
                                <SelectItem value="seo">SEO Optimized (Keywords Highlighted)</SelectItem>
                                <SelectItem value="custom">Custom Brand Colors</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Thumbnail */}
                    <div className="space-y-4 pt-4 border-t border-gray-100">
                        <Label>Thumbnail</Label>
                        <Select defaultValue="auto">
                            <SelectTrigger>
                                <SelectValue placeholder="Select source" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="auto">Auto-generate from frame</SelectItem>
                                <SelectItem value="custom">Upload custom image</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <SheetFooter>
                    <Button onClick={() => onOpenChange(false)} className="w-full bg-black text-white hover:bg-gray-800">
                        Save Settings
                    </Button>
                </SheetFooter>
            </SheetContent>
        </Sheet>
    );
}
