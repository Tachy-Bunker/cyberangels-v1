<?php
declare(strict_types=1);
require __DIR__.'/core.php';
header('Referrer-Policy: no-referrer');
header('Cache-Control: no-store');
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'");
ini_set('display_errors','0');
$leave=($_GET['mode']??'')==='leave';
$label=$leave?'Unsubscribe':'Confirm subscription';
$token=$_GET['t']??'';
$valid=is_string($token) && preg_match('/^[a-f0-9]{64}$/D',$token) && in_array($_GET['mode']??'', ['leave','confirm'],true);
if(!$valid) $message='This link is invalid.';
elseif($_SERVER['REQUEST_METHOD']==='POST'){
    try {
        $message=respond(db(),$token,$leave,time()) ? ($leave?'Subscription removed.':'You’re on the bounty roster.') : 'This link has expired or was already removed.';
    } catch(Throwable $e){$message='Service unavailable. Please try again later.';}
}
?><!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Hellnet · Email preferences</title>
<body style="margin:12vh 8vw;background:#100d0b;color:#f1e7cf;font:18px VT323,monospace"><b style="color:#ff5335">CYBERANGELS / HELLNET</b><h1>Tales of the Dark Sinners</h1>
<?php if(isset($message)): ?><p><?=esc($message)?></p><?php else: ?><form method="post"><button style="padding:14px;background:#ff5335;border:0;font:inherit"><?=esc($label)?></button></form><?php endif; ?>
<p><a style="color:inherit" href="./">Return to the notice</a></p></body></html>
