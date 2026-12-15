<?php
declare(strict_types=1);
require __DIR__.'/../server/core.php';
function expect(bool $b,string $label): void {if(!$b)throw new RuntimeException($label);}
expect(settings()['mode']==='capture','Test configuration required');
$db=db();
$now=1800000000;
$sent=[];
$transport=function($j) use (&$sent){
    $sent[]=$j['issue'];
    [$subject,$html]=message($j,'https://example.test');
    expect(!str_contains($html,'<unsafe>'),'HTML escaping');
    return true;
};
$address=['email'=>'FIRST@example.test','consent'=>true];
subscribe($db,$address,$now);
subscribe($db,$address,$now);
expect(pump($db,$now,$transport) && !pump($db,$now,$transport),'One confirmation per address');
$token=query($db,'SELECT token FROM readers')->fetchColumn();
$d=['uid'=>'issue-0001','kind'=>'story','subject'=>'Chapter one','body'=>'<unsafe>','theme'=>'Ember','link'=>''];
issue($db,$d,'one',$now);
issue($db,$d,'two',$now);
$d['uid']='issue-0002';issue($db,$d,'two',$now);
$d['uid']='issue-0003';$d['kind']='broadcast';issue($db,$d,'one',$now);
expect(!pump($db,$now,$transport),'No sends to unconfirmed addresses');
expect(respond($db,$token,false,$now),'Confirm');
expect(respond($db,$token,false,$now),'Repeat consent is harmless');
expect(pump($db,$now,$transport) && !pump($db,$now+86399,$transport),'Throttle story chapters');
expect(pump($db,$now+86400,$transport) && !pump($db,$now+86400,$transport),'Second chapter, no old broadcast');
expect($sent===[0,1,2],'Correct order, no duplicate issue');
$d['uid']='issue-0004';issue($db,$d,'one',$now+86401);
expect(pump($db,$now+86401,$transport),'New broadcast');
$d['uid']='issue-0005';issue($db,$d,'one',$now+86401);
expect(respond($db,$token,true,$now+86402) && !pump($db,$now+86402,$transport),'Unsubscribe cancels pending deliveries');
expect(query($db,'SELECT count(*) FROM readers')->fetchColumn()===0,'Address erased');
subscribe($db,$address,$now);
expect(!pump($db,$now+172801,$transport),'Expired pending signup removed');
$start=$now+200000;
for($i=0;$i<104;$i++)subscribe($db,['email'=>"test$i@example.test",'consent'=>true],$start);
for($step=0;$step<10;$step++){
    for($i=0;$i<10;$i++)expect(pump($db,$start+$step*60,$transport),'Minute quota');
    expect(!pump($db,$start+$step*60,$transport),'Minute cap');
}
expect(!pump($db,$start+86399,$transport),'24-hour cap');
expect(pump($db,$start+86400,$transport),'Quota rolls over');
expect(pump($db,$start+86400,fn($j)=>false),'Failure handled');
expect(query($db,"SELECT count(*) FROM delivery WHERE state='failed'")->fetchColumn()===1,'Failed send held');
echo "Queue checks passed.\n";
