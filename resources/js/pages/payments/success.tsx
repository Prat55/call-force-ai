import { Head, Link } from '@inertiajs/react';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { index as paymentsIndex } from '@/routes/payments';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Payments', href: paymentsIndex().url },
    { title: 'Success', href: paymentsIndex().url },
];

export default function PaymentSuccess({ sessionId }: { sessionId?: string | null }) {
    return (
        <>
            <Head title="Payment Successful" />
            <div className="flex flex-1 items-center justify-center p-6">
                <Card className="w-full max-w-md text-center">
                    <CardHeader>
                        <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
                            <CheckCircle2 className="size-6" />
                        </div>
                        <CardTitle>Checkout Completed</CardTitle>
                        <CardDescription>
                            Credits are fulfilled automatically when the Stripe webhook is
                            processed.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {sessionId && (
                            <p className="font-mono text-xs text-muted-foreground">
                                Session: {sessionId}
                            </p>
                        )}
                        <Button asChild className="w-full">
                            <Link href={paymentsIndex().url}>Back to Payments</Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

PaymentSuccess.layout = { breadcrumbs };
