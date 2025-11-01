import { t } from 'i18next';

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { SubscriptionPlansSelection } from './subscription-plans-selection';

interface SubscriptionPlansDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export const SubscriptionPlansDialog = ({
    open,
    onOpenChange,
}: SubscriptionPlansDialogProps) => {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{t('Choose a Subscription Plan')}</DialogTitle>
                    <DialogDescription>
                        {t('Select a plan that fits your needs. All plans include a free trial.')}
                    </DialogDescription>
                </DialogHeader>
                <div className="mt-4">
                    <SubscriptionPlansSelection />
                </div>
            </DialogContent>
        </Dialog>
    );
};

