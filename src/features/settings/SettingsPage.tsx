import React from 'react';
import { useAuraApp } from '../../context/AuraAppContext';
import { SettingsStudioContent } from './SettingsStudioContent';

export const SettingsPage: React.FC = () => {
  const { goBack } = useAuraApp();
  return <SettingsStudioContent mode="page" onBack={goBack} />;
};
