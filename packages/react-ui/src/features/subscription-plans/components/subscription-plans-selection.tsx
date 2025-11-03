import { t } from 'i18next';
import { Check, CreditCard } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LoadingSpinner } from '@/components/ui/spinner';
import { subscriptionBillingHooks } from '../lib/subscription-billing-hooks';
import { SubscriptionPlanPublic } from '../lib/subscription-billing-api';
import { toast } from '@/components/ui/use-toast';

type BillingCycle = 'monthly' | 'annual';

export const SubscriptionPlansSelection = () => {
    const [selectedCycle, setSelectedCycle] = useState<BillingCycle>('monthly');
    const { data: plans, isLoading } = subscriptionBillingHooks.useGetPlans();
    const { mutate: createCheckout, isPending } = subscriptionBillingHooks.useCreateCheckout();

    const formatPrice = (cents: number) => {
        return `$${(cents / 100).toFixed(2)}`;
    };

    const handleSubscribe = (planId: string) => {
        createCheckout(
            {
                subscriptionPlanId: planId,
                billingCycle: selectedCycle,
            },
            {
                onSuccess: (checkoutUrl) => {
                    if (checkoutUrl) {
                        window.location.href = checkoutUrl;
                    } else {
                        toast({
                            title: t('Error'),
                            description: t('No checkout URL returned'),
                            variant: 'destructive',
                        });
                    }
                },
                onError: (error: any) => {
                    // Log full error for debugging
                    console.error('Checkout error:', error);
                    
                    const errorMessage = error?.response?.data?.error 
                        || error?.response?.data?.message
                        || error?.message 
                        || t('Failed to create checkout session. Please check your Stripe configuration or contact support.');
                    toast({
                        title: t('Checkout Error'),
                        description: errorMessage,
                        variant: 'destructive',
                    });
                },
            }
        );
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-12">
                <LoadingSpinner />
            </div>
        );
    }

    if (!plans || plans.length === 0) {
        return (
            <div className="text-center py-12 text-muted-foreground">
                {t('No subscription plans available at this time.')}
            </div>
        );
    }

    return (
        <div className="w-full space-y-6">
            {/* Billing Cycle Toggle */}
            <div className="flex justify-center gap-4">
                <Button
                    variant={selectedCycle === 'monthly' ? 'default' : 'outline'}
                    onClick={() => setSelectedCycle('monthly')}
                >
                    {t('Monthly')}
                </Button>
                <Button
                    variant={selectedCycle === 'annual' ? 'default' : 'outline'}
                    onClick={() => setSelectedCycle('annual')}
                >
                    {t('Annual')}
                    <Badge variant="outline" className="ml-2">
                        {t('Save')}
                    </Badge>
                </Button>
            </div>

            {/* Plans Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {plans.map((plan) => {
                    const price = selectedCycle === 'monthly' ? plan.monthlyPrice : plan.annualPrice;
                    const monthlyEquivalent = selectedCycle === 'annual' 
                        ? (plan.annualPrice / 12 / 100).toFixed(2)
                        : (plan.monthlyPrice / 100).toFixed(2);
                    const savings = selectedCycle === 'annual' 
                        ? ((plan.monthlyPrice * 12 - plan.annualPrice) / 100).toFixed(2)
                        : 0;

                    return (
                        <Card key={plan.id} className="flex flex-col">
                            <CardHeader>
                                <CardTitle className="text-2xl">{plan.name}</CardTitle>
                                <CardDescription>{plan.description}</CardDescription>
                                <div className="mt-4">
                                    <div className="text-3xl font-bold">
                                        {formatPrice(price)}
                                        <span className="text-lg text-muted-foreground">
                                            /{selectedCycle === 'monthly' ? t('mo') : t('yr')}
                                        </span>
                                    </div>
                                    {selectedCycle === 'annual' && (
                                        <div className="text-sm text-muted-foreground mt-1">
                                            {t('${monthly}/mo', { monthly: monthlyEquivalent })} • {t('Save ${amount}', { amount: `$${savings}` })}
                                        </div>
                                    )}
                                    {plan.trialDays && plan.trialDays > 0 && (
                                        <Badge variant="outline" className="mt-2">
                                            {t('${days} day trial', { days: plan.trialDays })}
                                        </Badge>
                                    )}
                                </div>
                            </CardHeader>
                            <CardContent className="flex-1">
                                <ul className="space-y-2">
                                    {plan.features?.tasksLimit && (
                                        <li className="flex items-center gap-2">
                                            <Check className="h-4 w-4 text-green-500" />
                                            <span>
                                                {plan.features.tasksLimit === null 
                                                    ? t('Unlimited tasks')
                                                    : t('${count} tasks/month', { count: plan.features.tasksLimit.toLocaleString() })}
                                            </span>
                                        </li>
                                    )}
                                    {plan.features?.activeFlowsLimit && (
                                        <li className="flex items-center gap-2">
                                            <Check className="h-4 w-4 text-green-500" />
                                            <span>
                                                {plan.features.activeFlowsLimit === null 
                                                    ? t('Unlimited active flows')
                                                    : t('${count} active flows', { count: plan.features.activeFlowsLimit })}
                                            </span>
                                        </li>
                                    )}
                                    {plan.features?.userSeatsLimit && (
                                        <li className="flex items-center gap-2">
                                            <Check className="h-4 w-4 text-green-500" />
                                            <span>
                                                {plan.features.userSeatsLimit === null 
                                                    ? t('Unlimited users')
                                                    : t('${count} users', { count: plan.features.userSeatsLimit })}
                                            </span>
                                        </li>
                                    )}
                                    {plan.features?.includedAiCredits && (
                                        <li className="flex items-center gap-2">
                                            <Check className="h-4 w-4 text-green-500" />
                                            <span>
                                                {t('${count} AI credits included', { count: plan.features.includedAiCredits })}
                                            </span>
                                        </li>
                                    )}
                                    {plan.features?.analyticsEnabled && (
                                        <li className="flex items-center gap-2">
                                            <Check className="h-4 w-4 text-green-500" />
                                            <span>{t('Analytics')}</span>
                                        </li>
                                    )}
                                    {plan.features?.auditLogEnabled && (
                                        <li className="flex items-center gap-2">
                                            <Check className="h-4 w-4 text-green-500" />
                                            <span>{t('Audit Log')}</span>
                                        </li>
                                    )}
                                    {plan.features?.customDomainsEnabled && (
                                        <li className="flex items-center gap-2">
                                            <Check className="h-4 w-4 text-green-500" />
                                            <span>{t('Custom Domains')}</span>
                                        </li>
                                    )}
                                </ul>
                            </CardContent>
                            <CardFooter>
                                <Button
                                    className="w-full"
                                    onClick={() => handleSubscribe(plan.id)}
                                    disabled={isPending || price === 0}
                                >
                                    {isPending ? (
                                        <>
                                            <LoadingSpinner className="mr-2 h-4 w-4" />
                                            {t('Processing...')}
                                        </>
                                    ) : (
                                        <>
                                            <CreditCard className="mr-2 h-4 w-4" />
                                            {price === 0 ? t('Free') : t('Subscribe')}
                                        </>
                                    )}
                                </Button>
                            </CardFooter>
                        </Card>
                    );
                })}
            </div>
        </div>
    );
};

