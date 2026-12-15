<?php
declare(strict_types=1);
require __DIR__.'/core.php';
ini_set('display_errors','0');
header('Content-Type: application/rss+xml; charset=utf-8');
header('Cache-Control: no-cache');
$config=settings();
$base=$config['base']??'https://cyberangels.run';
$issues=$config?query(db(),'SELECT i.* FROM issues i JOIN syndicated s ON s.issue=i.id ORDER BY i.id DESC LIMIT 100')->fetchAll():[];
function xml(string $s): string {return htmlspecialchars($s,ENT_XML1|ENT_QUOTES|ENT_DISALLOWED|ENT_SUBSTITUTE,'UTF-8');}
echo '<?xml version="1.0" encoding="UTF-8"?>';
?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>Hellnet · Tales of the Dark Sinners</title>
<link><?=xml($base)?></link>
<atom:link href="<?=xml($base)?>/feed.php" rel="self" type="application/rss+xml"/>
<description>Hell Police dispatches. Join our hunt for the Dark Sinners.</description>
<language>en</language>
<?php foreach($issues as $d): ?>
<item><title><?=xml($d['subject'])?></title>
<description><?=xml(nl2br(esc($d['body'])))?></description>
<guid isPermaLink="false">cyberangels.run/dispatch/<?=xml($d['uid'])?></guid>
<pubDate><?=gmdate(DATE_RSS,$d['created'])?></pubDate>
<link><?=xml($d['link']?:$base)?></link><category><?=xml($d['kind'])?></category></item>
<?php endforeach; ?>
</channel></rss>
