import React from 'react';
import { Landmark, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import { REST_ENDPOINTS } from '../../services/api/endpoints';
import type { UserSettingsDto } from '../../types/domain';
import {
  Badge,
  Button,
  ChipSelector,
  SelectInput,
  SettingRow,
  SwitchToggle,
  TextInput,
} from '../../components/common';

interface DraftSettingsProps {
  draft: UserSettingsDto;
  updateDraft: <K extends keyof UserSettingsDto>(key: K, value: UserSettingsDto[K]) => void;
}

export const SecuritySettingsPanel: React.FC<DraftSettingsProps> = ({
  draft,
  updateDraft,
}) => (
  <div className="space-y-3 pt-1">
    <SettingRow
      leading={
        <div className="w-10 h-10 rounded-xl bg-[#34C759] text-white flex items-center justify-center shadow-sm">
          <ShieldCheck className="w-5 h-5" />
        </div>
      }
      title="Touch ID / Face ID Lock"
      badge={
        <Badge tone={draft.biometricLockEnabled ? 'green' : 'neutral'}>
          {draft.biometricLockEnabled ? 'ACTIVE' : 'OFF'}
        </Badge>
      }
      subtitle="Ask for fingerprint or face unlock before opening your balances"
      trailing={
        <SwitchToggle
          checked={draft.biometricLockEnabled}
          onChange={(val) => updateDraft('biometricLockEnabled', val)}
          ariaLabel="Toggle Biometric Lock"
        />
      }
    />

    <SettingRow
      title="Auto-Lock Timer"
      subtitle="Lock the app automatically when you step away"
      trailing={
        <SelectInput
          value={draft.autoLockMinutes}
          onChange={(val) => updateDraft('autoLockMinutes', val)}
          options={[
            { value: '1', label: 'After 1 min' },
            { value: '5', label: 'After 5 mins' },
            { value: '15', label: 'After 15 mins' },
            { value: 'never', label: 'Never' },
          ]}
          className="w-36"
        />
      }
    />

    <SettingRow
      title="Device Data Encryption"
      badge={<Badge tone="green">ON</Badge>}
      subtitle="Your bills and bank alerts stay encrypted locally on your device"
      trailing={
        <SwitchToggle
          checked={draft.vaultEncrypted}
          onChange={(val) => updateDraft('vaultEncrypted', val)}
          ariaLabel="Toggle Device Encryption"
        />
      }
    />
  </div>
);

export const ScannerSettingsPanel: React.FC<DraftSettingsProps> = ({
  draft,
  updateDraft,
}) => (
  <div className="space-y-3 pt-1">
    <SettingRow
      title="Camera Speed"
      subtitle="Higher frame rate reads paper bills faster in low light"
      trailing={
        <ChipSelector
          value={draft.cameraFps}
          onChange={(val) => updateDraft('cameraFps', val)}
          options={[
            { value: '60 FPS', label: '60 FPS (Fast)' },
            { value: '30 FPS', label: '30 FPS (Battery)' },
          ]}
        />
      }
    />
    <SettingRow
      title="Auto-Crop Receipts"
      subtitle="Trim the edges of paper bills automatically when scanning"
      trailing={
        <SwitchToggle
          checked={draft.autoCropReceipts}
          onChange={(val) => updateDraft('autoCropReceipts', val)}
          ariaLabel="Toggle Auto-Crop Receipts"
        />
      }
    />
    <SettingRow
      title="Auto-Sort into Budgets"
      subtitle="Put Keells into Groceries, Uber into Transport automatically"
      trailing={
        <SwitchToggle
          checked={draft.autoCategorizeBills}
          onChange={(val) => updateDraft('autoCategorizeBills', val)}
          ariaLabel="Toggle Auto-Sort into Budgets"
        />
      }
    />
  </div>
);

export const CopilotSettingsPanel: React.FC<DraftSettingsProps> = ({
  draft,
  updateDraft,
}) => (
  <div className="space-y-3 pt-1">
    <SettingRow
      title="Smart Auto Mode"
      badge={<Badge tone="blue">{draft.aiAutoMode ? 'AUTO' : 'MANUAL'}</Badge>}
      subtitle="Let AI Helper automatically check monthly spending and extra cash"
      trailing={
        <SwitchToggle
          checked={draft.aiAutoMode}
          onChange={(val) => updateDraft('aiAutoMode', val)}
          ariaLabel="Toggle Smart Auto Mode"
        />
      }
    />
    <SettingRow
      title="Budget Warning Level"
      subtitle="Warn me when any monthly budget reaches this amount"
      trailing={
        <SelectInput
          value={draft.budgetAlertPct}
          onChange={(val) => updateDraft('budgetAlertPct', val)}
          options={[
            { value: '75', label: 'At 75% used' },
            { value: '85', label: 'At 85% used' },
            { value: '95', label: 'At 95% used' },
          ]}
          className="w-36"
        />
      }
    />
    <SettingRow
      title="Savings Suggestions"
      subtitle="Show simple tips when you have unspent budget money left over"
      trailing={
        <SwitchToggle
          checked={draft.autoSuggestSavings}
          onChange={(val) => updateDraft('autoSuggestSavings', val)}
          ariaLabel="Toggle Savings Suggestions"
        />
      }
    />
  </div>
);

export interface BackupServerSettingsPanelProps extends DraftSettingsProps {
  apiSourceMode: string;
  draftApiUrl: string;
  setDraftApiUrl: (url: string) => void;
  syncingApi: boolean;
  onTestApiConnection: () => void;
  onClearDemoCache: () => void;
}

export const BackupServerSettingsPanel: React.FC<BackupServerSettingsPanelProps> = ({
  draft,
  updateDraft,
  apiSourceMode,
  draftApiUrl,
  setDraftApiUrl,
  syncingApi,
  onTestApiConnection,
  onClearDemoCache,
}) => (
  <div className="space-y-4 pt-1">
    <div className="space-y-3">
      <SettingRow
        title="Cloud Backup"
        badge={
          <Badge tone={draft.cloudBackupEnabled ? 'green' : 'neutral'}>
            {draft.cloudBackupEnabled ? 'ON' : 'OFF'}
          </Badge>
        }
        subtitle="Keep a safe copy of your bills and goals synced across your devices"
        trailing={
          <SwitchToggle
            checked={draft.cloudBackupEnabled}
            onChange={(val) => updateDraft('cloudBackupEnabled', val)}
            ariaLabel="Toggle Cloud Backup"
          />
        }
      />
      <SettingRow
        title="Weekly Offline Copy"
        subtitle="Save a local backup copy every Sunday night"
        trailing={
          <SwitchToggle
            checked={draft.weeklyColdBackup}
            onChange={(val) => updateDraft('weeklyColdBackup', val)}
            ariaLabel="Toggle Weekly Offline Copy"
          />
        }
      />
    </div>

    {/* Backend Server (REST API) Box */}
    <div
      className="p-4 rounded-xl border space-y-3"
      style={{
        backgroundColor: 'var(--bg-muted)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Landmark className="w-4 h-4 text-[#007AFF]" />
          <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
            Backend Server (REST API)
          </span>
        </div>
        <Badge tone={apiSourceMode === 'rest-api' ? 'green' : 'blue'}>
          {apiSourceMode === 'rest-api' ? 'Server Connected' : 'Local Demo Mode'}
        </Badge>
      </div>

      <TextInput
        label="Server Address"
        value={draftApiUrl}
        onChange={(e) => setDraftApiUrl(e.target.value)}
        monospace
      />

      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          size="sm"
          loading={syncingApi}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          onClick={onTestApiConnection}
        >
          Save &amp; Connect
        </Button>
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<Trash2 className="w-3.5 h-3.5 text-[#FF3B30]" />}
          onClick={onClearDemoCache}
        >
          Reset Demo Data
        </Button>
      </div>

      <details className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
        <summary className="cursor-pointer font-semibold select-none hover:text-[#007AFF]">
          View connected API paths ({Object.keys(REST_ENDPOINTS).length})
        </summary>
        <div
          className="mt-2 p-2.5 rounded-lg border mono-nums space-y-1"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          {Object.entries(REST_ENDPOINTS).map(([key, route]) => (
            <div key={key} className="flex justify-between gap-2">
              <span>{key}</span>
              <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                {typeof route === 'function' ? route(':id') : route}
              </span>
            </div>
          ))}
        </div>
      </details>
    </div>
  </div>
);
