<?php
declare(strict_types=1);
require __DIR__.'/core.php';
ini_set('display_errors','0');
header('Content-Type: text/calendar; charset=utf-8');
header('Content-Disposition: inline; filename="sightings.ics"');
header('Cache-Control: no-cache');
function line(string $s): void {
    $len=0;
    foreach(preg_split('//u',$s,-1,PREG_SPLIT_NO_EMPTY) as $char){
        if($len+strlen($char)>75){echo "\r\n ";$len=1;}
        echo $char;
        $len+=strlen($char);
    }
    echo "\r\n";
}
function ical(string $s): string {
    return strtr($s,["\\"=>"\\\\",";"=>"\\;",","=>"\\,","\r"=>"","\n"=>"\\n"]);
}
$config=settings();
$events=$config?shows(db(),time()):[];
line('BEGIN:VCALENDAR');
line('VERSION:2.0');
line('PRODID:-//CyberAngels//Earthquake Reports//EN');
line('CALSCALE:GREGORIAN');
line('X-WR-CALNAME:Tales of the Dark Sinners');
foreach($events as $s){
    if(isset($_GET['id']) && $_GET['id']!==$s['uid'])continue;
    line('BEGIN:VEVENT');
    line('UID:'.$s['uid'].'@cyberangels.run');
    line('SEQUENCE:'.$s['sequence']);
    line('DTSTAMP:'.gmdate('Ymd\THis\Z',$s['updated']));
    line('DTSTART:'.gmdate('Ymd\THis\Z',$s['stamp']));
    line('SUMMARY:'.ical('Tales of the Dark Sinners — '.$s['city']));
    line('LOCATION:'.ical($s['venue'].', '.$s['city']));
    line('DESCRIPTION:'.ical('CyberAngels sighting. Bring witnesses. '.$s['url']));
    line('URL:'.($s['url']?:$config['base']));
    line('STATUS:CONFIRMED');
    line('END:VEVENT');
}
line('END:VCALENDAR');
