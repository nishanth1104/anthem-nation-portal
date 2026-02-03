import React, { useState, useEffect } from "react";
import { Shield, Zap, History, Globe, Lock, Save, AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export function AdminSettingsPanel() {
    const [killSwitch, setKillSwitch] = useState(false);
    const [maintenanceMode, setMaintenanceMode] = useState(false);
    const [platformPrefix, setPlatformPrefix] = useState("/deliverables/2026/");
    const [loading, setLoading] = useState(false);
    const { toast } = useToast();

    const handleSave = async () => {
        setLoading(true);
        // Simulate saving to a global config table or app settings
        setTimeout(() => {
            setLoading(false);
            toast({
                title: "Protocol Updated",
                description: "Global system configurations have been synchronized.",
            });
        }, 1000);
    };

    return (
        <div className="grid gap-6 lg:grid-cols-2">
            {/* Security & Fail-safes */}
            <div className="border-[3px] border-black bg-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
                <div className="border-b-[3px] border-black px-4 py-3 bg-black flex items-center gap-2">
                    <Shield className="h-4 w-4 text-white" />
                    <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-white">Security & Fail-Safes</h2>
                </div>
                <div className="p-6 space-y-6">
                    <div className="flex items-center justify-between p-4 border-[2px] border-black bg-red-50">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 border-2 border-black bg-white flex items-center justify-center">
                                <Zap className={killSwitch ? "text-red-600 fill-red-600" : "text-gray-300"} />
                            </div>
                            <div>
                                <p className="text-sm font-black uppercase tracking-tight text-black">Automation Kill-Switch</p>
                                <p className="text-[10px] font-bold text-gray-500">Instantly pause all Relay dispatches</p>
                            </div>
                        </div>
                        <Switch checked={killSwitch} onCheckedChange={setKillSwitch} />
                    </div>

                    <div className="flex items-center justify-between p-4 border-[2px] border-black">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 border-2 border-black bg-white flex items-center justify-center">
                                <Lock className={maintenanceMode ? "text-amber-500 fill-amber-500" : "text-gray-300"} />
                            </div>
                            <div>
                                <p className="text-sm font-black uppercase tracking-tight text-black">Maintenance Mode</p>
                                <p className="text-[10px] font-bold text-gray-500">Restrict access to agency operators only</p>
                            </div>
                        </div>
                        <Switch checked={maintenanceMode} onCheckedChange={setMaintenanceMode} />
                    </div>
                </div>
            </div>

            {/* Operational Infrastructure */}
            <div className="border-[3px] border-black bg-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
                <div className="border-b-[3px] border-black px-4 py-3 bg-black flex items-center gap-2">
                    <Globe className="h-4 w-4 text-white" />
                    <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-white">Global Protocol Config</h2>
                </div>
                <div className="p-6 space-y-6">
                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Storage Prefix</Label>
                        <div className="flex gap-2">
                            <Input
                                value={platformPrefix}
                                onChange={(e) => setPlatformPrefix(e.target.value)}
                                className="border-2 border-black rounded-none font-mono text-xs focus-visible:ring-0 focus-visible:border-primary transition-colors"
                                placeholder="/deliverables/..."
                            />
                            <Button onClick={handleSave} disabled={loading} className="border-2 border-black bg-black text-white rounded-none hover:bg-gray-800 transition-colors px-6">
                                {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                            </Button>
                        </div>
                        <p className="text-[9px] font-bold text-gray-400 italic">This path is prepended to all generated deliverable links.</p>
                    </div>

                    <div className="pt-4 border-t-2 border-black border-dashed">
                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-3">Active Platforms</p>
                        <div className="flex flex-wrap gap-2">
                            {['TikTok', 'Instagram', 'YouTube', 'LinkedIn', 'Twitter'].map(platform => (
                                <span key={platform} className="px-3 py-1 border-[2px] border-black bg-gray-100 text-[10px] font-black uppercase tracking-wider">
                                    {platform}
                                </span>
                            ))}
                            <button className="px-3 py-1 border-[2px] border-black border-dashed bg-white text-[10px] font-black uppercase tracking-wider hover:bg-black hover:text-white transition-colors">
                                + Add Platform
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Webhook Audit Log (Simplified) */}
            <div className="border-[3px] border-black bg-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] lg:col-span-2">
                <div className="border-b-[3px] border-black px-4 py-3 bg-black flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <History className="h-4 w-4 text-white" />
                        <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-white">Dispatch Audit Logs</h2>
                    </div>
                    <Button variant="ghost" size="sm" className="h-6 text-[9px] text-white hover:bg-white/10 font-black">CLEAR PROTOCOL</Button>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-gray-50 border-b-2 border-black">
                            <tr>
                                <th className="px-6 py-3 text-[10px] font-black uppercase tracking-wider text-gray-500">Timestamp</th>
                                <th className="px-6 py-3 text-[10px] font-black uppercase tracking-wider text-gray-500">Event</th>
                                <th className="px-6 py-3 text-[10px] font-black uppercase tracking-wider text-gray-500">Endpoint</th>
                                <th className="px-6 py-3 text-[10px] font-black uppercase tracking-wider text-gray-500">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y-2 divide-black/10">
                            {[
                                { time: "2026-02-01 04:35:01", event: "video.delivered", url: "https://relay.io/w/abc...", status: 200 },
                                { time: "2026-02-01 04:32:15", event: "milestone.updated", url: "https://relay.io/w/xyz...", status: 200 },
                                { time: "2026-02-01 04:30:44", event: "user.registered", url: "https://relay.io/w/abc...", status: 500 },
                            ].map((log, i) => (
                                <tr key={i} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 text-xs font-mono text-gray-500">{log.time}</td>
                                    <td className="px-6 py-4 text-xs font-black uppercase text-black">{log.event}</td>
                                    <td className="px-6 py-4 text-xs font-mono text-gray-400 truncate max-w-[200px]">{log.url}</td>
                                    <td className="px-6 py-4">
                                        <span className={cn(
                                            "px-2 py-0.5 text-[9px] font-black uppercase tracking-widest",
                                            log.status === 200 ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                                        )}>
                                            {log.status === 200 ? "SUCCESS" : "FAILED"}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
