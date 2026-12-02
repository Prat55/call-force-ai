<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\CampaignStatus;
use App\Enums\ContactStatus;
use App\Models\CampaignContact;
use Illuminate\Http\UploadedFile;
use Maatwebsite\Excel\Concerns\ToArray;
use Maatwebsite\Excel\Concerns\WithCustomValueBinder;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Facades\Excel;
use PhpOffice\PhpSpreadsheet\Cell\StringValueBinder;

class CampaignImportService
{
    public const int MAX_CONTACTS = 5000;

    /**
     * @return array{
     *     accepted: list<array{phone_e164: string, name: string|null, context: string|null, custom_fields: array<string, mixed>|null}>,
     *     accepted_count: int,
     *     invalid: list<array{row: int, phone: string, reason: string}>,
     *     duplicates_count: int,
     *     blocked: list<array{row: int, phone: string}>,
     * }
     */
    public function parseAndValidate(UploadedFile $file, int $organizationId, ?int $ignoreCampaignId = null): array
    {
        $importer = new class extends StringValueBinder implements ToArray, WithCustomValueBinder, WithHeadingRow
        {
            /** @var array<int, array<string, mixed>> */
            public array $rows = [];

            /**
             * @param  array<int, array<string, mixed>>  $array
             */
            public function array(array $array): void
            {
                $this->rows = $array;
            }
        };

        $sheets = Excel::toArray($importer, $file);
        $rawRows = $sheets[0] ?? [];

        $activeNumbers = $this->activeOrganizationNumbers($organizationId, $ignoreCampaignId);

        $accepted = [];
        $invalid = [];
        $blocked = [];
        $seen = [];
        $duplicatesCount = 0;

        foreach ($rawRows as $index => $row) {
            $rowNumber = $index + 2; // 1-based + header row
            $phone = trim((string) ($row['phone'] ?? $row['phone_e164'] ?? ''));

            if ($phone === '' || preg_match('/^\+[1-9]\d{7,14}$/', $phone) !== 1) {
                $invalid[] = [
                    'row' => $rowNumber,
                    'phone' => $phone,
                    'reason' => 'Invalid E.164 phone number (expected e.g. +14155550100).',
                ];

                continue;
            }

            if (isset($seen[$phone])) {
                $duplicatesCount++;

                continue;
            }
            $seen[$phone] = true;

            if (isset($activeNumbers[$phone])) {
                $blocked[] = [
                    'row' => $rowNumber,
                    'phone' => $phone,
                ];

                continue;
            }

            if (count($accepted) >= self::MAX_CONTACTS) {
                $invalid[] = [
                    'row' => $rowNumber,
                    'phone' => $phone,
                    'reason' => 'Exceeded maximum contacts cap of '.self::MAX_CONTACTS.'.',
                ];

                continue;
            }

            $name = isset($row['name']) && trim((string) $row['name']) !== ''
                ? trim((string) $row['name'])
                : null;
            $context = isset($row['context']) && trim((string) $row['context']) !== ''
                ? trim((string) $row['context'])
                : null;

            $customFields = [];
            foreach ($row as $key => $value) {
                if (in_array((string) $key, ['phone', 'phone_e164', 'name', 'context'], true)) {
                    continue;
                }
                if ($value !== null && trim((string) $value) !== '') {
                    $customFields[(string) $key] = $value;
                }
            }

            $accepted[] = [
                'phone_e164' => $phone,
                'name' => $name,
                'context' => $context,
                'custom_fields' => $customFields !== [] ? $customFields : null,
            ];
        }

        return [
            'accepted' => $accepted,
            'accepted_count' => count($accepted),
            'invalid' => $invalid,
            'duplicates_count' => $duplicatesCount,
            'blocked' => $blocked,
        ];
    }

    /**
     * @return array<string, true>
     */
    protected function activeOrganizationNumbers(int $organizationId, ?int $ignoreCampaignId): array
    {
        $numbers = CampaignContact::query()
            ->join('campaigns', 'campaigns.id', '=', 'campaign_contacts.campaign_id')
            ->where('campaigns.organization_id', $organizationId)
            ->whereIn('campaigns.status', [
                CampaignStatus::Queued->value,
                CampaignStatus::Running->value,
                CampaignStatus::Paused->value,
            ])
            ->where('campaign_contacts.status', '!=', ContactStatus::Cancelled->value)
            ->when($ignoreCampaignId !== null, fn ($q) => $q->where('campaigns.id', '!=', $ignoreCampaignId))
            ->pluck('campaign_contacts.phone_e164')
            ->all();

        $lookup = [];
        foreach ($numbers as $number) {
            $lookup[(string) $number] = true;
        }

        return $lookup;
    }
}
