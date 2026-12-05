<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Enums\UserRole;
use App\Exceptions\TrainerAssignmentRefused;
use App\Models\Cohort;
use App\Models\User;
use App\Services\Cohorts\TrainerAssigner;
use Illuminate\Console\Command;

/**
 * Give an existing trainer account a cohort from the console.
 *
 * WHY THIS EXISTS (D-133)
 * Under BR-23 a trainer's enrolment in a cohort IS their permission, and the
 * only door was the general supervisor's cohorts screen. This is the second
 * door for the operator at the server — when that screen cannot be used — and
 * it is the SAME door behind: TrainerAssigner writes the enrolment, the audit
 * row, the conversations and the coordinator rule exactly as the screen does.
 * A row inserted by hand would have skipped the audit trail (art. 8) and left
 * the trainer without a channel to their trainees (D-82).
 *
 *  · the account must exist and be a trainer or general supervisor, the same
 *    list the screen's request validates; nothing is created.
 *  · a reason is required and written to the audit row with the door used.
 *  · `--list` prints the cohorts and their ids, and writes nothing.
 *
 * @see BR-23, BR-33 · CONSTITUTION art. 5, art. 8 · D-82, D-124, D-133
 */
final class AssignTrainer extends Command
{
    /** The same floor the role-change command and the interface enforce. */
    private const REASON_MIN = 10;

    /** @var string */
    protected $signature = 'athar:assign-trainer
        {email? : Login address of an existing trainer account}
        {cohort? : Cohort id, from --list}
        {--list : Print the cohorts and their ids, and write nothing}
        {--reason= : Why the trainer is assigned; it is written to the audit trail}
        {--force : Do not ask for confirmation}';

    /** @var string */
    protected $description = 'Give an existing trainer account a cohort, through the same door as the cohorts screen.';

    public function handle(TrainerAssigner $assigner): int
    {
        if ($this->option('list') === true) {
            return $this->listCohorts();
        }

        $email = mb_strtolower(trim((string) $this->argument('email')));
        $cohortId = trim((string) $this->argument('cohort'));

        if ($email === '' || $cohortId === '') {
            $this->error('Give the trainer\'s e-mail and the cohort id. Run with --list to see the ids.');

            return self::FAILURE;
        }

        /** @var User|null $trainer */
        $trainer = User::query()
            ->where('email', $email)
            ->whereIn('role', [UserRole::Trainer->value, UserRole::Admin->value])
            ->first();

        if ($trainer === null) {
            $this->error('No trainer or general supervisor account uses this address. Nothing was changed.');

            return self::FAILURE;
        }

        /** @var Cohort|null $cohort */
        $cohort = Cohort::query()->find($cohortId);

        if ($cohort === null) {
            $this->error('No cohort has this id. Run with --list to see the ids. Nothing was changed.');

            return self::FAILURE;
        }

        $reason = $this->reason();

        if ($reason === null) {
            $this->error('A reason of at least '.self::REASON_MIN.' characters is required. Nothing was changed.');

            return self::FAILURE;
        }

        if ($this->option('force') !== true
            && ! $this->confirm('Assign '.$email.' to the cohort '.(string) $cohort->getAttribute('name').'?', false)) {
            $this->line('Nothing was changed.');

            return self::FAILURE;
        }

        try {
            $assigner->assign($cohort, $trainer, ['reason' => $reason, 'via' => 'console']);
        } catch (TrainerAssignmentRefused $refusal) {
            $this->error('Refused: this account is a coordinator the cohort cannot lose ('.$refusal->reason.'). Nothing was changed.');
            $this->line('Seat another coordinator first (D-124), then run this again.');

            return self::FAILURE;
        }

        $this->info($email.' is now a trainer of '.(string) $cohort->getAttribute('name').'.');
        $this->line('It takes effect on the account\'s next request (BR-28).');

        return self::SUCCESS;
    }

    private function listCohorts(): int
    {
        $rows = Cohort::query()
            ->orderByDesc('start_date')
            ->get()
            ->map(static fn (Cohort $cohort): array => [
                (string) $cohort->getKey(),
                (string) $cohort->getAttribute('name'),
                (string) $cohort->getAttribute('status')->value,
            ])
            ->all();

        $this->table(['id', 'name', 'status'], $rows);

        return self::SUCCESS;
    }

    /** The reason given, or asked for; null when it is too short to mean anything. */
    private function reason(): ?string
    {
        $given = $this->option('reason');

        $reason = is_string($given) && $given !== ''
            ? $given
            : (string) $this->ask('Reason for the assignment (written to the audit trail)');

        $reason = trim($reason);

        return mb_strlen($reason) >= self::REASON_MIN ? $reason : null;
    }
}
