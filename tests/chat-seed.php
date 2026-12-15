<?php
declare(strict_types=1);
require __DIR__.'/../server/core.php';
$db=db();
$when=time()-600;
for($i=1;$i<=68;$i++){
    query($db,'INSERT INTO radio(room,alias,tag,message,stamp,sender) VALUES(?,?,?,?,?,?)',
        ['lobby','Witness','fixture','Archive line '.str_pad((string)$i,3,'0',STR_PAD_LEFT),$when+$i,'fixture']);
}
