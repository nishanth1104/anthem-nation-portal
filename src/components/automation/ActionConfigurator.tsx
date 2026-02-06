import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface ActionConfiguratorProps {
  actionType: string;
  config: Record<string, unknown>;
  onChange: (actionType: string, config: Record<string, unknown>) => void;
}

const ACTION_TYPES = [
  {
    value: 'post_to_social',
    label: 'Post to Social Media',
    fields: [
      { name: 'platform', label: 'Platform', type: 'select', options: ['tiktok', 'instagram', 'youtube'] },
      { name: 'caption', label: 'Caption', type: 'textarea' },
    ],
  },
  {
    value: 'send_notification',
    label: 'Send Notification',
    fields: [
      { name: 'recipient', label: 'Recipient Email', type: 'text' },
      { name: 'message', label: 'Message', type: 'textarea' },
    ],
  },
  {
    value: 'update_status',
    label: 'Update Status',
    fields: [
      { name: 'status', label: 'New Status', type: 'select', options: ['pending', 'in_progress', 'completed'] },
    ],
  },
  {
    value: 'apply_template',
    label: 'Apply Template',
    fields: [
      { name: 'template_id', label: 'Template ID', type: 'text' },
    ],
  },
  {
    value: 'webhook',
    label: 'Call Webhook',
    fields: [
      { name: 'url', label: 'Webhook URL', type: 'text' },
      { name: 'method', label: 'Method', type: 'select', options: ['GET', 'POST', 'PUT'] },
    ],
  },
];

/**
 * Action Configurator component
 * Dynamic form for configuring workflow actions based on action type
 */
export default function ActionConfigurator({
  actionType,
  config,
  onChange,
}: ActionConfiguratorProps) {
  const selectedAction = ACTION_TYPES.find((a) => a.value === actionType);

  const handleTypeChange = (newType: string) => {
    onChange(newType, {});
  };

  const handleFieldChange = (fieldName: string, value: string) => {
    onChange(actionType, { ...config, [fieldName]: value });
  };

  return (
    <div className="space-y-4">
      {/* Action Type Selector */}
      <div className="space-y-2">
        <Label>Action Type</Label>
        <Select value={actionType} onValueChange={handleTypeChange}>
          <SelectTrigger>
            <SelectValue placeholder="Select an action" />
          </SelectTrigger>
          <SelectContent>
            {ACTION_TYPES.map((action) => (
              <SelectItem key={action.value} value={action.value}>
                {action.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Dynamic Fields Based on Action Type */}
      {selectedAction && (
        <div className="space-y-3 pt-3 border-t">
          {selectedAction.fields.map((field) => (
            <div key={field.name} className="space-y-2">
              <Label htmlFor={`${actionType}-${field.name}`}>{field.label}</Label>
              {field.type === 'select' ? (
                <Select
                  value={config[field.name] as string}
                  onValueChange={(value) => handleFieldChange(field.name, value)}
                >
                  <SelectTrigger id={`${actionType}-${field.name}`}>
                    <SelectValue placeholder={`Select ${field.label.toLowerCase()}`} />
                  </SelectTrigger>
                  <SelectContent>
                    {field.options?.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : field.type === 'textarea' ? (
                <Textarea
                  id={`${actionType}-${field.name}`}
                  value={(config[field.name] as string) || ''}
                  onChange={(e) => handleFieldChange(field.name, e.target.value)}
                  placeholder={`Enter ${field.label.toLowerCase()}`}
                  className="min-h-[80px]"
                />
              ) : (
                <Input
                  id={`${actionType}-${field.name}`}
                  type={field.type}
                  value={(config[field.name] as string) || ''}
                  onChange={(e) => handleFieldChange(field.name, e.target.value)}
                  placeholder={`Enter ${field.label.toLowerCase()}`}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
