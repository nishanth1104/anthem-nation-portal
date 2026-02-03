import { useState, useCallback } from 'react';
import { Link2, Upload, CheckSquare, FolderOpen, ExternalLink, X, FileVideo, File, Send } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import type { OutputPortalFormConfig, OutputPortalPayload } from '@/lib/types';

interface OutputPortalProps {
    config: OutputPortalFormConfig;
    payload: OutputPortalPayload;
    onSave: (payload: OutputPortalPayload) => void;
    disabled?: boolean;
}

export function OutputPortal({ config, payload, onSave, disabled }: OutputPortalProps) {
    const [mode, setMode] = useState<'drive_link' | 'upload'>(payload.mode || 'drive_link');
    const [driveLink, setDriveLink] = useState(payload.driveLink || '');
    const [uploadedFiles, setUploadedFiles] = useState<string[]>(payload.uploadedFileIds || []);
    const [checklist, setChecklist] = useState<Record<string, boolean>>(payload.checklist || {});
    const [dragOver, setDragOver] = useState(false);

    // Update parent whenever state changes
    const updatePayload = useCallback((updates: Partial<OutputPortalPayload>) => {
        const newPayload: OutputPortalPayload = {
            mode,
            driveLink,
            uploadedFileIds: uploadedFiles,
            checklist,
            ...updates,
        };
        // Auto-set submittedAt when complete
        const checklistItems = config.checklist || [];
        const hasContent = newPayload.mode === 'drive_link'
            ? !!(newPayload.driveLink && (newPayload.driveLink.includes('drive.google.com') || newPayload.driveLink.includes('docs.google.com')))
            : (newPayload.uploadedFileIds?.length ?? 0) > 0;
        const allChecklistComplete = checklistItems.every(item => newPayload.checklist?.[item]);
        
        if (hasContent && allChecklistComplete && !newPayload.submittedAt) {
            newPayload.submittedAt = new Date().toISOString();
        }
        
        onSave(newPayload);
    }, [mode, driveLink, uploadedFiles, checklist, onSave, config.checklist]);

    const handleModeChange = (newMode: 'drive_link' | 'upload') => {
        setMode(newMode);
        updatePayload({ mode: newMode });
    };

    const handleDriveLinkChange = (value: string) => {
        setDriveLink(value);
        updatePayload({ driveLink: value });
    };

    const handleChecklistToggle = (item: string) => {
        const newChecklist = { ...checklist, [item]: !checklist[item] };
        setChecklist(newChecklist);
        updatePayload({ checklist: newChecklist });
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        if (!disabled) setDragOver(true);
    };

    const handleDragLeave = () => {
        setDragOver(false);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setDragOver(false);
        if (disabled) return;

        const files = Array.from(e.dataTransfer.files);
        // In a real implementation, this would upload files to storage
        // For now, we'll just track file names as placeholders
        const newFileIds = files.map(f => f.name);
        const allFiles = [...uploadedFiles, ...newFileIds];
        setUploadedFiles(allFiles);
        updatePayload({ uploadedFileIds: allFiles });
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files || disabled) return;
        const files = Array.from(e.target.files);
        const newFileIds = files.map(f => f.name);
        const allFiles = [...uploadedFiles, ...newFileIds];
        setUploadedFiles(allFiles);
        updatePayload({ uploadedFileIds: allFiles });
    };

    const removeFile = (fileName: string) => {
        const newFiles = uploadedFiles.filter(f => f !== fileName);
        setUploadedFiles(newFiles);
        updatePayload({ uploadedFileIds: newFiles });
    };

    const isValidDriveLink = driveLink.includes('drive.google.com') || driveLink.includes('docs.google.com');
    const checklistItems = config.checklist || [];
    const allChecklistComplete = checklistItems.every(item => checklist[item]);
    const hasContent = mode === 'drive_link' ? isValidDriveLink : uploadedFiles.length > 0;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center gap-2 text-emerald-700">
                <Send className="w-5 h-5" />
                <h3 className="text-sm font-semibold uppercase tracking-wider">Submit Finished Content</h3>
            </div>

            {/* Mode Toggle */}
            <div className="flex items-center gap-2 p-1 bg-emerald-50 rounded-lg w-fit">
                <button
                    onClick={() => handleModeChange('drive_link')}
                    disabled={disabled}
                    className={cn(
                        "flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-all",
                        mode === 'drive_link' 
                            ? "bg-white shadow-sm text-emerald-900" 
                            : "text-emerald-600 hover:text-emerald-700",
                        disabled && "opacity-50 cursor-not-allowed"
                    )}
                >
                    <Link2 className="w-4 h-4" />
                    Drive Link
                </button>
                <button
                    onClick={() => handleModeChange('upload')}
                    disabled={disabled}
                    className={cn(
                        "flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-all",
                        mode === 'upload' 
                            ? "bg-white shadow-sm text-emerald-900" 
                            : "text-emerald-600 hover:text-emerald-700",
                        disabled && "opacity-50 cursor-not-allowed"
                    )}
                >
                    <Upload className="w-4 h-4" />
                    Upload Files
                </button>
            </div>

            {/* Drive Link Mode */}
            {mode === 'drive_link' && (
                <div className="space-y-3">
                    <label className="flex items-center gap-2 text-sm font-medium text-zinc-700">
                        <FolderOpen className="w-4 h-4" />
                        {config.linkLabel || 'Finished Content Drive Link'}
                    </label>
                    <div className="relative">
                        <Input
                            className="h-11 pr-10 border-emerald-200 focus:border-emerald-400 focus:ring-emerald-400"
                            placeholder={config.linkPlaceholder || 'https://drive.google.com/drive/folders/...'}
                            value={driveLink}
                            onChange={(e) => handleDriveLinkChange(e.target.value)}
                            disabled={disabled}
                        />
                        {driveLink && isValidDriveLink && (
                            <a 
                                href={driveLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-600 hover:text-emerald-700"
                            >
                                <ExternalLink className="w-4 h-4" />
                            </a>
                        )}
                    </div>
                    {driveLink && !isValidDriveLink && (
                        <p className="text-xs text-amber-600">Please enter a valid Google Drive link</p>
                    )}
                    {driveLink && isValidDriveLink && (
                        <p className="text-xs text-emerald-600">Valid Drive link detected</p>
                    )}
                </div>
            )}

            {/* Upload Mode */}
            {mode === 'upload' && (
                <div className="space-y-3">
                    <label className="flex items-center gap-2 text-sm font-medium text-zinc-700">
                        <Upload className="w-4 h-4" />
                        {config.uploadLabel || 'Upload Finished Deliverables'}
                    </label>
                    
                    {/* Dropzone */}
                    <div
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        className={cn(
                            "border-2 border-dashed rounded-lg p-8 text-center transition-all",
                            dragOver 
                                ? "border-emerald-400 bg-emerald-50" 
                                : "border-emerald-200 hover:border-emerald-300",
                            disabled && "opacity-50 cursor-not-allowed"
                        )}
                    >
                        <Upload className={cn(
                            "w-10 h-10 mx-auto mb-3",
                            dragOver ? "text-emerald-500" : "text-emerald-300"
                        )} />
                        <p className="text-sm text-zinc-600 mb-2">
                            {config.uploadDescription || 'Drag and drop your final clips here'}
                        </p>
                        <label className={cn(
                            "inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-emerald-600 bg-emerald-50 rounded-lg cursor-pointer hover:bg-emerald-100 transition-colors",
                            disabled && "pointer-events-none opacity-50"
                        )}>
                            <input
                                type="file"
                                multiple
                                className="hidden"
                                onChange={handleFileSelect}
                                disabled={disabled}
                                accept="video/*"
                            />
                            Browse Files
                        </label>
                    </div>

                    {/* Uploaded Files List */}
                    {uploadedFiles.length > 0 && (
                        <div className="space-y-2">
                            <p className="text-xs font-medium text-emerald-600 uppercase tracking-wider">
                                Ready to Submit ({uploadedFiles.length} files)
                            </p>
                            <div className="space-y-1">
                                {uploadedFiles.map((fileName) => (
                                    <div 
                                        key={fileName}
                                        className="flex items-center justify-between p-2 bg-emerald-50 rounded-lg border border-emerald-100"
                                    >
                                        <div className="flex items-center gap-2">
                                            {fileName.match(/\.(mp4|mov|avi|mkv|webm)$/i) ? (
                                                <FileVideo className="w-4 h-4 text-emerald-500" />
                                            ) : (
                                                <File className="w-4 h-4 text-emerald-400" />
                                            )}
                                            <span className="text-sm text-zinc-700 truncate max-w-[200px]">
                                                {fileName}
                                            </span>
                                        </div>
                                        <button
                                            onClick={() => removeFile(fileName)}
                                            disabled={disabled}
                                            className="p-1 text-zinc-400 hover:text-red-500 transition-colors"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Confirmation Checklist */}
            {checklistItems.length > 0 && (
                <div className="space-y-3 pt-4 border-t border-emerald-100">
                    <h4 className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">
                        Pre-Submission Checklist
                    </h4>
                    <div className="space-y-2">
                        {checklistItems.map((item) => {
                            const isChecked = !!checklist[item];
                            return (
                                <button
                                    key={item}
                                    onClick={() => !disabled && handleChecklistToggle(item)}
                                    disabled={disabled}
                                    className={cn(
                                        "w-full flex items-center gap-3 p-3 rounded-lg border transition-all text-left",
                                        isChecked 
                                            ? "bg-emerald-50 border-emerald-300" 
                                            : "bg-white border-zinc-200 hover:border-emerald-200",
                                        disabled && "opacity-60 cursor-not-allowed"
                                    )}
                                >
                                    <div className={cn(
                                        "w-5 h-5 rounded-md border-2 flex items-center justify-center transition-colors flex-shrink-0",
                                        isChecked 
                                            ? "bg-emerald-500 border-emerald-500" 
                                            : "border-zinc-300"
                                    )}>
                                        {isChecked && <CheckSquare className="w-3 h-3 text-white" />}
                                    </div>
                                    <span className={cn(
                                        "text-sm font-medium",
                                        isChecked ? "text-emerald-700" : "text-zinc-600"
                                    )}>
                                        {item}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Status Summary */}
            <div className={cn(
                "p-4 rounded-lg",
                hasContent && allChecklistComplete 
                    ? "bg-emerald-100 border border-emerald-300" 
                    : "bg-zinc-50 border border-zinc-200"
            )}>
                <div className="flex items-center gap-2">
                    {hasContent && allChecklistComplete ? (
                        <>
                            <CheckSquare className="w-5 h-5 text-emerald-600" />
                            <span className="text-sm font-medium text-emerald-700">
                                Output submitted - Ready for QC review
                            </span>
                        </>
                    ) : (
                        <>
                            <div className="w-5 h-5 rounded-full border-2 border-zinc-300" />
                            <span className="text-sm text-zinc-500">
                                {!hasContent 
                                    ? `Provide ${mode === 'drive_link' ? 'a Drive link' : 'files'} and complete checklist`
                                    : 'Complete all checklist items to submit'
                                }
                            </span>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

// Helper to check if output portal is complete
export function isOutputPortalComplete(
    payload: OutputPortalPayload | undefined,
    checklistItems: string[]
): boolean {
    if (!payload) return false;

    const hasContent = payload.mode === 'drive_link'
        ? !!(payload.driveLink && (payload.driveLink.includes('drive.google.com') || payload.driveLink.includes('docs.google.com')))
        : (payload.uploadedFileIds?.length ?? 0) > 0;

    const allChecklistComplete = checklistItems.every(item => payload.checklist?.[item]);

    return hasContent && allChecklistComplete;
}
