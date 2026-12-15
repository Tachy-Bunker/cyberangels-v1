<?php
declare(strict_types=1);
require __DIR__.'/core.php';
require __DIR__.'/radio.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
ini_set('display_errors','0');
function reply(array $payload,int $status=200): never {
    http_response_code($status);
    echo json_encode($payload,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);
    exit;
}
try {
    $config=settings();
    $action=$_GET['action']??'';
    $now=time();
    if($action==='shows') {
        if(!$config)reply(['shows'=>[],'musicUrl'=>'']);
        $db=db();
        $workspace=json_decode(query($db,'SELECT data FROM workspace WHERE id=1')->fetchColumn(),true);
        reply(['shows'=>shows($db,$now),'musicUrl'=>$workspace['musicUrl']??'']);
    }
    if(!$config) reply(['error'=>'Workspace not configured.'],503);
    if($_SERVER['REQUEST_METHOD']!=='POST' || !str_starts_with($_SERVER['CONTENT_TYPE']??'','application/json')) reply(['error'=>'JSON POST required.'],405);
    $db=db();
    $raw=file_get_contents('php://input',false,null,0,2000001);
    check(strlen($raw)<=2000000,'Team records exceed 2 MB. Archive older records first.');
    $data=json_decode($raw,true);
    check(is_array($data));
    $ip=hash_hmac('sha256',$_SERVER['REMOTE_ADDR'],$config['salt']);
    if($action==='puzzle'){
        if(!($config['puzzle_enabled']??false))reply(['error'=>'Unknown action.'],404);
        puzzle($db,$data,$ip,$now,$config);
    }
    if($action==='chat'){
        if(!($config['chat']??false))reply(['error'=>'The radio desk is closed.'],503);
        if(($_SERVER['HTTP_SEC_FETCH_SITE']??'same-origin')==='cross-site') reply(['error'=>'Use the Hellnet terminal.'],403);
        reply(chat($db,$data,$ip,$now));
    }
    if($action==='subscribe'){
        if(!in_array($config['mode'],['capture','mail'],true)) reply(['error'=>'Signups paused.'],503);
        if(limited($db,'sub'.$ip,8,$now)) reply(['error'=>'Try later.'],429);
        subscribe($db,$data,$now);
        reply(['ok'=>true]);
    }
    $author=operatorName($config);
    if(!$author) {
        if(limited($db,'login'.$ip,12,$now)) reply(['error'=>'Try later.'],429);
        reply(['error'=>'Check your operator key.'],401);
    }
    if ($action==='moderate') reply(moderate($db,$data,$now));
    if ($action==='save'){
        $shared=array_intersect_key($data['data']??[],array_flip(['shows','bookings','posts','drafts','lore']));
        foreach(['shows','bookings','posts','drafts','lore'] as $k) check(is_array($shared[$k]??null) && array_is_list($shared[$k]));
        validShows($shared['shows']);
        $url=$data['data']['musicUrl']??'';
        check(is_string($url) && ($url==='' || (strlen($url)<=2048 && str_starts_with($url,'https://') && filter_var($url,FILTER_VALIDATE_URL) && !parse_url($url,PHP_URL_USER))),'Use an HTTPS music link.');
        $shared['musicUrl']=$url;
        $changed=query($db,'UPDATE workspace SET rev=rev+1,data=?,author=? WHERE id=1 AND rev=?',[json_encode($shared,JSON_THROW_ON_ERROR),$author,$data['rev']??-1])->rowCount();
        if(!$changed) reply(['error'=>'A teammate saved changes. Export your work, then pull the latest version before merging.'],409);
    } elseif ($action==='issue'){
        check(in_array($config['mode'],['capture','mail'],true),'Mail is paused.');
        issue($db,$data,$author,$now);
    } elseif ($action!=='load') reply(['error'=>'Unknown action.'],404);
    reply(report($db,$now)+['operator'=>$author,'mode'=>$config['mode']]);
} catch(InvalidArgumentException $e){reply(['error'=>$e->getMessage()],422);}
catch(Throwable $e){reply(['error'=>'Service unavailable. Check the private configuration.'],503);}
