// 表から作る問題と計算問題（出題のたびに数値・組み合わせが変わる）
// どの関数も {q:問題文, c:選択肢（先頭が正解）, a:0, e:解説} を返す。選択肢は画面で並べ替える
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const sum=a=>a.reduce((s,v)=>s+v,0);
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const uniq=a=>[...new Set(a)];
// 正解と、正解と重ならないまちがいを合わせて5択にする
function mk(q,ans,wrongs,e){const c=[ans];for(const w of shuffle(uniq(wrongs)))if(!c.includes(w)&&c.length<5)c.push(w);return {q,c,a:0,e};}
// 数値の選択肢：よくある誤りの値を先に使い、足りなければ近い値で埋める
function mkN(q,ans,cands,e,fmt){
  fmt=fmt||(v=>String(v));const c=[fmt(ans)];
  for(const w of uniq(cands))if(Number.isFinite(w)&&w>0&&!c.includes(fmt(w))&&c.length<5)c.push(fmt(w));
  let k=1;while(c.length<5&&k<60){const step=Math.max(1,Math.round(Math.abs(ans)*0.1));const w=ans+(k%2?1:-1)*Math.ceil(k/2)*step;k++;if(w>0&&!c.includes(fmt(w)))c.push(fmt(w));}
  return {q,c,a:0,e};
}
const r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100,r3=v=>Math.round(v*1000)/1000;
const tbl=(head,rows)=>`<table class="qt"><tr>${head.map(h=>`<th>${h}</th>`).join("")}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join("")}</tr>`).join("")}</table>`;
const pad=(s,n)=>s.padStart(n,"0");
const bin=(v,n)=>pad(v.toString(2),n||1);
const hex=v=>v.toString(16).toUpperCase();
const pct=v=>r1(v*100)+"%";

const GENS=[];
const add=(t,k,fn)=>GENS.push({t,k,fn});

// ================= 情報処理：情報の単位と基数変換 =================
add("i_unit","b2d",()=>{const v=ri(37,250),b=bin(v,8);
  const near=[v+16,v-16,v+2,v-2,v+32,parseInt(b.split("").reverse().join(""),2)];
  return mkN(`2進数 ${b} を10進数で表したものはどれか。`,v,near,`各桁の重み（128・64・32・16・8・4・2・1）のうち1の桁を足す：${b.split("").map((x,i)=>x==="1"?2**(7-i):null).filter(x=>x!==null).join("＋")}＝${v}。`);});
add("i_unit","d2b",()=>{const v=ri(20,250),ans=bin(v,8);
  const w=[v+1,v-1,v+4,v^16,v^64,v+8].filter(x=>x>0&&x<256).map(x=>bin(x,8));
  return mk(`10進数 ${v} を8桁の2進数で表したものはどれか。`,ans,w,`${v} を2で割り続けて余りを下から並べる、または ${v}＝${ans.split("").map((x,i)=>x==="1"?2**(7-i):null).filter(x=>x!==null).join("＋")} から、${ans}。`);});
add("i_unit","h2b",()=>{const v=ri(17,254),h=hex(v).padStart(2,"0"),ans=bin(v,8);
  const w=[v^1,v^128,v^8,((v&15)<<4)|(v>>4),v^2].filter(x=>x!==v).map(x=>bin(x,8));
  return mk(`16進数 ${h} を2進数で表したものはどれか。`,ans,w,`16進数1桁を2進数4桁に直す：${h[0]}＝${bin(parseInt(h[0],16),4)}、${h[1]}＝${bin(parseInt(h[1],16),4)} → ${ans}。`);});
add("i_unit","badd",()=>{const a=ri(9,40),b=ri(9,40),s=a+b;
  const w=[s+1,s-1,s+16,s-16,s+10,a^b].filter(x=>x>0&&x!==s).map(x=>hex(x));
  return mk(`2進数の ${a.toString(2)} と ${b.toString(2)} の和を16進数で表したものはどれか。`,hex(s),w,`10進数にすると ${a}＋${b}＝${s}。${s}＝16×${Math.floor(s/16)}＋${s%16} なので16進数で ${hex(s)}。`);});
add("i_unit","bits",()=>{const n=ri(5,3000),need=Math.ceil(Math.log2(n));
  return mkN(`${n} 種類のコードを区別するのに最低限必要なビット数はどれか。`,need,[need-1,need+1,need+2,Math.ceil(Math.log10(n)),Math.ceil(n/8)],`2^${need-1}＝${2**(need-1)} ＜ ${n} ≦ 2^${need}＝${2**need} なので ${need} ビット。`,v=>v+"ビット");});
add("i_unit","comp2",()=>{const v=ri(3,100),ans=bin(256-v,8);
  const w=[bin(v,8),bin(255-v,8),bin(128+v,8),bin((256-v)^1,8)];
  return mk(`−${v} を8ビットの2の補数で表したものはどれか。`,ans,w,`${v}＝${bin(v,8)}。ビットを反転すると ${bin(255-v,8)}、1を足して ${ans}（＝256−${v}＝${256-v}）。`);});
add("i_unit","logic",()=>{const a=ri(17,250);let b=ri(16,255);while(b===a||(a&b)===a||(a&b)===b)b=ri(16,255);const op=pick(["AND","OR","XOR"]),f={AND:(x,y)=>x&y,OR:(x,y)=>x|y,XOR:(x,y)=>x^y},ans=f[op](a,b);
  const w=["AND","OR","XOR"].filter(o=>o!==op).map(o=>bin(f[o](a,b),8)).concat([bin(~ans&255,8),bin(a,8),bin(b,8),bin(ans^1,8),bin(ans^128,8),bin(ans^16,8)]);
  return mk(`8ビットの ${bin(a,8)} と ${bin(b,8)} のビットごとの ${op} をとった結果はどれか。`,bin(ans,8),w,`${op}：${op==="AND"?"両方1のときだけ1":op==="OR"?"どちらかが1なら1":"違うときだけ1"}。<br>${bin(a,8)}<br>${bin(b,8)}<br>→ ${bin(ans,8)}`);});
add("i_unit","prefix",()=>{const P=[["k","キロ",3],["M","メガ",6],["G","ギガ",9],["T","テラ",12],["m","ミリ",-3],["μ","マイクロ",-6],["n","ナノ",-9],["p","ピコ",-12]];
  const p=pick(P);return mk(`接頭語「${p[1]}（${p[0]}）」が表す大きさはどれか。`,`10^${p[2]}`,P.filter(x=>x!==p).map(x=>`10^${x[2]}`).concat([`10^${-p[2]}`]),`k＝10^3・M＝10^6・G＝10^9・T＝10^12、m＝10^−3・μ＝10^−6・n＝10^−9・p＝10^−12。`);});

// ================= 情報処理：データ量 =================
add("i_data","img",()=>{const w=pick([256,512,1024,2048]),hpx=w,bit=pick([8,12,16]),n=pick([1,10,50,100,200,400]);
  const B=w*hpx*Math.ceil(bit/8)*n,MB=B/1048576,ans=r1(MB);
  const fm=v=>v+" MB";
  const wrong=[r1(w*hpx*bit*n/1048576),r1(w*hpx*n/1048576),r1(MB*2),r1(MB/2),r1(B/1e6)];
  return mkN(`${w}×${hpx} 画素、1画素 ${bit} ビット（記録は${Math.ceil(bit/8)}バイト単位）の画像 ${n} 枚のデータ量はおよそどれか。圧縮せず、1 MB＝2^20 バイトとする。`,ans,wrong,`${w}×${hpx}×${Math.ceil(bit/8)}バイト×${n}枚＝${B.toLocaleString()} バイト。÷1,048,576 ≒ ${ans} MB。${bit>8&&bit<16?`${bit}ビットは1バイトに収まらないので2バイトで記録する。`:""}`,fm);});
add("i_data","snd",()=>{const fs=pick([8,16,44.1,48]),bit=pick([8,16,24]),ch=pick([1,2]),sec=pick([10,30,60,120]);
  const B=fs*1000*bit/8*ch*sec,ans=r1(B/1e6);
  const wrong=[r1(B*8/1e6),r1(B/ch/1e6),r1(B*2/1e6),r1(fs*1000*bit*ch*sec/1e3/1e6),r1(B/1048576)];
  return mkN(`標本化周波数 ${fs} kHz、量子化ビット数 ${bit} ビット、${ch===1?"モノラル":"ステレオ（2チャンネル）"}で ${sec} 秒録音した音声のデータ量はおよそどれか。圧縮せず、1 MB＝10^6 バイトとする。`,ans,wrong,`${fs*1000}回/秒×${bit}ビット×${ch}ch×${sec}秒÷8＝${B.toLocaleString()} バイト ≒ ${ans} MB。`,v=>v+" MB");});
add("i_data","mono",()=>{const k=pick([2,4,8,10,12,16]),lv=2**k;
  return mkN(`1画素を ${k} ビットで表すと、何段階の濃淡（階調）を表せるか。`,lv,[k*2,lv/2,lv*2,k*k,lv-1],`${k}ビットで 2^${k}＝${lv} 段階。CTのように 12ビットなら4096段階。`,v=>v.toLocaleString()+"段階");});

// ================= 情報処理：ハードウェア =================
add("i_hw","cpu",()=>{const ghz=pick([1,2,2.5,3,4]),cpi=pick([1,2,4,5]),mi=pick([100,200,500,1000,2000]);
  const ms=mi*1e6*cpi/(ghz*1e9)*1000,ans=r1(ms);
  return mkN(`クロック周波数 ${ghz} GHz、1命令あたりの平均クロック数（CPI）が ${cpi} のCPUで ${mi} 百万命令を実行すると、およそ何ミリ秒かかるか。`,ans,[r1(ms/cpi),r1(ms*cpi),r1(ms*10),r1(ms/10),r1(ms*2)],`実行時間＝命令数×CPI÷クロック周波数＝${mi}×10^6×${cpi}÷(${ghz}×10^9)＝${r3(ms/1000)} 秒＝${ans} ミリ秒。`,v=>v+" ミリ秒");});
add("i_hw","mips",()=>{const ghz=pick([1,2,3,4,6]),cpi=pick([2,4,5,8]),ans=ghz*1000/cpi;
  return mkN(`クロック周波数 ${ghz} GHz、CPI が ${cpi} のCPUの性能はおよそ何 MIPS か。`,ans,[ghz*1000*cpi,ghz*1000,ans/10,ans*10,ghz*cpi],`1秒あたりの命令数＝${ghz}×10^9÷${cpi}＝${ans}×10^6 → ${ans} MIPS。`,v=>v+" MIPS");});
add("i_hw","cache",()=>{const h=pick([0.8,0.85,0.9,0.95,0.98]),c=pick([5,10,20]),m=pick([50,60,80,100,200]),e=h*c+(1-h)*m,ans=r1(e);
  return mkN(`キャッシュのアクセス時間 ${c} ナノ秒、主記憶のアクセス時間 ${m} ナノ秒、ヒット率 ${Math.round(h*100)}% のときの実効アクセス時間はどれか。`,ans,[r1((1-h)*c+h*m),r1((c+m)/2),r1(h*c),r1(c+(1-h)*m+5)],`実効アクセス時間＝${h}×${c}＋(1−${h})×${m}＝${ans} ナノ秒。`,v=>v+" ナノ秒");});
add("i_hw","raid",()=>{const lv=pick([0,1,5,6]),n=lv===1?2:ri(lv===6?4:3,8),cap=pick([2,4,8,10]);
  const use={0:n*cap,1:cap,5:(n-1)*cap,6:(n-2)*cap}[lv];
  return mkN(`容量 ${cap} TB のディスク ${n} 台で RAID${lv} を組んだとき、データを保存できる容量はどれか。`,use,[n*cap,(n-1)*cap,(n-2)*cap,cap,n*cap/2].filter(x=>x>0),`RAID0＝n台分（冗長なし）、RAID1＝1台分（ミラー）、RAID5＝(n−1)台分、RAID6＝(n−2)台分。RAID${lv} で ${use} TB。`,v=>v+" TB");});

// ================= 情報処理：アルゴリズム =================
add("i_prog","stack",()=>{const L=shuffle(["A","B","C","D","E"]).slice(0,4);let st=[],out=[],ops=[];
  // push と pop の並びを作る
  let i=0;while(out.length<4){if(i<4&&(st.length===0||Math.random()<0.55)){st.push(L[i]);ops.push(`push(${L[i]})`);i++;}else{out.push(st.pop());ops.push("pop");}}
  const ans=out.join(""),perm=a=>a.length<2?[a]:a.flatMap((x,i)=>perm(a.slice(0,i).concat(a.slice(i+1))).map(p=>[x].concat(p)));
  const w=[L.join(""),L.slice().reverse().join("")].concat(shuffle(perm(L).map(p=>p.join(""))));
  return mk(`空のスタックに次の操作を順に行った。pop で取り出した順に並べたものはどれか。<br>${ops.join(" → ")}`,ans,w,`スタックは後入れ先出し（LIFO）。最後に入れたものから出る：${ans}。`);});
add("i_prog","bsearch",()=>{const n=pick([100,500,1000,4000,10000,60000]),ans=Math.floor(Math.log2(n))+1;
  return mkN(`整列済みの ${n.toLocaleString()} 件のデータから2分探索で1件を探すとき、比較の回数は最大でおよそ何回か。`,ans,[Math.round(n/2),ans+3,ans-3,Math.ceil(Math.sqrt(n)),Math.round(n/10)],`2分探索は1回で候補が半分になる。最大回数は ⌊log₂${n}⌋＋1 ≒ ${ans} 回。線形探索なら平均 ${Math.round(n/2)} 回、最大 ${n} 回。`,v=>v+"回");});

// ================= 情報処理：データベース（SQLの結果） =================
add("i_sql","count",()=>{const wards=["内科","外科","整形","小児"],P=Array.from({length:8},(_,i)=>({id:"P"+(101+i),w:pick(wards),age:ri(5,90)}));
  const w=pick(wards.filter(x=>P.some(p=>p.w===x))),age=pick([20,40,60,65]),cnt=P.filter(p=>p.w===w&&p.age>=age).length;
  const sql=`SELECT COUNT(*) FROM 入院患者 WHERE 診療科 = '${w}' AND 年齢 >= ${age}`;
  const all=P.filter(p=>p.w===w).length,aa=P.filter(p=>p.age>=age).length,or=P.filter(p=>p.w===w||p.age>=age).length;
  return mk(`表「入院患者」に次のSQLを実行した結果はどれか。<br><code>${sql}</code>${tbl(["患者ID","診療科","年齢"],P.map(p=>[p.id,p.w,p.age]))}`,String(cnt),[all,aa,or,cnt+1,cnt+2,P.length,Math.max(0,cnt-1)].map(String),`診療科が${w}で、かつ年齢が${age}以上の行を数える：${P.filter(p=>p.w===w&&p.age>=age).map(p=>p.id).join("・")||"なし"} → ${cnt}件。（OR なら ${or}件）`);});

// ================= 情報処理：ネットワーク =================
add("i_svc","xfer",()=>{const size=pick([10,50,100,500,1000]),unit=pick(["MB","GB"]),bps=pick([10,100,1000]),eff=pick([0.5,0.6,0.8,1]);
  const bits=size*(unit==="GB"?1e9:1e6)*8,s=bits/(bps*1e6*eff),ans=r1(s);
  const fm=v=>v+" 秒";
  return mkN(`${size} ${unit} のデータを、回線速度 ${bps} Mbps・伝送効率 ${Math.round(eff*100)}% の回線で送るのにかかる時間はおよそどれか。1 ${unit}＝10^${unit==="GB"?9:6} バイトとする。`,ans,[r1(s/8),r1(s*eff),r1(s*eff*eff),r1(s*2),r1(s/10)],`${size}×10^${unit==="GB"?9:6}×8ビット÷(${bps}×10^6×${eff})＝${ans} 秒。バイトをビットに直す（×8）のを忘れない。`,fm);});
add("i_ip","hosts",()=>{const p=ri(20,29),h=32-p,ans=2**h-2;
  return mkN(`サブネットマスクが /${p}（${maskStr(p)}）のネットワークに接続できるホストの最大数はどれか。`,ans,[2**h,2**h-1,2**(h-1),2**(h+1)-2,2**(h-1)-2],`ホスト部は 32−${p}＝${h} ビット。2^${h}−2＝${ans}（すべて0のネットワークアドレスと、すべて1のブロードキャストアドレスを除く）。`,v=>v+"台");});
add("i_ip","netaddr",()=>{const p=pick([25,26,27,28,29]),a=[pick([10,172,192]),ri(0,255),ri(0,255),ri(1,254)];if(a[0]===192)a[1]=168;if(a[0]===172)a[1]=ri(16,31);
  const sz=2**(32-p),net=Math.floor(a[3]/sz)*sz,bc=net+sz-1,base=a.slice(0,3).join(".");
  return mk(`IPアドレスが ${a.join(".")}/${p} のホストが属するネットワークのネットワークアドレスはどれか。`,`${base}.${net}`,[`${base}.${bc}`,`${base}.${a[3]}`,`${base}.${(net+sz)%256}`,`${base}.0`,`${base}.${Math.max(0,net-sz)}`,`${base}.${net+1}`,`${a[0]}.${a[1]}.0.0`,`${base}.${net+sz/2}`].filter(x=>x!==`${base}.${net}`),`/${p} では第4オクテットの ${32-p} ビットがホスト部で、${sz} 個ずつの区切り。${a[3]} を含む区切りは ${net}〜${bc}。ネットワークアドレスは ${base}.${net}、ブロードキャストアドレスは ${base}.${bc}。`);});
add("i_ip","private",()=>{const priv=[`10.${ri(0,255)}.${ri(0,255)}.${ri(1,254)}`,`172.${ri(16,31)}.${ri(0,255)}.${ri(1,254)}`,`192.168.${ri(0,255)}.${ri(1,254)}`];
  const pub=[`172.${pick([15,32,64])}.${ri(0,255)}.${ri(1,254)}`,`192.169.${ri(0,255)}.${ri(1,254)}`,`11.${ri(0,255)}.${ri(0,255)}.${ri(1,254)}`,`133.${ri(0,255)}.${ri(0,255)}.${ri(1,254)}`,`8.8.${ri(0,8)}.${ri(1,254)}`,`202.${ri(0,255)}.${ri(0,255)}.${ri(1,254)}`];
  const ans=pick(priv);return mk(`プライベートIPアドレスはどれか。`,ans,pub,`プライベートアドレスは 10.0.0.0〜10.255.255.255、172.16.0.0〜172.31.255.255、192.168.0.0〜192.168.255.255。${ans} はこの範囲に入る。172.15.x.x や 172.32.x.x、192.169.x.x は範囲外。`);});
function maskStr(p){const m=[];for(let i=0;i<4;i++){const b=Math.max(0,Math.min(8,p-i*8));m.push(256-2**(8-b));}return m.join(".");}
add("i_proto","port",()=>{const P=[["HTTP",80],["HTTPS",443],["SMTP",25],["POP3",110],["IMAP",143],["DNS",53],["SSH",22],["DICOM（TLSなし）",104]];
  const p=pick(P);return mk(`${p[0]} が標準で使う（ウェルノウン）ポート番号はどれか。`,String(p[1]),P.filter(x=>x!==p).map(x=>String(x[1])),`HTTP 80・HTTPS 443・SMTP 25・POP3 110・IMAP 143・DNS 53・SSH 22・DICOM 104（TLSは2762）。`);});
add("i_proto","osi",()=>{const L=[["物理層","リピータ・ハブ（電気信号）"],["データリンク層","L2スイッチ・ブリッジ（MACアドレス）"],["ネットワーク層","ルータ（IPアドレスで経路選択）"],["トランスポート層","TCP・UDP（ポート番号）"],["アプリケーション層","HTTP・SMTP・DNS"]];
  const x=pick(L);return mk(`OSI参照モデルで「${x[1]}」が働く層はどれか。`,x[0],L.filter(y=>y!==x).map(y=>y[0]).concat(["セション層","プレゼンテーション層"]),`物理層＝リピータ・ハブ、データリンク層＝スイッチ・ブリッジ（MACアドレス）、ネットワーク層＝ルータ（IP）、トランスポート層＝TCP/UDP、アプリケーション層＝HTTPなど。`);});

// ================= 情報処理：セキュリティ =================
add("i_crypt","keys",()=>{const n=pick([5,10,20,50,100]),ans=n*(n-1)/2;
  return mkN(`${n} 人が互いに共通鍵暗号で秘密の通信をするとき、必要な鍵の数はどれか。`,ans,[n*(n-1),n,2*n,n*n],`2人ごとに1つの鍵：n(n−1)/2＝${n}×${n-1}÷2＝${ans}個。公開鍵暗号なら1人1組で ${n} 組（${2*n}個）。`,v=>v+"個");});
add("i_crypt","whichkey",()=>{const S=[["暗号化して送る（受信者だけが読めるように）","受信者の公開鍵"],["受け取った暗号文を復号する","受信者の秘密鍵"],["電子署名を作る","送信者の秘密鍵"],["電子署名を検証する","送信者の公開鍵"]];
  const s=pick(S);return mk(`公開鍵暗号方式で「${s[0]}」ときに使う鍵はどれか。`,s[1],["受信者の公開鍵","受信者の秘密鍵","送信者の秘密鍵","送信者の公開鍵","認証局の秘密鍵"],`暗号化は受信者の公開鍵→復号は受信者の秘密鍵。署名は送信者の秘密鍵→検証は送信者の公開鍵。`);});

// ================= 情報処理：運用・信頼性 =================
add("i_ops","avail",()=>{const a=pick([0.9,0.95,0.98,0.99]),b=pick([0.8,0.9,0.95,0.99]),par=Math.random()<0.5;
  const ans=par?1-(1-a)*(1-b):a*b,fm=v=>r3(v).toFixed(3);
  return mk(`稼働率 ${a} の装置Aと稼働率 ${b} の装置Bを${par?"並列に（どちらか一方が動けばシステムが動く）":"直列に（両方が動かないとシステムが動かない）"}つないだシステムの稼働率はどれか。`,fm(ans),[a*b,1-(1-a)*(1-b),(a+b)/2,Math.min(a,b)*0.98,1-(1-a)*(1-b)*2].map(fm),par?`並列：1−(1−${a})(1−${b})＝1−${r3(1-a)}×${r3(1-b)}＝${fm(ans)}。`:`直列：${a}×${b}＝${fm(ans)}。`);});
add("i_ops","mtbf",()=>{const mtbf=pick([190,380,480,990,1900]),mttr=pick([5,10,20]),ans=mtbf/(mtbf+mttr),fm=v=>r3(v).toFixed(3);
  return mk(`MTBF が ${mtbf} 時間、MTTR が ${mttr} 時間の装置の稼働率はどれか。`,fm(ans),[mttr/(mtbf+mttr),(mtbf-mttr)/mtbf,mtbf/(mtbf+2*mttr),1-mttr/mtbf/2].map(fm),`稼働率＝MTBF÷(MTBF＋MTTR)＝${mtbf}÷${mtbf+mttr}≒${fm(ans)}。`);});
add("i_ops","backup",()=>{const D=["月","火","水","木","金"],fail=ri(1,3),type=pick(["差分","増分"]);
  const need=type==="差分"?`日曜のフル＋${D[fail]}曜の差分`:`日曜のフル＋${D.slice(0,fail+1).join("・")}曜の増分`;
  const w=type==="差分"?[`日曜のフル＋${D.slice(0,fail+1).join("・")}曜の差分`,`${D[fail]}曜の差分だけ`,`日曜のフルだけ`,`日曜のフル＋月曜の差分`]:[`日曜のフル＋${D[fail]}曜の増分だけ`,`${D[fail]}曜の増分だけ`,`日曜のフルだけ`,`${D.slice(0,fail+1).join("・")}曜の増分だけ`];
  return mk(`毎週日曜にフルバックアップ、月〜金曜の夜に${type}バックアップをとっている。${D[fail+1]}曜の朝に障害が起き、${D[fail]}曜夜の状態に戻すときに必要なものはどれか。`,need,w,`差分＝前回のフル以降の変更をすべて含む → フル＋最後の差分。増分＝前回のバックアップ以降の変更だけ → フル＋その後の増分すべて。`);});

// ================= システム：標準規格・コード =================
const STD=[["HL7 v2.5","医療情報システム間のメッセージ交換（オーダ・結果など）"],["HL7 FHIR","Webの技術でリソース単位に医療情報をやりとりする"],["HL7 CDA","XMLで臨床文書（紹介状・サマリーなど）を表す"],["DICOM","医用画像とその通信"],["SS-MIX2","HL7 v2.5のメッセージを決まったフォルダ構成で保存する標準化ストレージ"],["MFER","心電図などの医用波形"],["JLAC10","臨床検査項目のコード"],["HOTコード","医薬品の識別コード（MEDIS）"],["ICD-10","WHOの疾病分類"],["JJ1017","放射線部門のオーダ・実施の内容のコード"],["IHE PIX","施設ごとに異なる患者IDの相互参照"],["LOINC","検査・観察項目の国際コード"]];
add("s_code","std",()=>{const s=pick(STD);const rev=Math.random()<0.5;
  return rev?mk(`「${s[1]}」の標準規格・コードはどれか。`,s[0],STD.filter(x=>x!==s).map(x=>x[0]),`${s[0]}：${s[1]}。`)
   :mk(`${s[0]} の説明として正しいのはどれか。`,s[1],STD.filter(x=>x!==s).map(x=>x[1]),`${s[0]}：${s[1]}。`);});
const SEG=[["MSH","メッセージヘッダ（送信元・受信先・メッセージ型）"],["PID","患者の識別情報（患者ID・氏名・生年月日・性別）"],["PV1","来院情報（入院・外来の区分、病棟、担当医）"],["ORC","オーダの共通情報（オーダ番号・状態）"],["OBR","検査オーダの詳細"],["OBX","検査結果などの観察値"],["AL1","アレルギー情報"],["RXE","処方・注射の調剤の情報"]];
add("s_msg","seg",()=>{const s=pick(SEG);return mk(`HL7 v2 のセグメント ${s[0]} が表す内容はどれか。`,s[1],SEG.filter(x=>x!==s).map(x=>x[1]),SEG.map(x=>`${x[0]}＝${x[1].split("（")[0]}`).join("、")+"。");});
const FHIR=[["Patient","患者の基本情報"],["Encounter","受診・入院などの医療機関との接触"],["Observation","検査値・バイタルサインなどの観察結果"],["Condition","病名・問題"],["AllergyIntolerance","アレルギー・不耐性"],["MedicationRequest","処方の指示"],["DiagnosticReport","検査・画像の報告書"],["Practitioner","医師などの医療者"],["Organization","医療機関などの組織"],["Bundle","複数のリソースをまとめる入れ物"]];
add("s_msg","fhir",()=>{const s=pick(FHIR);return mk(`HL7 FHIR のリソース「${s[0]}」が表すものはどれか。`,s[1],FHIR.filter(x=>x!==s).map(x=>x[1]),FHIR.map(x=>`${x[0]}＝${x[1]}`).join("、")+"。");});
const MOD=[["CT","コンピュータ断層撮影"],["MR","磁気共鳴画像（MRI）"],["CR","コンピュータX線撮影（輝尽性蛍光体プレート）"],["US","超音波検査"],["NM","核医学検査"],["PT","PET（陽電子放射断層撮影）"],["XA","X線血管造影"],["MG","マンモグラフィ"],["ES","内視鏡"],["DX","デジタルX線撮影（フラットパネル）"]];
add("s_dicom","mod",()=>{const s=pick(MOD);return mk(`DICOM のモダリティ略号「${s[0]}」が表す検査はどれか。`,s[1],MOD.filter(x=>x!==s).map(x=>x[1]),`${s[0]}＝${s[1]}。ほか：`+MOD.filter(x=>x!==s).slice(0,5).map(x=>`${x[0]}＝${x[1].split("（")[0]}`).join("、")+"。");});
const ABBR=[["CPOE","オーダエントリ（医師による指示の電子入力）"],["RIS","放射線部門情報システム"],["PACS","医用画像の保管・通信システム"],["LIS","臨床検査部門システム"],["EHR","医療機関を越えて共有する健康記録"],["PHR","本人が管理する健康・医療の記録"],["SPD","院内物流管理（診療材料の供給・管理）"],["DWH","データウェアハウス（分析用のデータの集積）"],["BCP","事業継続計画"],["HPKI","保健医療福祉分野の公開鍵基盤"]];
add("s_his","abbr",()=>{const s=pick(ABBR);return mk(`医療情報で使う略語「${s[0]}」の意味はどれか。`,s[1],ABBR.filter(x=>x!==s).map(x=>x[1]),`${s[0]}＝${s[1]}。ほか：`+ABBR.filter(x=>x!==s).slice(0,4).map(x=>`${x[0]}＝${x[1].split("（")[0]}`).join("、")+"。");});

// ================= 医学・医療：統計・研究 =================
function t22(){const a=ri(30,95),c=ri(3,30),b=ri(5,40),d=ri(80,400);return {a,b,c,d};}
const tbl22=(x,lab)=>tbl(["",lab?lab[0]:"病気あり",lab?lab[1]:"病気なし"],[[lab?lab[2]:"検査陽性",x.a,x.b],[lab?lab[3]:"検査陰性",x.c,x.d]]);
add("m_stat","sens",()=>{
  // 4つの指標と正診率などが互いに3ポイント以上離れる表になるまで作り直す（選択肢が紛らわしくならないように）
  let x;const vals=y=>[y.a/(y.a+y.c),y.d/(y.b+y.d),y.a/(y.a+y.b),y.d/(y.c+y.d),(y.a+y.d)/(y.a+y.b+y.c+y.d),y.c/(y.a+y.c)];
  do{x=t22();}while(vals(x).some((v,i,A)=>A.some((w,j)=>j!==i&&Math.abs(v-w)<0.03)));
  const kind=pick(["感度","特異度","陽性的中率","陰性的中率"]);
  const v={"感度":x.a/(x.a+x.c),"特異度":x.d/(x.b+x.d),"陽性的中率":x.a/(x.a+x.b),"陰性的中率":x.d/(x.c+x.d)};
  const f={"感度":`a/(a+c)＝${x.a}/${x.a+x.c}`,"特異度":`d/(b+d)＝${x.d}/${x.b+x.d}`,"陽性的中率":`a/(a+b)＝${x.a}/${x.a+x.b}`,"陰性的中率":`d/(c+d)＝${x.d}/${x.c+x.d}`};
  return mk(`ある検査の結果は次の表のとおりであった。この検査の${kind}はどれか。${tbl22(x)}`,pct(v[kind]),Object.keys(v).filter(k=>k!==kind).map(k=>pct(v[k])).concat([pct((x.a+x.d)/(x.a+x.b+x.c+x.d)),pct(x.c/(x.a+x.c))]),`表を a=${x.a}・b=${x.b}・c=${x.c}・d=${x.d} とする。${kind}＝${f[kind]}≒${pct(v[kind])}。<br>感度＝病気の人のうち陽性、特異度＝病気でない人のうち陰性、陽性的中率＝陽性の人のうち病気。`);});
add("m_stat","ppv",()=>{const prev=pick([0.01,0.02,0.05,0.1,0.2]),se=pick([0.8,0.9,0.95]),sp=pick([0.9,0.95,0.98]),N=10000;
  const tp=N*prev*se,fp=N*(1-prev)*(1-sp),ans=tp/(tp+fp);
  return mk(`感度 ${Math.round(se*100)}%、特異度 ${Math.round(sp*100)}% の検査を、有病率 ${Math.round(prev*100)}% の集団に行った。陽性と出た人が実際に病気である確率（陽性的中率）はおよそどれか。`,pct(ans),[pct(se),pct(sp),pct(prev),pct(1-ans),pct(se*prev)].filter(v=>v!==pct(ans)),`1万人で考える：病気の人 ${N*prev} 人のうち陽性 ${r1(tp)} 人、病気でない人 ${N*(1-prev)} 人のうち陽性（偽陽性）${r1(fp)} 人。陽性的中率＝${r1(tp)}÷(${r1(tp)}＋${r1(fp)})≒${pct(ans)}。有病率が低いと陽性的中率は下がる。`);});
add("m_res","or",()=>{const x={a:ri(20,80),b:ri(20,80),c:ri(20,80),d:ri(20,80)},kind=pick(["オッズ比","相対危険（リスク比）"]);
  let ans,e,lab;
  if(kind==="オッズ比"){ans=(x.a*x.d)/(x.b*x.c);lab=["症例（病気あり）","対照（病気なし）","曝露あり","曝露なし"];e=`オッズ比＝(a×d)÷(b×c)＝(${x.a}×${x.d})÷(${x.b}×${x.c})≒${r2(ans)}。症例対照研究ではオッズ比を求める。`;}
  else{ans=(x.a/(x.a+x.b))/(x.c/(x.c+x.d));lab=["発症あり","発症なし","曝露あり","曝露なし"];e=`相対危険＝曝露群の発症割合÷非曝露群の発症割合＝(${x.a}/${x.a+x.b})÷(${x.c}/${x.c+x.d})≒${r2(ans)}。コホート研究で求める。`;}
  const alt=kind==="オッズ比"?(x.a/(x.a+x.b))/(x.c/(x.c+x.d)):(x.a*x.d)/(x.b*x.c);
  return mk(`次の表から${kind}を求めたものはどれか。${tbl22(x,lab)}`,r2(ans).toFixed(2),[alt,(x.b*x.c)/(x.a*x.d),x.a/x.c,(x.a+x.b)/(x.c+x.d),ans+0.5,ans+0.25,ans*1.5,ans>0.6?ans-0.3:ans*2].map(v=>r2(v).toFixed(2)),e);});
add("m_res","nnt",()=>{const c=pick([10,12,15,20,25,30]),t=c-pick([2,3,4,5,6,8,10].filter(v=>v<c)),arr=(c-t)/100,ans=Math.ceil(1/arr-1e-9);
  return mkN(`ある治療で、発症率が対照群 ${c}% から治療群 ${t}% に下がった。治療必要数（NNT）はどれか。`,ans,[Math.round(100/c),Math.round(100/t),Math.round(c/t*10),c-t,Math.round(1/((c-t)/c))],`絶対リスク減少＝${c}%−${t}%＝${c-t}%＝${r2(arr)}。NNT＝1÷${r2(arr)}≒${ans}（${ans}人に治療すると1人の発症を防げる）。`,v=>v+"人");});
add("m_stat","median",()=>{const n=pick([7,9]),L=Array.from({length:n},()=>ri(2,30));L[ri(0,n-1)]=ri(60,120);const s=L.slice().sort((a,b)=>a-b),med=s[(n-1)/2],mean=r1(sum(L)/n);
  const kind=Math.random()<0.5?"中央値":"平均値",ans=kind==="中央値"?med:mean;
  return mk(`ある病棟の患者 ${n} 人の在院日数は次のとおりであった。${kind}はどれか。<br>${L.join("、")}（日）`,String(ans),[kind==="中央値"?mean:med,s[0],s[n-1],r1((s[0]+s[n-1])/2),s[(n-1)/2+1],s[(n-1)/2-1]].map(String),`並べ替えると ${s.join("・")}。中央値は真ん中の ${med}、平均値は ${sum(L)}÷${n}≒${mean}。外れ値（${s[n-1]}日）に平均値は引っ張られ、中央値は影響を受けにくい。`);});
add("m_stat","scale",()=>{const S=[["血液型（A・B・O・AB）","名義尺度"],["がんの病期（Ⅰ〜Ⅳ）","順序尺度"],["痛みの程度（なし・軽度・中等度・重度）","順序尺度"],["摂氏で測った体温","間隔尺度"],["体重（kg）","比尺度"],["性別","名義尺度"],["血清クレアチニン値","比尺度"],["西暦の年","間隔尺度"]];
  const s=pick(S);return mk(`「${s[0]}」の尺度の種類はどれか。`,s[1],["名義尺度","順序尺度","間隔尺度","比尺度","連続尺度"],`名義＝区別だけ、順序＝順番に意味、間隔＝差に意味があるが0に絶対的な意味がない（摂氏温度・西暦）、比＝0が「ない」を意味し比に意味がある（体重・検査値）。`);});
const TESTS=[["2群の平均値の差（正規分布）","t検定"],["3群以上の平均値の差","分散分析"],["2つのカテゴリの割合の差（分割表）","カイ二乗検定"],["2群の値の大小（正規分布を仮定しない・対応なし）","ウィルコクソンの順位和検定（マン・ホイットニーのU検定）"],["2群の生存曲線の比較","ログランク検定"]];
add("m_stat","test",()=>{const s=pick(TESTS);return mk(`「${s[0]}」を調べるのに適した方法はどれか。`,s[1],TESTS.filter(x=>x!==s).map(x=>x[1]).concat(["ピアソンの相関係数"]),TESTS.map(x=>`${x[0]}→${x[1]}`).join("、")+"。");});

// ================= 医学・医療：病院管理 =================
add("m_mgmt","alos",()=>{const beds=pick([200,300,400,500]),days=30,occ=pick([0.75,0.8,0.85,0.9]),pd=Math.round(beds*days*occ),adm=ri(Math.round(pd/16),Math.round(pd/9)),dis=adm+ri(-20,20),ans=r1(pd/((adm+dis)/2));
  return mkN(`ある月（30日）の在院患者延べ数が ${pd.toLocaleString()} 人、新入院患者数が ${adm} 人、退院患者数が ${dis} 人であった。この月の平均在院日数はおよそどれか。`,ans,[r1(pd/adm),r1(pd/dis),r1(pd/(adm+dis)),r1(pd/30/((adm+dis)/2)*10),r1(ans*1.3)],`平均在院日数＝在院患者延べ数÷｛(新入院＋退院)÷2｝＝${pd}÷${(adm+dis)/2}≒${ans} 日。`,v=>v+" 日");});
add("m_mgmt","occ",()=>{const beds=pick([150,200,300,400,600]),days=pick([30,31]),occ=ri(70,95)/100,pd=Math.round(beds*days*occ),ans=r1(pd/(beds*days)*100);
  return mkN(`病床数 ${beds} 床の病院で、${days}日間の在院患者延べ数が ${pd.toLocaleString()} 人であった。病床利用率はおよそどれか。`,ans,[r1(pd/beds),r1(ans*0.9),r1(Math.min(99,ans*1.08)),r1(pd/(beds*30)*100+(days===31?3:-3))],`病床利用率＝在院患者延べ数÷(病床数×日数)×100＝${pd}÷(${beds}×${days})×100≒${ans}%。`,v=>v+"%");});

// ================= 医学・医療：疾患・薬・コード =================
const ICD=[["結核","A","感染症及び寄生虫症（A00-B99）"],["胃の悪性新生物（胃がん）","C","新生物（C00-D48）"],["2型糖尿病","E","内分泌、栄養及び代謝疾患（E00-E90）"],["統合失調症","F","精神及び行動の障害（F00-F99）"],["パーキンソン病","G","神経系の疾患（G00-G99）"],["急性心筋梗塞","I","循環器系の疾患（I00-I99）"],["脳梗塞","I","循環器系の疾患（I00-I99）"],["肺炎","J","呼吸器系の疾患（J00-J99）"],["胃潰瘍","K","消化器系の疾患（K00-K93）"],["関節リウマチ","M","筋骨格系及び結合組織の疾患（M00-M99）"],["慢性腎臓病","N","腎尿路生殖器系の疾患（N00-N99）"],["大腿骨頸部骨折","S","損傷、中毒及びその他の外因の影響（S00-T98）"]];
add("s_code","icd",()=>{const d=pick(ICD);return mk(`ICD-10 で「${d[0]}」が分類されるコードの先頭の文字はどれか。`,d[1],uniq(ICD.map(x=>x[1])).filter(x=>x!==d[1]).concat(["R","Z"]),`${d[0]}は ${d[2]}。ICD-10 はアルファベット1文字と数字で表す（例：I＝循環器、J＝呼吸器、K＝消化器）。`);});
const DRUG=[["ワルファリン","抗凝固薬"],["インスリン","血糖降下薬（注射）"],["アムロジピン","カルシウム拮抗薬（降圧薬）"],["ロキソプロフェン","非ステロイド性抗炎症薬（NSAIDs）"],["アモキシシリン","抗菌薬（ペニシリン系）"],["モルヒネ","オピオイド鎮痛薬（麻薬）"],["フロセミド","利尿薬（ループ利尿薬）"],["プレドニゾロン","副腎皮質ステロイド"],["オセルタミビル","抗インフルエンザウイルス薬"],["アスピリン（低用量）","抗血小板薬"]];
add("m_drug","drug",()=>{const d=pick(DRUG);return mk(`「${d[0]}」の薬効分類として正しいのはどれか。`,d[1],DRUG.filter(x=>x!==d).map(x=>x[1]),`${d[0]}＝${d[1]}。`+(d[0]==="ワルファリン"?"ビタミンK（納豆など）で効果が弱まる。":d[0]==="インスリン"?"低血糖に注意するハイリスク薬。":""));});
const LAB=[["AST・ALT","肝臓"],["クレアチニン・eGFR","腎臓"],["HbA1c","血糖（過去1〜2か月の平均）"],["CRP","炎症"],["BNP","心不全"],["トロポニン","心筋の障害"],["アミラーゼ","膵臓"],["TSH・FT4","甲状腺"],["PT-INR","血液凝固（ワルファリンの効き具合）"]];
add("m_lab","lab",()=>{const d=pick(LAB);return mk(`検査項目「${d[0]}」が主に反映するものはどれか。`,d[1],LAB.filter(x=>x!==d).map(x=>x[1]),LAB.map(x=>`${x[0]}＝${x[1]}`).join("、")+"。");});
const ABM=[["AMI","急性心筋梗塞"],["CKD","慢性腎臓病"],["COPD","慢性閉塞性肺疾患"],["DM","糖尿病"],["HT","高血圧"],["CVA","脳血管障害（脳卒中）"],["DVT","深部静脈血栓症"],["SAH","くも膜下出血"],["CHF","うっ血性心不全"],["AF","心房細動"]];
add("m_dis","mabbr",()=>{const d=pick(ABM);return mk(`医療で使う略語「${d[0]}」の意味はどれか。`,d[1],ABM.filter(x=>x!==d).map(x=>x[1]),`${d[0]}＝${d[1]}。ほか：`+ABM.filter(x=>x!==d).slice(0,4).map(x=>`${x[0]}＝${x[1]}`).join("、")+"。");});
