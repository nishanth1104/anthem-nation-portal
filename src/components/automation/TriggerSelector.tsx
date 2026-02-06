import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';

interface TriggerSelectorProps {
  value: string;
  onChange: (value: string) => void;
}

const TRIGGER_TYPES = [
  {
    value: 'deliverable_completed',
    label: 'Deliverable Completed',
    description: 'When a video edit is marked as completed',
  },
  {
    value: 'deliverable_approved',
    label: 'Deliverable Approved',
    description: 'When a client approves a deliverable',
  },
  {
    value: 'scheduled_time',
    label: 'Scheduled Time',
    description: 'At a specific date and time',
  },
  {
    value: 'new_project',
    label: 'New Project Created',
    description: 'When a new project is started',
  },
  {
    value: 'asset_uploaded',
    label: 'Asset Uploaded',
    description: 'When new content is uploaded',
  },
  {
    value: 'manual',
    label: 'Manual Trigger',
    description: 'Run manually on demand',
  },
];

/**
 * Trigger Selector component
 * Dropdown for selecting workflow trigger types
 */
export default function TriggerSelector({ value, onChange }: TriggerSelectorProps) {
  const selectedTrigger = TRIGGER_TYPES.find((t) => t.value === value);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="trigger">Trigger Type</Label>
        <Select value={value} onValueChange={onChange}>
          <SelectTrigger id="trigger">
            <SelectValue placeholder="Select a trigger" />
          </SelectTrigger>
          <SelectContent>
            {TRIGGER_TYPES.map((trigger) => (
              <SelectItem key={trigger.value} value={trigger.value}>
                <div>
                  <div className="font-medium">{trigger.label}</div>
                  <div className="text-xs text-muted-foreground">{trigger.description}</div>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {selectedTrigger && (
        <div className="p-4 bg-muted rounded-lg">
          <p className="text-sm font-medium">{selectedTrigger.label}</p>
          <p className="text-xs text-muted-foreground mt-1">{selectedTrigger.description}</p>
        </div>
      )}
    </div>
  );
}
