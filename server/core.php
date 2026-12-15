<?php
declare(strict_types=1);
// Only the public scripts know where this private directory lives.
function home(): string {
    return getenv('HELLNET_HOME') ?: dirname(__DIR__).'/hellnet-private';
}
function settings(): array {
    $file = home().'/config.php';
    return is_file($file) ? require $file : [];
}
function operatorName(array $config): string {
    $key=hash('sha256',$_SERVER['HTTP_X_HELLNET_KEY']??'');
    foreach($config['accounts'] as $name=>$digest) if(hash_equals($digest,$key)) return $name;
    return '';
}
function db(): PDO {
    if (!is_dir(home()) || !settings()) throw new RuntimeException('Run setup first.');
    $db = new PDO('sqlite:'.home().'/hellnet.sqlite', null, null, [
        PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC
    ]);
    $db->exec("PRAGMA busy_timeout=5000;
        PRAGMA foreign_keys=ON;
        CREATE TABLE IF NOT EXISTS workspace(id INTEGER PRIMARY KEY, rev INTEGER, data TEXT, author TEXT);
        INSERT OR IGNORE INTO workspace VALUES(1,0,'{}','');
        CREATE TABLE IF NOT EXISTS readers(id INTEGER PRIMARY KEY, email TEXT UNIQUE, token TEXT UNIQUE, requested INTEGER, confirmed INTEGER, consent TEXT);
        CREATE TABLE IF NOT EXISTS issues(id INTEGER PRIMARY KEY, uid TEXT UNIQUE, kind TEXT, subject TEXT, body TEXT, theme TEXT, link TEXT, created INTEGER, author TEXT);
        CREATE TABLE IF NOT EXISTS delivery(id INTEGER PRIMARY KEY, reader INTEGER REFERENCES readers ON DELETE CASCADE, issue INTEGER, due INTEGER, state TEXT DEFAULT 'pending', UNIQUE(reader,issue));
        CREATE TABLE IF NOT EXISTS syndicated(issue INTEGER PRIMARY KEY REFERENCES issues ON DELETE CASCADE);
        CREATE TABLE IF NOT EXISTS recruits(id INTEGER PRIMARY KEY AUTOINCREMENT, alias TEXT COLLATE NOCASE UNIQUE NOT NULL, digest TEXT NOT NULL, tag TEXT UNIQUE NOT NULL);
        CREATE TABLE IF NOT EXISTS room_sessions(digest TEXT PRIMARY KEY, recruit INTEGER NOT NULL REFERENCES recruits ON DELETE CASCADE, expires INTEGER NOT NULL);
        CREATE INDEX IF NOT EXISTS room_user ON room_sessions(recruit);
        CREATE TABLE IF NOT EXISTS radio_guests(id INTEGER PRIMARY KEY AUTOINCREMENT, digest TEXT NOT NULL UNIQUE, tag TEXT NOT NULL UNIQUE);
        CREATE TABLE IF NOT EXISTS radio(id INTEGER PRIMARY KEY AUTOINCREMENT, room TEXT,alias TEXT,tag TEXT,message TEXT,stamp INTEGER,sender TEXT,flagged INTEGER DEFAULT 0);
        CREATE INDEX IF NOT EXISTS radio_room ON radio(room,id);
        CREATE TABLE IF NOT EXISTS silenced(sender TEXT PRIMARY KEY,tag TEXT,until_at INTEGER);
        CREATE TABLE IF NOT EXISTS attempts(id INTEGER PRIMARY KEY, stamp INTEGER);
        CREATE TABLE IF NOT EXISTS throttle(bucket TEXT PRIMARY KEY, since INTEGER, hits INTEGER);");
    return $db;
}
function query(PDO $db,string $sql,array $args=[]): PDOStatement {
    $s=$db->prepare($sql);
    $s->execute($args);
    return $s;
}
function atomic(PDO $db, callable $work): mixed {
    $db->exec('BEGIN IMMEDIATE');
    try {
        $ret=$work();
        $db->exec('COMMIT');
        return $ret;
    } catch (Throwable $e) {
        $db->exec('ROLLBACK');
        throw $e;
    }
}
function check(bool $valid,string $reason='Invalid request.'): void {
    if (!$valid) throw new InvalidArgumentException($reason);
}
function limited(PDO $db,string $bucket,int $limit,int $now): bool {
    return atomic($db,function() use ($db,$bucket,$limit,$now){
        query($db,'DELETE FROM throttle WHERE since<=?',[$now-3600]);
        query($db,'INSERT INTO throttle VALUES(?,?,1) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1',[$bucket,$now]);
        return query($db,'SELECT hits FROM throttle WHERE bucket=?',[$bucket])->fetchColumn()>$limit;
    });
}
function subscribe(PDO $db,array $data,int $now): void {
    $email=strtolower(trim($data['email']??''));
    check(($data['consent']??false)===true && strlen($email)<=254 && filter_var($email,FILTER_VALIDATE_EMAIL)!==false);
    atomic($db,function() use($db,$email,$now){
        $r=query($db,'SELECT * FROM readers WHERE email=?',[$email])->fetch();
        if ($r && ($r['confirmed'] || $r['requested']>$now-86400)) return;
        if ($r) query($db,'DELETE FROM readers WHERE id=?',[$r['id']]);
        query($db,"INSERT INTO readers(email,token,requested,consent) VALUES(?,?,?,'stories+shows-v1')",[$email,bin2hex(random_bytes(32)),$now]);
        query($db,'INSERT INTO delivery(reader,issue,due) VALUES(?,0,?)',[$db->lastInsertId(),$now]);
    });
}
function respond(PDO $db,string $token,bool $leave,int $now): bool {
    return atomic($db,function() use ($db,$token,$leave,$now){
        $r=query($db,'SELECT * FROM readers WHERE token=?',[$token])->fetch();
        if (!$r) return false;
        if ($leave) {
            query($db,'DELETE FROM readers WHERE id=?',[$r['id']]);
            return true;
        }
        if ($r['confirmed']) return true;
        if ($r['requested']<=$now-172800) return false;
        query($db,'UPDATE readers SET confirmed=? WHERE id=?',[$now,$r['id']]);
        query($db,'DELETE FROM delivery WHERE reader=? AND issue=0',[$r['id']]);
        query($db,"INSERT INTO delivery(reader,issue,due) SELECT ?,id,? FROM issues WHERE kind='story' ORDER BY id",[$r['id'],$now]);
        return true;
    });
}
function issue(PDO $db,array $d,string $author,int $now): void {
    check(is_string($d['uid']??null) && preg_match('/^[a-zA-Z0-9-]{8,80}$/D',$d['uid'])===1);
    check(in_array($d['kind']??'', ['story','broadcast'],true));
    check(in_array($d['theme']??'', ['Ember','Paper','Midnight'],true));
    check(is_string($d['subject']??null) && trim($d['subject'])!=='' && strlen($d['subject'])<=180 && !preg_match('/[[:cntrl:]]/',$d['subject']));
    check(is_string($d['body']??null) && trim($d['body'])!=='' && strlen($d['body'])<=20000);
    check(is_string($d['link']??null) && ($d['link']==='' || (str_starts_with($d['link'],'https://') && filter_var($d['link'],FILTER_VALIDATE_URL))));
    atomic($db,function() use($db,$d,$author,$now){
        if(query($db,'SELECT id FROM issues WHERE uid=?',[$d['uid']])->fetchColumn()) return;
        query($db,'INSERT INTO issues(uid,kind,subject,body,theme,link,created,author) VALUES(?,?,?,?,?,?,?,?)',
            [$d['uid'],$d['kind'],$d['subject'],$d['body'],$d['theme'],$d['link'],$now,$author]);
        $issue=$db->lastInsertId();
        if(($d['rss']??false)===true)query($db,'INSERT INTO syndicated(issue) VALUES(?)',[$issue]);
        query($db,'INSERT INTO delivery(reader,issue,due) SELECT id,?,? FROM readers WHERE confirmed IS NOT NULL',[$issue,$now]);
    });
}
function report(PDO $db,int $now): array {
    $row=query($db,'SELECT * FROM workspace WHERE id=1')->fetch();
    $row['data']=json_decode($row['data']);
    $row['readers']=query($db,'SELECT count(*) FROM readers WHERE confirmed IS NOT NULL')->fetchColumn();
    $row['used']=query($db,'SELECT count(*) FROM attempts WHERE stamp>?',[$now-86400])->fetchColumn();
    $row['issues']=query($db,"SELECT i.*, count(d.id) total, coalesce(sum(d.state='sent'),0) sent, coalesce(sum(d.state IN ('failed','sending')),0) review FROM issues i LEFT JOIN delivery d ON i.id=d.issue GROUP BY i.id ORDER BY i.id DESC")->fetchAll();
    return $row;
}
function validShows(array $shows): void {
    $ids=[];
    foreach ($shows as $s) {
        if(isset($s['uid'])){
            check(preg_match('/^[a-z0-9-]{8,80}$/iD',$s['uid'])===1 && !isset($ids[$s['uid']]),'Invalid or repeated show ID.');
            $ids[$s['uid']]=true;
        }
        foreach (['when','zone','city','venue','url'] as $k) check(is_string($s[$k]??null) && strlen($s[$k])<=500);
        check(trim($s['city'])!=='' && trim($s['venue'])!=='');
        check(in_array($s['zone'],DateTimeZone::listIdentifiers(),true),'Use an IANA time zone such as Europe/Paris.');
        $dt=DateTimeImmutable::createFromFormat('!Y-m-d\\TH:i',$s['when'],new DateTimeZone($s['zone']));
        check($dt && $dt->format('Y-m-d\\TH:i')===$s['when'],'Check the show date and time.');
        check($s['url']==='' || (str_starts_with($s['url'],'https://') && filter_var($s['url'],FILTER_VALIDATE_URL)),'Use HTTPS ticket URLs.');
    }
}
function shows(PDO $db,int $now): array {
    $data=json_decode(query($db,'SELECT data FROM workspace WHERE id=1')->fetchColumn(),true);
    $public=[];
    foreach($data['shows']??[] as $s) {
        if(($s['published']??false)!==true) continue;
        $t=(new DateTimeImmutable($s['when'],new DateTimeZone($s['zone'])))->getTimestamp();
        if($t+14400<$now) continue;
        $public[]=array_intersect_key($s,array_flip(['when','zone','city','venue','url']))+[
            'stamp'=>$t,'uid'=>$s['uid']??hash('sha256',$s['city'].$s['venue'].$t),
            'sequence'=>max(0,(int)($s['sequence']??0)),'updated'=>(int)($s['updated']??$t)
        ];
    }
    usort($public,fn($a,$b)=>$a['stamp']<=>$b['stamp']);
    return $public;
}
function esc(string $s): string {return htmlspecialchars($s,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');}
function message(array $job,string $base): array {
    $confirm=!$job['issue'];
    $url=esc($base).'/respond.php?mode='.($confirm?'confirm':'leave').'&amp;t='.$job['token'];
    $subject=$confirm?'Confirm your place on Hellnet':$job['subject'];
    $body=$confirm?'Confirm that you want Tales of the Dark Sinners stories and show alerts. If you did not sign up, ignore this message. The link expires 48 hours after signup.':$job['body'];
    [$bg,$ink,$accent]=match($job['theme']){'Paper'=>['#efe4cf','#201710','#ac2f17'],'Midnight'=>['#0c1026','#f3f1ff','#a89aff'],default=>['#110e0c','#f1e7cf','#ff6444']};
    $html='<div style="background:'.$bg.';color:'.$ink.';font:18px/1.5 VT323,monospace;padding:32px;max-width:580px;margin:auto"><b style="color:'.$accent.'">CYBERANGELS / HELLNET</b><h1 style="font: 900 32px VT323,monospace">'.esc($subject).'</h1><p>'.nl2br(esc($body)).'</p>';
    if (!$confirm && $job['link']) $html.='<p><a style="color:'.$accent.'" href="'.esc($job['link']).'">View dispatch ↗</a></p>';
    return [$subject,$html.'<hr><p>Tales of the Dark Sinners · darksynth@cyberangels.run</p><a style="color:'.$accent.'" href="'.$url.'">'.($confirm?'Confirm subscription':'Unsubscribe').'</a></div>'];
}
// A reservation counts even when a transport fails. Never auto-retry an ambiguous send.
function pump(PDO $db,int $now,callable $transport): bool {
    $job=atomic($db,function() use($db,$now){
        query($db,'DELETE FROM readers WHERE confirmed IS NULL AND requested<=?',[$now-172800]);
        query($db,'DELETE FROM attempts WHERE stamp<=?',[$now-86400]);
        if(query($db,'SELECT count(*) FROM attempts')->fetchColumn()>=100 ||
           query($db,'SELECT count(*) FROM attempts WHERE stamp>?',[$now-60])->fetchColumn()>=10) return null;
        $job=query($db,"SELECT d.id,d.issue,r.email,r.token,i.kind,i.subject,i.body,i.theme,i.link
          FROM delivery d JOIN readers r ON r.id=d.reader LEFT JOIN issues i ON i.id=d.issue
          WHERE d.state='pending' AND d.due<=? AND
          ((d.issue=0 AND r.confirmed IS NULL) OR (r.confirmed IS NOT NULL AND
          (i.kind='broadcast' OR (i.kind='story' AND NOT EXISTS (
            SELECT 1 FROM delivery prev JOIN issues earlier ON prev.issue=earlier.id
            WHERE prev.reader=d.reader AND earlier.kind='story' AND earlier.id<i.id
            AND (prev.state<>'sent' OR prev.due>?)
          ))))) ORDER BY (d.issue=0) DESC,d.due,d.id LIMIT 1",[$now,$now-86400])->fetch();
        if(!$job) return null;
        query($db,"UPDATE delivery SET state='sending' WHERE id=?",[$job['id']]);
        query($db,'INSERT INTO attempts(stamp) VALUES(?)',[$now]);
        return $job;
    });
    if(!$job) return false;
    if(!query($db,'SELECT id FROM delivery WHERE id=?',[$job['id']])->fetchColumn()) return true;
    try {$ok=$transport($job);} catch(Throwable $e){$ok=false;}
    query($db,'UPDATE delivery SET state=?,due=? WHERE id=?',[$ok?'sent':'failed',$now,$job['id']]);
    return true;
}
