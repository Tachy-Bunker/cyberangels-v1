<?php
declare(strict_types=1);
require dirname(__DIR__).'/core.php';
ini_set('display_errors','0');
header('Cache-Control: no-store');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');
if($_SERVER['REQUEST_METHOD']==='POST'){
    $config=settings();
    if(!$config){http_response_code(503);exit('The team server is not configured.');}
    $name=operatorName($config);
    if(!$name){
        $ip=hash_hmac('sha256',$_SERVER['REMOTE_ADDR'],$config['salt']);
        http_response_code(limited(db(),'login'.$ip,12,time())?429:401);
        exit('Check your private operator key.');
    }
    echo file_get_contents(__FILE__,false,null,__COMPILER_HALT_OFFSET__);
    exit;
}
?><!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Hellnet · Operator access</title>
<style>/*FONTS*/*{box-sizing:border-box}body{display:grid;place-items:center;min-height:100dvh;background:#100e0c;color:#f1e7cf;font:16px/1.5 VT323,monospace;margin:0}form{width:min(90vw,410px);border-top:1px solid #ff492b;padding:30px 0}img{width:80px}h1{font-size:38px;letter-spacing:-.03em}input,button{display:block;width:100%;margin:12px 0 20px;font:inherit;padding:12px;background:#1a1815;color:inherit;border:1px solid #706459}button{background:#ff492b;color:#100e0c;border:none;cursor:pointer;font-weight:bold}a{color:inherit}p{color:#ff8268}</style></head>
<body><form id="login"><img alt="CyberAngels" src="../brand/cyberangels.svg"><h1>CyberAngel Hellnet</h1>
<label>Private operator key<input type="password" id="operatorKey" autocomplete="current-password" required></label>
<button id="signIn">Enter studio →</button><p id="error" role="status"></p><a href="../">← Public notice</a></form>
<script>
document.getElementById('login').onsubmit=async e=>{
  e.preventDefault()
  const key=document.getElementById('operatorKey').value
  try{
    const res=await fetch('./index.php',{method:'POST',headers:{'X-Hellnet-Key':key}})
    if(!res.ok)throw Error(res.status===503?'Team server is offline.':'Check your operator key and try again.')
    const html=await res.text()
    document.open()
    window.hellnetCredential=key
    document.write(html)
    document.close()
  }catch(err){document.getElementById('error').textContent=err.message}
}
</script></body></html><?php __halt_compiler();
