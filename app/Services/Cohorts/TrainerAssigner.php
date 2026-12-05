<?php

declare(strict_types=1);

namespace App\Services\Cohorts;

use App\Enums\EnrollmentRole;
use App\Enums\EnrollmentStatus;
use App\Exceptions\TrainerAssignmentRefused;
use App\Models\Cohort;
use App\Models\Enrollment;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Services\Messages\ThreadProvisioner;
use App\Services\Tickets\TicketWorkflow;
use App\Services\Time\Clock;
use Illuminate\Support\Facades\DB;

/**
 * Giving a trainer a cohort — which, under BR-23, IS giving them permission.
 *
 * The one place the write lives, so the cohorts screen and the console command
 * cannot drift apart: the enrolment row, the audit row written BEFORE it is
 * saved (art. 8), the coordinator rule asked again under the cohort's lock
 * (D-124), the conversations the trainer is seated in (D-82), and the tickets
 * re-homed when a coordinator becomes a trainer here. WHO may do it is the
 * caller's to ask — the policy for the screen, the operator at the server for
 * the console.
 *
 * @see BR-23, BR-33 · CONSTITUTION art. 5, art. 8 · D-82, D-124, D-133
 */
final class TrainerAssigner
{
    public function __construct(
        private readonly AuditLogger $audit,
        private readonly PrimaryCoordinator $primary,
        private readonly ThreadProvisioner $threads,
        private readonly TicketWorkflow $workflow,
    ) {}

    /**
     * @param  array<string, mixed>  $context  added to the audit row's `after`
     *                                         (the console adds its reason and its door)
     *
     * @throws TrainerAssignmentRefused
     */
    public function assign(Cohort $cohort, User $trainer, array $context = []): void
    {
        $trainerId = (string) $trainer->getKey();

        // D-124 — the enrolment row is one per person and cohort: a
        // coordinator assigned here as a trainer leaves the coordination. The
        // rule is asked again under the cohort's lock, so two requests cannot
        // both take the last coordinator away.
        $leftCoordination = DB::transaction(function () use ($cohort, $trainerId, $context): bool {
            /** @var Cohort $locked */
            $locked = Cohort::query()->whereKey($cohort->getKey())->lockForUpdate()->firstOrFail();
            $wasCoordinator = $this->primary->isCoordinatorOf($locked, $trainerId);
            $refusal = $this->primary->departureRefusal($locked, $trainerId);

            if ($refusal !== null) {
                throw new TrainerAssignmentRefused($refusal);
            }

            $enrollment = Enrollment::query()->firstOrNew([
                'cohort_id' => $locked->getKey(),
                'user_id' => $trainerId,
            ]);

            $enrollment->fill([
                'role_in_cohort' => EnrollmentRole::Trainer->value,
                'status' => EnrollmentStatus::Active->value,
                'enrolled_at' => $enrollment->getAttribute('enrolled_at') ?? Clock::now(),
            ]);

            $this->audit->log('cohort.trainer_attached', $locked, null, ['trainer_id' => $trainerId] + $context);

            $enrollment->save();

            if ($wasCoordinator && $locked->getAttribute('primary_coordinator_id') === $trainerId) {
                $this->audit->log('cohort.primary_coordinator_set', $locked, [
                    'primary_coordinator_id' => $trainerId,
                ], [
                    'primary_coordinator_id' => null,
                    'reason' => 'coordinator_left',
                ]);

                $locked->update(['primary_coordinator_id' => null]);
            }

            return $wasCoordinator;
        });

        if ($leftCoordination) {
            $this->workflow->rehome(Clock::now(), $cohort);
        }

        // The announcement channel, the group, and a direct line to each
        // participant (PRD §9.13, D-82).
        $this->threads->seatTrainer($trainer, $cohort);
    }
}
