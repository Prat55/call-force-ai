import { Head, Link } from '@inertiajs/react';
import { XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { index as paymentsIndex } from '@/routes/payments';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Payments', href: paymentsIndex().url },
    { title: 'Cancelled', href: paymentsIndex().url },
];

export default function PaymentCancel() {
    return (
        <>
            <Head title="Payment Cancelled" />
            <div className="flex flex-1 items-center justify-center p-6">
                <Card className="w-full max-w-md text-center">
                    <CardHeader>
                        <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-amber-500/15 text-amber-500">
                            <XCircle className="size-6" />
                        </div>
                        <CardTitle>Checkout Cancelled</CardTitle>
                        <CardDescription>
                            No charge was made and no credits were added.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button asChild className="w-full">
                            <Link href={paymentsIndex().url}>Back to Payments</Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

PaymentCancel.layout = { breadcrumbs };
