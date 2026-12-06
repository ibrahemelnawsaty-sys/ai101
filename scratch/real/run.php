<?php
use App\Events\GradeRecorded;
use App\Models\Evaluation;
use App\Models\ProjectSubmission;
use App\Models\User;
use App\Services\Grading\EvaluationRecorder;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Mail;

$d = storage_path('app/scratch/real/');
$subject = 'تقييم المشروع الختامي | البرنامج التأسيسي في الذكاء الاصطناعي';
$items = json_decode(file_get_contents($d.'items.json'), true);

$evaluator = User::query()->whereIn('email', ['ahmadsamiabdelaziz@gmail.com', 'ahmad.sami@athar-dev.edu.sa'])->first();
if (! $evaluator) { echo "NO EVALUATOR\n"; return; }
echo 'evaluator='.$evaluator->getKey().' role='.$evaluator->getAttribute('role')->value."\n";

// One mail per grade: the platform's own "grade recorded" letter would be a second one.
Event::forget(GradeRecorded::class);

foreach ($items as $it) {
    $hit = null;
    foreach ($it['cands'] as $id) {
        $s = ProjectSubmission::query()->whereKey($id)->first();
        $u = $s ? User::query()->whereKey($s->getAttribute('user_id'))->first() : null;
        if ($u && hash('sha256', strtolower((string) $u->getAttribute('email'))) === $it['h']) { $hit = [$s, $u]; break; }
    }
    if (! $hit) { echo $it['n'].': NOMATCH skip'."\n"; continue; }
    [$s, $u] = $hit;

    if (! Evaluation::query()->where('entity_id', $s->getKey())->exists()) {
        try {
            app(EvaluationRecorder::class)->recordProject($evaluator, $s, (float) $it['score'], $it['feedback']);
            echo $it['n'].': recorded '.$it['score']."\n";
        } catch (\Throwable $e) {
            echo $it['n'].': RECORD FAILED '.$e::class.' '.$e->getMessage().' -> no mail'."\n";
            continue;
        }
    } else {
        echo $it['n'].': already graded'."\n";
    }

    $flag = $d.'sent-'.$it['n'].'.flag';
    $fh = @fopen($flag, 'x');
    if ($fh === false) { echo $it['n'].': mail already sent'."\n"; continue; }
    fclose($fh);

    $p = $u->profile;
    $html = str_replace(['@@F@@', '@@L@@'], [(string) $p->getAttribute('first_name_ar'), (string) $p->getAttribute('last_name_ar')], $it['html']);
    try {
        Mail::send([], [], function ($m) use ($d, $html, $subject, $u) {
            $cid = $m->embed($d.'logo-white.png');
            $m->to((string) $u->getAttribute('email'))->subject($subject)->html(str_replace('{{LOGO}}', $cid, $html));
        });
        echo $it['n'].': mailed'."\n";
    } catch (\Throwable $e) {
        @unlink($flag);
        echo $it['n'].': MAIL FAILED '.$e::class.' '.$e->getMessage()."\n";
    }
}
echo "done\n";
