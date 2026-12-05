<?php

declare(strict_types=1);

namespace App\Exceptions;

use RuntimeException;

/**
 * A trainer cannot be given this cohort because the same enrolment row is the
 * seat of a coordinator the cohort cannot lose (D-124). Carries the refusal
 * code PrimaryCoordinator::departureRefusal() returned, so each door — the
 * cohorts screen and the console — words it for its own reader.
 *
 * @see BR-23 · D-124, D-133
 */
final class TrainerAssignmentRefused extends RuntimeException
{
    public function __construct(public readonly string $reason)
    {
        parent::__construct('Trainer assignment refused: '.$reason);
    }
}
