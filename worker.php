<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli') exit;
require __DIR__.'/core.php';
require __DIR__.'/radio.php';
$config=settings();
if($config)cleanRadio(db(),time());
$mode=$config['mode']??'off';
if (!in_array($mode,['mail','capture'],true)) exit("Mail paused.\n");
if ($mode==='mail' && !str_starts_with($config['base'],'https://')) exit("Live mail requires HTTPS.\n");
$db=db();
$send=function(array $job) use($config,$mode): bool {
    [$subject,$body]=message($job,$config['base']);
    if($mode==='capture'){
        if(!is_dir(home().'/outbox')) mkdir(home().'/outbox',0700);
        return file_put_contents(home().'/outbox/'.bin2hex(random_bytes(10)).'.html',$body)!==false;
    }
    return mail($job['email'],'=?UTF-8?B?'.base64_encode($subject).'?=',chunk_split(base64_encode($body)),[
        'From'=>'CyberAngels <darksynth@cyberangels.run>', 'MIME-Version'=>'1.0',
        'Content-Type'=>'text/html; charset=UTF-8','Content-Transfer-Encoding'=>'base64'
    ]);
};
for($i=0;$i<10 && pump($db,time(),$send);$i++){}
echo "Processed $i jobs.\n";
