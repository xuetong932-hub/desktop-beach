// node tools/build.mjs web      → dist/page.html（两个系统共用的画面，也能在浏览器里试玩）
// node tools/build.mjs windows  → dist/桌面小海滩.exe（环境变量 WEBVIEW2 指向解压后的 WebView2 SDK）
import fs from'fs';import path from'path';import{fileURLToPath}from'url';import{execFileSync}from'child_process';
const R=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),D=path.join(R,'dist'),rd=f=>fs.readFileSync(path.join(R,'web',f),'utf8');fs.mkdirSync(D,{recursive:true});
const art=rd('art.js'),A=new Function(art+';return ART')(),js=['text.js','engine.js','art.js','game.js','mock.js'].map(rd).join('\n');
const html=rd('page.html').replace('/*FAB*/',()=>A.shells[1].src).replace('/*JS*/',()=>js);fs.writeFileSync(path.join(D,'page.html'),html);console.log('page',html.length);
if(process.argv[2]==='windows'){const K=process.env.WEBVIEW2;if(!K)throw Error('请设置 WEBVIEW2');const b=path.join(D,'win');fs.mkdirSync(b,{recursive:true});const cp=(f,t)=>fs.copyFileSync(f,path.join(b,t)),W=f=>path.join(R,'windows',f);
  fs.writeFileSync(path.join(b,'page.html'),html);cp(W('Program.cs'),'a.cs');cp(W('DesktopIcons.cs'),'b.cs');cp(W('app.manifest'),'app.manifest');cp(W('app.ico'),'app.ico');cp(path.join(K,'lib/net462/Microsoft.Web.WebView2.Core.dll'),'core.dll');cp(path.join(K,'runtimes/win-x64/native/WebView2Loader.dll'),'loader.dll');
  try{execFileSync('C:/Windows/Microsoft.NET/Framework64/v4.0.30319/csc.exe',['/nologo','/target:winexe','/platform:x64','/optimize+','/codepage:65001','/utf8output','/out:beach.exe','/win32icon:app.ico','/win32manifest:app.manifest','/r:core.dll','/r:System.Windows.Forms.dll','/r:System.Drawing.dll',...['page.html','core.dll','loader.dll','app.ico'].map(f=>`/res:${f},${f}`),'a.cs','b.cs'],{cwd:b,encoding:'utf8'})}catch(x){console.log(x.stdout);process.exit(1)}
  fs.copyFileSync(path.join(b,'beach.exe'),path.join(D,'桌面小海滩.exe'));console.log('exe',fs.statSync(path.join(b,'beach.exe')).size)}
