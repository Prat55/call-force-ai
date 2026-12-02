<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Services\StripeWebhookHandler;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Stripe\Exception\SignatureVerificationException;
use UnexpectedValueException;

class StripeWebhookController extends Controller
{
    public function __construct(
        protected StripeWebhookHandler $webhookHandler,
    ) {}

    public function __invoke(Request $request): Response
    {
        $payload = $request->getContent();
        $signature = (string) $request->header('Stripe-Signature', '');

        try {
            $this->webhookHandler->handle($payload, $signature);
        } catch (SignatureVerificationException|UnexpectedValueException) {
            return response('Invalid Stripe signature.', 400);
        }

        return response('Webhook handled.', 200);
    }
}
