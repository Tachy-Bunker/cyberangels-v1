<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli') exit;
require __DIR__.'/core.php';
umask(0077);
$dir=home();
if(!is_dir($dir)) mkdir($dir,0700,true);
if(is_file($dir.'/config.php')) exit("Already configured.\n");
$local=in_array('--local',$argv,true);
$config=['base'=>$local?'http://127.0.0.1:8787':'https://cyberangels.run','mode'=>$local?'capture':'off','salt'=>bin2hex(random_bytes(32)),'accounts'=>[]];
$config['chat']=$local;
$config['puzzle']=[
    'digest'=>'86821f24ea369bc375d510084280fe647f5fcc51d5c2f310609d19fe8b6a9c8e',
    'title'=>'Evidence · I · Before the warrant',
    'note'=>'Our lab recovered an early title test. Look closely at the letters. The fire burns inside Firebunker, the typeface Grander drew for Exomusica. We tried to black out the name. We only made it brighter.',
    'file'=>'preview.mp4'
];
if($local && is_file(dirname(__DIR__).'/extras/preview.mp4'))copy(dirname(__DIR__).'/extras/preview.mp4',$dir.'/preview.mp4');
$keys=[];
foreach(['zombyKlr','DuskDriver.xo','HYSTEN','Tachy Bunker'] as $name){
    $keys[$name]=bin2hex(random_bytes(32));
    $config['accounts'][$name]=hash('sha256',$keys[$name]);
}
file_put_contents($dir.'/operator-keys.json',json_encode($keys,JSON_PRETTY_PRINT));
file_put_contents($dir.'/config.php',"<?php\nreturn ".var_export($config,true).";\n");
db();
echo "Private config and one-time operator-keys.json written outside the public directory. Store the keys privately and remove the plaintext file after handover.\n";
