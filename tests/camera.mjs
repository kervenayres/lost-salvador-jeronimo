import { chromium } from 'playwright-core';
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--mute-audio']});
try{const p=await b.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>console.log('ERRO',String(e).slice(0,300)));await p.goto('http://127.0.0.1:5199/?auto=guerreiro&lv=10&nomobs=1&x=341&z=-3');await p.waitForFunction('window.__ready');await p.waitForTimeout(2500);
for(let i=0;i<8;i++){await p.keyboard.press('g');await p.waitForTimeout(250)}
const st=()=>p.evaluate('({yaw:+__stage.yaw.toFixed(2),pitch:+__stage.pitch.toFixed(2),dist:+(__stage.distT).toFixed(1),x:+__g.player.a.x.toFixed(1),z:+__g.player.a.z.toFixed(1),gold:__g.save.gold,bag:__g.save.bag?.length})');console.log('inicio',await st());
await p.mouse.move(640,300);await p.mouse.down({button:'middle'});await p.mouse.move(840,200,{steps:10});await p.mouse.up({button:'middle'});await p.waitForTimeout(400);console.log('arrasto',await st());await p.screenshot({path:'shots/cam1.png'});
await p.keyboard.down('ArrowUp');await p.waitForTimeout(600);await p.keyboard.up('ArrowUp');console.log('seta cima',await st());await p.keyboard.down('ArrowLeft');await p.waitForTimeout(500);await p.keyboard.up('ArrowLeft');console.log('seta esq',await st());
await p.keyboard.press('Home');await p.waitForTimeout(500);console.log('home',await st());await p.mouse.wheel(0,600);await p.waitForTimeout(500);console.log('roda',await st());
await p.evaluate(`for(let i=0;i<6;i++){const P=__g.player.a,m=__g.spawnMob('siri',P.x+2+i*.3,P.z-1+i*.4,10);if(m)m.hp=1}`);await p.mouse.move(760,360);await p.mouse.down({button:'right'});await p.waitForTimeout(3000);await p.mouse.up({button:'right'});await p.keyboard.down('d');await p.waitForTimeout(1500);await p.keyboard.up('d');console.log('loot',await st());await p.screenshot({path:'shots/cam2.png'});
}finally{await b.close()}
