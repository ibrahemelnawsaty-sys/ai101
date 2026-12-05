<?php

declare(strict_types=1);

/**
 * athar:assign-trainer — the console door to giving a trainer a cohort.
 *
 * WHY THIS SUITE EXISTS
 * Under BR-23 the enrolment IS the permission, and a row written by hand would
 * skip the audit trail and leave the trainer outside every conversation. These
 * cases hold the command to the same effects as the cohorts screen: one active
 * trainer enrolment, one audit row naming the door and the reason, the
 * trainer seated in the cohort's threads — and nothing at all when anything is
 * refused.
 *
 * @see BR-23, BR-33 · CONSTITUTION art. 5, art. 8 · D-82, D-124, D-133
 */

use App\Enums\EnrollmentStatus;
use App\Models\AuditLog;
use App\Models\Enrollment;
use App\Models\ThreadParticipant;

beforeEach(function (): void {
    freezeAt(riyadhAt('2026-10-12 12:00:00'));

    $this->cohort = makeCohort();
    $this->trainer = makeTrainer(null, ['email' => 'coach@example.test']);
});

function trainerRows(string $cohortId, string $userId): int
{
    return Enrollment::query()->where('cohort_id', $cohortId)->where('user_id', $userId)->count();
}

it('BR-23: أمر إسناد المدرب ينشئ التحاقًا نشطًا ويسجّل السبب والطريق في سجل التدقيق', function (): void {
    $this->artisan('athar:assign-trainer', [
        'email' => '  Coach@Example.test ',
        'cohort' => $this->cohort->id,
        '--reason' => 'Owner request: first cohort trainer',
        '--force' => true,
    ])->assertSuccessful();

    $row = Enrollment::query()->where('cohort_id', $this->cohort->id)->where('user_id', $this->trainer->id)->sole();
    $audit = AuditLog::query()->where('action', 'cohort.trainer_attached')->where('entity_id', $this->cohort->id)->sole();

    expect($row->role_in_cohort->value)->toBe('trainer')
        ->and($row->status)->toBe(EnrollmentStatus::Active)
        ->and($audit->after)->toBe([
            'trainer_id' => $this->trainer->id,
            'reason' => 'Owner request: first cohort trainer',
            'via' => 'console',
        ]);
});

it('D-82: المدرّب المُسنَد بالأمر يدخل قناة الإعلانات ومجموعة الدفعة كما لو أُسند من الشاشة', function (): void {
    $this->artisan('athar:assign-trainer', [
        'email' => $this->trainer->email,
        'cohort' => $this->cohort->id,
        '--reason' => 'Owner request: first cohort trainer',
        '--force' => true,
    ])->assertSuccessful();

    expect(ThreadParticipant::query()->where('user_id', $this->trainer->id)->count())->toBeGreaterThanOrEqual(2);
});

it('BR-23: أمر الإسناد يرفض بريد متدرّب وبريدًا مجهولًا ومعرّف دفعة مجهولًا ولا يكتب شيئًا', function (): void {
    $participant = makeParticipant();
    $base = ['--reason' => 'Owner request: first cohort trainer', '--force' => true];

    $this->artisan('athar:assign-trainer', ['email' => $participant->email, 'cohort' => $this->cohort->id] + $base)->assertFailed();
    $this->artisan('athar:assign-trainer', ['email' => 'nobody@example.test', 'cohort' => $this->cohort->id] + $base)->assertFailed();
    $this->artisan('athar:assign-trainer', ['email' => $this->trainer->email, 'cohort' => 'not-a-cohort'] + $base)->assertFailed();

    expect(trainerRows($this->cohort->id, $participant->id))->toBe(0)
        ->and(trainerRows($this->cohort->id, $this->trainer->id))->toBe(0)
        ->and(AuditLog::query()->where('action', 'cohort.trainer_attached')->count())->toBe(0);
});

it('BR-23: أمر الإسناد يشترط سببًا لا يقل عن عشرة أحرف ولا يكتب شيئًا بدونه ولا عند رفض التأكيد', function (): void {
    $this->artisan('athar:assign-trainer', [
        'email' => $this->trainer->email, 'cohort' => $this->cohort->id, '--reason' => 'short', '--force' => true,
    ])->assertFailed();

    $this->artisan('athar:assign-trainer', ['email' => $this->trainer->email, 'cohort' => $this->cohort->id])
        ->expectsQuestion('Reason for the assignment (written to the audit trail)', 'Owner request: first cohort trainer')
        ->expectsConfirmation('Assign '.$this->trainer->email.' to the cohort '.$this->cohort->name.'?', 'no')
        ->assertFailed();

    expect(trainerRows($this->cohort->id, $this->trainer->id))->toBe(0)
        ->and(AuditLog::query()->where('action', 'cohort.trainer_attached')->count())->toBe(0);
});

it('BR-23: تكرار الإسناد لا يكرّر الصف ولا يكسر شيئًا', function (): void {
    $args = [
        'email' => $this->trainer->email, 'cohort' => $this->cohort->id,
        '--reason' => 'Owner request: first cohort trainer', '--force' => true,
    ];

    $this->artisan('athar:assign-trainer', $args)->assertSuccessful();
    $this->artisan('athar:assign-trainer', $args)->assertSuccessful();

    expect(trainerRows($this->cohort->id, $this->trainer->id))->toBe(1);
});

it('BR-23: خيار --list يطبع الدفعات ومعرّفاتها ولا يكتب شيئًا', function (): void {
    $this->artisan('athar:assign-trainer', ['--list' => true])
        ->expectsOutputToContain($this->cohort->id)
        ->assertSuccessful();

    expect(Enrollment::query()->where('user_id', $this->trainer->id)->count())->toBe(0);
});
