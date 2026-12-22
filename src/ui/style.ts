/** Folha de estilo da interface: preto-azulado translúcido, filetes finos dourados, pontas em losango e luz ciano dos azulejos. */
const canto = (t: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='22' height='22'><g transform='${t}' fill='none' stroke='#e0b860'><path d='M.8 21V7L7 .8H21' stroke-width='1.5'/><path d='M4.5 15V8.600L8.600 4.500H15' stroke-width='.8' opacity='.6'/><path d='M3.500 1l2.500 2.500-2.500 2.500L1 3.500z' fill='#e0b860' stroke='none'/></g></svg>`)}")`;
const CORNERS = `${canto('')} left top/22px no-repeat, ${canto('matrix(-1 0 0 1 22 0)')} right top/22px no-repeat, ${canto('matrix(1 0 0 -1 0 22)')} left bottom/22px no-repeat, ${canto('matrix(-1 0 0 -1 22 22)')} right bottom/22px no-repeat`;
const CSS = `
#ui{font-family:'Palatino Linotype',Palatino,'Book Antiqua',Georgia,Cambria,serif;color:#ece3cc;--s:1;text-shadow:0 1px 2px #000,0 0 6px #0008}
#ui *{box-sizing:border-box}
.ic{width:100%;height:100%;display:block}
.gp{background:url(ui/golpes.webp) 0 0/900% 300%}.pc{background:url(ui/pecas.webp) 0 0/500% 400%}
#ui button{font:inherit;color:#e9dcb8;pointer-events:auto;cursor:pointer;padding:8px 20px;letter-spacing:.06em;border:1px solid #6b5a38;background:linear-gradient(#1c2130f0,#0c0f19f0);box-shadow:inset 0 1px 0 #ffffff14,inset 0 -12px 18px #0006;text-shadow:0 1px 2px #000;transition:filter .12s,box-shadow .12s,border-color .12s}
#ui button:hover{border-color:#f0d08a;color:#fff6dc;box-shadow:inset 0 0 18px #e0b86044,0 0 12px #e0b86044}
#ui button.pri{background:linear-gradient(#8a6a2c,#4a3410 55%,#2c1d08);border-color:#e8c878;color:#fff2cc;box-shadow:inset 0 1px 0 #ffe9b066,inset 0 0 16px #ffcf6a22}
#ui button.pri:hover{filter:brightness(1.2)}
#ui button.bad{border-color:#8a3a34;background:linear-gradient(#3a1518f0,#16080bf0)}
#ui button:disabled{opacity:.38;cursor:default;filter:grayscale(.8);box-shadow:none}
#ui .pnl{border:1px solid #5a4d3266;background:${CORNERS}, linear-gradient(90deg,transparent,#e0b86066,transparent) top/100% 1px no-repeat, linear-gradient(180deg,#10141ff2,#090b13f2 40%,#06070df5);box-shadow:0 12px 44px #000c,inset 0 0 60px #0006}
#ui h2{margin:0;font-weight:400;letter-spacing:.22em;text-transform:uppercase;color:#f5d98a;font-size:19px}
#ui .hr{height:1px;background:linear-gradient(90deg,transparent,#d9a836,transparent);margin:8px 0;position:relative}
#ui .hr::after{content:'';position:absolute;left:50%;top:-3px;width:7px;height:7px;margin-left:-3.5px;transform:rotate(45deg);background:#46d5ff;box-shadow:0 0 8px #46d5ff}
#ui .dim{color:#9aa0b8}
#ui .hidden{display:none!important}
.hud{position:absolute;inset:0}
.a-bot,.a-top,.a-tr,.a-r,.a-bl,.a-tl{position:absolute;transform:scale(var(--s))}
.a-bot{left:50%;bottom:12px;width:780px;margin-left:-390px;transform-origin:bottom center}
.a-top{left:50%;top:14px;width:640px;margin-left:-320px;transform-origin:top center}
.a-tr{right:14px;top:14px;width:216px;transform-origin:top right}
.a-r{right:14px;top:calc(14px + 262px*var(--s));width:262px;transform-origin:top right}
.a-tl{left:16px;top:14px;transform-origin:top left}
.a-br{position:absolute;right:14px;bottom:14px;transform:scale(var(--s));transform-origin:bottom right}
.a-bl{left:16px;bottom:120px;transform-origin:bottom left}
/* barras de vida e recurso, com o brasao no meio */
.a-bot::before{content:'';position:absolute;inset:-26px -90px -14px;background:radial-gradient(ellipse at 50% 80%,#04060cd9,#04060c80 45%,transparent 70%);z-index:-1}
.vb{position:absolute;top:0;width:338px;height:25px;filter:drop-shadow(0 2px 3px #000c)}.vb.l{left:0}.vb.r{right:0}
.vb .cx,.vb .in{position:absolute;inset:0;clip-path:polygon(13px 0,100% 0,100% 100%,13px 100%,0 50%)}.vb.r .cx,.vb.r .in{clip-path:polygon(0 0,calc(100% - 13px) 0,100% 50%,calc(100% - 13px) 100%,0 100%)}
.vb .cx{background:linear-gradient(#f3d79a,#8a6a30 50%,#3c2b0e)}.vb .in{inset:2px;background:linear-gradient(#050609,#14161f)}
.vb .in i{position:absolute;left:0;top:0;bottom:0;transition:width .15s}.vb .in i.gh{background:#ffe6c0aa;transition:width .7s .15s}
.vb .in i.fi::after{content:'';position:absolute;inset:0;background:linear-gradient(#ffffff70,#ffffff18 32%,transparent 46%,#00000050),repeating-linear-gradient(90deg,transparent 0 31px,#0005 31px 32px)}.vb .in i.fi::before{content:'';position:absolute;right:0;top:0;bottom:0;width:16px;background:linear-gradient(90deg,transparent,#fff8)}
.vb b{position:absolute;left:0;right:0;top:3px;text-align:center;font-size:14px;letter-spacing:.03em;color:#fff;text-shadow:0 0 3px #000,0 1px 2px #000,0 0 6px #000}.vb small{position:absolute;top:5px;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:#fff9;z-index:2}.vb.l small{left:20px}.vb.r small{right:20px}
.orb{position:absolute;left:50%;top:-22px;width:124px;height:124px;margin-left:-62px;filter:drop-shadow(0 4px 10px #000)}.orb svg{width:100%;height:100%;display:block;overflow:visible}
.orb .ga{position:absolute;inset:14px;border-radius:50%;-webkit-mask:radial-gradient(closest-side,transparent 84%,#000 86% 97%,transparent 99%);mask:radial-gradient(closest-side,transparent 84%,#000 86% 97%,transparent 99%)}
.orb.cheio{animation:cheio 1.6s ease-in-out infinite alternate}@keyframes cheio{to{filter:drop-shadow(0 0 14px var(--cc)) brightness(1.2)}}
.lvl{position:absolute;left:50%;top:104px;transform:translateX(-50%);font-size:12px;color:#f5dfa4;white-space:nowrap;padding:1px 14px;background:linear-gradient(90deg,transparent,#05060ce0 25% 75%,transparent)}
.skills{position:absolute;top:32px;left:0;width:332px;display:grid;grid-template-columns:repeat(4,54px);gap:5px;justify-content:end}.skills.d{left:auto;right:0;justify-content:start;grid-template-columns:80px 54px 54px 1fr}.sk.cer{margin-top:26px}
.sk{position:relative;width:54px;height:54px;pointer-events:auto;border:1px solid #8f7a4a;background:#07090f;box-shadow:0 0 0 1px #000,inset 0 0 0 1px #000,0 3px 8px #000b}
.sk::after{content:'';position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 0 1px #ffffff1c,inset 0 14px 12px -10px #ffffff38,inset 0 -16px 14px -8px #000c}
.sk.rmb{margin-top:26px}.sk.ult{width:80px;height:80px;border:2px solid #f0cf82;box-shadow:0 0 0 1px #000,0 0 0 3px #6a4f1c,0 0 0 4px #000,0 0 18px #e0a84055}
.sk .cd{position:absolute;inset:0}
.sk .t{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:700;color:#fff;text-shadow:0 0 5px #000,0 0 5px #000,0 2px 3px #000;z-index:2}.sk.ult .t{font-size:32px}
.sk kbd{position:absolute;left:0;right:0;bottom:0;font:700 12px/14px Georgia,serif;color:#fff3cf;text-align:center;text-shadow:0 0 3px #000,0 1px 2px #000,0 0 5px #000;z-index:3}
.sk em{position:absolute;right:3px;top:1px;font-size:10px;font-style:normal;color:#a8dcff;z-index:3;text-shadow:0 0 3px #000,0 1px 1px #000}
.sk.lock .ic{filter:grayscale(1) brightness(.28)}.sk.lock .t{color:#b8a878;font-size:16px}
.sk.nomp .ic{filter:saturate(.25) brightness(.5)}.sk.nomp em{color:#ff8a7a}
.sk.ready{animation:ready .5s ease-out}
@keyframes ready{0%{box-shadow:0 0 22px 8px #ffe7a0,inset 0 0 14px #fff;filter:brightness(2)}100%{filter:none}}
.pot .ic{padding:3px}.pot .n{position:absolute;right:3px;top:1px;font-size:12px;font-weight:700;z-index:3}
.mira{position:absolute;left:50%;width:26px;height:26px;margin:-13px 0 0 -13px;border:2px solid #ffe9b8cc;border-radius:50%;box-shadow:0 0 6px #000,inset 0 0 4px #0008}.mira:after{content:'';position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px;border-radius:50%;background:#ff5a3a}
.marcos{position:absolute;left:10px;top:10px;bottom:34px;width:216px;overflow:auto;background:#070a14e6;border:1px solid #d9a83666;padding:6px}.marcos b{display:block;color:#f5d98a;font-weight:400;font-size:12px;letter-spacing:.1em;margin:8px 4px 2px;text-transform:uppercase}.marcos button{display:block;width:100%;text-align:left;background:none;border:0;border-bottom:1px solid #ffffff10;color:#d8f4ff;font:13px 'Palatino Linotype',Georgia,serif;padding:4px 6px;cursor:pointer;min-height:0;letter-spacing:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.marcos button:hover{background:#46d5ff2a}.marcos span{float:right;color:#8f97ad;font-size:12px}
.dashes{display:flex;flex-direction:column;gap:5px;margin-top:31px;font-size:11px}.dashes div{display:flex;gap:5px}
.dash{width:34px;height:8px;transform:skewX(-28deg);border:1px solid #8f7a4a;background:#07090f;overflow:hidden}.dash i{display:block;height:100%;background:linear-gradient(#d8f8ff,#2e9fd0);box-shadow:0 0 8px #46d5ff}
.menu{display:flex;gap:2px}#ui .menu button{width:56px;padding:4px 0 3px;position:relative;border:0;background:none;box-shadow:none;color:#d8dbe4;font-size:11px;letter-spacing:.02em;filter:drop-shadow(0 1px 2px #000)}#ui .menu button:hover{color:#ffe7a8;text-shadow:0 0 8px #e0b860}
.ln-i{width:26px;height:26px;display:block;margin:0 auto 1px}.menu button kbd{font:700 10px Georgia;color:#e0b860}
.menu button.dot::after{content:'';position:absolute;top:3px;right:12px;width:8px;height:8px;transform:rotate(45deg);background:#46d5ff;box-shadow:0 0 8px #46d5ff}
.xp{position:absolute;left:0;right:0;bottom:0;height:4px;background:#05060ccc;border-top:1px solid #0008}
.xp i{display:block;height:100%;background:linear-gradient(90deg,#5a2fc0,#b48aff);box-shadow:0 0 8px #a06bff}
.xp::after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 calc(10% - 1px),#fff3 calc(10% - 1px) 10%)}
.status{position:absolute;left:0;bottom:calc(100% + 7px);display:flex;gap:4px}
.st{padding:2px 9px;font-size:12px;border:1px solid;background:#05060cd0;clip-path:polygon(6px 0,100% 0,calc(100% - 6px) 100%,0 100%)}
/* chefe */
.boss{position:relative;padding-left:58px}
.boss .em{position:absolute;left:0;top:4px;width:74px;height:74px;z-index:3;filter:drop-shadow(0 0 10px var(--cb))}.boss .em svg{width:100%;height:100%;display:block}
.boss .cab{display:flex;align-items:baseline;gap:12px;padding-left:20px}
.boss .nm{font-size:20px;letter-spacing:.06em;color:#fff0cf;text-shadow:0 0 12px #b0302a,0 2px 3px #000}
.boss .tt{font-size:12.5px;font-style:italic;color:#cfc3e4;flex:1;text-align:right;padding-right:16px}
.boss .hp{position:relative;height:27px;margin-top:3px;filter:drop-shadow(0 3px 6px #000)}.boss .hp .cx,.boss .hp .in{position:absolute;inset:0;clip-path:polygon(0 0,calc(100% - 15px) 0,100% 50%,calc(100% - 15px) 100%,0 100%)}.boss .hp .cx{background:linear-gradient(#f3d79a,#8a6a30 50%,#3c2b0e)}.boss .hp .in{inset:2px;background:#08060a}
.boss .hp .in i{position:absolute;left:0;top:0;bottom:0}
.boss .hp .in i::after{content:'';position:absolute;inset:0;background:linear-gradient(#ffffff66,#ffffff14 34%,transparent 48%,#0007)}
.boss .hp .x{position:absolute;right:22px;top:2px;font:700 18px Georgia;color:#ffe9b0;text-shadow:0 0 4px #000,0 1px 2px #000;z-index:2}
.boss .hp .n{position:absolute;left:0;right:0;top:5px;text-align:center;font-size:13px;z-index:2;text-shadow:0 0 4px #000,0 1px 2px #000}
.boss .sg{height:7px;margin:4px 34px 0 14px;background:#0d0818;box-shadow:0 0 0 1px #7a62b0;clip-path:polygon(0 0,100% 0,calc(100% - 6px) 100%,0 100%)}.boss .sg i{display:block;height:100%;background:linear-gradient(#f0deff,#8a4bff);box-shadow:0 0 10px #a06bff}
.boss .sg.br{animation:pulse .4s infinite alternate}
.boss .br-t{text-align:center;font-size:12px;letter-spacing:.3em;color:#e2c6ff;height:16px}
@keyframes pulse{to{filter:brightness(1.45)}}
.mech{margin-top:6px;display:inline-block;padding:7px 60px;font-size:20px;color:#fff;background:linear-gradient(90deg,transparent,#ffb04a,transparent) top/100% 1px no-repeat,linear-gradient(90deg,transparent,#ffb04a,transparent) bottom/100% 1px no-repeat,linear-gradient(90deg,transparent,#6a101cee 25% 75%,transparent);animation:pulse .5s 6 alternate}
/* minimapa, missao */
.mini{width:216px;height:216px;border-radius:50%;border:2px solid #d8b468;box-shadow:0 0 0 1px #000,0 0 0 5px #0b0e18e0,0 0 0 6px #8a6e3a,inset 0 0 30px #000,0 6px 24px #000c;display:block;background:#10131f}
.north{position:absolute;left:50%;top:50%;width:22px;height:22px;margin:-11px;text-align:center;font-weight:700;color:#f5d98a;background:#0b0e1c;border:1px solid #d9a836;border-radius:50%;line-height:20px;font-size:12px}
.where{text-align:center;margin-top:8px}.where b{display:block;font-weight:400;letter-spacing:.14em;color:#f5d98a;text-transform:uppercase;font-size:13px}.where span{display:block;font-size:12px;font-style:italic;color:#c9cfe0}
.quest{padding:10px 14px}#ui .a-r .quest{border:0;border-right:2px solid #e0b860;background:linear-gradient(270deg,#06080fd9,#06080f99 55%,transparent);box-shadow:none;text-align:right}.a-r .quest h4{justify-content:flex-end}.quest h4{margin:0;font-weight:400;color:#f5d98a;font-size:15px;display:flex;gap:7px;align-items:center}.quest h4 .ic{width:20px;height:20px}
.quest p{margin:5px 0 0;font-size:13px;line-height:1.35;color:#d8d2c0}.quest .pg{color:#8ee05a;font-size:13px;margin-top:4px}
.gold{display:flex;gap:12px;font-size:14px;align-items:center}.gold span{display:flex;gap:4px;align-items:center}.gold .ic{width:18px;height:18px}
.hero-nm{font-size:15px;color:#f5d98a;letter-spacing:.08em}
/* avisos */
.prompt{position:absolute;left:50%;bottom:calc(196px*var(--s));transform:translateX(-50%) scale(var(--s));padding:7px 22px;white-space:nowrap;font-size:16px}
.prompt kbd{font:700 14px Georgia;color:#0b0e1c;background:#f5d98a;padding:1px 8px;margin-right:9px;box-shadow:0 0 10px #f5d98a}
.arrow{position:absolute;width:0;height:0;pointer-events:none}
.arrow svg{position:absolute;left:-17px;top:-17px;width:34px;height:34px;filter:drop-shadow(0 0 6px #ffcf5a)}
.arrow span{position:absolute;left:-40px;width:80px;top:17px;text-align:center;font-size:12px;color:#ffe7a8}
.zone{position:absolute;left:0;right:0;top:24%;text-align:center;animation:zone 4.6s forwards;transform:scale(var(--s))}
.zone b{display:block;font-weight:400;font-size:44px;letter-spacing:.24em;text-transform:uppercase;color:#fbe6b0;text-shadow:0 0 26px #000,0 0 12px #d9a83688}
.zone i{display:block;font-size:19px;color:#d8d0f0}.zone small{font-size:13px;letter-spacing:.2em;color:#9fdcf0}
#ui .zone .hr{width:520px;margin:6px auto}
@keyframes zone{0%{opacity:0;letter-spacing:.1em;filter:blur(8px)}14%,80%{opacity:1;filter:blur(0)}100%{opacity:0}}
.toasts{position:absolute;left:0;right:0;top:20%;display:flex;flex-direction:column;align-items:center;gap:5px}
.toast{padding:5px 46px;font-size:16px;background:linear-gradient(90deg,transparent,#0c1022e8 16% 84%,transparent);border-bottom:1px solid #d9a83688;animation:toast 3.4s forwards}
.toast.warn{color:#ffb29a;border-color:#e4483c}.toast.good{color:#c6f59a;border-color:#7ddc5a}
@keyframes toast{0%{opacity:0;transform:translateY(10px)}8%,82%{opacity:1;transform:none}100%{opacity:0;transform:translateY(-8px)}}
.feed{display:flex;flex-direction:column;gap:4px}
.feed div{display:flex;gap:8px;align-items:center;font-size:14px;padding:3px 26px 3px 6px;background:linear-gradient(90deg,#0c1022dd,transparent);animation:toast 4.5s forwards}.feed .ic{width:24px;height:24px}
.vig{position:absolute;inset:0;box-shadow:inset 0 0 160px 50px #b0101a;opacity:0;transition:opacity .3s}
.death{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:radial-gradient(#1a0508aa,#050004f2);pointer-events:auto;animation:fade 1.6s}
.death.fim{z-index:70;overflow-y:auto;justify-content:safe center;gap:12px;background:radial-gradient(#2a2450cc,#050612f5);text-align:center;padding:0 20px}.death.fim h1{color:#fbe6b0;text-shadow:0 0 30px #8a4bff;font-size:44px}
.death h1{margin:0;font-weight:400;font-size:58px;letter-spacing:.3em;color:#e86a5a;text-shadow:0 0 30px #a0101a}
@keyframes fade{from{opacity:0}}
/* janelas */
.shade{position:absolute;inset:0;background:#05060cb0;pointer-events:auto;animation:fade .2s}
.win{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(var(--s));pointer-events:auto;padding:18px 24px 20px}
#ui .win>.x{position:absolute;right:14px;top:14px;padding:2px 11px}
.win .head{text-align:center}
.tabs{display:flex;justify-content:center;gap:0;margin-bottom:14px;border-bottom:1px solid #5a4d3266}#ui .tabs button{border:0;background:none;box-shadow:none;padding:7px 34px 9px;color:#9a9484;font-size:16px;position:relative}#ui .tabs button:hover{color:#fff0c8}#ui .tabs button.on{color:#fff0c8;background:radial-gradient(ellipse at 50% 100%,#e0b86055,transparent 70%)}#ui .tabs button.on::after{content:'';position:absolute;left:8%;right:8%;bottom:-1px;height:2px;background:linear-gradient(90deg,transparent,#ffe2a0,transparent);box-shadow:0 0 10px #ffcf6a}
.cols{display:flex;gap:18px;align-items:flex-start}
.cell{--cr:#2c3040;position:relative;width:54px;height:54px;border:1px solid var(--cr);background:linear-gradient(160deg,#0a0c12 20%,color-mix(in srgb,var(--cr) 55%,#0a0c12));box-shadow:inset 0 0 0 1px #000a;pointer-events:auto;cursor:pointer;flex:none}
.cell::before{content:'';position:absolute;left:-1px;top:-1px;border:5px solid;border-color:var(--cr) transparent transparent var(--cr);z-index:1}.cell .ic{filter:drop-shadow(0 2px 2px #000)}.cell:hover{filter:brightness(1.4)}
.cell.sel{box-shadow:0 0 0 2px #fff,0 0 14px #fff8}
.cell b{position:absolute;right:2px;bottom:0;font-size:12px}
.cell.empty .ic{opacity:.18;filter:grayscale(1)}
.bag{display:grid;grid-template-columns:repeat(7,54px);gap:5px;max-height:354px;overflow-y:auto;padding:2px}
.doll{display:grid;grid-template-columns:58px 190px 58px;grid-template-rows:repeat(3,92px);gap:0 4px;justify-items:center;align-items:center;background:radial-gradient(ellipse at 50% 88%,#e0b86038,transparent 46%),radial-gradient(ellipse at 50% 40%,#2a3a6a66,transparent 65%)}.doll .fig{grid-column:2;grid-row:1/4;height:300px;margin:-12px 0;filter:drop-shadow(0 8px 10px #000)}
.detail{width:270px;min-height:356px;padding:12px 14px;border:1px solid #3a352a;background:linear-gradient(#0c0f18,#07080e);font-size:14px}
.detail h3{margin:0;font-size:17px;font-weight:400}
.detail table{width:100%;border-collapse:collapse;margin:8px 0}.detail td{padding:1px 0}.detail td+td{text-align:right}
.up{color:#8ee05a}.down{color:#ff7a6a}
.btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}#ui .btns button{padding:6px 14px}
.hone{text-align:center}.hone .big{width:96px;height:96px;margin:6px auto;border:2px solid;border-radius:50%;padding:14px;background:radial-gradient(#2c3456,#080a14);box-shadow:0 0 24px currentColor}
.hone .res{height:26px;font-size:19px;letter-spacing:.2em}
.flash-ok{animation:ok .9s}.flash-no{animation:no .5s}
@keyframes ok{30%{box-shadow:0 0 60px 20px #ffe08a;filter:brightness(1.8)}}
@keyframes no{25%{transform:translateX(-8px)}75%{transform:translateX(8px);filter:hue-rotate(-40deg)}}
.skl{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:860px}
.skr{display:flex;gap:10px;padding:8px;border:1px solid #332f28;background:linear-gradient(90deg,#10131df0,#090b12f0);align-items:center}
.skr .sk{flex:none}.skr .tx{flex:1;font-size:12.5px;line-height:1.3}.skr .tx b{font-size:15px;color:#f5d98a;font-weight:400}
.pips{display:flex;gap:2px;margin-top:4px}.pips i{width:11px;height:5px;background:#252c48}.pips i.on{background:#46d5ff;box-shadow:0 0 5px #46d5ff}
.tag{display:inline-block;font-size:10.5px;border:1px solid #6a7398;padding:0 5px;margin-left:4px;color:#bcc6e8}
.relics{display:grid;grid-template-columns:repeat(3,200px);gap:10px}
.relic{text-align:center;padding:10px;border:1px solid #332f28;background:linear-gradient(90deg,#10131df0,#090b12f0);font-size:12.5px}
.relic .gem{width:54px;height:54px;margin:2px auto 8px;transform:rotate(45deg);border:2px solid #d9a836;background:#10142a}
.relic.got .gem{box-shadow:0 0 22px currentColor;background:radial-gradient(circle at 35% 35%,#fff,currentColor 45%,#10142a)}
.relic:not(.got){opacity:.65}
.map-win{padding:12px}.map-win canvas{display:block;cursor:grab;border:1px solid #6b5220;background:#0b2234}
.map-tip{position:absolute;pointer-events:none;padding:5px 12px;font-size:13px;white-space:nowrap}
.opts{width:640px}.opt{display:flex;justify-content:space-between;align-items:center;margin:9px 0;gap:12px}
.opt input[type=range]{width:220px;accent-color:#d9a836;pointer-events:auto}
#ui .opt button.on{background:linear-gradient(#8a6a2c,#3a2a0c);border-color:#f0c96a}
.credito{font-size:10.5px;text-align:center;margin-top:10px}
.howto{display:grid;grid-template-columns:auto auto;gap:2px 10px;padding:12px 16px;margin-top:10px;font-size:13px;width:max-content;max-width:270px}.howto b{color:#f5d98a;text-align:right;font-weight:400}.howto i{grid-column:1/3;font-size:12px;color:#9fdcf0;margin-top:4px}
.keys{display:grid;grid-template-columns:auto 1fr auto 1fr;gap:4px 12px;font-size:13px}.keys b{color:#f5d98a;text-align:right}
.tip{position:absolute;max-width:290px;padding:10px 14px;font-size:13px;line-height:1.4;pointer-events:none;z-index:50}
.tip b{color:#f5d98a;font-size:15px;font-weight:400}
.dlg{position:absolute;left:0;right:0;bottom:0;padding:70px 0 34px;pointer-events:auto;cursor:pointer;background:linear-gradient(transparent,#03040aee 46%);animation:fade .3s}
.dlg .box{width:min(820px,88vw);margin:0 auto;padding:18px 28px 16px 148px;position:relative;min-height:128px;transform:scale(var(--s));transform-origin:bottom center}
.dlg .por{position:absolute;left:22px;top:18px;width:100px;height:100px;border-radius:50%;border:2px solid #d9a836;background:radial-gradient(#3a2f66,#0b0e1a);display:flex;align-items:center;justify-content:center;font-size:52px;color:#f5d98a;box-shadow:0 0 22px #8a4bff88}
.dlg .nm{font-size:19px;color:#f5d98a;letter-spacing:.14em;text-transform:uppercase}
.dlg .ln{font-size:18px;line-height:1.5;min-height:56px}
.dlg .go{text-align:right;font-size:12px;color:#9fdcf0}
/* carregamento, titulo, selecao */
.load{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(#1c1840,#070812 70%);pointer-events:auto;z-index:90;gap:16px}
.load .bar{width:360px;height:8px;border:1px solid #8c6a26;background:#05060c}.load .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#7a3fe0,#46d5ff);box-shadow:0 0 12px #46d5ff;transition:width .3s}
.logo{font-size:64px;font-weight:400;letter-spacing:.18em;margin:0;white-space:nowrap;background:linear-gradient(#fff6d0,#e9bd55 45%,#8a5a14 60%,#ffe29a);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 2px #000) drop-shadow(0 0 22px #8a4bff99);text-shadow:none}
.sub{font-size:19px;letter-spacing:.5em;text-transform:uppercase;color:#a8ecff;text-align:center}
#ui .orn{width:340px;margin:0 auto}
.title{position:absolute;inset:0;pointer-events:auto;background:radial-gradient(ellipse at 50% 45%,transparent 25%,#070812e6 100%),linear-gradient(#070812cc,transparent 30% 62%,#070812e0);animation:fade .8s}
.title>.col{position:absolute;left:50%;top:50%;width:1180px;height:680px;margin:-340px 0 0 -590px;transform:scale(var(--ts))}
.title header{text-align:center;padding-top:8px}
.start{position:absolute;left:0;right:0;bottom:70px;text-align:center}#ui .start button{font-size:21px;padding:13px 60px;letter-spacing:.24em}
.slots{display:flex;justify-content:center;gap:22px;margin-top:84px}
.slot{width:270px;height:330px;padding:20px;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;pointer-events:auto}
.slot{position:relative;overflow:hidden}.slot .em{width:76px;height:76px}.slot .fig{position:absolute;left:50%;top:6px;width:210px;margin-left:-105px;-webkit-mask:linear-gradient(#000 45%,transparent 72%);mask:linear-gradient(#000 45%,transparent 72%)}.slot>:not(.fig){position:relative}.slot.tem{justify-content:flex-end}.slot .n{font-size:22px;color:#f5d98a}
.slot .btns{justify-content:center}
.create{display:flex;gap:16px;margin-top:22px;justify-content:center}
.classes{display:flex;flex-direction:column;gap:10px;width:200px}#ui .classes button{display:flex;align-items:center;gap:12px;text-align:left;padding:10px 14px;font-size:18px}.classes .ic{width:42px;height:42px}#ui .classes button.on{border-color:#f0c96a;background:linear-gradient(#7a5a1e,#3a2a0c)}
.stagec{width:340px;height:440px;position:relative}.stagec canvas{width:340px;height:440px;display:block}
.info{width:520px;padding:16px 20px;height:466px;overflow-y:auto;pointer-events:auto;font-size:14px}
.attr{display:grid;grid-template-columns:90px 1fr 46px;gap:1px 10px;align-items:center;margin:4px 0}.attr i{height:7px;background:#161c33;display:block}.attr i b{display:block;height:100%;background:linear-gradient(90deg,#8a5a10,#f5d46a)}
.sklist{display:grid;grid-template-columns:1fr 1fr;gap:2px 5px;line-height:1.2}.sklist div{display:flex;gap:7px;align-items:center;font-size:12.5px}.sklist .ic{width:34px;height:34px;flex:none;border:1px solid #8f7a4a}
.namebar{display:flex;gap:10px;justify-content:center;margin-top:12px}.namebar input{font:18px Georgia,serif;width:280px;padding:8px 14px;color:#fff2cc;background:#080a16ee;border:1px solid #8c6a26;outline:none;pointer-events:auto;text-align:center}
.ask{position:absolute;inset:0;background:#000a;display:flex;align-items:center;justify-content:center;pointer-events:auto;z-index:60}.ask .pnl{padding:24px 34px;text-align:center}
`;
export function injectStyle() { if (document.getElementById('ui-css')) return; const s = document.createElement('style'); s.id = 'ui-css'; s.textContent = CSS; document.head.append(s); }
