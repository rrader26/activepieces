import { t } from 'i18next';
import { Plus } from 'lucide-react';
import React from 'react';

import { PieceSelector } from '@/app/builder/pieces-selector';
import { Button } from '@/components/ui/button';
import { flagsHooks } from '@/hooks/flags-hooks';
import { ApFlagId, FlowOperationType } from '@activepieces/shared';

import { useBuilderStateContext } from '../../builder-hooks';

const AddTriggerWidget = React.memo(() => {
  const [readonly] = useBuilderStateContext((state) => [state.readonly]);
  const { data: multipleTriggersEnabled } = flagsHooks.useFlag<boolean>(
    ApFlagId.MULTIPLE_TRIGGERS_ENABLED,
  );

  // Only show when multiple triggers are enabled and not readonly
  if (!multipleTriggersEnabled || readonly) {
    return null;
  }

  return (
    <PieceSelector
      operation={{
        type: FlowOperationType.ADD_TRIGGER,
      }}
      id="add-trigger-button"
    >
      <Button
        variant="outline"
        size="sm"
        className="gap-2"
      >
        <Plus className="w-4 h-4" />
        <span>{t('Add Trigger')}</span>
      </Button>
    </PieceSelector>
  );
});

AddTriggerWidget.displayName = 'AddTriggerWidget';
export { AddTriggerWidget };


