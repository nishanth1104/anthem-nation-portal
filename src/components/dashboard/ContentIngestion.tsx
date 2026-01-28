import { useState, useRef } from 'react';

export function ContentIngestion() {
  const [driveLink, setDriveLink] = useState('');
  const [fastTrack, setFastTrack] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setSelectedFiles(Array.from(e.target.files));
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <section>
      <h2 className="text-xs text-muted-foreground uppercase tracking-wider mb-6">
        Content Ingestion
      </h2>

      <div className="space-y-6">
        {/* Google Drive Link */}
        <div>
          <label htmlFor="drive-link" className="block text-sm mb-2">
            Google Drive folder link
          </label>
          <input
            id="drive-link"
            type="url"
            value={driveLink}
            onChange={(e) => setDriveLink(e.target.value)}
            placeholder="https://drive.google.com/..."
            className="w-full max-w-xl border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
          />
        </div>

        {/* OR separator */}
        <div className="flex items-center gap-4 max-w-xl">
          <div className="flex-1 border-t border-border" />
          <span className="text-xs text-muted-foreground">OR</span>
          <div className="flex-1 border-t border-border" />
        </div>

        {/* File Upload */}
        <div>
          <p className="text-sm mb-2">Upload files (sent to Drive)</p>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={handleUploadClick}
            className="border border-border px-4 py-2 text-sm hover:bg-secondary transition-colors"
          >
            Select files
          </button>
          {selectedFiles.length > 0 && (
            <p className="text-xs text-muted-foreground mt-2">
              {selectedFiles.length} file{selectedFiles.length !== 1 ? 's' : ''} selected
            </p>
          )}
        </div>

        {/* Fast-track checkbox */}
        <div className="flex items-start gap-3">
          <input
            id="fast-track"
            type="checkbox"
            checked={fastTrack}
            onChange={(e) => setFastTrack(e.target.checked)}
            className="mt-0.5 h-4 w-4 border border-border bg-background accent-foreground"
          />
          <label htmlFor="fast-track" className="text-sm">
            24-hour delivery (+$50 per clip)
          </label>
        </div>

        {/* Submit button */}
        <div className="pt-2">
          <button
            type="button"
            className="bg-primary text-primary-foreground px-6 py-2 text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            Submit content
          </button>
        </div>
      </div>
    </section>
  );
}
