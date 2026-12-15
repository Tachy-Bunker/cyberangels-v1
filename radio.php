<?php
declare(strict_types=1);
// The public chat session is independent from operator sign-in and the mailing list.
function cleanRadio(PDO $db,int $now): void {
    query($db,'DELETE FROM room_sessions WHERE expires<=?',[$now]);
    query($db,'DELETE FROM radio WHERE stamp<?',[$now-604800]);
    query($db,'DELETE FROM silenced WHERE until_at<=?',[$now]);
}
function channel(string $value): string {
    check(in_array($value,['lobby','music','shows','theories'],true),'Unknown channel.');
    return $value;
}
function radioCookie(string $token,int $expires): void {
    $local=in_array($_SERVER['SERVER_NAME']??'',['localhost','127.0.0.1','::1'],true);
    setcookie('hellnet_room',$token,[
        'expires'=>$expires, 'path'=>'/', 'httponly'=>true, 'samesite'=>'Strict', 'secure'=>!$local
    ]);
}
function recruit(PDO $db,string $digest,int $now): ?array {
    $row=query($db,'SELECT r.id,r.alias,r.tag FROM recruits r JOIN room_sessions s ON r.id=s.recruit WHERE s.digest=? AND s.expires>?',[$digest,$now])->fetch();
    return $row?:null;
}
function enroll(PDO $db,array $data,string $ip,int $now): array {
    $signup=$data['cmd']==='signup';
    if(limited($db,'enroll'.$ip,30,$now))reply(['error'=>'Please wait before trying again.'],429);
    $name=$data['nickname']??'';
    $password=$data['password']??'';
    check(is_string($name) && preg_match('/^[A-Za-z0-9_-]{2,20}$/D',$name)===1,'Nickname must be 2–20 characters. Use A–Z, 0–9, - or _.');
    check(!preg_match('/^(system|admin|cyberangels?|hellpolice|moderator|operator)$/iD',$name),'Reserved callsign.');
    check(is_string($password) && strlen($password)>=8 && strlen($password)<=72 && !str_contains($password,chr(0)),'Use a password of 8–72 bytes.');
    $token=bin2hex(random_bytes(32));
    $expires=$now+30*86400;
    $hash=$row=null;
    if($signup){
        $hash=password_hash($password,PASSWORD_DEFAULT);
    }else{
        $row=query($db,'SELECT id,digest FROM recruits WHERE alias=?',[$name])->fetch();
        if(!$row || !password_verify($password,$row['digest']))reply(['error'=>'Nickname or password is incorrect.'],401);
    }
    $digest=hash('sha256',$token);
    $user=atomic($db,function() use($db,$signup,$name,$hash,$row,$digest,$expires,$now){
        if($signup){
            $insert=query($db,'INSERT OR IGNORE INTO recruits(alias,digest,tag) VALUES(?,?,?)',[$name,$hash,bin2hex(random_bytes(4))]);
            check($insert->rowCount()===1,'Nickname already taken. Use /login or choose another.');
            $id=$db->lastInsertId();
        }else $id=$row['id'];
        query($db,'INSERT INTO room_sessions VALUES(?,?,?)',[$digest,$id,$expires]);
        return recruit($db,$digest,$now);
    });
    radioCookie($token,$expires);
    return $user;
}
function chat(PDO $db,array $data,string $ip,int $now): array {
    $room=channel($data['room']??'');
    $cmd=$data['cmd']??'read';
    $session=hash('sha256',$_COOKIE['hellnet_room']??'');
    $user=recruit($db,$session,$now);
    if(in_array($cmd,['signup','login'],true)){
        check(!$user,'Already connected. Use /logout first.');
        $user=enroll($db,$data,$ip,$now);
    } elseif($cmd==='reset'||$cmd==='logout'){
        check($user!==null,'Log in first.');
        if($cmd==='reset'){
            check(($data['confirm']??'')===$user['alias'],'Confirm which account to delete.');
            atomic($db,function() use($db,$user){
                query($db,'DELETE FROM radio WHERE tag=?',[$user['tag']]);
                query($db,'DELETE FROM recruits WHERE id=?',[$user['id']]);
            });
        } else query($db,'DELETE FROM room_sessions WHERE digest=?',[$session]);
        radioCookie('',1);
        $user=null;
    } elseif($cmd==='say'){
        if(!$user)reply(['error'=>'Use /signup or /login before posting.'],401);
        $alias=$user['alias'];
        $tag=$user['tag'];
        $line=trim($data['message']??'');
        check($line!=='' && preg_match('/^[^\p{Cc}\p{Cf}]{1,420}$/uD',$line)===1,'Enter a single line of up to 420 characters.');
        check(!str_starts_with($line,'/'),'Commands are never posted in the room.');
        if(query($db,'SELECT 1 FROM silenced WHERE (sender=? OR tag=?) AND until_at>?',[$ip,$tag,$now])->fetchColumn())reply(['error'=>'Posting is temporarily paused.'],403);
        if(limited($db,'chat'.$ip,60,$now))reply(['error'=>'Hourly limit reached.'],429);
        atomic($db,function()use($db,$room,$alias,$tag,$line,$now,$ip,$session){
            check(recruit($db,$session,$now)!==null,'Your session ended.');
            $recent=query($db,'SELECT count(*) FROM radio WHERE sender=? AND stamp>?',[$ip,$now-30])->fetchColumn();
            check($recent<5,'Wait a few seconds before posting again.');
            query($db,'INSERT INTO radio(room,alias,tag,message,stamp,sender) VALUES(?,?,?,?,?,?)',[$room,$alias,$tag,$line,$now,$ip]);
        });
    } elseif($cmd==='flag'){
        if(limited($db,'flag'.$ip,15,$now))reply(['error'=>'Report limit reached.'],429);
        query($db,'UPDATE radio SET flagged=1 WHERE id=? AND room=?',[(int)($data['id']??0),$room]);
    } else check($cmd==='read');
    $rows=query($db,'SELECT id,alias,tag,message,stamp FROM radio WHERE room=? AND stamp>=? ORDER BY id DESC LIMIT 60',[$room,$now-604800])->fetchAll();
    return ['messages'=>array_reverse($rows),'nickname'=>$user['alias']??null];
}
function moderate(PDO $db,array $data,int $now): array {
    cleanRadio($db,$now);
    $id=(int)($data['id']??0);
    $action=$data['cmd']??'read';
    if($action==='mute'){
        query($db,'INSERT OR REPLACE INTO silenced(sender,tag,until_at) SELECT sender,tag,? FROM radio WHERE id=?',[$now+86400,$id]);
    }
    if(in_array($action,['mute','delete'],true))query($db,'DELETE FROM radio WHERE id=?',[$id]);
    if($action==='clear')query($db,'UPDATE radio SET flagged=0 WHERE id=?',[$id]);
    return ['messages'=>query($db,'SELECT id,alias,tag,room,message,stamp,flagged FROM radio ORDER BY flagged DESC,id DESC LIMIT 200')->fetchAll()];
}
function puzzle(PDO $db,array $data,string $ip,int $now,array $config): never {
    if(limited($db,'vault'.$ip,25,$now))reply(['error'=>'Too many attempts. Try again later.'],429);
    $answer=strtoupper(trim($data['answer']??''));
    $puzzle=$config['puzzle']??[];
    if(!$puzzle)reply(['error'=>'No sealed case is available yet.'],503);
    if(!hash_equals($puzzle['digest'],hash('sha256',$answer)))reply(['error'=>'No match. Read from the highest frequency down.'],422);
    if(($data['media']??false)===true){
        $path=home().'/'.basename($puzzle['file']);
        $mime=['mp4'=>'video/mp4','mp3'=>'audio/mpeg','webm'=>'video/webm','ogg'=>'audio/ogg'][pathinfo($path,PATHINFO_EXTENSION)]??'';
        if(!$mime||!is_file($path))reply(['error'=>'No tape is mounted.'],404);
        header('Content-Type: '.$mime);
        header('X-Content-Type-Options: nosniff');
        header('Content-Length: '.filesize($path));
        readfile($path);
        exit;
    }
    reply(['title'=>$puzzle['title'],'note'=>$puzzle['note'],'media'=>is_file(home().'/'.basename($puzzle['file']))]);
}
