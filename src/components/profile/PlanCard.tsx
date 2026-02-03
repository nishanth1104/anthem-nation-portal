
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Account } from '@/lib/accountStore';
import { CreditCard, CheckCircle2, AlertCircle } from 'lucide-react';

interface PlanCardProps {
    account: Account | null;
}

export function PlanCard({ account }: PlanCardProps) {
    // In a real app, subscriptions would be fetched separately or joined. 
    // For now, we assume account has joined subscription data or we display based on 'plan' field.
    // The accountStore.getAccountDetails joins subscriptions.

    // Safe access to subscription from account (if joined)
    const subscription = (account as any)?.subscriptions?.[0] || (account as any)?.subscriptions;

    const planName = account?.plan || 'song';
    const status = subscription?.status || 'active';
    const renewalDate = subscription?.current_period_end
        ? new Date(subscription.current_period_end).toLocaleDateString()
        : 'Monthly';

    return (
        <Card>
            <CardHeader>
                <CardTitle>Workspace / Plan</CardTitle>
                <CardDescription>Billing and Subscription Status</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/20">
                    <div>
                        <div className="uppercase text-xs font-bold text-muted-foreground mb-1">Current Plan</div>
                        <div className="text-2xl font-black uppercase tracking-tight">{planName}</div>
                    </div>
                    <div className="text-right">
                        <div className="uppercase text-xs font-bold text-muted-foreground mb-1">Status</div>
                        <div className="flex items-center gap-2">
                            {status === 'active' ? (
                                <span className="flex items-center text-green-600 font-medium">
                                    <CheckCircle2 className="w-4 h-4 mr-1" /> Active
                                </span>
                            ) : (
                                <span className="flex items-center text-red-600 font-medium">
                                    <AlertCircle className="w-4 h-4 mr-1" /> {status}
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                        <span className="text-muted-foreground block mb-1">Renewal Date</span>
                        <span className="font-medium">{renewalDate}</span>
                    </div>
                    <div>
                        <span className="text-muted-foreground block mb-1">Provider</span>
                        <span className="font-medium capitalize">{subscription?.provider || 'Helcim'}</span>
                    </div>
                </div>

                {subscription?.helcim_customer_id && (
                    <div className="text-xs text-muted-foreground bg-muted p-2 rounded">
                        ID: {subscription.helcim_customer_id}
                    </div>
                )}
            </CardContent>
            <CardFooter className="flex gap-2">
                <Button variant="outline" className="w-full">
                    <CreditCard className="w-4 h-4 mr-2" />
                    Update Payment Method
                </Button>
                <Button variant="ghost" className="w-full">
                    View Invoices
                </Button>
            </CardFooter>
        </Card>
    );
}
