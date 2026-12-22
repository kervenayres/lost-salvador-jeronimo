// Robo testador. uso: node tests/bot.mjs [andar|lutar|chefes|tudo] [opcoes k=v]
const modo = process.argv[2] ?? 'tudo', opt = Object.fromEntries(process.argv.slice(3).map((a) => a.split('=')));
for (const m of modo === 'tudo' ? ['andar', 'lutar', 'chefes'] : [modo]) { console.log(`===== ${m} =====`); const mod = await import(`./${m}.mjs`); await mod[m](opt); }
