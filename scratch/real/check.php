<?php
use App\Models\Evaluation;
use App\Models\FinalProject;
use App\Models\ProjectSubmission;
use App\Models\User;

$d = storage_path('app/scratch/real/');
$items = json_decode(file_get_contents($d.'items.json'), true);
foreach ($items as $it) {
    $hit = null;
    foreach ($it['cands'] as $id) {
        $s = ProjectSubmission::query()->whereKey($id)->first();
        $u = $s ? User::query()->whereKey($s->getAttribute('user_id'))->first() : null;
        if ($u && hash('sha256', strtolower((string) $u->getAttribute('email'))) === $it['h']) { $hit = [$s, $u]; break; }
    }
    if (! $hit) { echo $it['n'].': NOMATCH'."\n"; continue; }
    [$s, $u] = $hit;
    $p = $u->profile;
    $fp = FinalProject::query()->whereKey($s->getAttribute('final_project_id'))->first();
    $ev = Evaluation::query()->where('entity_id', $s->getKey())->first();
    echo $it['n'].': '.$s->getKey().' st='.(string) ($s->getAttribute('status')->value ?? $s->getAttribute('status')).' max='.$fp?->getAttribute('max_score').' ev='.($ev ? $ev->getAttribute('score') : 'none').' name='.$p?->getAttribute('first_name_ar').' '.$p?->getAttribute('last_name_ar').' g='.$it['g']."\n";
}
echo 'EVALUATORS: ';
foreach (User::query()->whereIn('role', ['trainer', 'admin', 'system_admin'])->get() as $u) {
    echo $u->getKey().'|'.$u->getAttribute('role')->value.'|'.($u->profile?->getAttribute('first_name_ar')).' ';
}
echo "\n";
