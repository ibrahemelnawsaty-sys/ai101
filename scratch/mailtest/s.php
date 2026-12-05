<?php

// One-off: sends two preview letters to the owner's own address. Guarded by a lock file.
use Illuminate\Support\Facades\Mail;

$d = storage_path('app/scratch/mailtest/');
if (file_exists($d.'sent.lock')) {
    echo 'already';

    return;
}
file_put_contents($d.'sent.lock', '1');

$to = ['ahmadsamiabdelaziz@gmail.com', 'ahmad.sami@athar-dev.edu.sa'];
foreach (['m', 'f'] as $k) {
    $html = file_get_contents($d.$k.'.html');
    $subject = trim(file_get_contents($d.'subject-'.$k.'.txt'));
    Mail::send([], [], function ($m) use ($d, $html, $subject, $to) {
        $cid = $m->embed($d.'logo-white.png');
        $m->to($to)->subject($subject)->html(str_replace('{{LOGO}}', $cid, $html));
    });
}
echo 'sent';
