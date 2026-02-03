
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

export function RequestBox() {
    return (
        <div className="bg-white p-1 rounded-lg border border-gray-200 shadow-sm">
            <div className="p-4 border-b border-gray-100 mb-2">
                <h3 className="font-semibold text-gray-900">Request / Notes</h3>
            </div>
            <textarea
                className="w-full px-4 text-sm text-gray-700 resize-none outline-none min-h-[100px]"
                placeholder="Notes for this week's clips..."
            />
            <div className="p-4 flex flex-col gap-4">
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="flex flex-col">
                            <Label htmlFor="rush" className="text-sm font-medium">Rush 24h</Label>
                            <span className="text-xs text-gray-500">+$50/clip</span>
                        </div>
                        <Switch id="rush" />
                    </div>
                    <div className="flex items-center justify-between">
                        <div className="flex flex-col">
                            <Label htmlFor="enhanced" className="text-sm font-medium">Enhanced edits</Label>
                            <span className="text-xs text-gray-500">+$10/clip</span>
                        </div>
                        <Switch id="enhanced" />
                    </div>
                </div>
                <Button className="w-full bg-black hover:bg-gray-800 text-white">Submit Notes</Button>
            </div>
        </div>
    );
}
