// Escudos desenhados para a Liga FutPH: só cores e sigla, sem relação com o escudo oficial.
// id do clube: 'SIGLA cor1 cor2' (hexadecimal, sem #). O molde sai do id.
const LISTA = `
209 GIJ d01f2e ffffff|211 MID d3122a ffffff|217 PAL f0a3bd 151515|225 BLA 1453a5 ffffff|227 HAN 1a1a1a 3d9b4a|228 POR 12398f ffffff|229 KAI c4161c ffffff|232 PRE ffffff 1b2a5c|235 DUS d8141c ffffff
239 DER ffffff 151515|243 BIR 1747a6 ffffff|250 NUR 8f1530 ffffff|270 QPR 1c5bb5 ffffff|271 SHA 0f7a3c ffffff|274 APO f7c600 1552a0|278 OMO 0b7a41 ffffff|280 TEN 1d4fa3 ffffff
259 MIA f2a7bf 1b1b1b|264 BOT 141414 ffffff|265 BAH 1257b0 d8202a|322 FLA c8102e 141414|323 PAL 0b6b3a ffffff|324 RIV ffffff c8102e|325 CRU 1546a0 ffffff|326 BOC 12337a f5c400|327 COR 151515 ffffff
328 EST d2142a ffffff|329 SAN ffffff 151515|330 FLU 7d1733 0b6b45|331 ROS 17448f f6cf2a|332 SAO ffffff c8102e|333 BEL 6cb8e6 151515|334 VAS 151515 ffffff|335 CAM 1a1a1a ffffff
336 VEL ffffff 1d55a5|337 INT d01020 ffffff|338 RAC 6fbbe8 ffffff|339 NAC 0e8a45 ffffff|340 LAN 7a1a33 ffffff|341 GRE 2a93d5 151515|342 IND d5122a ffffff|343 CAP c8102e 1a1a1a|344 VIT d2152a 151515
345 CER 1c3f94 d2152a|346 PEN f5cc00 151515|347 NAC ffffff 1c4a9c|348 OLI ffffff 151515|349 SLO 20407f d2152a|350 COL ffffff 151515|351 IDV 151515 2b62b5|352 SFE d2152a ffffff|353 UCH 153f94 d2152a
354 JUN d2152a 1c4a9c|355 LDU ffffff 24397a|356 MIL 1c4fa5 ffffff|357 UNI f3e3b5 8d1a2b|358 UCA ffffff 1c4fa5|359 LIB 1a1a1a ffffff|360 BSC f7cf00 151515|361 CRI 7cc6ea ffffff|362 BOL 79c0e8 ffffff|363 CAR c1142b f2c230
364 QAD d2152a f4cc2f|365 NAS f6d000 1c4a9c|366 HIL 1553b5 ffffff|367 AHL 0c7a43 ffffff|368 ITT f5c800 151515|369 AME f5df4d 1b2f6b|370 TOL c8152a ffffff|371 DIR 6e3b22 f0d9a8|372 AZU 1746a2 ffffff
373 MTY 1b2f63 ffffff|374 TIG f3a712 1b3f8f|375 GDL d2152a ffffff|376 SHB ffffff 2a2a2a|377 AIN 5b2a86 ffffff|378 PUM 16294f d9ae4c|379 NEO 14323a 38c6b4|380 LAF 151515 c9a15a|381 CHI 9b1c2e 8fd0ee
382 ATL 151515 c8152a|383 KHA 0e7a4a f4cf3a|384 VAN 14294d 9cc4e4|385 SEA 4f9a3b 1f4f7a|386 NYC 7ab6e2 14294d|387 LAG 13294b f2c300|388 NER 14294b c8152a|389 PAC 1b4597 ffffff|390 TOR b01c2e 3c4650
391 ORL 5b2c86 f3c94f|392 SUN f7dc1b 1b8a4a|393 CIN f2682a 1c3f86|394 LEO 0f8a4a ffffff|395 ETT 0d7d48 d2152a|396 SEO c41a30 151515|397 CLB f6e000 151515|398 PIR 151515 ffffff|399 ULS 1c5bb0 f3bd1a|400 JEO 0f8f4c f3cc2f
401 CHF f4b41a 151515|402 SHE 1c50ac ffffff|403 BEI 0c7c45 f5d13a|404 POR c8142a ffffff|405 MCI 74b8e4 1a2f5c|406 SYD 66b0e0 14294d`

const brilho = (hex) => {
  const [r, g, b] = [0, 2, 4].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
// Cor da sigla: a segunda cor do clube, se der para ler; senão branco ou preto
function corDaSigla(fundo, cor) {
  const [x, y] = [brilho(fundo), brilho(cor)]
  if ((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) >= 4) return `#${cor}`
  return x > 0.25 ? '#111827' : '#ffffff'
}

export const ESCUDOS = new Map(
  LISTA.trim().split(/[|\n]/).map((linha) => {
    const [id, sigla, a, b] = linha.split(' ')
    return [Number(id), { sigla, a: `#${a}`, b: `#${b}`, texto: corDaSigla(a, b), molde: Number(id) % 5 }]
  }),
)
