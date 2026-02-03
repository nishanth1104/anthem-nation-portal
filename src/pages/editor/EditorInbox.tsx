
import { EditorPortalLayout } from "@/components/layout/EditorPortalLayout";

export function EditorInbox() {
    return (
        <EditorPortalLayout>
            <div className="flex flex-col h-full">
                <div className="border-b-2 border-black pb-6 mb-8">
                    <h1 className="text-4xl font-black italic uppercase tracking-tighter">
                        Signal <span className="text-gray-300">/ Inbox</span>
                    </h1>
                </div>
                <div className="flex-1 bg-white border-2 border-black border-dashed flex items-center justify-center p-12">
                    <span className="text-gray-300 font-bold uppercase tracking-widest text-xs">Notification Feed (Pending)</span>
                </div>
            </div>
        </EditorPortalLayout>
    );
}
